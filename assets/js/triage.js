// Wealthsimple. Tickets flow through the triage diagram in the pilot's
// real proportions: 2,000 tickets, 15% closed, 70% routed, 15% to a person.
// Each dot is 50 tickets. The boxes are HTML; the canvas only draws the
// connectors and the dots between them.
whenStyled(() => {
  const root = document.querySelector(".tri-grid");
  if (!root) return;
  const canvas = root.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const q = (s) => root.querySelector(s);
  const el = { queue: q(".tri-queue"), agent: q(".tri-agent"), ins: [...root.querySelectorAll(".tri-in .tri-box")], note: q(".tri-note"), outs: [...root.querySelectorAll(".tri-out .tri-box")] };
  const counts = el.outs.map((o) => o.querySelector(".tri-count"));
  const labels = ["closed by the agent", "routed to the right team", "handed to a person"];
  const replay = document.querySelector("[data-tri-replay]");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const css = getComputedStyle(document.body);
  const INK = css.getPropertyValue("--ink").trim(), ACC = css.getPropertyValue("--accent").trim(), RULE = css.getPropertyValue("--muted").trim();
  const PER = 50, DOTS = [6, 28, 6];
  let w = 0, h = 0, routes = [], lines = [], dots = [], t0 = 0, raf = 0, done = [0, 0, 0], seen = false;

  const rect = (e) => { const a = e.getBoundingClientRect(), b = root.getBoundingClientRect(); return { l: a.left - b.left, t: a.top - b.top, r: a.right - b.left, b: a.bottom - b.top, cx: (a.left + a.right) / 2 - b.left, cy: (a.top + a.bottom) / 2 - b.top }; };
  // an elbowed connector from a to b: sideways when b sits to the right, else downward
  function link(a, b) {
    if (b.l > a.r - 4) { const mx = (a.r + b.l) / 2; return [[a.r, a.cy], [mx, a.cy], [mx, b.cy], [b.l, b.cy]]; }
    if (b.t > a.b - 4) { const my = (a.b + b.t) / 2; return [[a.cx, a.b], [a.cx, my], [b.cx, my], [b.cx, b.t]]; }
    return [[a.cx, a.t], [a.cx, b.b]];
  }
  const len = (p) => p.slice(1).reduce((s, c, i) => s + Math.hypot(c[0] - p[i][0], c[1] - p[i][1]), 0);
  function at(p, d) {
    for (let i = 1; i < p.length; i++) {
      const L = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
      if (d <= L || i === p.length - 1) { const k = L ? Math.min(1, d / L) : 0; return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k]; }
      d -= L;
    }
  }

  function layout() {
    const b = root.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    w = b.width; h = b.height;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const Q = rect(el.queue), A = rect(el.agent), N = rect(el.note);
    const stacked = A.t > Q.b - 4;
    const main = stacked ? [[Q.cx, Q.b], [A.cx, A.t]] : link(Q, A);
    lines = [main, ...el.ins.map((e) => { const r = rect(e); return [[r.cx, r.b], [r.cx, A.t]]; })];
    if (!stacked) lines.push([[N.cx, N.t], [N.cx, A.b]]);
    routes = el.outs.map((e) => {
      const O = rect(e);
      // stacked: the three outcomes hang off one rail down the left edge
      const b = stacked ? [[A.cx, A.b], [A.cx, A.b + 13], [O.l - 14, A.b + 13], [O.l - 14, O.cy], [O.l, O.cy]] : link(A, O);
      return { a: main, b, la: len(main), lb: len(b) };
    });
    lines.push(...routes.map((r) => r.b));
    paint(performance.now());
  }

  function paint(now) {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = RULE; ctx.lineWidth = 1; ctx.globalAlpha = 0.55; ctx.lineJoin = "round";
    for (const p of lines) { ctx.beginPath(); p.forEach((c, i) => (i ? ctx.lineTo(c[0], c[1]) : ctx.moveTo(c[0], c[1]))); ctx.stroke(); }
    ctx.globalAlpha = 1;
    let live = false;
    for (const d of dots) {
      const t = (now - t0) / 1000 - d.delay;
      if (t < 0) { live = true; continue; }
      const r = routes[d.k], SPEED = 190, HOLD = 0.35;
      const ta = r.la / SPEED, tb = r.lb / SPEED;
      let p;
      if (t < ta) p = at(r.a, t * SPEED);
      else if (t < ta + HOLD) p = r.a[r.a.length - 1];
      else if (t < ta + HOLD + tb) p = at(r.b, (t - ta - HOLD) * SPEED);
      else { if (!d.in) { d.in = true; done[d.k]++; counts[d.k].textContent = `${(done[d.k] * PER).toLocaleString("en-CA")} ${labels[d.k]}`; } continue; }
      live = true;
      ctx.fillStyle = t < ta + HOLD ? INK : ACC;
      ctx.beginPath(); ctx.arc(p[0], p[1], 4.5, 0, 6.2832); ctx.fill();
    }
    return live;
  }
  function frame(now) { raf = paint(now) ? requestAnimationFrame(frame) : 0; }

  function finish() { dots = []; done = DOTS.slice(); counts.forEach((c, k) => (c.textContent = `${(DOTS[k] * PER).toLocaleString("en-CA")} ${labels[k]}`)); paint(0); }
  function run() {
    if (still) return finish();
    done = [0, 0, 0]; counts.forEach((c, k) => (c.textContent = `0 ${labels[k]}`));
    // interleave so the three outcomes fill in proportion, not one after another
    const order = [];
    for (let i = 0; i < 40; i++) order.push(i % 7 === 0 && order.filter((k) => k === 0).length < 6 ? 0 : i % 7 === 3 && order.filter((k) => k === 2).length < 6 ? 2 : 1);
    dots = order.map((k, i) => ({ k, delay: i * 0.16, in: false }));
    t0 = performance.now();
    if (!raf) raf = requestAnimationFrame(frame);
  }

  new ResizeObserver(layout).observe(root);
  document.fonts?.ready.then(layout);
  new IntersectionObserver(([e], io) => { if (e.isIntersecting && !seen) { seen = true; run(); io.disconnect(); } }, { threshold: 0.3 }).observe(root);
  replay?.addEventListener("click", run);
  addEventListener("beforeprint", finish);
  layout();
  if (still) finish();
});

// Card activation: the window moves from two weeks to four and the share
// of activated cards moves from 66 to 88 in a hundred.
whenStyled(() => {
  const root = document.querySelector(".act");
  if (!root) return;
  const num = root.querySelector(".num"), cards = [...root.querySelectorAll(".act-cards i")], btns = [...document.querySelectorAll("[data-act]")];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let cur = 66, raf = 0;
  function show(v) { num.textContent = Math.round(v) + "%"; cards.forEach((c, i) => c.classList.toggle("on", i < Math.round(v))); }
  function go(to) {
    btns.forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.act === to)));
    cancelAnimationFrame(raf);
    if (still) return show((cur = to));
    const from = cur, t0 = performance.now();
    const step = (now) => { const k = Math.min(1, (now - t0) / 1400), e = 1 - Math.pow(1 - k, 3); cur = from + (to - from) * e; show(cur); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  }
  btns.forEach((b) => b.addEventListener("click", () => go(+b.dataset.act)));
  show(66);
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); setTimeout(() => go(88), 500); } }, { threshold: 0.6 }).observe(root);
  addEventListener("beforeprint", () => { cancelAnimationFrame(raf); show((cur = 88)); });
});
