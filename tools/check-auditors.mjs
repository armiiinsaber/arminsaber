#!/usr/bin/env node
// Auditor self-test. Plants a known fault, runs the auditor that should
// catch it, confirms the right check fired on a FAIL line, and reverts.
// A green run from the other two tools means nothing unless this passes.
//
// Two rules keep it honest: every expected pattern must match a FAIL
// line, never a summary line, and --control proves that no pattern
// matches a clean run.
//
//   node tools/check-auditors.mjs            all faults
//   node tools/check-auditors.mjs 2,5        only those
//   node tools/check-auditors.mjs --control  a clean run must match nothing
import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { root } from "./lib.mjs";

const CSS = path.join(root, "assets/site.css");
const PAGE = path.join(root, "deka/index.html");
const NARROW = ["--page", "/deka/", "--width", "390"];
const FAULTS = [
  { n: 1, what: "weight change on one decision title only", css: ".decisions li:first-child h3 { font-weight: 700; }", tool: "consistency", args: ["--width", "390"], want: /FAIL {2}decision title · fontWeight/ },
  { n: 2, what: "different family on one section heading", css: ".sec:nth-of-type(2) > h2 { font-family: Georgia, serif; }", tool: "consistency", args: ["--width", "390"], want: /FAIL {2}section heading · fontFamily/ },
  { n: 3, what: "hard coded colour in a rule", css: ".cap { color: #FF00AA; }", tool: "consistency", args: ["--width", "390"], want: /FAIL {2}site\.css:\d+ {2}raw literal #FF00AA/ },
  { n: 4, what: "a block pushed off the left edge", css: ".sec > h2 { margin-left: 9px; }", tool: "consistency", args: ["--width", "390"], want: /FAIL {2}alignment/ },
  { n: 5, what: "copy too faint to read", css: ".sec-body > p { color: var(--rule); }", tool: "consistency", args: ["--width", "390"], want: /FAIL {2}contrast/ },
  { n: 6, what: "one word final line in a paragraph", html: ["Deka is live at dekaapp.com.", "Deka is live at<br>dekaapp.com."], tool: "orphans", args: NARROW, want: /FAIL {2}\/deka\/ @390 {2}orphan/ },
  { n: 7, what: "a button that wraps", css: ".p-head .btn { white-space: normal; max-width: 70px; }", tool: "orphans", args: NARROW, want: /FAIL {2}\/deka\/ @390 {2}no-wrap/ },
  { n: 8, what: "an element wider than the phone", css: ".p-head .lede { width: 520px; max-width: none; }", tool: "orphans", args: NARROW, want: /FAIL {2}\/deka\/ @390 {2}sideways/ },
  { n: 9, what: "a missing script", html: ['<script src="/assets/js/deka.js" defer>', '<script src="/assets/js/gone.js" defer>'], tool: "orphans", args: NARROW, want: /FAIL {2}\/deka\/ @390 {2}console/ },
  { n: 10, what: "a numeral too wide for its column", css: ".result .num { font-size: 84px; }", tool: "orphans", args: ["--page", "/", "--width", "390"], want: /FAIL {2}\/ @390 {2}spill/ },
  { n: 11, what: "the name breaking in two in a 320 header", css: ".brand { white-space: normal; width: 60px; }", tool: "orphans", args: ["--page", "/deka/", "--width", "320"], want: /FAIL {2}\/deka\/ @320 {2}no-wrap {2}a\.brand/ },
  { n: 12, what: "header buttons stacking at 320", css: ".top nav { flex-wrap: wrap; width: 90px; }", tool: "orphans", args: ["--page", "/deka/", "--width", "320"], want: /FAIL {2}\/deka\/ @320 {2}row .*Contact/ },
  { n: 13, what: "a heading pulled over the text above it", css: ".p-head .p-title { margin-top: -30px; }", tool: "orphans", args: NARROW, want: /FAIL {2}\/deka\/ @390 {2}overlap .*(eyebrow.*h1|h1.*eyebrow)/ },
  { n: 14, what: "a button sitting on another button", css: ".top nav .btn + .btn { margin-left: -40px; }", tool: "orphans", args: NARROW, want: /FAIL {2}\/deka\/ @390 {2}overlap .*a\.btn.*a\.btn/ },
  // now and then the fault hits the reference copy too, and then it is the script error that gives it away
  { n: 15, what: "a script that starts before the stylesheet", file: ["assets/js/site.js", "ready() ? fn()", "true ? fn()"], tool: "live", args: ["--late", "--engine", "webkit", "--page", "/", "--width", "390"], want: /FAIL {2}webkit {2}\/ @390 {2}(stylesheet late: \d+ pixels|local copy: script error)/ },
  { n: 16, what: "a path with the wrong capital letter", html: ["/assets/js/deka.js", "/assets/js/Deka.js"], tool: "links", want: /FAIL {2}case .*Deka\.js/ },
];

const run = (tool, args = []) => { const r = spawnSync("node", [path.join(root, `tools/check-${tool}.mjs`), ...args], { encoding: "utf8" }); return (r.stdout || "") + (r.stderr || ""); };
const arg = process.argv[2];
if (arg === "--control") {
  const outs = { live: run("live", ["--late", "--engine", "webkit", "--page", "/", "--width", "390"]), links: run("links"), consistency: run("consistency", ["--width", "390"]), orphans: run("orphans", NARROW) + run("orphans", ["--page", "/deka/", "--width", "320"]) + run("orphans", ["--page", "/", "--width", "390"]) };
  let bad = 0;
  for (const f of FAULTS) { const hit = f.want.test(outs[f.tool]); if (hit) bad++; console.log(`${hit ? "MATCHED (bad)" : "clean        "}  ${f.n}  ${f.what}`); }
  process.exit(bad ? 1 : 0);
}
const pick = arg ? arg.split(",").map(Number) : null;
const css0 = readFileSync(CSS, "utf8"), html0 = readFileSync(PAGE, "utf8");
let missed = 0;
try {
  for (const f of FAULTS) {
    if (pick && !pick.includes(f.n)) continue;
    if (f.css) writeFileSync(CSS, css0.replace("/* ---------- print ---------- */", `${f.css}\n/* ---------- print ---------- */`));
    const kept = f.file && readFileSync(path.join(root, f.file[0]), "utf8");
    if (f.file) { if (!kept.includes(f.file[1])) throw new Error(`fault ${f.n} did not plant`); writeFileSync(path.join(root, f.file[0]), kept.replace(f.file[1], f.file[2])); }
    if (f.html) { if (!html0.includes(f.html[0])) throw new Error(`fault ${f.n} did not plant`); writeFileSync(PAGE, html0.replace(f.html[0], f.html[1])); }
    let out;
    try { out = run(f.tool, f.args); } finally { if (f.file) writeFileSync(path.join(root, f.file[0]), kept); }
    const ok = out.split("\n").some((l) => l.startsWith("FAIL") && f.want.test(l));
    if (!ok) missed++;
    console.log(`${ok ? "CAUGHT" : "MISSED"}  ${f.n}  ${f.what}`);
    writeFileSync(CSS, css0); writeFileSync(PAGE, html0);
  }
} finally { writeFileSync(CSS, css0); writeFileSync(PAGE, html0); }
console.log(missed ? `\n${missed} fault(s) not caught` : "\nevery planted fault was caught");
process.exit(missed ? 1 : 0);
