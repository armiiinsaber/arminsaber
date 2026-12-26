#!/usr/bin/env node
// Scroll profile on the real GPU. Opens a headed Chrome window (headless
// Chrome renders in software and never showed the stutter earlier versions
// of this site had), emulates a 390 wide touch phone, and scrolls every
// page top to bottom with a synthesized touch gesture while a
// requestAnimationFrame logger records each frame.
//
// A frame is counted as dropped when it took more than 1.5 display
// intervals. It also swipes sideways and fails if the page moved.
//
//   node tools/check-frames.mjs            real speed
//   node tools/check-frames.mjs --cpu 4    with the CPU slowed four times
import { pages, serve, loadPuppeteer } from "./lib.mjs";

const cpu = +(process.argv[process.argv.indexOf("--cpu") + 1] || 1) || 1;
const site = await serve();
const browser = await loadPuppeteer().launch({
  executablePath: process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: false, args: ["--window-size=430,940", "--no-first-run", "--no-default-browser-check"], defaultViewport: null,
});
let bad = 0;
console.log(`page                         frames  dropped  worst ms  avg ms  sideways   (cpu ×${cpu})`);
for (const p of await pages()) {
  const page = await browser.newPage();
  const cdp = await page.createCDPSession();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  if (cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
  await page.goto(site.url + p, { waitUntil: "networkidle0" });
  await page.bringToFront();
  await new Promise((r) => setTimeout(r, 800));
  const height = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  await page.evaluate(() => {
    window.__f = []; let last = performance.now();
    const tick = (now) => { window.__f.push(now - last); last = now; window.__raf = requestAnimationFrame(tick); };
    window.__raf = requestAnimationFrame(tick);
  });
  for (let done = 0; done < height; done += 700) {
    await cdp.send("Input.synthesizeScrollGesture", { x: 195, y: 600, yDistance: -Math.min(700, height - done), speed: 1400, gestureSourceType: "touch" });
  }
  const frames = await page.evaluate(() => { cancelAnimationFrame(window.__raf); return window.__f.slice(2); });
  // a real sideways swipe, on the first screen and again mid page
  let moved = 0;
  for (const y of [0, Math.round(height / 2)]) {
    await page.evaluate((y) => scrollTo(0, y), y);
    await cdp.send("Input.synthesizeScrollGesture", { x: 300, y: 500, xDistance: -220, speed: 900, gestureSourceType: "touch" });
    moved = Math.max(moved, await page.evaluate(() => Math.abs(scrollX) + Math.abs(visualViewport.pageLeft)));
  }
  const sorted = [...frames].sort((a, b) => a - b), interval = sorted[Math.floor(sorted.length / 2)];
  const dropped = frames.filter((f) => f > interval * 1.5).length, worst = Math.max(...frames), avg = frames.reduce((a, b) => a + b, 0) / frames.length;
  if (moved > 0) bad++;
  console.log(`${p.padEnd(28)} ${String(frames.length).padStart(6)}  ${String(dropped).padStart(7)}  ${worst.toFixed(1).padStart(8)}  ${avg.toFixed(1).padStart(6)}  ${moved ? "MOVED " + moved : "held"}   (display interval ${interval.toFixed(1)} ms)`);
  await page.close();
}
await browser.close(); site.close();
process.exit(bad ? 1 : 0);
