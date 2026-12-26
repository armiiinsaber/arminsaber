#!/usr/bin/env node
// Visual consistency auditor. A repeated role must look the same wherever
// it appears, on every page. Fails when one drifts.
//
//   1. roles       Every element in a role shares family, size, weight,
//                  tracking, line height and colour at a given width.
//   2. cross-role  Roles that are meant to match each other do.
//   3. alignment   Top level blocks start on the same left edge.
//   4. literals    No raw colour outside the token block in site.css, and
//                  none in the scripts.
//   5. contrast    Body copy and labels meet 4.5:1 on their ground.
//
// Deliberate exceptions live in EXCEPT with a reason, so the list itself
// can be read and argued with.
//
//   node tools/check-consistency.mjs
//     --width <n>   check one width (repeatable)
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { pages, serve, launch, pool, root, WIDTHS as ALL } from "./lib.mjs";

const ROLES = {
  "project title": ".p-head h1:not(.p-title-long)",
  "section heading": ".sec > h2",
  "piece heading": ".piece > h3",
  "decision title": ".decisions h3",
  "eyebrow": ".eyebrow",
  "lede": ".p-head .lede",
  "body": ".sec-body > p:not(.big):not(.small)",
  "lead paragraph": ".sec-body > p.big",
  "caption": "figcaption, .cap",
  "button": ".btn",
  "trade label": ".trade b",
  "stat number": ".stat .num",
};
const PROPS = ["fontFamily", "fontSize", "fontWeight", "letterSpacing", "lineHeight", "color", "textTransform"];
// roles that must agree with each other on the listed properties
const CROSS = [
  ["labels", ["eyebrow", "trade label"], ["fontFamily", "fontWeight", "textTransform"]],
  ["serif headings", ["section heading", "piece heading"], ["fontFamily", "fontWeight", "letterSpacing"]],
];
const EXCEPT = [
  // [role, property, selector, reason]
  ["eyebrow", "color", ".fit-score .eyebrow, .noted-stage .eyebrow, .p-next .eyebrow span, .contact .eyebrow", "sits on a dark or lime ground, or carries a pole colour"],
  ["button", "color", ".btn-primary, .on-night .btn, [aria-disabled='true'], .skip", "primary, night and placeholder variants are the same shape in another ink"],
  ["button", "fontSize", ".top .btn", "header buttons are one size down"],
  ["button", "lineHeight", ".top .btn", "follows from the size above"],
  ["trade label", "color", "*", "takes its page's accent, which is the page's place on the axis"],
  ["stat number", "color", "*", "takes its page's accent"],
  ["caption", "color", ".noted-stage .cap", "on lime"],
];
const asked = process.argv.slice(2).flatMap((x, i, a) => (x === "--width" ? [+a[i + 1]] : []));
const WIDTHS = asked.length ? asked : ALL;
let failures = 0;
const fail = (s) => { failures++; console.log(`FAIL  ${s}`); };

/* ---- 4. literals ---- */
const css = readFileSync(path.join(root, "assets/site.css"), "utf8");
const lines = css.split("\n");
let inRoot = false, inPrint = false;
lines.forEach((line, i) => {
  if (/^:root\s*\{/.test(line)) inRoot = true;
  if (/^@media print/.test(line)) inPrint = true;
  if (!inRoot && !inPrint) for (const m of line.replace(/\/\*.*?\*\//g, "").matchAll(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/g)) fail(`site.css:${i + 1}  raw literal ${m[0]}`);
  if (inRoot && /^\}/.test(line)) inRoot = false;
  if (inPrint && /^\}/.test(line)) inPrint = false;
});
for (const f of readdirSync(path.join(root, "assets/js"))) {
  readFileSync(path.join(root, "assets/js", f), "utf8").split("\n").forEach((line, i) => {
    for (const m of line.replace(/\/\/.*$/, "").matchAll(/["'`]#[0-9a-fA-F]{3,8}["'`]|rgba?\(\s*\d/g)) fail(`assets/js/${f}:${i + 1}  raw literal ${m[0]}`);
  });
}

/* ---- rendered checks ---- */
const site = await serve();
const browser = await launch();
const P = await pages();
for (const w of WIDTHS) {
  const seen = {}; // role -> prop -> Map(value -> where)
  await pool(P, async (p) => {
    const page = await browser.newPage();
    await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
    await page.setViewport({ width: w, height: 900, isMobile: w < 700, hasTouch: w < 700 });
    await page.goto(site.url + p, { waitUntil: "networkidle0" });
    await page.evaluate(() => document.fonts.ready);
    const data = await page.evaluate((ROLES, PROPS, EXCEPT) => {
      const out = { roles: {}, edges: [], contrast: [] };
      const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden"; };
      for (const [role, sel] of Object.entries(ROLES)) {
        out.roles[role] = [...document.querySelectorAll(sel)].filter(vis).map((el) => {
          const s = getComputedStyle(el), o = { text: el.textContent.trim().replace(/\s+/g, " ").slice(0, 32) };
          for (const k of PROPS) o[k] = EXCEPT.some((e) => e[0] === role && e[1] === k && el.matches(e[2])) ? null : k === "letterSpacing" && s[k] !== "normal" ? (parseFloat(s[k]) / parseFloat(s.fontSize)).toFixed(3) + "em" : s[k];
          return o;
        });
      }
      // 3. alignment: the first text of each top level block against the page gutter
      const wrap = document.querySelector("main .wrap");
      const left = wrap.getBoundingClientRect().left + parseFloat(getComputedStyle(wrap).paddingLeft);
      for (const el of document.querySelectorAll(".p-head > .eyebrow, .p-head > .lede, .sec > h2, .piece > h3, .sig-head > p, .band-head > h2, .fig > figcaption")) {
        if (!vis(el)) continue;
        const d = el.getBoundingClientRect().left - left;
        if (Math.abs(d) > 1) out.edges.push(`${el.tagName.toLowerCase()} “${el.textContent.trim().slice(0, 30)}” is ${d.toFixed(1)}px off the left edge`);
      }
      // 5. contrast of copy against the nearest painted ground
      const rgb = (c) => (c.match(/[\d.]+/g) || []).map(Number);
      const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
      const ground = (el) => { for (let n = el; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.length >= 3 && (c[3] === undefined || c[3] > 0.9)) return c; } return [255, 255, 255]; };
      for (const el of document.querySelectorAll("p, li, dd, dt, figcaption, h1, h2, h3, h4, .btn, label, .tri-box")) {
        if (!vis(el) || el.closest("[aria-hidden='true'], [aria-disabled='true']") || !el.textContent.trim() || el.children.length && !el.matches(".btn")) continue;
        const s = getComputedStyle(el), c = rgb(s.color), g = el.matches(".btn") && rgb(s.backgroundColor)[3] !== 0 ? rgb(s.backgroundColor) : ground(el);
        const a = lum(c), b = lum(g), ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        const large = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && +s.fontWeight >= 700);
        if (ratio < (large ? 3 : 4.5)) out.contrast.push(`${ratio.toFixed(2)}:1  ${el.tagName.toLowerCase()}.${el.className} “${el.textContent.trim().slice(0, 30)}”`);
      }
      return out;
    }, ROLES, PROPS, EXCEPT);
    for (const [role, items] of Object.entries(data.roles)) for (const it of items) for (const k of PROPS) {
      if (it[k] === null) continue;
      ((seen[role] ||= {})[k] ||= new Map()).set(it[k], `${p} “${it.text}”`) ;
    }
    for (const e of data.edges) fail(`alignment  ${p} @${w}  ${e}`);
    for (const e of [...new Set(data.contrast)]) fail(`contrast  ${p} @${w}  ${e}`);
    await page.close();
  });
  for (const [role, props] of Object.entries(seen)) for (const [k, vals] of Object.entries(props)) {
    if (vals.size > 1) fail(`${role} · ${k} @${w}  ${[...vals].map(([v, where]) => `${v} at ${where}`).join("  vs  ")}`);
  }
  for (const [name, roles, props] of CROSS) for (const k of props) {
    const vals = new Set(roles.flatMap((r) => [...(seen[r]?.[k]?.keys() || [])]));
    if (vals.size > 1) fail(`cross-role  ${name} · ${k} @${w}  ${[...vals].join("  vs  ")}`);
  }
}
await browser.close(); site.close();
console.log(failures ? `\n${failures} inconsistenc${failures === 1 ? "y" : "ies"}` : `\nroles consistent, alignment ok, no raw colour literals, contrast ok: ${P.length} pages × ${WIDTHS.length} widths`);
process.exit(failures ? 1 : 0);
