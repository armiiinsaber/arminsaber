#!/usr/bin/env node
// Checks every link on every page. Outbound links are requested and
// their status reported; internal links and assets must exist on disk.
// Run before every push:  node tools/check-links.mjs
//
// LinkedIn answers automated requests with 999 whatever the page, so
// that status is reported and not counted. /resume.pdf is only linked
// once the file exists, so it never shows up here as missing.
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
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
let failures = 0;
for (const [u, from] of internal) {
  if (!u) continue;
  const f = path.join(root, u.endsWith("/") ? u + "index.html" : u);
  if (!existsSync(f)) { failures++; console.log(`FAIL  missing  ${u}  (linked from ${from})`); }
}
console.log(`${internal.size} internal links and assets ${failures ? "checked" : "all present"}`);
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
