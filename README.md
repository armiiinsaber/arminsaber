# arminsaber.com

Personal site. Static, vanilla HTML/CSS/JS, no build step.

> **Before announcing the site:** remove the
> `<meta name="robots" content="noindex, nofollow">` tag from
> `index.html`. It is there because the page still carries two
> `[ARMIN: …]` placeholders, both in the MELOMANIA entry, and the site
> should not be indexed in that state. The `href="#"` links this note
> used to mention are all filled in.

One page, one axis: logic at the top, feeling at the bottom. Scroll
position drives `--t`; the accent colour cools from indigo to
chartreuse as you descend. The sticky ribbon plots every project on
that axis and tracks where you are.

The type does not move with it. Both faces are fixed: see
[the consistency auditor](#before-every-push) for why.

Each project is a card with two layers. Collapsed, it is the scan: a
mark cut by the card's edge, a position, a mini axis, the name, a
descriptor of six words or fewer, a status and a toggle. Expanded, the
room tightens to a title bar and the card shows one paragraph and up to
four facts.

**The hard constraint: an expanded card fits one iPhone screen, with
nothing to scroll.** The budget is 616px, which is what an iPhone 14 or
15 shows under the ribbon with Safari's bars up (664px visible, less the
48px ribbon). The copy is written to the space, the space does not
stretch to the copy: **a paragraph of 55 words or fewer, facts whose
values hold two lines.** A long URL takes a row of its own, and the card
that carries one gives up a half fact to pay for it. It also holds on
an iPhone SE (500px) and at 360 by 640, where the card is set one size
down rather than shown with something missing.

There was a third layer, the full brief, five labelled fields per card.
It could not fit a screen, so it is gone from the display and held,
verbatim, in comments beside each card in `index.html`, along with its
control. Its CSS and its controller in `script.js` are left in place and
dormant, so lifting a brief out of its comment restores it intact.

## House rules

Three constraints hold across any redesign of this site. All three are
enforced by a tool rather than remembered, and all three run before
every push:

- **Typography.** `tools/check-orphans.mjs` fails on four
  line-breaking faults at every width, in every layer.
- **Visual consistency.** `tools/check-consistency.mjs` fails when a
  repeated role drifts: type, spacing, colour or alignment.
- **Links.** `tools/check-links.mjs` requests every outbound link.
- **The auditors themselves.** `tools/check-auditors.mjs` plants ten
  known faults and confirms each one is caught. A green run from the
  first two proves nothing unless this passes too.

The first two are design constraints, not lint. They are written to
survive a redesign: a new type scale, a new layout and new copy all
still have to satisfy them. If a change cannot, the change is wrong,
not the rule. Where something is deliberately inconsistent it goes in
that tool's exception list with a reason and a bound, so the list
itself can be read and argued with.

## Filling in the blanks

Every fact I could not verify is a visible placeholder in the page,
rendered as a dashed box. Search `index.html` for `[ARMIN:` and replace
each one. Two are left, both in the MELOMANIA entry: what the nights
cost and where the series stands. While a field holds one, the
auditor reports it as `defer` and cannot judge its line breaks, so run
`node tools/check-orphans.mjs` again once you fill them in.

## Deploying

Pushing to `main` deploys via `.github/workflows/deploy.yml`
(GitHub Pages, actions-based). One-time setup in the repo settings:

1. Settings → Pages → Source: **GitHub Actions**
2. Settings → Pages → Custom domain: **arminsaber.com** (the `CNAME`
   file is included for branch-based fallback)
3. DNS: point `arminsaber.com` A records at GitHub Pages, `www` CNAME
   at `<user>.github.io`

## Before every push

```sh
node tools/check-links.mjs
```

Requests every outbound link on the page and reports status codes and
TLS errors. Two links are temporarily pointed at platform hosts while
their custom domains are broken — search `index.html` for
`TODO(armin)` to swap them back.

```sh
node tools/check-orphans.mjs
```

The typographic auditor. Renders the page in headless Chrome at nine
widths, three times each, once per layer: the collapsed scan rows, then
every summary open, then every full brief open. It measures where each
word actually sits and fails on four faults.

The widths are every layout boundary in `styles.css` plus the extremes:
1440, 1024, 900, 760, 640, 560, 430, 390, 360. It used to check three,
1440, 390 and 360, and the page was failing at 1024, 900, 768, 640 and
560 the whole time with nobody the wiser.

**1. No wrapped headings or product names.** `h1`, `h2`, `h3` and
`.sum-labs-name` hold one line. A name that breaks in two reads as two
things. The only escape is an explicit `data-wrap` attribute in the
markup, so every exception is visible in the HTML rather than buried
in a stylesheet.

**2. What is allowed to wrap must wrap evenly.** An element carrying
`data-wrap="balanced"` may break, but no line may fall under a third
of the longest. The hero headline is the only one on the site.

**3. Three lines maximum in the scan layer and in a facts value.**
That is `.entry-desc`, `.entry-pos`, `.entry-cat`, `.entry-status` and
the `dt`/`dd` inside `.fact`. A fact's value is held tighter, **two
lines**, because a third is where an expanded card stops fitting a
phone screen. The summary paragraph is exempt and absent from that
selector on purpose: it is prose.

**4. No orphans and no runts.** The last line must carry more than one
word, and must be at least a quarter as wide as the line above it. A
two word tail hanging under a full measure is the same fault as a one
word one, so both fail.

Two things are never audited, because neither is copy: anything inside
an `aria-hidden` element (the `+` toggles, the `↗` on links), and any
field still holding an `[ARMIN: …]` placeholder. The browser breaks
the whole string including the placeholder, so the rag says nothing
about the copy that will land there. Those fields are reported as
`defer` on every run and audited normally once they are filled in.

Every failure names the entry, the element, the field, the width, the
state and the full line breakdown, so the fix is usually obvious from
the report alone. Fix with type sizing, tracking, measure or an
explicit break. Do not fix by cutting copy.

**This is a standing constraint for the site.** It is not a one-off
pass tied to the current design, and it survives any future redesign:
new type scale, new layout, new copy, the four rules still hold. If a
change cannot satisfy them, the change is wrong, not the rules. Run it
after any copy or type change, and before every push.

It needs a local Chrome and a copy of `puppeteer-core`; set
`CHROME_PATH` or `PUPPETEER_PATH` if either sits somewhere unusual.
`--shots <dir>` also writes hero, summary and full page screenshots at
each width, `--width <n>` checks one width instead of three, `--url
<url>` audits a running site instead of the working tree.

```sh
node tools/check-consistency.mjs
```

The design consistency auditor. Where the line auditor watches how copy
breaks, this one watches whether the page is still one design. Same nine
widths, both layers, and it prints every value side by side
so an outlier is obvious.

**1. Type, within a role.** Thirteen repeated roles, from product
titles down to facts labels and outbound links. For each it reports
family, weight, size, tracking, line height, variable axis values and
case, for every instance. A role whose instances disagree fails.

**2. Spacing.** Entry vertical rhythm, padding inside rows, the gaps in
the facts and labs rows, checked against the `--s` scale. A value off
the scale fails however many times it is repeated: four uses of a wrong
number is still a wrong number.

**3. Colour.** Every colour declaration in `styles.css`, plus every
colour resolved on the page. A literal outside `:root` fails, because
`:root` is where tokens are defined and everywhere else should be a
token or a `color-mix` derived from one.

**4. Alignment.** The meta lane, the main lane and the mark lane, left
edges across all seven entries. Any entry out of line fails.

**5. Type, across the whole face.** Every element on the page grouped
by the face it computes to rather than by its role, and compared as
one family. **One face, one weight, one tracking, one line height, one
set of axis values. Size varies by role and never within one.
Everything else would need an exception with a reason, and there are
no exceptions left.**

Check 1 compares instances of a role against each other, so a role
that is internally consistent passes even when it disagrees with every
other role sharing its typeface. That is exactly how `.sum-labs-name`
sat there setting weight 480 and tracking -0.012em against a face
running 575 and -0.032em: all three of its instances agreed with each
other, so nothing complained. Check 5 is what catches that. A value
held by fewer roles than the family's is an outlier and fails.

Nothing is silently allowed. A deliberate difference goes in the
`ALLOWED` list at the top of the file with a reason. **That list is now
empty.** Every value in every face is uniform, and the only thing that
varies across the page is its own spacing scale. Nothing here differs
from its family without being a bug.

Everything that was once in that list is recorded there, with the
reason it went, so a change that wants one back has to argue with the
reason rather than rediscover it. Two are worth knowing about: the
**title register** and the **title sizes**.

Display type was set by where a thing sat on the spectrum, via a
per-section `--st`: `wght` 580 to 460, `SOFT` 0 to 100, `WONK` 0 to 1
and tracking across 0.042em, logic end to feeling end. Driven that hard
it stopped reading as one family. `WONK` swaps in alternate letter
shapes, so the first and last titles were not even the same glyphs, and
nothing on the site caught it. Narrowed until they read as one family
again, it stopped doing anything at all: titles set with the ramp and
with it pinned are indistinguishable at 34px and at 56px.

So the register is **fixed by rule**: weight 575, tracking -0.032em,
line height 1.02, everywhere display type is used. Mono is fixed the
same way at 400 / 0.09em / 1.6, and body at 400 / 0 / 1.6. `--st` is
gone from the stylesheet and the markup rather than left sitting there
unread.

The current families, all uniform:

| face | roles | weight | tracking | line height | sizes at 1440 |
|---|---|---|---|---|---|
| Fraunces | 7 | 575 | -0.032em | 1.02 | 88 / 56 / 22 / 20px |
| Martian Mono | 16 | 400 | 0.09em | 1.6 | 10px, 12.24px |
| Instrument Sans | 6 | 400 | 0 | 1.6 | 17 / 15px |

The size column is the only place variation is expected, and it varies
by role, never within one: all seven product titles are 56px, all
sixteen mono roles are 10px bar the placeholder. If a weight, tracking
or line height column ever shows two numbers, the auditor fails and one
of them is wrong.

None of that touches `--t`. The scroll-driven accent, the ribbon, the
hero plot and the mini axes are unchanged. The spectrum is carried by
colour, by position and by the marks, and that is enough.

The title sizes went the same way and for the same kind of reason.
Product titles came in three sizes, 56 / 46 / 30px at 1440, one per
entry weight class. But entry weight is already carried by the mark,
by the padding around the entry, and by how many fields its brief
holds. As a fourth signal on top of those, the size steps did not read
as hierarchy; seven names running down a page at three sizes read as a
page that had lost track of itself. All seven are now
`clamp(30px, 4vw, 56px)`, checked at all nine audited widths.

`--verbose` prints every role table rather than only the failing ones,
`--width <n>` checks one width instead of three.

```sh
node tools/check-auditors.mjs
node tools/check-auditors.mjs --control
```

The auditor self-test. Plants a known fault, runs the auditor that
should catch it, confirms the right check fired, reverts. Eleven
faults, one per class of thing the other two tools claim to see: a
weight change on one title, a size change on one title, a tracking
change on one mono role, a swapped font family, a hard-coded colour in
a single-line rule, a one word final line, a name forced to wrap, a
misaligned lane, an off-scale spacing value, a nested element inside
one that also holds text, and an element that is visually hidden but
still in the DOM.

**Why this exists.** Both auditors have shipped bugs where the check
silently failed to see the thing it was written to catch: stylesheet
line numbers pointing at a comment-stripped copy, a colour scan blind
to every single-line rule, leaf detection that measured a decorative
arrow instead of the product name beside it, `aria-hidden` glyphs
counted as type. Four separate times, a passing run meant nothing. So
the tools are not trusted on their own say-so.

`--control` runs the patterns against a **clean** tree and fails if any
of them match. That is not ceremony. The first version of this harness
looked for `/orphan/` and `/alignment/`, both of which appear in the
*passing* output, so two faults reported CAUGHT while catching
nothing. A self-test that cannot fail is worse than none.

## What the auditors cannot see

Stated plainly, because a green run is easy to over-read. Each of these
was planted and confirmed to slip through:

- **Hover, focus and any other state.** Everything is measured in its
  resting state. `.entry-name:hover { font-weight: 300 }` passes.
- **Widths between the nine checked**, and anything below 360, which is
  the declared floor. 341 and 320 do fail today; they are out of scope,
  not secretly clean.
- **The marks.** SVG geometry is not audited at all. A mark given nine
  times the stroke width of its siblings passes.
- **Contrast and legibility.** Colour is checked for being a token, not
  for being readable. `.entry-desc { color: var(--bg) }` makes the
  descriptors invisible and passes every check.
- **Whether any of it is any good.** Rhythm, hierarchy, whether the
  copy earns its place, whether the page means what it says. No tool
  here has an opinion, and someone still has to look at the page.

## Supplying artwork

Seven entry artworks, one per project, plus the portrait. Everything
below is what the page needs in order not to have to guess.

### How the page uses them

Each entry's scan row is a **room**: the entry's colour runs edge to
edge, the artwork stands on the right of the room and blends into it,
the copy sits on the left. The hero works the same way with the
portrait. So the picture is never shown as a rectangle. Its ground
**is** the room, and the page fades the picture's left, top and bottom
edges into the room so no edge can ever show.

That has one consequence for what you shoot or paint, and it is the
most important line in this section:

> **The subject has to float in flat colour.** The ground around the
> subject must be the entry's colour, flat, on at least the left, top
> and bottom of the frame. A subject that fills the frame, or a busy
> background, cannot blend into the room: the fade turns it into a
> soft-edged rectangle sitting on the wall, a photo pasted up rather
> than a figure in the room. The references (the cap on teal, the desk
> on blue, the leopard on vermilion) are exactly right: one subject,
> flat ground, grain over everything.

If a project's picture has to be busy, say so and it gets a different
treatment (a framed slot on the room's colour), but it will look like
the odd one out, so shoot for the float where you can.

### Naming

```
reference/                     the style references, not shipped
  portrait-armin.png           the portrait
  style-01-cap-teal.png        style reference only
  style-02-desk-blue.png
  style-03-leopard-vermilion.png
  mockup-homepage.png

reference/masters/             the masters, not shipped, not in git
  01-rentletter.png            1600x2000
  02-easymonee.png
  03-klenz.png
  04-melomaniac-studios.png
  05-echoes.png
  06-melomania.png
  07-live-sets.png
  portrait.png                 the hero

img/art/                       what the page ships, generated from the masters
  01-rentletter.webp ... 07-live-sets.webp   960px tall
  portrait-hero.webp, leopard.webp, lip.png
```

Drop the masters into `reference/masters/` with exactly these names (the
first batch arrived in `reference/` named `img:art:01-rentletter.png.PNG`
and so on, and nothing picked them up). The page samples each picture's
ground on load and records it on the entry as `data-ground`, so an
export that is off its token can be read straight off the DOM; the room
itself is always painted with the token.

The number is the entry's position and the slug is its `id` in
`index.html`. Both are in the name so a file can never land in the
wrong slot: the number orders them, the slug proves it.

Hand over the **masters**. The `.webp` the page actually ships is
generated from them, so the treatment can change without going back to
you for new exports.

### The canvas

| | |
|---|---|
| Aspect | **4:5**, portrait, all eight pictures |
| Master size | **1600 × 2000** |
| Format | **PNG**, lossless |
| Grain | **baked in**, at the scale you want it seen |
| Subject | one thing, floating in the flat ground, off the left edge |

The ground is part of the picture, not a cutout on transparency. In the
references the flat colour is the sky, or the room: the environment is
the photograph and cutting the subject out of it would throw away most
of the image. Keep the subject clear of the left edge, where the fade
into the room is widest, and clear of the top and bottom by a little.

### Colour, and this is the part that matters

Each artwork's flat ground must be **exactly** its entry's hex. The
room is painted that hex, the picture sits in the room, and any
difference between the two is a rectangle the eye finds at once. The
same colour is also on that entry's dot, its mini axis and its accent:
colour is what encodes position on the spectrum here.

| entry | ground | |
|---|---|---|
| 01 Rentletter | `#1E3FE6` | cobalt |
| 02 easymonee | `#1D8BE6` | cerulean |
| 03 Klenz | `#0FA893` | teal |
| 04 Melomaniac Studios | `#6DA85C` | sage |
| 05 Echoes | `#E6A21D` | ochre |
| 06 MELOMANIA | `#EE6A1F` | orange |
| 07 Live sets | `#E3341C` | vermilion |
| the portrait (hero) | `#E3341C` | vermilion |

Three rules, none optional:

1. **Ground first.** Fill the whole canvas as a flat layer at that hex
   before anything else goes on. Grain, texture and the subject go
   over it. Grain underneath, or a gradient, or a "nearly" hex, shifts
   the base and the room will not match.
2. **sRGB, profile embedded.** Not Display P3, not Adobe RGB. `#E3341C`
   in P3 is a different colour once the browser converts it, and it
   misses the token by more than the eye tolerates next to a flat
   swatch of the real thing. If the editor offers "convert to sRGB"
   rather than "assign", take convert. Check the exported file's
   profile before sending it; an unembedded profile is a guess.
3. **Check a corner.** Sample a pixel in the top left of the export. It
   should read the hex in the table, or within grain of it. If it does
   not, the ground was not laid first.

The page samples a pixel from inside each image's own ground on load
and paints the room that exact value, so a small drift will not show as
a seam. That is a safety net, not permission: the room then disagrees
with the entry's dot and axis instead of with the picture.

### Focal point

The travelling lip visits each room on the way down and rests on
something in the picture. Each artwork carries that point:

```html
<figure class="entry-art" data-focus="61 28" data-lip-width="7">
```

`data-focus` is two numbers, **x then y, as percentages of the image**,
from the top left; `50 50` is the middle. Supply one per artwork, as
the place a mouth would go: the face if there is one, otherwise the
point of contact, the rim of the cup, the peak of the cap. Without it
the lip lands in the centre of the picture, which is a weaker idea than
landing on something.

`data-lip-width` is optional: the lip's width as a percentage of the
image's width, so it can be sized to what it lands on. The portrait's
own lip is 6.24; the default is 7. The lip is measured against the
picture's real pixels, not the slot, so the point holds at every width.

The values in `index.html` now are `50 50` for all seven, which is the
centre of the placeholder marks. Replace them with the picture.

## Developing

Any static server works:

```sh
python3 -m http.server 8000
```
