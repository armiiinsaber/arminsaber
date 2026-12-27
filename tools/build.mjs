#!/usr/bin/env node
// Builds the static site: index.html, one folder per project, and
// print/index.html with every project on one page for a fixed PDF.
// The output is committed; GitHub Pages serves it as is.
//
//   node tools/build.mjs
//
// Copy lives in tools/content.mjs. Two files switch things on by being
// present when this runs:
//   resume.pdf                                  the Résumé button
//   assets/models/taste-shape-armin-2026.stl    the live "my shape" view
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { site, projects, home } from "./content.mjs";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const manifest = JSON.parse(readFileSync(path.join(root, "assets/img/manifest.json"), "utf8"));
const has = (f) => existsSync(path.join(root, f));
const HAS_RESUME = has("resume.pdf");
const STL = "assets/models/taste-shape-armin-2026.stl";
const HAS_STL = has(STL);

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const arrow = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h11M9 3.5 13.5 8 9 12.500" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const back = arrow.replace("<svg", '<svg style="transform:scaleX(-1)"');
const out = `<svg class="ext" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.500 11.500 11.500 4.500M5.500 4.500h6v6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

let PRINTING = false;
export const h = {
  btn: (label, href, { primary = false, external = /^https?:/.test(href) } = {}) =>
    `<a class="btn${primary ? " btn-primary" : ""}" href="${esc(href)}"${external ? ' target="_blank" rel="noopener"' : ""}>${label}${external ? out : arrow}</a>`,
  // no file, no button: it comes back on the next build once resume.pdf exists
  resume: () => HAS_RESUME ? `<a class="btn" href="/resume.pdf" target="_blank" rel="noopener">Résumé${out}</a>` : "",
  // name is a key in assets/img/manifest.json; sizes is the CSS sizes value
  img: (name, alt, { sizes = "(max-width: 700px) 100vw, 1240px", eager = false } = {}) => {
    const v = manifest[name];
    if (!v) throw new Error(`no image ${name}`);
    const big = v[v.length - 1];
    const src = (x) => `/assets/img/${name}-${x.w}.webp`;
const set = v.map((x) => `${src(x)} ${x.w}w`).join(", "), size = `width="${big.w}" height="${big.h}" alt="${esc(alt)}" decoding="async"`;
    // Below the first screen, assets/js/site.js fills in the real source as the image nears the viewport.
    // The print page has no script, so there every image is written out in full.
    if (eager || PRINTING) return `<img src="${src(v[0])}" srcset="${set}" sizes="${sizes}" ${size}${eager && !PRINTING ? ' fetchpriority="high"' : ""}>`;
    return `<img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${big.w} ${big.h}'/%3E" data-src="${src(v[0])}" data-srcset="${set}" data-sizes="${sizes}" ${size}><noscript><img src="${src(v[0])}" srcset="${set}" sizes="${sizes}" ${size}></noscript>`;
  },
  HAS_STL, STL,
};
const order = [...projects].sort((a, b) => a.t - b.t);

function head({ title, desc, slug, t }) {
  const url = `${site.url}/${slug ? slug + "/" : ""}`;
  const og = `${site.url}/assets/og/${slug || "home"}.png`;
  return `<!doctype html>
<html lang="en" class="no-js">
<head>
<script>document.documentElement.classList.remove("no-js")</script>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Armin Saber">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#F4F1EA">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/assets/fonts/newsreader-display.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/hanken-grotesk.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/site.css">
<noscript><style>img[data-src] { display: none; }</style></noscript>
</head>
<body style="--t:${t}">
<a class="btn btn-primary skip" href="#main">Skip to content</a>`;
}

const top = (isHome) => `<header class="top wrap">
<a class="brand" href="/"${isHome ? ' aria-current="page"' : ""}>Armin Saber</a>
<nav class="btn-row" aria-label="Site">
${isHome ? `<a class="btn" href="#work">Work</a>` : `<a class="btn" href="/#work">All work</a>`}
<a class="btn btn-primary" href="${isHome ? "" : "/"}#contact">Contact</a>
</nav>
</header>`;

const foot = `<div class="foot-wrap"><footer class="foot wrap"><span>Armin Saber, Toronto</span><span>Built by hand as a static site</span></footer></div>`;

function article(p, { print = false } = {}) {
  const i = order.indexOf(p), prev = order[i - 1], next = order[i + 1];
  const body = p.body(h);
  return `<article class="project wrap${print ? " print-page" : ""}" style="--t:${p.t}">
<header class="p-head">
<div class="p-pos" role="img" aria-label="On the line from logic to feeling, ${esc(p.name)} sits ${Math.round(p.t * 100)} percent of the way toward feeling"><span class="l">Logic</span><i></i><span class="r">Feeling</span></div>
<p class="eyebrow">${p.eyebrow}</p>
<${print ? "h2" : "h1"} class="display p-title${p.long ? " p-title-long" : ""}">${p.name}</${print ? "h2" : "h1"}>
<p class="lede">${p.lede}</p>
${p.cta && !print ? `<div class="btn-row">${p.cta.map((c, k) => h.btn(c[0], c[1], { primary: k === 0 })).join("")}</div>` : ""}
</header>
${print && !["wealthsimple", "rentletter", "echoes", "taste-shape"].includes(p.slug) ? "" : p.sig(h)}
${body}
<section class="sec"><h2>My role, timeline and team</h2><div class="sec-body"><dl class="p-facts" style="margin-top:0;border-top:0;padding-top:0">
<div><dt>Role</dt><dd>${p.role}</dd></div><div><dt>Timeline</dt><dd>${p.timeline}</dd></div><div><dt>Team</dt><dd>${p.team}</dd></div>
</dl>${p.cta ? `<div class="btn-row" style="margin-top:28px">${p.cta.map((c, k) => h.btn(c[0], c[1], { primary: k === 0 })).join("")}</div><p class="print-only small">${p.cta.map((c) => c[1].replace(/^https?:\/\//, "")).join(", ")}</p>` : ""}</div></section>
${print ? "" : `<nav class="p-next" aria-label="More work">
<div>${prev ? `<p class="eyebrow"><span class="l">Toward logic</span></p><a class="btn" href="/${prev.slug}/">${back}${prev.name}</a>` : `<p class="eyebrow">Back</p><a class="btn" href="/#work">${back}All work</a>`}</div>
<div>${next ? `<p class="eyebrow"><span class="r">Toward feeling</span></p>${h.btn(next.name, `/${next.slug}/`)}` : `<p class="eyebrow">Next</p>${h.btn("Get in touch", "/#contact")}`}</div>
</nav>`}
</article>`;
}

function projectPage(p) {
  return `${head({ title: `${p.name} · Armin Saber`, desc: p.desc, slug: p.slug, t: p.t })}
${top(false)}
<main id="main">
${article(p)}
</main>
${foot}
<script src="/assets/js/site.js" defer></script>
${(p.js || []).map((f) => `<script src="/assets/js/${f}.js" defer></script>`).join("\n")}
</body>
</html>
`;
}

function homePage() {
  const nodes = order.map((p) => `<li style="--t:${p.t}"><a class="sp-node" href="/${p.slug}/" aria-label="${esc(p.name)}: ${esc(p.line)}"><span class="sp-dot"></span><span class="sp-name" aria-hidden="true">${p.short || p.name}</span></a></li>`).join("\n");
  const panels = order.map((p, i) => `<div class="sp-panel${i ? "" : " is-on"}" style="--t:${p.t}">
<div><p class="sp-read"><span>Logic ${Math.round((1 - p.t) * 100)}</span><i></i><span>Feeling ${Math.round(p.t * 100)}</span></p>
<h2 class="display">${p.name}</h2>
<p class="sp-line-copy">${p.line}</p></div>
${h.btn(`Open ${p.short || p.name}`, `/${p.slug}/`, { primary: true })}
</div>`).join("\n");
  const row = (p) => `<div class="row" style="--t:${p.t}"><span class="row-pos" aria-hidden="true"></span><h4>${p.name}</h4><p>${p.line}</p>${h.btn("Open", `/${p.slug}/`).replace(">Open", ` aria-label="Open ${esc(p.name)}">Open`)}</div>`;
  const groups = home.groups.map((g) => `<div class="group">
<div class="group-head"><h3>${g.name}</h3><span class="small">${g.meta}</span>${g.note ? `<p>${g.note}</p>` : ""}</div>
${g.items.map((it) => typeof it === "string" ? row(projects.find((p) => p.slug === it)) : `<div class="row-line"><p>${it.line}</p>${h.btn(it.label, it.href)}</div>`).join("\n")}
</div>`).join("\n");
  return `${head({ title: "Armin Saber · Product, software and music", desc: home.desc, slug: "", t: 0.5 })}
${top(true)}
<main id="main">
<section class="hero wrap">
<h1 class="display">Armin Saber</h1>
<p class="lede">${home.line}</p>
<div class="spectrum" aria-label="Every project, placed between logic and feeling">
<div class="sp-poles"><span class="sp-pole sp-pole-l">Logic</span><span class="sp-pole sp-pole-r">Feeling</span></div>
<div class="sp-stage"><canvas class="sp-line" aria-hidden="true"></canvas><ol class="sp-nodes">
${nodes}
</ol></div>
<div class="sp-panels" aria-live="polite">
${panels}
</div>
</div>
</section>

<section class="band wrap" aria-labelledby="results-h">
<div class="band-head"><h2 class="display" id="results-h">Results</h2><p class="small">All four are from my work at Wealthsimple.</p></div>
<div class="results-box"><div class="results">
${home.results.map((r) => `<div class="result"><p class="num">${r.num}</p><p>${r.text}</p></div>`).join("\n")}
</div></div>
<div class="btn-row" style="margin-top:28px">${h.btn("How I got them", "/wealthsimple/", { primary: true })}</div>
</section>

<section class="band wrap" id="work" aria-labelledby="work-h" style="padding-top:0">
<div class="band-head"><h2 class="display" id="work-h">All work, from logic to feeling</h2></div>
${groups}
</section>

<section class="band wrap" aria-labelledby="earlier-h" style="padding-top:0">
<div class="earlier">
<div><p class="eyebrow">Earlier work</p><h2 class="display" id="earlier-h" style="margin-top:10px">${home.earlier.name}</h2><p class="small" style="margin-top:10px">${home.earlier.meta}</p></div>
<div class="stack">${home.earlier.paras.map((x, k) => `<p${k === 0 ? ' class="lede"' : ""}>${x}</p>`).join("")}</div>
</div>
</section>

<section class="band contact on-night" id="contact" aria-labelledby="contact-h">
<div class="wrap">
<h2 class="display" id="contact-h">Get in touch</h2>
<p style="margin-top:18px">${home.contact}</p>
<div class="btn-row">${h.btn("Email me", `mailto:${site.email}`, { primary: true, external: false })}${h.btn("LinkedIn", site.linkedin)}${h.resume()}</div>
</div>
</section>
</main>
${foot}
<script src="/assets/js/site.js" defer></script>
<script src="/assets/js/spectrum.js" defer></script>
</body>
</html>
`;
}

function printPage() {
  PRINTING = true;
  const html = `${head({ title: "Armin Saber · Portfolio", desc: home.desc, slug: "print", t: 0.5 })}
<header class="top wrap"><a class="brand" href="/">Armin Saber</a><nav class="btn-row"><button class="btn btn-primary" type="button" onclick="print()">Save as PDF</button></nav></header>
<main id="main">
<section class="hero wrap" style="padding-bottom:48px">
<h1 class="display">Armin Saber</h1>
<p class="lede">${home.line}</p>
<p class="small" style="margin-top:14px">${site.email} · arminsaber.com</p>
<div class="results-box"><div class="results" style="margin-top:40px">
${home.results.map((r) => `<div class="result"><p class="num">${r.num}</p><p>${r.text}</p></div>`).join("\n")}
</div></div>
</section>
${order.map((p) => article(p, { print: true })).join("\n")}
<section class="wrap print-page" style="padding-block:48px"><div class="earlier">
<div><p class="eyebrow">Earlier work</p><h2 class="display" style="margin-top:10px">${home.earlier.name}</h2><p class="small" style="margin-top:10px">${home.earlier.meta}</p></div>
<div class="stack">${home.earlier.paras.map((x) => `<p>${x}</p>`).join("")}</div>
</div></section>
</main>
</body>
</html>
`
    // no script runs on the print page, so the activation figure is set to its end state
    .replace('aria-live="polite">66%</p>', 'aria-live="polite">88%</p>')
    .replace("<i></i>".repeat(88), '<i class="on"></i>'.repeat(88))
    .replace('data-act="66" aria-pressed="true"', 'data-act="66" aria-pressed="false"').replace('data-act="88" aria-pressed="false"', 'data-act="88" aria-pressed="true"');
  PRINTING = false;
  return html;
}

const write = (file, s) => { const f = path.join(root, file); mkdirSync(path.dirname(f), { recursive: true }); writeFileSync(f, s); console.log(`${file}  ${(Buffer.byteLength(s) / 1024).toFixed(1)} KB`); };
write("index.html", homePage());
for (const p of projects) write(`${p.slug}/index.html`, projectPage(p));
write("print/index.html", printPage());
console.log(`résumé: ${HAS_RESUME ? "linked" : "hidden (no resume.pdf)"}   taste shape STL: ${HAS_STL ? "linked" : "absent"}`);
