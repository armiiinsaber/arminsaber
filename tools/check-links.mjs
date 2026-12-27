#!/usr/bin/env node
// Checks every link on every page. Outbound links are requested and
// their status reported; internal links and assets must be
// committed to git under exactly the name used, capitals included.
// Run before every push:  node tools/check-links.mjs
//
// LinkedIn answers automated requests with 999 whatever the page, so
// that status is reported and not counted. /resume.pdf is only linked
// once the file exists, so it never shows up here as missing.
import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { pages, root } from "./lib.mjs";

const outbound = new Map(), internal = new Map();
for (const p of await pages({ withPrint: true })) {
  const html = await readFile(path.join(root, p, "index.html"), "utf8");
  for (const m of html.matchAll(/(?:href|src|data-src)="([^"]+)"/g)) {
    const u = m[1];
    if (/^https?:\/\//.test(u)) { if (!u.startsWith("https://arminsaber.com")) outbound.set(u, p); }
    else if (u.startsWith("/")) internal.set(u.split("#")[0], p);
  }
  for (const m of html.matchAll(/(?:data-)?srcset="([^"]+)"/g)) for (const part of m[1].split(",")) internal.set(part.trim().split(" ")[0], p);
}
// paths written in the stylesheet and scripts, and this site's own full addresses in the page head
const tracked = execFileSync("git", ["-C", root, "ls-files", "-z"]).toString().split("\0").filter(Boolean);
for (const f of tracked.filter((f) => /^assets\/.*\.(css|js)$/.test(f))) {
  const text = await readFile(path.join(root, f), "utf8");
  for (const m of text.matchAll(/["'(](\/(?:assets\/|[a-z-]+\/)[^"'()\s]*\.\w+)["')]/gi)) internal.set(m[1], f);
}
for (const p of await pages({ withPrint: true })) {
  const html = await readFile(path.join(root, p, "index.html"), "utf8");
  for (const m of html.matchAll(/"https:\/\/arminsaber\.com(\/[^"]*)"/g)) internal.set(m[1].split("#")[0], p);
}
let failures = 0;
// Compared with the names git holds, letter for letter. This Mac treats Logo.png
// and logo.png as one file and GitHub Pages does not, so asking the disk proves nothing.
const names = new Set(tracked), lower = new Map(tracked.map((f) => [f.toLowerCase(), f]));
for (const [u, from] of internal) {
  if (!u) continue;
  const f = decodeURIComponent(u.slice(1).split("?")[0]) + (u.endsWith("/") ? "index.html" : "");
  if (names.has(f)) continue;
  failures++;
  console.log(lower.has(f.toLowerCase()) ? `FAIL  case     ${u}  is committed as /${lower.get(f.toLowerCase())}  (used in ${from})` : `FAIL  missing  ${u}  is not committed  (used in ${from})`);
}
console.log(`${internal.size} internal links and assets ${failures ? "checked" : "all committed, names matching letter for letter"}`);
for (const [url, from] of outbound) {
  try {
    // GET, not HEAD: some hosts reject HEAD
    const res = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(20000), headers: { "user-agent": "Mozilla/5.0 (link check)" } });
    const noise = res.status === 999 && url.includes("linkedin.com");
    const mark = res.ok ? "ok  " : noise ? "skip" : (failures++, "FAIL");
    console.log(`${mark}  ${res.status}  ${url}${res.redirected ? `  -> ${res.url}` : ""}${noise ? "  (LinkedIn blocks automated requests)" : ""}`);
  } catch (e) {
    failures++;
    const cause = e.cause?.code || e.cause?.message || e.name;
    console.log(`FAIL  ---  ${url}  (${cause}, linked from ${from})`);
  }
}
console.log(failures ? `\n${failures} failing link(s)` : "\nall links healthy");
process.exit(failures ? 1 : 0);
