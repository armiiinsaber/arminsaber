#!/usr/bin/env node
// Resizes and compresses the source renders into assets/img as WebP.
// There is no image library on this machine, so the work is done by
// Chrome itself: each source is decoded, scaled with the high quality
// resampler and encoded through a canvas.
//
// Sources live outside the repo (see SOURCES below). Run only when a
// source render changes:  PUPPETEER_PATH=... node tools/build-images.mjs
import { createServer } from "node:http";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import os from "node:os";
import { existsSync } from "node:fs";
import path from "node:path";
import { loadPuppeteer } from "./lib.mjs";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const require = createRequire(import.meta.url);
const home = os.homedir();
const R = path.join(home, "portfolio-renders");
const C = process.env.CROPS || "/private/tmp/claude-501/s/529037131100/scratchpad/crops";

// [source, output name, widths, quality]
const SOURCES = [
  [`${R}/echoes/01-map-city.png`, "echoes/map-city", [800, 1100, 1400], 0.7],
  [`${R}/echoes/02-map-neighbourhood.png`, "echoes/map-neighbourhood", [800, 1200, 1600], 0.8],
  [`${R}/echoes/03-landmark-cn-tower.png`, "echoes/landmark-cn-tower", [800, 1200, 1600], 0.8],
  [`${R}/echoes/04-landmark-old-city-hall.png`, "echoes/landmark-old-city-hall", [800, 1200, 1600], 0.8],
  [`${R}/echoes/05-capture-listening.png`, "echoes/capture-listening", [360, 540, 640], 0.82],
  [`${R}/echoes/06-echo-detail.png`, "echoes/echo-detail", [360, 540, 640], 0.74],
  [`${R}/echoes/07-ceremony-sealed.png`, "echoes/ceremony-sealed", [360, 540, 640], 0.82],
  [`${R}/echoes/08-ceremony-place.png`, "echoes/ceremony-place", [360, 540, 640], 0.82],
  [`${R}/echoes/09-ceremony-payoff.png`, "echoes/ceremony-payoff", [360, 540, 640], 0.82],
  [`${R}/echoes/10-profile.png`, "echoes/profile", [360, 540, 640], 0.74],
  [`${R}/echoes/11-study-fog.png`, "echoes/study-fog", [360, 540, 640], 0.8],
  [`${R}/echoes/12-study-strata.png`, "echoes/study-strata", [360, 540, 640], 0.8],
  [`${R}/echoes/13-study-topography.png`, "echoes/study-topography", [360, 540, 640], 0.8],
  [`${R}/noted/01-landing.png`, "noted/landing", [360, 540, 640], 0.85],
  [`${R}/noted/02-playing.png`, "noted/playing", [360, 540, 640], 0.85],
  [`${R}/noted/03-paused-mic-open.png`, "noted/paused-mic-open", [360, 540, 640], 0.85],
  [`${R}/noted/04-notes-on-waveform.png`, "noted/notes-on-waveform", [360, 540, 640], 0.85],
  [`${R}/noted/05-queue.png`, "noted/queue", [360, 540, 640], 0.85],
  [`${R}/deka/01-chat-goals.png`, "deka/chat-goals", [360, 540, 640], 0.85],
  [`${R}/deka/02-confirm-card.png`, "deka/confirm-card", [360, 540, 640], 0.85],
  [`${R}/deka/03-ten-days.png`, "deka/ten-days", [360, 540, 640], 0.85],
  [`${R}/deka/04-goals.png`, "deka/goals", [360, 540, 640], 0.85],
  [`${R}/rentletter/01-listing-applicants.png`, "rentletter/listing-applicants", [800, 1200, 1600], 0.85],
  [`${R}/rentletter/02-applicant-detail.png`, "rentletter/applicant-detail", [800, 1200, 1600], 0.85],
  [`${R}/rentletter/04-report.png`, "rentletter/report", [800, 1400], 0.85],
  [`${C}/taste-hero.png`, "taste-shape/shape", [700, 1400], 0.85],
  [`${C}/taste-alphabet.png`, "taste-shape/alphabet", [800, 1200, 1600], 0.85],
  [`${C}/taste-genres-1.png`, "taste-shape/genres-1", [800, 1200, 1600], 0.85],
  [`${C}/taste-genres-2.png`, "taste-shape/genres-2", [800, 1200, 1600], 0.85],
  [`${C}/taste-timbre.png`, "taste-shape/timbre", [800, 1200, 1600], 0.85],
  [`${C}/taste-blend.png`, "taste-shape/blend", [800, 1200, 1600], 0.85],
  [`${C}/taste-year.png`, "taste-shape/year", [800, 1200, 1600], 0.85],
  [`${C}/melomania-cards.png`, "melomania/cards", [800, 1200, 1600], 0.85],
  [`${C}/untamed-1.png`, "studio/untamed-1", [360, 540, 640], 0.74],
  [`${C}/untamed-2.png`, "studio/untamed-2", [360, 540, 640], 0.74],
];

const puppeteer = loadPuppeteer();
const server = createServer(async (req, res) => {
  const u = new URL(req.url, "http://x");
  if (u.pathname === "/") { res.setHeader("content-type", "text/html"); return res.end("<!doctype html><title>img</title>"); }
  try { res.end(await readFile(u.searchParams.get("p"))); } catch { res.statusCode = 404; res.end(); }
}).listen(0);
const port = server.address().port;
const browser = await puppeteer.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: "shell",
});
const page = await browser.newPage();
await page.goto(`http://localhost:${port}/`);
const file = path.join(root, "assets/img/manifest.json");
const old = existsSync(file) ? JSON.parse(await readFile(file, "utf8")) : {};
const manifest = {};
for (const [src, name, widths, q] of SOURCES) {
  // a source that has gone keeps the images already built from it
  if (!existsSync(src)) { if (old[name]) manifest[name] = old[name]; console.log(`source missing, kept as is: ${name}`); continue; }
  for (const w of widths) {
    const out = await page.evaluate(async (src, w, q) => {
      const blob = await (await fetch("/f?p=" + encodeURIComponent(src))).blob();
      const full = await createImageBitmap(blob);
      const tw = Math.min(w, full.width);
      const th = Math.round((full.height * tw) / full.width);
      const bmp = await createImageBitmap(blob, { resizeWidth: tw, resizeHeight: th, resizeQuality: "high" });
      const c = new OffscreenCanvas(tw, th);
      c.getContext("2d").drawImage(bmp, 0, 0);
      const o = await c.convertToBlob({ type: "image/webp", quality: q });
      const b = new Uint8Array(await o.arrayBuffer());
      let s = ""; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768));
      return { b64: btoa(s), tw, th };
    }, src, w, q);
    const dest = path.join(root, "assets/img", `${name}-${out.tw}.webp`);
    await mkdir(path.dirname(dest), { recursive: true });
    const buf = Buffer.from(out.b64, "base64");
    await writeFile(dest, buf);
    (manifest[name] ||= []).push({ w: out.tw, h: out.th, bytes: buf.length });
    console.log(`${name}-${w}.webp  ${out.tw}x${out.th}  ${(buf.length / 1024).toFixed(0)} KB`);
  }
}
await writeFile(file, JSON.stringify(manifest, null, 1));
await browser.close();
server.close();
