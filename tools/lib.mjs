// Shared by the auditors: the page list, a static server and a browser.
import { createServer } from "node:http";
import { readFile, readdir, stat } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import path from "node:path";

export const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const require = createRequire(import.meta.url);

// every folder with an index.html is a page; print/ is the PDF source and is audited apart
export async function pages({ withPrint = false } = {}) {
  const out = ["/"];
  for (const d of await readdir(root)) {
    if (d.startsWith(".") || ["assets", "tools", "reference", "node_modules"].includes(d)) continue;
    if ((await stat(path.join(root, d))).isDirectory() && existsSync(path.join(root, d, "index.html"))) {
      if (d === "print" && !withPrint) continue;
      out.push(`/${d}/`);
    }
  }
  return out;
}

const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2", ".json": "application/json", ".pdf": "application/pdf", ".stl": "model/stl" };
export function serve() {
  return new Promise((resolve) => {
    const server = createServer(async (req, res) => {
      let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
      if (p.endsWith("/")) p += "index.html";
      try {
        const body = await readFile(path.join(root, p));
        res.writeHead(200, { "content-type": TYPES[path.extname(p)] || "application/octet-stream" });
        res.end(body);
      } catch { res.writeHead(404); res.end("not found"); }
    }).listen(0, () => resolve({ url: `http://localhost:${server.address().port}`, close: () => server.close() }));
  });
}

// puppeteer-core is not a dependency of this repo (there is no package.json);
// it is picked up from PUPPETEER_PATH or from wherever npm already put it.
export function loadPuppeteer() {
  const home = process.env.HOME || "";
  const candidates = [process.env.PUPPETEER_PATH, "puppeteer-core", "puppeteer", `${home}/melomaniac/taste-shape/node_modules/puppeteer-core`].filter(Boolean);
  for (const id of candidates) { try { return require(id); } catch {} }
  console.error("puppeteer-core not found. Set PUPPETEER_PATH to a copy of it.");
  process.exit(2);
}
export async function launch(extra = {}) {
  return loadPuppeteer().launch({
    executablePath: process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    headless: "shell", args: ["--enable-unsafe-swiftshader"], ...extra,
  });
}
// common screens, plus both sides of the breakpoints where faults have hidden before
export const WIDTHS = [1440, 1366, 1024, 980, 900, 861, 760, 640, 560, 521, 430, 390, 375, 360, 320];

// Runs jobs a few at a time, so an auditor finishes sooner without crowding the machine.
export async function pool(jobs, fn, size = 4) {
  const queue = [...jobs];
  await Promise.all(Array.from({ length: Math.min(size, queue.length) }, async () => { while (queue.length) await fn(queue.shift()); }));
}
