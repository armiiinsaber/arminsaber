#!/usr/bin/env node
// Draws the 1200 × 630 link preview image for the home page and every
// project page into assets/og/, in the site's own type and colours.
//   node tools/build-og.mjs
import { mkdirSync } from "node:fs";
import path from "node:path";
import { serve, launch, root } from "./lib.mjs";
import { projects, home } from "./content.mjs";

const site = await serve(), browser = await launch(), page = await browser.newPage();
await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
mkdirSync(path.join(root, "assets/og"), { recursive: true });
const cards = [{ slug: "home", t: 0.5, name: "Armin Saber", line: home.line, eyebrow: "Portfolio" }, ...projects.map((p) => ({ slug: p.slug, t: p.t, name: p.name, line: p.line, eyebrow: `Armin Saber · ${p.eyebrow}` })), { slug: "print", t: 0.5, name: "Armin Saber", line: home.line, eyebrow: "Portfolio" }];
for (const c of cards) {
  await page.goto(site.url + "/", { waitUntil: "networkidle0" });
  await page.evaluate((c) => {
    document.body.style.setProperty("--t", c.t);
    document.body.innerHTML = `<div style="--t:${c.t};width:1200px;height:630px;padding:64px 72px;display:flex;flex-direction:column;justify-content:space-between;background:var(--paper)">
      <p class="eyebrow" style="font-size:20px">${c.eyebrow}</p>
      <div><h1 class="display" style="font-size:${c.name.length > 16 ? 96 : 150}px;margin-left:-0.03em">${c.name}</h1><p class="lede" style="font-size:34px;margin-top:26px;max-width:24em">${c.line}</p></div>
      <div class="p-pos" style="max-width:none;font-size:30px;margin:0;gap:24px"><span class="l">Logic</span><i style="height:3px"></i><span class="r">Feeling</span></div></div>`;
  }, c);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(root, `assets/og/${c.slug}.png`), clip: { x: 0, y: 0, width: 1200, height: 630 } });
  console.log(`assets/og/${c.slug}.png`);
}
await browser.close(); site.close();
