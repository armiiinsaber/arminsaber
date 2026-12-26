#!/usr/bin/env node
// Typographic auditor. Renders every page in headless Chrome at every
// layout width and fails on line-breaking faults in visible copy.
//
// The rules, at every width, on every page:
//
//   1. orphan      The last line of a text block is never a single word.
//   2. runt        The last line is never shorter than 40% of the longest
//                  line in its block. A two word runt is the same fault.
//   3. no-wrap     A button holds one line.
//   4. sideways    The page is never wider than the viewport.
//   5. collide     A large numeral never runs out of its own column.
//   6. console     The page logs no errors and no request fails.
//
// Anything inside an aria-hidden element is not copy and is not audited.
// This is a standing constraint, not a one-off pass: if a change cannot
// satisfy it, the change is wrong, not the rule.
//
//   node tools/check-orphans.mjs
//     --width <n>   check one width (repeatable)
//     --page <p>    check one page, e.g. /echoes/ (repeatable)
import { pages, serve, launch, pool, WIDTHS } from "./lib.mjs";

const argv = process.argv.slice(2);
const multi = (name) => argv.reduce((a, x, i) => (x === name ? [...a, argv[i + 1]] : a), []);
const widths = multi("--width").map(Number);
const only = multi("--page");
const W = widths.length ? widths : WIDTHS;
const P = only.length ? only : await pages();

const site = await serve();
const browser = await launch();
let failures = 0, checked = 0;

await pool(P.flatMap((p) => W.map((w) => [p, w])), async ([p, w]) => {
    const page = await browser.newPage();
    const errs = [];
    page.on("console", (m) => m.type() === "error" && errs.push(m.text()));
    page.on("pageerror", (e) => errs.push(e.message));
    page.on("requestfailed", (r) => errs.push(`request failed ${r.url()}`));
    page.on("response", (r) => r.status() >= 400 && errs.push(`${r.status()} ${r.url()}`));
    await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
    await page.setViewport({ width: w, height: 900, isMobile: w < 700, hasTouch: w < 700 });
    await page.goto(site.url + p, { waitUntil: "networkidle0" });
    await page.evaluate(() => document.fonts.ready);
    const found = await page.evaluate(() => {
      const out = [];
      const BLOCK = "h1,h2,h3,h4,p,li,dd,dt,figcaption,label,.tri-box,.btn,.seg button";
      const vis = (el) => { const s = getComputedStyle(el), r = el.getBoundingClientRect(); return s.visibility !== "hidden" && s.display !== "none" && r.width > 0 && r.height > 0; };
      for (const el of document.querySelectorAll(BLOCK)) {
        if (el.closest("[aria-hidden='true']") || !vis(el)) continue;
        // only leaves: a block that holds other audited blocks is measured through them
        if (el.querySelector(BLOCK.replace(/,\.btn|,\.seg button/g, ""))) continue;
        // words and where they sit
        const words = [];
        const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let n; (n = walk.nextNode()); ) {
          if (n.parentElement.closest("[aria-hidden='true'], svg, canvas, input, .num")) continue;
          for (const m of n.textContent.matchAll(/\S+/g)) {
            const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
            const b = r.getBoundingClientRect(); if (b.width) words.push({ t: m[0], top: b.top, bottom: b.bottom, l: b.left, r: b.right });
          }
        }
        if (words.length < 2) continue;
        const lines = [];
        // two words share a line when their vertical centres are within half a word's height
        for (const wd of words) { const cy = (wd.top + wd.bottom) / 2, L = lines.find((x) => Math.abs(cy - (x.top + x.bottom) / 2) < (wd.bottom - wd.top) * 0.5); if (L) { L.words.push(wd.t); L.l = Math.min(L.l, wd.l); L.r = Math.max(L.r, wd.r); } else lines.push({ words: [wd.t], l: wd.l, r: wd.r, top: wd.top, bottom: wd.bottom }); }
        lines.sort((a, b) => a.top - b.top);
        const label = `${el.tagName.toLowerCase()}${el.className && typeof el.className === "string" ? "." + el.className.split(" ")[0] : ""} “${el.textContent.trim().replace(/\s+/g, " ").slice(0, 46)}”`;
        if (el.matches(".btn, .seg button")) { if (lines.length > 1) out.push(`no-wrap  ${label}`); continue; }
        if (lines.length < 2) continue;
        const last = lines[lines.length - 1], longest = Math.max(...lines.map((x) => x.r - x.l));
        if (last.words.length === 1) out.push(`orphan   ${label}  last line: “${last.words[0]}”`);
        else if ((last.r - last.l) / longest < 0.4) out.push(`runt     ${label}  last line: “${last.words.join(" ")}”`);
      }
      for (const el of document.querySelectorAll(".num")) {
        if (!vis(el)) continue;
        const g = document.createRange(); g.selectNodeContents(el);
        const past = g.getBoundingClientRect().right - el.parentElement.getBoundingClientRect().right;
        if (past > 1) out.push(`collide  “${el.textContent.trim()}” runs ${Math.round(past)}px out of its column`);
      }
      const over = document.documentElement.scrollWidth - innerWidth;
      if (over > 0) out.push(`sideways page is ${over}px wider than the viewport`);
      // the root clips sideways overflow, so scrollWidth alone cannot see content
      // that is cut off. Anything that ends past the viewport is a fault unless a
      // stage of its own is clipping it on purpose.
      for (const el of document.querySelectorAll("main *")) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.right <= innerWidth + 1 || el.closest(".stage, [aria-hidden='true']")) continue;
        out.push(`sideways ${el.tagName.toLowerCase()}.${typeof el.className === "string" ? el.className.split(" ")[0] : ""} ends ${Math.round(r.right - innerWidth)}px past the viewport`); break;
      }
      return out;
    });
    for (const e of errs) found.push(`console  ${e}`);
    checked++;
    if (found.length) { failures += found.length; for (const f of found) console.log(`FAIL  ${p} @${w}  ${f}`); }
    await page.close();
});
await browser.close(); site.close();
console.log(failures ? `\n${failures} fault(s) across ${checked} renders` : `\nno orphans and no runts, no wrapped buttons, no colliding numerals, no sideways scroll, no console errors: ${checked} renders (${P.length} pages × ${W.length} widths)`);
process.exit(failures ? 1 : 0);
