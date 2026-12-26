#!/usr/bin/env node
// Layout auditor. Renders every page in headless Chrome at every layout
// width and fails on faults a reader would see.
//
// It does not look at a list of tags. It walks every text node and every
// painted box in the document, so a new element is audited the day it is
// added. Anything left out is in EXCLUDED or MAY_OVERLAP with a reason.
//
//   1. orphan    The last line of a block of text is never a single word.
//   2. runt      The last line is never under 40% of the longest line.
//   3. no-wrap   Buttons, the name, numerals and short labels hold one line.
//   4. row       Things built as one row stay on one row, inside its margins.
//   5. spill     Text never runs out of the box that holds it.
//   6. overlap   No two visible things collide, unless one contains the other.
//   7. sideways  The page is never wider than the viewport.
//   8. console   The page logs no errors and no request fails.
//
// Text is measured by its ink, the shape the letters actually fill, because
// a tight heading's line box is taller than what the eye sees. Everything
// else is measured by its box.
//
// This is a standing constraint, not a one-off pass: if a change cannot
// satisfy it, the change is wrong, not the rule.
//
//   node tools/check-orphans.mjs
//     --width <n>   check one width (repeatable)
//     --page <p>    check one page, e.g. /echoes/ (repeatable)
//     --list        also print every element type that was measured
import { pages, serve, launch, pool, WIDTHS } from "./lib.mjs";

// [selector, reason]: not measured at all
const EXCLUDED = [
  ["script, style, noscript, template, head", "never drawn"],
  ["svg *", "parts of one drawing; the svg itself is measured as a box"],
  [".skip:not(:focus)", "the skip link waits above the screen until a keyboard reaches it"],
];
// Left out by how the measuring works, for the reasons given:
//   hidden things       display none, visibility hidden or fully transparent. A visitor
//                       cannot see them; the ones a visitor can reveal are in STATES.
//   words in pictures   text inside an image or drawn on a canvas is pixels, not text.
//   CSS generated text  the chapter numbers and the dots on the axis have no element
//                       to measure. The element that carries them is measured.
//   unpainted wrappers  a box with no fill, border, shadow or text is invisible, so it
//                       cannot collide. It still counts for rule 7.
//   a box and its own contents   a card is meant to hold its text. Rule 5 checks that
//                       the text stays inside.
// [selector, selector, reason]: this pair may overlap
const MAY_OVERLAP = [
  [".sp-line", ".sp-node", "projects are plotted on the drawn line"],
  [".triage canvas", ".tri-box", "tickets are drawn behind the boxes they travel between"],
  [".shape-stage canvas", ".shape-tag, .shape-ui", "the 3D view fills its stage and its controls sit on top"],
  [".echo-stage canvas", ".echo-stage img", "ripples are drawn over the map"],
  [".mcard-sheen", ".mcard b, .mcard span", "light passes across the printed card"],
];
// one line only
const ONE_LINE = "button, .btn, .brand, .num, .sp-name, .sp-pole, .noted-clock, .fit-word, output, time";
// children stay on one row
const ONE_ROW = ".top, .top nav, .sp-poles, .sp-read, .p-pos";
// states a visitor can put a page in, audited as well as the first view
const STATES = {
  "/": Array.from({ length: 7 }, (_, i) => [`project ${i + 2} selected`, (n) => document.querySelectorAll(".sp-node")[n].focus({ preventScroll: true }), i + 1]),
  "/wealthsimple/": [["four week window", () => document.querySelector('[data-act="88"]').click()]],
  "/rentletter/": [["newcomer", () => document.querySelector("#fit-none").click()]],
  "/noted/": [["mic open", () => document.querySelector(".noted-play").click()], ["note saved", () => document.querySelector(".noted-play").click()]],
};

const argv = process.argv.slice(2);
const multi = (name) => argv.reduce((a, x, i) => (x === name ? [...a, argv[i + 1]] : a), []);
const widths = multi("--width").map(Number), only = multi("--page");
const W = widths.length ? widths : WIDTHS;
const P = only.length ? only : await pages({ withPrint: true });

function probe(EXCLUDED, MAY_OVERLAP, ONE_LINE, ONE_ROW) {
  const out = [], types = new Set();
  const skip = EXCLUDED.map((e) => e[0]).join(",");
  const cs = new Map(), style = (el) => cs.get(el) || (cs.set(el, getComputedStyle(el)), cs.get(el));
  const cls = (el) => (el.getAttribute("class") || "").split(/\s+/).filter(Boolean);
  const type = (el) => el.tagName.toLowerCase() + (cls(el)[0] ? "." + cls(el)[0] : "");
  const name = (el) => `${type(el)}${el.textContent.trim() ? ` “${el.textContent.trim().replace(/\s+/g, " ").slice(0, 40)}”` : ""}`;
  const shown = (el) => {
    if (el.closest(skip) || !el.checkVisibility({ visibilityProperty: true })) return false;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) if (+style(n).opacity < 0.02) return false;
    return true;
  };
  // the part of a box that is left after every clipping ancestor
  const clip = (el, b) => {
    let { l, t, r, b: d } = b;
    for (let n = el.parentElement; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
      if (style(n).overflowX === "visible") continue;
      const c = n.getBoundingClientRect(); l = Math.max(l, c.left); t = Math.max(t, c.top); r = Math.min(r, c.right); d = Math.min(d, c.bottom);
    }
    return r - l > 0.5 && d - t > 0.5 ? { l, t, r, b: d } : null;
  };
  const ctx = document.createElement("canvas").getContext("2d"), metrics = new Map();
  const ink = (word, el, r) => {
    const s = style(el), font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`, txt = s.textTransform === "uppercase" ? word.toUpperCase() : word, key = font + txt;
    if (!metrics.has(key)) { ctx.font = font; const m = ctx.measureText(txt); metrics.set(key, [m.fontBoundingBoxAscent, m.fontBoundingBoxDescent, m.actualBoundingBoxAscent, m.actualBoundingBoxDescent]); }
    const [fa, fd, a, d] = metrics.get(key), k = r.height / (fa + fd), base = r.top + fa * k;
    return { l: r.left, r: r.right, t: base - a * k, b: base + d * k };
  };

  const all = [...document.body.querySelectorAll("*")].filter(shown), items = [];

  /* every text node, gathered under the nearest element that is not inline */
  const blocks = new Map(), walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode()); ) {
    if (!n.data.trim() || !shown(n.parentElement)) continue;
    let host = n.parentElement;
    while (style(host).display === "inline") host = host.parentElement;
    if (!blocks.has(host)) blocks.set(host, []);
    for (const m of n.data.matchAll(/\S+/g)) {
      const g = document.createRange(); g.setStart(n, m.index); g.setEnd(n, m.index + m[0].length);
      const rects = g.getClientRects(); if (!rects.length) continue;
      const r = g.getBoundingClientRect(); if (!r.width) continue;
      const glued = m.index === 0 && /\S$/.test(n.previousSibling?.textContent || " ");
      blocks.get(host).push({ t: m[0], top: r.top, bottom: r.bottom, l: r.left, r: r.right, ink: ink(m[0], n.parentElement, r), glued });
      types.add(type(n.parentElement)); types.add(type(host));
    }
  }
  for (const [el, words] of blocks) {
    if (!words.length) continue;
    const lines = [];
    // two words share a line when their centres are within half a word's height
    for (const w of words) {
      const cy = (w.top + w.bottom) / 2, L = lines.find((x) => Math.abs(cy - (x.top + x.bottom) / 2) < Math.max(w.bottom - w.top, x.bottom - x.top) * 0.5);
      if (L) { if (!w.glued) L.n++; L.words.push(w.t); L.l = Math.min(L.l, w.l); L.r = Math.max(L.r, w.r); for (const [k, f] of [["l", Math.min], ["t", Math.min], ["r", Math.max], ["b", Math.max]]) L.ink[k] = f(L.ink[k], w.ink[k]); }
      else lines.push({ n: 1, words: [w.t], l: w.l, r: w.r, top: w.top, bottom: w.bottom, ink: { ...w.ink } });
    }
    lines.sort((a, b) => a.top - b.top);
    for (const L of lines) { const box = clip(el, L.ink); if (box) items.push({ el, box, text: L.words.join(" ") }); }
    const box = el.getBoundingClientRect(), past = Math.max(...lines.map((L) => Math.max(L.r - box.right, box.left - L.l)));
    if (past > 1.5) out.push(`spill    ${name(el)} runs ${Math.round(past)}px out of its box`);
    if (lines.length < 2) continue;
    if (el.closest(ONE_LINE)) { out.push(`no-wrap  ${name(el)} takes ${lines.length} lines`); continue; }
    const last = lines.at(-1), longest = Math.max(...lines.map((x) => x.r - x.l));
    if (last.n === 1) out.push(`orphan   ${name(el)}  last line: “${last.words.join(" ")}”`);
    else if ((last.r - last.l) / longest < 0.4) out.push(`runt     ${name(el)}  last line: “${last.words.join(" ")}”`);
  }

  /* every box that paints something: pictures, controls, fills, borders, shadows */
  const clear = (c) => c === "transparent" || /,\s*0\)$|\/\s*0\)$/.test(c);
  for (const el of all) {
    const s = style(el);
    const paints = el.matches("img, svg, canvas, video, input, button, a.btn") || !clear(s.backgroundColor) || s.backgroundImage !== "none" || s.boxShadow !== "none" ||
      ["Top", "Right", "Bottom", "Left"].some((k) => parseFloat(s[`border${k}Width`]) && s[`border${k}Style`] !== "none" && !clear(s[`border${k}Color`]));
    if (!paints) continue;
    const r = el.getBoundingClientRect(), box = clip(el, { l: r.left, t: r.top, r: r.right, b: r.bottom });
    if (box) { items.push({ el, box }); types.add(type(el)); }
  }

  /* no two of them collide */
  const may = (a, b) => MAY_OVERLAP.some(([x, y]) => (a.closest(x) && b.closest(y)) || (a.closest(y) && b.closest(x)));
  const told = new Set();
  items.sort((a, b) => a.box.t - b.box.t);
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length && items[j].box.t < items[i].box.b - 1; j++) {
    const A = items[i], B = items[j];
    // a box may hold its own contents, and lines of one block belong together
    if (A.el === B.el && !(A.text && B.text)) continue;
    if (A.el !== B.el && (A.el.contains(B.el) || B.el.contains(A.el)) && !(A.text && B.text)) continue;
    const x = Math.min(A.box.r, B.box.r) - Math.max(A.box.l, B.box.l), y = Math.min(A.box.b, B.box.b) - Math.max(A.box.t, B.box.t);
    if (x <= 1 || y <= 1 || may(A.el, B.el)) continue;
    const msg = `overlap  ${name(A.el)}  and  ${name(B.el)}  share ${Math.round(x)}×${Math.round(y)}px`;
    if (!told.has(msg)) { told.add(msg); out.push(msg); }
  }

  for (const row of document.querySelectorAll(ONE_ROW)) {
    const kids = [...row.children].filter((k) => shown(k) && k.getBoundingClientRect().width).map((k) => [k, k.getBoundingClientRect()]);
    const s = style(row), box = row.getBoundingClientRect(), end = box.right - parseFloat(s.paddingRight) - parseFloat(s.borderRightWidth);
    const past = Math.max(0, ...kids.map((k) => k[1].right - end));
    if (past > 1) out.push(`row      ${type(row)} is ${Math.round(past)}px too wide for its place`);
    for (let i = 1; i < kids.length; i++) if (kids[i][1].top >= kids[i - 1][1].bottom - 1 || kids[i][1].left < kids[i - 1][1].right - 1) { out.push(`row      ${name(kids[i][0])} has dropped out of its row in ${type(row)}`); break; }
  }

  const over = document.documentElement.scrollWidth - innerWidth;
  if (over > 0) out.push(`sideways page is ${over}px wider than the viewport`);
  // the root clips sideways overflow, so what is cut off has to be looked for
  // here every element counts, painted or not
  for (const el of all) {
    const q = el.getBoundingClientRect(); if (!q.width || !q.height) continue;
    const box = clip(el, { l: q.left, t: q.top, r: q.right, b: q.bottom });
    if (box && (box.r > innerWidth + 1 || box.l < -1)) { out.push(`sideways ${name(el)} ends ${Math.round(Math.max(box.r - innerWidth, -box.l))}px past the viewport`); break; }
  }
  for (const { el, box, text } of items) if (text && (box.r > innerWidth + 1 || box.l < -1)) { out.push(`sideways ${name(el)} text ends past the viewport`); break; }
  return { out, types: [...types], items: items.length };
}

const site = await serve(), browser = await launch();
let failures = 0, checked = 0, measured = 0;
const types = new Set();
await pool(P.flatMap((p) => W.map((w) => [p, w])), async ([p, w]) => {
  const page = await browser.newPage(), errs = [];
  page.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  page.on("pageerror", (e) => errs.push(e.message));
  page.on("requestfailed", (r) => errs.push(`request failed ${r.url()}`));
  page.on("response", (r) => r.status() >= 400 && errs.push(`${r.status()} ${r.url()}`));
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await page.setViewport({ width: w, height: 900, isMobile: w < 700, hasTouch: w < 700 });
  await page.goto(site.url + p, { waitUntil: "networkidle0" });
  await page.evaluate(() => document.fonts.ready);
  const found = new Set();
  for (const [state, act, arg] of [["", null], ...(STATES[p] || [])]) {
    if (act) await page.evaluate(act, arg);
    // wait until fades have finished, so nothing is measured half way
    await page.evaluate(async () => {
      const pause = (ms) => new Promise((r) => setTimeout(r, ms));
      await pause(60);
      const ends = document.getAnimations().filter((x) => Number.isFinite(x.effect?.getComputedTiming().endTime)).map((x) => x.finished.catch(() => {}));
      await Promise.race([Promise.all(ends), pause(2000)]);
    });
    const r = await page.evaluate(probe, EXCLUDED, MAY_OVERLAP, ONE_LINE, ONE_ROW);
    for (const f of r.out) if (![...found].some((x) => x.startsWith(f))) found.add(f + (state ? `  (${state})` : ""));
    r.types.forEach((t) => types.add(t)); measured += r.items; checked++;
  }
  for (const e of errs) found.add(`console  ${e}`);
  failures += found.size;
  for (const f of found) console.log(`FAIL  ${p} @${w}  ${f}`);
  await page.close();
});
await browser.close(); site.close();
if (argv.includes("--list")) console.log(`\n${types.size} element types measured:\n${[...types].sort().join("  ")}`);
console.log(failures ? `\n${failures} fault(s) across ${checked} renders` : `\nno orphans, runts, wraps, broken rows, spills, overlaps, sideways scroll or console errors: ${measured} lines and boxes in ${checked} renders (${P.length} pages × ${W.length} widths, plus their states)`);
process.exit(failures ? 1 : 0);
