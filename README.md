# arminsaber.com

Armin Saber's portfolio. A static site on GitHub Pages: a home page and
one page per project, built from one content file.

> **Before announcing the site:** every page carries
> `<meta name="robots" content="noindex, nofollow">`. It is written by
> `head()` in `tools/build.mjs`. Remove it there and rebuild.

## The idea

Everything sits somewhere between logic and feeling. Each project has a
position `t` from 0 (logic) to 1 (feeling). The home page plots every
project on that line, and each project page takes its accent colour from
its place on it. The position is set once in the markup; nothing writes
to the root element while a page runs.

## Layout of the repo

```
index.html, <project>/index.html, print/index.html   built pages, committed
assets/site.css        one stylesheet, colours only as tokens
assets/js/             spectrum.js for the home page, one file per live element
assets/img/            WebP renders made by tools/build-images.mjs
assets/data/           waveform peaks for the Noted page
assets/og/             link preview images made by tools/build-og.mjs
assets/fonts/          Newsreader Display and Hanken Grotesk, self hosted (OFL)
tools/content.mjs      all copy
tools/build.mjs        turns the copy into pages
```

## Changing things

Edit `tools/content.mjs`, then:

```sh
node tools/build.mjs
```

Two files switch things on by being present when the build runs:

- The Résumé button is hidden until `resume.pdf` exists. To restore it, add that file to the repo root, run `node tools/build.mjs`, then commit both.
- `assets/models/taste-shape-armin-2026.stl` adds "My shape" to the live
  3D view on the Taste Shape page and opens on it. It must be a binary STL.

Images come from `~/portfolio-renders` and from crops of the portfolio
PDF. `node tools/build-images.mjs` resizes and compresses them; it uses
Chrome as the encoder because this machine has no image library. A source
that has gone keeps the images already built from it.

Only images in the first screen load with the page. The rest carry
`data-src`, and `assets/js/site.js` loads each one as it comes within
300px of the viewport, or all of them when the page is printed.

`node tools/build-peaks.mjs` measures one of my own tracks into
`assets/data/noted-peaks.json`. The audio itself is never copied here.

The Fit element on the Rentletter page is a simplified picture. The
product's real scoring stays out of this repo, which is public.

`/print/` holds every project on one page with nothing lazy, so the whole
portfolio saves as one PDF from the browser's print dialog. Each project
page also prints cleanly on its own.

## House rules, each enforced by a tool

Run all of these before every push. They need `puppeteer-core`; set
`PUPPETEER_PATH` if it is not found.

```sh
node tools/check-orphans.mjs       # line breaks, broken rows, overlaps, cut off text, sideways overflow, console errors
node tools/check-consistency.mjs   # repeated roles, alignment, raw colours, contrast
node tools/check-auditors.mjs      # plants sixteen faults and confirms each is caught
node tools/check-links.mjs         # every link, and every path against its committed name, capitals included
node tools/check-live.mjs --late   # same pixels when the stylesheet, scripts or fonts arrive late, in Chrome and Safari's engine
node tools/check-frames.mjs        # scroll profile in a headed Chrome on the real GPU
```

Run this after every push. It waits for the deploy, then compares the live
site with the pushed commit, file by file and pixel by pixel, on every page
at fifteen widths in Chrome and in WebKit, the engine inside Safari:

```sh
node tools/check-live.mjs
```

It needs Playwright with its WebKit build (`npx playwright install webkit`).

- **Start through `whenStyled`.** Safari can run a page's scripts before the
  stylesheet arrives. Every script in `assets/js` starts inside
  `whenStyled(...)`, defined in `site.js`, so it never reads empty colours.
- **Typography.** No text block ends on a single word or on a line under
  40% of its longest line, at fifteen widths from 1440 down to 320. Copy is
  kept short enough for `text-wrap: balance` to even it out.
- **Nothing is skipped quietly.** The layout auditor measures every text
  node and every painted box on every page, header and footer included, and
  fails when two collide. What it leaves out is listed at the top of
  `check-orphans.mjs` with a reason.
- **Consistency.** A role such as a section heading or a caption looks the
  same on every page. Deliberate exceptions are listed in the tool with a
  reason.
- **Sideways.** The root clips horizontal overflow, so the auditor also
  checks that nothing ends past the viewport, and `check-frames` performs
  a real touch swipe.
- **Motion.** Every live element stops when it is off screen and has a
  still version for `prefers-reduced-motion`. No SVG filters, no per frame
  writes to the root. Sound is never played.

## Copy rules

Plain first person. Short sentences. No dashes as punctuation, colons
sparingly, no invented numbers. The Rentletter page never uses the word
for machine intelligence.

## Deploying

Pushing to `main` deploys through `.github/workflows/deploy.yml`. This
branch (`portfolio`) is not deployed.
