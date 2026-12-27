#!/usr/bin/env node
// Does the live site look exactly like the commit it was built from?
//
// Run after every deploy. It checks out the commit on origin/main into a
// temporary folder, serves that, and compares it with the live site in both
// Chrome and WebKit, the engine inside Safari:
//
//   1. files     every committed file is live, byte for byte, with the right type
//   2. pixels    every page at every auditor width, no pixel different
//   3. errors    no console error or warning and no failed request, on load, on
//                scroll and after pressing every button
//
//   node tools/check-live.mjs
//
// Run before every push, with no network needed:
//
//   node tools/check-live.mjs --late
//
// This holds back the stylesheet, then the scripts, then the fonts, and
// confirms every page still ends up the same. A local server is so fast that
// everything arrives in order, which is how the home page line went missing
// in Safari without any check noticing.
//
//     --page <p>  --width <n>  --engine chrome|webkit   narrow it (repeatable)
//     --headed    show the browser windows     --base <url>  another address
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { pages, pool, root, serve, loadPlaywright, WIDTHS } from "./lib.mjs";

const argv = process.argv.slice(2), has = (f) => argv.includes(f);
const multi = (f) => argv.reduce((a, x, i) => (x === f ? [...a, argv[i + 1]] : a), []);
const LATE = has("--late"), LIVE = multi("--base")[0] || "https://arminsaber.com";
const P = multi("--page").length ? multi("--page") : await pages({ withPrint: true });
const W = multi("--width").length ? multi("--width").map(Number) : LATE ? [1440, 390] : WIDTHS;
const ENGINES = multi("--engine").length ? multi("--engine") : ["chrome", "webkit"];
const OUT = path.join(root, ".shots/diff");
let failures = 0;
const fail = (s) => { failures++; console.log(`FAIL  ${s}`); };
const git = (...a) => execFileSync("git", ["-C", root, ...a], { maxBuffer: 1 << 28 });

/* the commit itself, not the working folder, so a file someone forgot to commit shows up */
let dir = root, commit = "the working folder";
if (!LATE) {
  git("fetch", "-q", "origin", "main");
  commit = git("rev-parse", "origin/main").toString().trim();
  dir = mkdtempSync(path.join(tmpdir(), "arminsaber-live-"));
  execFileSync("tar", ["-x", "-C", dir], { input: git("archive", commit) });
}

/* 1. files */
if (!LATE) {
  const TYPE = { html: "text/html", css: "text/css", js: "javascript", json: "json", svg: "image/svg+xml", png: "image/png", webp: "image/webp", woff2: "font/woff2", pdf: "application/pdf" };
  const files = git("ls-tree", "-r", "-z", "--name-only", commit).toString().split("\0").filter((f) => f && !/^(tools|\.github)\/|^\.|^README|^CNAME/.test(f));
  const sum = (b) => createHash("sha1").update(b).digest("hex");
  const check = async () => {
    const wrong = [];
    await pool(files, async (f) => {
      try {
        const r = await fetch(`${LIVE}/${f}`, { cache: "no-store", headers: { "cache-control": "no-cache" }, signal: AbortSignal.timeout(30000) });
        const body = Buffer.from(await r.arrayBuffer()), type = r.headers.get("content-type") || "", want = TYPE[f.split(".").pop()];
        if (r.status !== 200) wrong.push(`file  ${r.status}  /${f}`);
        else if (want && !type.includes(want)) wrong.push(`file  /${f} is served as ${type}`);
        else if (sum(body) !== sum(git("show", `${commit}:${f}`))) wrong.push(`file  /${f} is not the committed version, so a cache or the deploy is behind`);
      } catch (e) { wrong.push(`file  /${f}  ${e.message}`); }
    }, 8);
    return wrong;
  };
  // a deploy takes a minute and its cache can lag, so give it up to six minutes to arrive
  let wrong = await check();
  for (const until = Date.now() + 360000; wrong.length && Date.now() < until; wrong = await check()) { console.log(`waiting for the deploy, ${wrong.length} file(s) behind`); await new Promise((r) => setTimeout(r, 15000)); }
  wrong.forEach(fail);
  console.log(`${files.length} files compared with ${commit.slice(0, 7)}`);
}

/* the page's clock is ours, so both copies are photographed at the same moment of their motion */
function freeze() {
  const real = window.requestAnimationFrame.bind(window), tell = window.IntersectionObserver;
  // resolves once the browser has laid out, painted and told every observer what is on screen
  window.__seen = () => new Promise((done) => real(() => real(() => { const o = new tell(() => { o.disconnect(); real(() => real(done)); }); o.observe(document.body); })));
  let now = 0, id = 0, seed = 7; const q = new Map();
  performance.now = () => now;
  window.requestAnimationFrame = (f) => (q.set(++id, f), id);
  window.cancelAnimationFrame = (i) => q.delete(i);
  // timers run as normal, but are counted, so a busy computer cannot get us to photograph too early
  const later = window.setTimeout.bind(window), never = window.clearTimeout.bind(window), due = new Set();
  window.setTimeout = (f, ms, ...a) => { const t = later(() => { due.delete(t); typeof f === "function" ? f(...a) : (0, eval)(f); }, ms); if (!(ms > 3000)) due.add(t); return t; };
  window.clearTimeout = (t) => { due.delete(t); never(t); };
  window.__idle = () => due.size === 0;
  Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  window.__step = (n) => { for (let i = 0; i < n; i++) { now += 1000 / 60; const due = [...q.values()]; q.clear(); for (const f of due) f(now); } };
}
// said by the browser about this tool's own photographs of the 3D view, not about the page
const OURS = /GPU stall due to ReadPixels/;
async function open(browser, url, width, clock = true) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, serviceWorkers: "block" }), page = await ctx.newPage(), errs = [];
  if (clock) await page.addInitScript(freeze);
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && !OURS.test(m.text()) && errs.push(`${m.type()}: ${m.text()}`));
  page.on("pageerror", (e) => errs.push(`script error: ${e.message}`));
  page.on("requestfailed", (r) => errs.push(`request failed: ${r.url()} ${r.failure()?.errorText || ""}`));
  page.on("response", (r) => r.status() >= 400 && errs.push(`${r.status()}: ${r.url()}`));
  await page.goto(url, { waitUntil: "load", timeout: 60000 });
  return { ctx, page, errs };
}
const SLICE = 4000;
async function shot(browser, url, width) {
  const { ctx, page, errs } = await open(browser, url, width);
  try {
    await page.evaluate(() => document.fonts.ready);
    // a window as tall as the page puts every picture and every live element on screen
    await page.setViewportSize({ width, height: await page.evaluate(() => document.documentElement.scrollHeight) });
    await page.waitForFunction(() => [...document.images].every((i) => !i.getBoundingClientRect().width || (!i.dataset.src && i.complete && i.naturalWidth)), null, { timeout: 45000, polling: 100 });
    await page.waitForLoadState("networkidle");
    // a picture can be a fraction of a pixel taller than its placeholder, so the height counts once they are in
    await page.setViewportSize({ width, height: await page.evaluate(() => document.documentElement.scrollHeight) });
    await page.waitForTimeout(300);
    await page.evaluate(() => window.__seen());
    await page.waitForFunction(() => window.__idle(), null, { timeout: 15000, polling: 50 });
    await page.evaluate(() => window.__seen());
    await page.evaluate(() => window.__step(30));
    await page.evaluate(() => Promise.race([Promise.all(document.getAnimations().filter((a) => Number.isFinite(a.effect?.getComputedTiming().endTime)).map((a) => a.finished.catch(() => {}))), new Promise((r) => setTimeout(r, 2000))]));
    await page.evaluate(() => Promise.all([...document.images].filter((i) => i.naturalWidth).map((i) => i.decode().catch(() => {}))));
    // a moving layer keeps the smoothing it was first painted with; this has it painted afresh where it now stands
    await page.addStyleTag({ content: "* { will-change: auto !important; }" });
    await page.evaluate(() => window.__seen());
    // in slices, because a browser cannot photograph a very tall page in one piece
    const { height } = page.viewportSize();
    const photo = async () => { const out = []; for (let y = 0; y < height; y += SLICE) out.push(await page.screenshot({ clip: { x: 0, y, width, height: Math.min(SLICE, height - y) } })); return out; };
    // Safari draws pictures coarsely after a resize and sharpens them later, so a difference is only
    // believed if it is still there after a rest. The page is never reloaded, so a real fault stays.
    const again = async () => { await page.waitForTimeout(1500); await page.evaluate(() => window.__seen()); return photo(); };
    return { slices: await photo(), again, height, errs, close: () => ctx.close() };
  } catch (e) { await ctx.close(); throw e; }
}
/* what differs, how much and where */
async function describe(browser, a, b, top) {
  const page = await browser.newPage();
  const r = await page.evaluate(async ([a, b, top]) => {
    const px = async (s) => { const i = new Image(); i.src = "data:image/png;base64," + s; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const x = c.getContext("2d"); x.drawImage(i, 0, 0); return x.getImageData(0, 0, c.width, c.height); };
    const [A, B] = [await px(a), await px(b)];
    let n = 0, most = 0, l = 1e9, t = 1e9, r = 0, d = 0;
    for (let i = 0; i < A.data.length; i += 4) {
      const by = Math.max(Math.abs(A.data[i] - B.data[i]), Math.abs(A.data[i + 1] - B.data[i + 1]), Math.abs(A.data[i + 2] - B.data[i + 2]));
      if (by) { n++; most = Math.max(most, by); const x = (i / 4) % A.width, y = Math.floor(i / 4 / A.width); l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); d = Math.max(d, y); }
    }
    return { n, most, box: `x ${l} to ${r}, y ${t + top} to ${d + top}` };
  }, [a.toString("base64"), b.toString("base64"), top]);
  await page.close();
  return r;
}

/* 2. pixels */
// drawn without the graphics card, which can round the same edge two ways
const STEADY = ["--disable-gpu", "--disable-gpu-rasterization", "--disable-partial-raster", "--disable-skia-runtime-opts", "--disable-lcd-text", "--force-color-profile=srgb", "--num-raster-threads=1", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"];
const pw = loadPlaywright(), local = await serve(dir);
const others = LATE
  ? [["stylesheet late", await serve(dir, { ".css": 900 })], ["scripts late", await serve(dir, { ".js": 900 })], ["fonts late", await serve(dir, { ".woff2": 900 })]]
  : [["live", { url: LIVE, close() {} }]];
let compared = 0, broken = 0;
await Promise.all(ENGINES.map(async (engine) => {
  const browser = await (engine === "webkit" ? pw.webkit.launch({ headless: !has("--headed") }) : pw.chromium.launch({ args: STEADY, headless: !has("--headed"), executablePath: process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" }));
  await pool(P.flatMap((p) => W.map((w) => [p, w])), async ([p, w]) => {
    let want;
    try { want = await shot(browser, local.url + p, w); } catch (e) { return fail(`${engine}  ${p} @${w}  local copy: ${e.message.split("\n")[0]}`); }
    for (const e of new Set(want.errs)) fail(`${engine}  ${p} @${w}  local copy: ${e}`);
    for (const [label, site] of others) {
      let got;
      try {
        got = await shot(browser, site.url + p, w); compared++;
        for (const e of new Set(got.errs)) fail(`${engine}  ${p} @${w}  ${label}: ${e}`);
        const at = `${engine}  ${p} @${w}  ${label}`;
        if (got.height !== want.height) { broken++; fail(`${at}: the page is ${got.height}px tall, expected ${want.height}px`); continue; }
        const same = () => want.slices.every((x, i) => x.equals(got.slices[i]));
        for (let i = 0; i < 4 && !same(); i++) [want.slices, got.slices] = await Promise.all([want.again(), got.again()]);
        let differs = false;
        for (let i = 0; i < want.slices.length; i++) {
          if (got.slices[i].equals(want.slices[i])) continue;
          const d = await describe(browser, want.slices[i], got.slices[i], i * SLICE);
          if (!d.n) continue;
          differs = true; fail(`${at}: ${d.n} pixels differ, ${d.box}, by up to ${d.most} of 255`);
          mkdirSync(OUT, { recursive: true });
          const name = `${engine}${p.replaceAll("/", "-")}${w}-${label.replaceAll(" ", "-")}-${i}`;
          writeFileSync(path.join(OUT, `${name}.png`), got.slices[i]); writeFileSync(path.join(OUT, `${name}-expected.png`), want.slices[i]);
        }
        if (differs) broken++;
      } catch (e) { fail(`${engine}  ${p} @${w}  ${label}: ${e.message.split("\n")[0]}`); }
      finally { await got?.close(); }
    }
    await want.close();
  }, 4);

  /* 3. errors that only come with use */
  if (!LATE) await pool(P, async (p) => {
    const { ctx, page, errs } = await open(browser, LIVE + p, 1440, false);
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < h; y += 700) { await page.mouse.wheel(0, 700); await page.waitForTimeout(60); }
    if (p !== "/print/") for (const b of await page.locator("main button:visible, main input:visible").all()) await b.click({ timeout: 3000 }).catch((e) => errs.push(`a control could not be pressed: ${e.message.split("\n")[0]}`));
    for (const e of new Set(errs)) fail(`${engine}  ${p}  in use: ${e}`);
    await ctx.close();
  }, 4);
  await browser.close();
}));
for (const [, s] of others) s.close();
local.close();
if (dir !== root) rmSync(dir, { recursive: true, force: true });
console.log(failures ? `\n${failures} fault(s), ${broken} of ${compared} comparisons differ` : `\nno pixel differs and no errors: ${compared} comparisons, ${P.length} pages × ${W.length} widths × ${ENGINES.join(" and ")}${LATE ? " × late stylesheet, scripts and fonts" : `, live against ${commit.slice(0, 7)}`}`);
process.exit(failures ? 1 : 0);
