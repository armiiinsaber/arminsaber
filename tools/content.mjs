// All copy for arminsaber.com. tools/build.mjs turns this into pages.
//
// Rules the copy holds to: plain first person, short sentences, no dashes
// as punctuation, colons used sparingly, no invented numbers. Every
// paragraph is short enough for text-wrap: balance to even out its lines.
// The Rentletter page never uses the word for machine intelligence.

export const site = {
  url: "https://arminsaber.com",
  email: "armin@melomaniacstudios.com",
  linkedin: "https://www.linkedin.com/in/armin-saber-6b3b82190/",
};

const sec = (title, html) => `<section class="sec"><h2>${title}</h2><div class="sec-body">${html}</div></section>`;
const ps = (...a) => a.map((x, i) => `<p${i === 0 ? ' class="big"' : ""}>${x}</p>`).join("");
const decisions = (list) => `<ol class="decisions">${list.map((d) => `<li><h3>${d[0]}</h3><p>${d[1]}</p><p class="trade"><b>Traded off</b><span>${d[2]}</span></p></li>`).join("")}</ol>`;
const fig = (inner, cap) => `<figure class="fig">${inner}${cap ? `<figcaption>${cap}</figcaption>` : ""}</figure>`;
const stats = (list) => `<div class="statline">${list.map((s) => `<div class="stat"><p class="num">${s[0]}</p><p>${s[1]}</p></div>`).join("")}</div>`;
const phones = (h, list) => `<div class="fig"><div class="phones" style="--n:${list.length}">${list.map((x) => `<figure>${h.img(x[0], x[1], { sizes: "(max-width: 700px) 45vw, 300px" })}<figcaption class="cap">${x[2]}</figcaption></figure>`).join("")}</div></div>`;
const sig = (label, intro, inner, foot = "") => `<section class="sig" aria-label="${label}"><div class="sig-head"><p>${intro}</p></div>${inner}${foot}</section>`;
const OSM = "Map data © OpenStreetMap contributors, with Ontario and Toronto open data.";

const fitSeg = (part, label, opts, on) => `<div class="seg" role="group" aria-label="${label}">${opts.map((o, i) => `<button type="button" data-fit="${part}" data-level="${i}" aria-pressed="${i === on}">${o}</button>`).join("")}</div>`;
const fitPart = (part, title, opts, on, extra = "") => `<div class="fit-part" data-part="${part}"><div class="fit-top"><b>${title}</b></div><div class="fit-bar"><i style="transform:scaleX(${((on + 1) / 3).toFixed(3)})"></i></div>${fitSeg(part, title, opts, on)}${extra}</div>`;

export const projects = [
  /* ------------------------------------------------ Wealthsimple */
  {
    slug: "wealthsimple", t: 0.06, name: "Wealthsimple", eyebrow: "Growth, 2024 to present",
    line: "Growth, 2024 to present. I proposed and built the agent that triages Jira tickets.",
    desc: "Armin Saber's work on Growth at Wealthsimple: a triage agent for Jira tickets, card activation, cheque deposits and household referrals.",
    lede: "I work on Growth at Wealthsimple. My main project is a triage agent for Jira tickets, which I proposed and built.",
    js: ["triage"],
    role: "I proposed the triage agent and was its main builder.",
    timeline: "Built in summer 2025. A 30 day pilot ran in October 2025 and it launched that November.",
    team: "Two product specialists, a product manager, an on call engineer and a senior data person approved it for their teams.",
    sig: () => sig("The triage agent as a diagram", "Tickets move through the agent in the pilot's real shares. Each dot is 50 of the 2,000 tickets.",
      `<div class="stage triage"><div class="tri-grid"><canvas aria-hidden="true"></canvas>
<div class="tri-box tri-queue"><b>A ticket arrives</b>A new request lands in the Jira queue</div>
<div class="tri-in"><div class="tri-box">About 1,000 tickets already triaged by hand</div><div class="tri-box">Each team's practices, kept in Notion</div></div>
<div class="tri-box tri-agent"><b>The agent reads it</b>It compares the ticket with each team's practices and with past tickets</div>
<div class="tri-box tri-note">Each rule is its own piece, so a new one never disturbs the others</div>
<div class="tri-out">
<div class="tri-box"><span class="num">15%</span><b>Closes it</b><span>Yes or no referral eligibility checks</span><span class="tri-count">300 closed by the agent</span></div>
<div class="tri-box"><span class="num">70%</span><b>Routes it</b><span>To the right team, with none sent back</span><span class="tri-count">1,400 routed to the right team</span></div>
<div class="tri-box"><span class="num">15%</span><b>Hands it over</b><span>To the person who used to triage everything</span><span class="tri-count">300 handed to a person</span></div>
</div></div>
<div class="tri-foot"><p class="small">A diagram built from the pilot numbers. No internal data is shown.</p><button class="btn sig-controls" type="button" data-tri-replay>Replay</button></div></div>`),
    body: () => [
      sec("Problem", ps("Operations tickets all landed in one Jira queue. One person read each ticket and sent it to the right team by hand.")),
      sec("What I learned", ps(
        "Most of what the agent needed was already written down.",
        "About 1,000 tickets had been triaged by hand, and each team kept its practices in Notion. The agent learned from both.",
        "My first version relearned everything when one rule changed. The specialists pushed me to make each rule its own piece.")),
      sec("Decisions", decisions([
        ["Close only the certain tickets", "The agent closes yes or no referral eligibility checks on its own. Everything else goes to a team or a person.", "A higher closing rate at launch. Closing more ticket types is waiting on senior leadership approval."],
        ["Keep a person on the hard 15%", "Tickets the agent can't place go to the person who used to triage everything.", "Full automation. I wanted a queue the teams would trust."],
        ["Each team approves its own queue", "Every reviewer tested the tickets routed to their team and approved the agent before it touched their queue.", "Speed. It ran as a 30 day pilot before it launched."],
        ["Measure what teams send back", "Senior engineering set the benchmark at 80%. A ticket counts as right when no team returns it.", "Precision. A team that quietly fixed a wrong ticket would not show up in the measure."],
      ])),
      sec("Result", stats([["15%", "closed by the agent on its own"], ["70%", "routed to the right team"], ["0", "of that 85% sent back, against an 80% benchmark"]]) + ps(
        "I tested it on 2,000 new tickets in a month. The other 15% goes to the person who used to triage everything.",
        "It launched in November 2025 and is still running. It is Wealthsimple's first multi platform autonomous agent.").replace(' class="big"', "")),
      `<div class="more"><h2 class="display">More from Growth</h2>
<section class="piece"><h3>Card activation</h3><div class="sec-body">
<p class="big">A third of shipped credit cards were not activated within the two week window.</p>
<p>Most were ordered for travel and FX, and over 80% of inactive cards had no activation attempt. That pointed to timing, not a broken system.</p>
<div class="act"><p class="num" aria-live="polite">66%</p><div><div class="seg sig-controls" role="group" aria-label="Activation window"><button type="button" data-act="66" aria-pressed="true">Two week window</button><button type="button" data-act="88" aria-pressed="false">Four week window</button></div><div class="act-cards" aria-hidden="true" style="margin-top:14px">${"<i></i>".repeat(100)}</div><p class="small" style="margin-top:10px">Each card is one in a hundred shipped. Filled cards were activated.</p></div></div>
<p>Extending the window to four weeks moved activation from 66% to 88%. It took two weeks from start to finish.</p>
<p>The team still measures activation plus a revenue transaction within four weeks.</p>
</div></section>
<section class="piece"><h3>Cheque deposits</h3><div class="sec-body">
<p class="big">A tool that reads images of physical cheques into text and automates the deposit.</p>
${stats([["700<small> to </small>1,200", "deposits a day"], ["95%", "accuracy"]])}
<p>The misses traced to one institution's cheque format.</p>
</div></section>
<section class="piece"><h3>Household referrals</h3><div class="sec-body">
<p class="big">I owned the household referral funnel for the tiered transfer promotion, on the team behind 35% household growth.</p>
<p>I noticed that one person in a household, often a parent, drove the referrals and split money across the family to qualify. So I proposed combinable promotions.</p>
</div></section></div>`,
    ].join("\n"),
  },

  /* ------------------------------------------------ Rentletter */
  {
    slug: "rentletter", t: 0.2, name: "Rentletter", eyebrow: "My company, 2026 to present",
    line: "My company. Rental application software for realtors and property managers in Canada.",
    desc: "Rentletter is rental application software for realtors and property managers in Canada. It reads the documents and the realtor does the verifying.",
    lede: "Rentletter is my company. It makes rental application software for realtors and property managers in Canada.",
    cta: [["Visit rentletter.ca", "https://rentletter.ca"]],
    js: ["fit"],
    role: "Founder. I design and build the product.",
    timeline: "First idea in April 2026. After three changes of direction it became Rentletter in May 2026. In pilot now.",
    team: "I build the product, and the team makes the verification calls.",
    sig: () => sig("The idea behind Fit", "Change what is known about an applicant and see how the outcome moves. This is a simplified picture, and the product's own scoring is not shown.",
      `<div class="stage fit">
<div class="fit-parts">
${fitPart("ability", "Ability to pay this rent", ["Tight", "Fair", "Strong"], 2)}
${fitPart("truth", "Truth of what was stated", ["Stated", "Docs match", "Verified"], 1)}
${fitPart("conduct", "Conduct as a tenant", ["Concerns", "Mixed", "Good"], 2, `<label class="fit-check"><input type="checkbox" id="fit-none">A newcomer with no rental history</label>`)}
</div>
<div class="fit-score"><p class="eyebrow">Outcome</p><p class="display fit-word" aria-live="polite">Strong</p><div class="fit-bar fit-total"><i style="transform:scaleX(1)"></i></div><p class="fit-state">All three parts are known.</p><p class="fit-why">Each part adds to the picture of this applicant.</p></div>
</div>`),
    body: (h) => [
      sec("Problem", ps("Renting out a unit means a pile of PDFs, emails and documents to chase. Verification gets skipped because the existing tools are clunky.")),
      fig(`<div class="plate">${h.img("rentletter/listing-applicants", "Rentletter listing page with applicants ranked by their Fit score")}</div>`, "Applicants on one listing, ranked by Fit. This is sample data and no real people appear."),
      sec("What I learned", ps(
        "Rentletter pivoted three times, each time after conversations with people in the field.",
        "Tenants abandon anything that asks them to learn. It has to work on first contact, on a phone.",
        "Realtors at one firm all used PropTx for listings and none used its tenant verification. They found it clunky, and it isn't bundled into one application.",
        "They strongly preferred human verification calls to automated ones.")),
      fig(`<div class="plate">${h.img("rentletter/applicant-detail", "Applicant detail page showing what the applicant stated beside what the documents show")}</div>`, "Each fact appears as the applicant stated it and as the documents show it. Sample data."),
      sec("Decisions", decisions([
        ["The product reads, the realtor verifies", "Rentletter reads each document and matches it against what the applicant said. Verified only ever means a realtor confirmed it.", "An instant verified badge. The product never gives itself that word."],
        ["Fit judges what someone can pay now", "The score stays inside Ontario human rights rules and Reg 290/98. A strong newcomer with no history can still score well.", "Old history as a signal. A missing part is left out and never counted as zero."],
        ["People make the verification calls", "The team phones the employer and the previous landlord. Realtors told me they trust a person on the line.", "The speed and cost of automated calls."],
        ["A strong applicant is never wasted", "Strong applicants who lost a unit stay in the realtor's pipeline as already screened leads.", "Reach. Only applicants who agree are kept, and only for 60 days."],
      ])),
      sec("Result", ps("Rentletter is in a pilot with property management companies.")),
      fig(`<div class="plate" style="max-width:760px">${h.img("rentletter/report", "The report a landlord receives from the realtor, with invented demo data", { sizes: "(max-width: 700px) 100vw, 760px" })}</div>`, "The report a landlord receives. Every person on it is invented."),
    ].join("\n"),
  },

  /* ------------------------------------------------ Deka */
  {
    slug: "deka", t: 0.34, name: "Deka", eyebrow: "Melomaniac Labs, 2026",
    line: "A planner that works in 10 days at a time, because a week is too short.",
    desc: "Deka plans your next 10 days. You say what you want, like eight gym sessions, and it spreads that across your days.",
    lede: "A week is too short to plan anything real. Deka plans your next 10 days.",
    cta: [["Try Deka", "https://dekaapp.com"]],
    js: ["deka"],
    role: "Design and build.",
    timeline: "Built in September 2026.",
    team: "A solo project.",
    sig: () => sig("Ten days, spread", "Change how often you want something and watch it spread across the days. Day 10 is kept for the review.",
      `<div class="stage deka">
<div class="deka-goals">
<div class="deka-goal" data-n="5" style="--c:var(--deka-people)">See mom<button type="button" data-d="-1" aria-label="See mom, one fewer">−</button><output>5</output><button type="button" data-d="1" aria-label="See mom, one more">+</button></div>
<div class="deka-goal" data-n="8" style="--c:var(--deka-body)">Gym<button type="button" data-d="-1" aria-label="Gym, one fewer">−</button><output>8</output><button type="button" data-d="1" aria-label="Gym, one more">+</button></div>
<div class="deka-goal" data-n="3" style="--c:var(--deka-fun)">Write music<button type="button" data-d="-1" aria-label="Write music, one fewer">−</button><output>3</output><button type="button" data-d="1" aria-label="Write music, one more">+</button></div>
</div>
<div class="deka-days" role="img" aria-label="Ten days in a row with each goal's sessions spread across the first nine">${Array.from({ length: 10 }, (_, i) => `<div class="deka-day${i === 9 ? " is-review" : ""}"><b>${i + 1}</b></div>`).join("")}</div>
<div class="deka-meter"><span>16 sessions across 9 days</span><div><i></i></div></div>
<p class="small">The real Deka plans in conversation. This shows only the spreading, with a spacing rule written for this page.</p>
</div>`),
    body: (h) => [
      sec("Problem", ps("A week is too short to plan anything real.", "Seeing your mom five times or getting to the gym eight times doesn't fit inside seven days. It fits inside ten.").replace(' class="big"', ' class="big"')),
      phones(h, [
        ["deka/chat-goals", "The Deka chat, with three goals listed and a meter showing how full the days are", "I say what I want, and it shows how full the days get."],
        ["deka/confirm-card", "A proposed ten day plan in the Deka chat with Confirm and Tweak buttons", "It proposes a plan and waits for me to confirm it."],
        ["deka/ten-days", "The Deka days view, listing ten days with an icon for each session", "The ten days, with one icon for each session."],
        ["deka/goals", "The Deka goals view, with three goals and their progress", "Each goal keeps its own count of what is done."],
      ]).replace("</div></div>", '</div><p class="cap">Real screens from a local copy of the app. The goals are samples, and the replies come from its test mode.</p></div>'),
      sec("What I learned", ps("A plan only holds if the days aren't overfilled.", "So Deka shows how full the ten days are, and it suggests a trim when you ask for too much.")),
      sec("Decisions", decisions([
        ["Ten days, not seven", "Days 1 to 9 are for living the plan. Day 10 is the review.", "The familiar week. A deka never lines up with weekends."],
        ["Goals as counts", "You tell it what you want, like see mom five times or eight gym sessions. It spreads that across your days.", "Fine control up front. You adjust the plan once you can see it."],
        ["It asks before it changes anything", "Deka never assumes a session was missed. It asks in one short line and waits for the answer.", "Speed. A check in takes a reply."],
      ])),
      sec("Result", ps("Deka is live at dekaapp.com.")),
    ].join("\n"),
  },

  /* ------------------------------------------------ Noted */
  {
    slug: "noted", t: 0.44, name: "Noted", eyebrow: "Melomaniac Labs, 2026",
    line: "Voice notes for reviewing mixes, saved onto the waveform.",
    desc: "Noted is voice notes for reviewing mixes. Pause, say the note, and it is saved onto the waveform three seconds back.",
    lede: "Noted is voice notes for reviewing mixes. I pause, say the note, and it's saved onto the waveform.",
    cta: [["Try Noted", "https://notedbymm.com"]],
    js: ["noted"],
    role: "Design and build, on my own.",
    timeline: "July 2026 to present.",
    team: "A solo project, made for my own sessions.",
    sig: () => sig("Pause to leave a note", "Press pause where you hear a flaw. The note pins three seconds back, where the flaw was. No sound plays and no mic opens here.",
      `<div class="stage noted-stage">
<p class="eyebrow" style="color:var(--ink)">KMBZ (Heartless), 4:14</p>
<p class="noted-clock" aria-hidden="true">0:48</p>
<div class="noted-wave" tabindex="0" role="group" aria-label="Waveform. Drag or use the arrow keys to move through the mix"><canvas aria-hidden="true"></canvas></div>
<button class="noted-play" type="button" aria-label="Play"></button>
<p class="noted-state" aria-live="polite">Press play, then pause where you hear a flaw.</p>
<ul class="noted-notes" aria-label="Notes"></ul>
<p class="small" style="color:var(--ink)">The waveform is my track KMBZ (Heartless), released in 2024. The note text is sample text.</p>
</div>`),
    body: (h) => [
      sec("Problem", ps("When I review a mix I hear a flaw, stop, find my phone and type. By then I've lost the moment.")),
      phones(h, [
        ["noted/playing", "Noted while a mix plays, with a large clock above the waveform", "While the mix plays, the mic is off."],
        ["noted/paused-mic-open", "Noted paused, with the mic open and listening for a note", "Pausing opens the mic, and it hears the note."],
        ["noted/notes-on-waveform", "Noted with five notes marked along the waveform and listed below", "Notes sit on the waveform where the flaws were."],
      ]),
      sec("What I learned", ps(
        "I react a moment after I hear a flaw.",
        "So the pin lands three seconds before the pause, where the flaw was.",
        "The first version was dark, with seven controls on one screen. Using it in my own sessions cut it down to one colour and a larger clock.")),
      sec("Decisions", decisions([
        ["Pause to talk", "Playing means listening. Pausing opens the mic, and pressing play saves the note.", "A separate record button."],
        ["Three seconds back", "Each note is pinned three seconds before the pause.", "Exact timestamps. The pin marks the flaw, not the moment I reacted."],
        ["No screen needed", "Headphone and lock screen controls run a whole review.", "Reliability on a locked phone. The browser won't open the mic there, so it saves an empty flag I can fill within ten minutes."],
        ["A web app in one file", "Noted is a single file with no dependencies, and it works offline.", "What a native app could do. That would remove the empty flag."],
      ])),
      phones(h, [
        ["noted/landing", "The opening screen of Noted", "The opening screen."],
        ["noted/queue", "A queue of three tracks lined up in Noted", "Three of my tracks lined up for one session."],
      ]),
      sec("Result", ps("Noted is live at notedbymm.com. I use it to review my own mixes.")),
    ].join("\n"),
  },

  /* ------------------------------------------------ Taste Shape */
  {
    slug: "taste-shape", t: 0.56, name: "Taste Shape", eyebrow: "Melomaniac Labs, 2026",
    line: "A year of listening, turned into one printable 3D object.",
    desc: "Taste Shape turns a year of listening into one printable 3D object, using a sum of spherical harmonics with 165 coefficients.",
    lede: "Taste Shape turns a year of listening into one printable 3D object.",
    js: ["shape"],
    role: "Concept, mathematics and code.",
    timeline: "2026.",
    team: "A solo project.",
    sig: (h) => sig("The shape function in 3D", h.HAS_STL
      ? "This is my real shape, loaded from the printable model. Drag to turn it, or switch to a single mode of the function behind it."
      : "This is the shape function itself, drawn live. Each button is one of its modes. Drag to turn it.",
      `<div class="stage stage-night shape-stage no-print" tabindex="0" role="group" aria-label="A 3D shape. Drag, or use the arrow keys, to turn it"><canvas aria-hidden="true"></canvas>
<p class="shape-tag" aria-live="polite">l = 4, m = 2</p>
<div class="shape-ui"><div class="seg" role="group" aria-label="Which shape to show">${h.HAS_STL ? `<button type="button" data-mode="stl" data-src="/${h.STL}" data-label="My shape, 2026" aria-pressed="false">My shape</button>` : ""}${[[2, 0], [3, 3], [4, 2], [6, 4], [9, 6], [12, 8]].map(([l, m]) => `<button type="button" data-mode="${l},${m}" aria-pressed="${l === 4}" aria-label="Degree ${l}, order ${m}">${l}, ${m}</button>`).join("")}</div></div>
</div>
<div class="print-only plate plate-night">${h.img("taste-shape/shape", "A rendered taste shape, a glossy green closed surface with broad folded lobes")}</div>`,
      h.HAS_STL ? "" : `<p class="cap">My own 2026 shape will load here from its printable model file. Until then, the render below shows a finished shape.</p>`),
    body: (h) => [
      sec("Problem", ps("A year of listening usually comes back as a list.", "A list shows what I played. I wanted one object I could hold, made by a rule I could write down.")),
      fig(`<div class="plate plate-night">${h.img("taste-shape/shape", "A rendered taste shape, a glossy green closed surface with broad folded lobes", { sizes: "(max-width: 700px) 100vw, 900px" })}</div>`, "A rendered shape for one listener: 30% house, 20% hip hop, 20% Persian classical, 15% jazz, 10% ambient and 5% techno."),
      sec("What I learned", ps(
        "My first models were hand shaped meshes, one for each genre.",
        "Blending two genres meant stitching two meshes, and the surface tore at the join.",
        "That led to one function for every listener, built so no input can produce a broken shape.")),
      fig(`<div class="plate plate-night">${h.img("taste-shape/alphabet", "Six shapes, each a sphere deformed by a single vibration mode, from two broad lobes to many fine spikes")}</div>`, "Six single modes. Low degrees are broad lobes and high degrees are fine spikes, the way low and high frequencies behave in sound."),
      sec("Decisions", decisions([
        ["One rule for taste", "I set it as taste = (genre × activity) / time. Dividing by time works as a 90 day low pass filter.", "Reaction speed. One loud week barely moves the shape."],
        ["A sphere that rings", "The surface is a sum of spherical harmonics, degrees 2 to 12. That makes 165 coefficients.", "Fine detail. Stopping at degree 12 keeps the finest feature at 7.5 mm, so it prints."],
        ["The object can be read back", "The shape can be decoded back into genre shares, so it works as a record of a taste.", "Freedom to sculpt it for looks."],
        ["Genres assigned by hand", "I assigned genres from artists by hand. They are not measured from audio.", "Objectivity. The shape is only as good as my labels."],
      ])),
      fig(`<div class="plate plate-night">${h.img("taste-shape/genres-1", "Six genre shapes from ambient to R&B, growing more detailed")}${h.img("taste-shape/genres-2", "Six genre shapes from hip hop to metal, with stronger lobes and spikes")}</div>`, "Twelve genres through the same formula. The values are assigned by reasoning about how each genre sounds."),
      fig(`<div class="plate plate-night">${h.img("taste-shape/year", "Four shapes showing one simulated listener at month 0, 4, 8 and 12, growing sharper as the taste narrows")}</div>`, "A simulated listener over one year, drawn at the same scale."),
      sec("Result", stats([["493", "hours of my own listening went in"], ["165", "coefficients describe the surface"], ["7.5<small> mm</small>", "is the finest printable feature"]]) + `<p>The result is one printable object, my taste shape for 2026.</p>`),
    ].join("\n"),
  },

  /* ------------------------------------------------ Echoes */
  {
    slug: "echoes", t: 0.68, name: "Echoes", eyebrow: "Melomaniac Labs, 2026",
    line: "You keep every photo but never the song. Echoes saves a song to the place you heard it.",
    desc: "Echoes saves a song to the place you heard it. No likes, no counts, mutual connections only, and capture by audio recognition.",
    lede: "You keep every photo but never the song that was playing. Echoes saves a song to the place you heard it.",
    cta: [["Try Echoes", "https://echoesbymm.com"]],
    js: ["echoes"],
    role: "Design and build, on my own.",
    timeline: "July 2026 to present.",
    team: "I work alone. Friends in Toronto used it and told me what broke.",
    sig: (h) => sig("The Echoes map", "This is the real map of my Toronto echoes. Each one sends out a ripple. Tap near one to call it.",
      `<div class="stage echo-stage">${h.img("echoes/map-city", "A tilted 3D map of downtown Toronto in lime green, with album covers and echo counts pinned where songs were saved", { eager: true, sizes: "(max-width: 700px) 150vw, 1240px" })}<canvas aria-hidden="true"></canvas></div>`,
      `<p class="cap">${OSM}</p>`),
    body: (h) => [
      sec("Problem", ps("A song takes me back to one moment, more than any photo does.", "My phone keeps the photos from that moment and nothing I was hearing.")),
      phones(h, [
        ["echoes/capture-listening", "The Echoes capture screen, listening for a song", "One tap, and the phone names the song and the place."],
        ["echoes/echo-detail", "One echo, showing a song with its place and time", "An echo holds the song, the place and the time."],
        ["echoes/profile", "The Echoes profile screen with a grid of saved echoes", "My echoes as a grid. Counts show only to me."],
      ]),
      sec("What I learned", ps(
        "What people save is personal, so the product could not run on public numbers.",
        "Spotify limited apps in development mode to a handful of users, unless they had a registered company and around 250,000 monthly users. Song previews were also missing.",
        "So I rebuilt capture around audio recognition, and anyone can now sign up without a streaming account.",
        "Recognition works when the music is loud and close. In a crowded room it often misses, and I should have tested there before polishing the map.")),
      fig(`<div class="duo"><div class="plate">${h.img("echoes/landmark-cn-tower", "The CN Tower drawn in dark ink on the lime Echoes map", { sizes: "(max-width: 700px) 100vw, 620px" })}</div><div class="plate">${h.img("echoes/landmark-old-city-hall", "Old City Hall in Toronto drawn in dark ink among pale buildings", { sizes: "(max-width: 700px) 100vw, 620px" })}</div></div>`, `A memory forms around a tower or a square, so landmarks are drawn in ink and everything else recedes. ${OSM}`),
      sec("Decisions", decisions([
        ["No likes, no counts, no public numbers", "Nothing about anyone is shown to other people as a number. Your own totals are visible only to you.", "The growth loops that public numbers bring."],
        ["Mutual connections only", "There are no followers. Privacy is enforced at the database layer, and every share is private by default.", "Discovery. You can't browse strangers."],
        ["Hear the room, skip the login", "Capture listens for a few seconds and names the song. No streaming account is needed.", "Independence. Capture relies on an outside recognition service."],
        ["A map that remembers the way I do", "The map is detailed where I have echoes and pale everywhere else. That fog is computed on the phone.", "Time. The map took months that capture also needed."],
      ])),
      phones(h, [
        ["echoes/ceremony-sealed", "A shared echo arriving sealed, before it is opened", "An echo someone chose for you arrives sealed."],
        ["echoes/ceremony-place", "The map drifting in as a shared echo opens", "The place comes first, before anything is named."],
        ["echoes/ceremony-payoff", "The opened echo showing its song", "The song follows, with a photo or a note."],
      ]),
      phones(h, [
        ["echoes/study-fog", "Map study where detail appears only around saved echoes", "Fog shipped first, because it needs no history to work."],
        ["echoes/study-strata", "Map study where new echoes sit bright above older outlines", "Strata is a study where old echoes sink to an outline."],
        ["echoes/study-topography", "Map study where often visited places rise as terrain", "Topography is in test, and the places I return to rise."],
      ]),
      sec("Result", ps("Echoes is live at echoesbymm.com, and anyone can sign up.", "It runs on a map I render from open data, with every building at its real height.")),
      fig(`<div class="plate">${h.img("echoes/map-neighbourhood", "A closer view of the Echoes map at neighbourhood scale")}</div>`, `The map at neighbourhood scale. ${OSM}`),
      sec("Direction", ps("This part is a direction and is not built.", "I want Echoes to become a sonic journal that shows how your listening changes over time, and how you change with it. From there it moves toward sound and health.")),
    ].join("\n"),
  },

  /* ------------------------------------------------ Brand and installation */
  {
    slug: "brand-and-installation", t: 0.85, name: "Brand and installation work", short: "Brand work", long: true, eyebrow: "Melomaniac Studios, 2018 to present",
    line: "Original music for brands and fashion shows, and a room built from children's voices.",
    desc: "Original music by Armin Saber for brands, fashion shows and installations, including The Teach Project infinity room, UNTAMED and Porsche Canada.",
    lede: "I write original music for an event, product line, show or campaign. I also perform it live at fashion and runway shows.",
    js: ["room"],
    role: "Composer, producer and live performer.",
    timeline: "2018 to present.",
    team: "Commissioned through Melomaniac Studios, my studio.",
    sig: () => sig("The infinity room, as a drawing", "The Teach Project infinity room, drawn as a diagram. Move across it to look around. It is a drawing and no photograph of the room appears here.",
      `<div class="stage stage-night room-stage"><canvas role="img" aria-label="A drawing of a room repeating into depth, with a circle, a triangle and a square repeated in every layer"></canvas></div>`),
    body: (h) => [
      `<div class="more" style="margin-top:0"><p class="eyebrow">The most physical piece I have made</p><h2 class="display" style="margin-top:10px">The Teach Project</h2></div>`,
      sec("Problem", ps("The Teach Project is a Toronto non profit helping children.", "The piece had to be about the children its funds helped.")),
      sec("What I learned", ps("Their voices held enough material for a whole score.", "Every sound in the room began as a child's voice.")),
      sec("Decisions", decisions([
        ["An infinity room", "I built an infinity room where videos of the children its funds helped were mapped onto shapes.", "Portability. The piece lives in one room."],
        ["Only their voices", "The sound was made entirely from samples and frequencies of the children's voices. I pitched, stretched and chopped them into music.", "Every instrument I would normally reach for."],
      ])),
      sec("Result", ps("It is the most physical piece I have made.")),
      `<div class="more"><h2 class="display">Music for brands</h2>
<section class="piece"><h3>UNTAMED</h3><div class="sec-body">
<p class="big">Music for a fashion collection by Leyla Kashani.</p>
<p>I composed five pieces and played them live at the debut. Each one follows an idea the designer named, in the order the clothes make their argument.</p>
<ol class="chapters"><li><p class="ch-name">Alamut</p><p>Violin</p></li><li><p class="ch-name">She</p><p>Santoor, then heavy bass</p></li><li><p class="ch-name">We’re Here to Stay</p><p>Kamanche over modern layers</p></li><li><p class="ch-name">Parvaaz</p><p>Rising sequences</p></li><li><p class="ch-name">Untamed</p><p>All four, combined</p></li></ol>
<div class="duo untamed">${h.img("studio/untamed-1", "Two models in pleated black and red dresses from the UNTAMED collection, standing in a rocky landscape", { sizes: "(max-width: 700px) 100vw, 400px" })}${h.img("studio/untamed-2", "A model in a black outfit from the UNTAMED collection, standing in dry grass before mountains", { sizes: "(max-width: 700px) 100vw, 400px" })}</div>
<p class="small">Photographs from the UNTAMED campaign, by the designer's studio. They are not my work.</p>
</div></section>
<section class="piece"><h3>Porsche Canada</h3><div class="sec-body">
<p class="big">Original music for Porsche Canada.</p>
</div></section></div>`,
    ].join("\n"),
  },

  /* ------------------------------------------------ MELOMANIA */
  {
    slug: "melomania", t: 0.95, name: "MELOMANIA", eyebrow: "Live series since December 2023, and label",
    line: "My live series in Toronto, and the label for my own music.",
    desc: "MELOMANIA is Armin Saber's live series in Toronto. Every set is written for one night. His music is released on his own label.",
    lede: "MELOMANIA is my live series in Toronto. Every set is written by me for that one night.",
    cta: [["Visit melomania.ca", "https://melomania.ca"], ["Spotify", "https://open.spotify.com/artist/5cI5jeUkUKcKSvMs5DNKno"], ["Apple Music", "https://music.apple.com/us/artist/armin-saber/1690610771"], ["SoundCloud", "https://soundcloud.com/arminsaber"]],
    js: ["room"],
    role: "Composer, performer and organiser.",
    timeline: "The first MELOMANIA night was in December 2023.",
    team: "I write and perform every set.",
    sig: () => sig("The member card", "The MELOMANIA member card. Each one carries its holder's number. Move across it to turn it.",
      `<div class="stage stage-night card-stage"><div class="mcard" role="img" aria-label="A steel grey MELOMANIA member card numbered 047"><div class="mcard-sheen"></div><b>MELOMANIA</b><span>047</span></div></div>`),
    body: (h) => [
      sec("Problem", ps("I don't like playing other people's records.")),
      sec("What I learned", ps("A set written for one night can't be reused.", "So every MELOMANIA starts from nothing.")),
      sec("Decisions", decisions([
        ["A new set for every night", "I write the full set for each show and perform it once.", "Reuse. Each night costs a whole new body of music."],
        ["Only my own music", "I release only my own music, under my own label.", "A bigger catalogue. It grows only as fast as I write."],
        ["Members hear first", "Each night is invite only or open to members, and the member card carries its holder's number.", "Reach. Nights aren't opened to the public first."],
      ])),
      fig(`<div class="plate">${h.img("melomania/cards", "Three MELOMANIA member cards in steel blue, black and red, each with a number")}</div>`, "The member card in its three tiers."),
      sec("Result", ps("The first MELOMANIA night was in December 2023.", "My music is out on Spotify, Apple Music and SoundCloud.")),
    ].join("\n"),
  },
];

export const home = {
  desc: "Armin Saber is a product person who builds across software and music. Work from Wealthsimple, Rentletter and Melomaniac Studios, placed between logic and feeling.",
  line: "I'm a product person who builds across software and music.",
  results: [
    { num: "85%", text: "of tickets closed or routed by my triage agent, with none sent back" },
    { num: "66<small> to </small>88%", text: "card activation after the window moved from two weeks to four" },
    { num: "700<small> to </small>1,200", text: "cheque deposits a day, read from images at 95% accuracy" },
    { num: "35%", text: "household growth from the team whose referral funnel I owned" },
  ],
  groups: [
    { name: "Wealthsimple", meta: "Growth, 2024 to present", items: ["wealthsimple"] },
    { name: "Rentletter", meta: "My company", items: ["rentletter"] },
    { name: "Melomaniac Studios", meta: "My studio since 2018", note: "Melomaniac Labs is its music technology arm. The studio also makes music for brands and runs my live series and label.",
      items: ["deka", "noted", "taste-shape", "echoes", { line: "Manifold turns any audio into a reactive 3D sculpture.", label: "Open Manifold", href: "https://melomaniacstudios.com/#manifold" }, "brand-and-installation", "melomania"] },
  ],
  earlier: {
    name: "Pahk Solutions", meta: "2022 to 2024",
    paras: [
      "A sustainability startup I joined as the fourth hire during undergrad. I was its product manager and business development lead.",
      "Clients included J&amp;J, Honda and the cities of Guelph, Brampton and Toronto. I closed Guelph and Brampton myself.",
      "To map Guelph, I used a biology tool built for measuring cell density to calculate bike lane and sidewalk density. It saved the team thousands of dollars and months of mapping.",
    ],
  },
  contact: "Email is the fastest way to reach me.",
};
