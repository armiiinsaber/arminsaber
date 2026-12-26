// The home page spectrum. A line that starts ruled and flat at the logic
// end and loosens into a wave toward feeling. Projects sit on it.
// Hover, drag, touch or focus moves along it; the panel below follows.
// One canvas, eight transforms a frame, nothing written to the root.
(() => {
  const stage = document.querySelector(".sp-stage");
  if (!stage) return;
  document.documentElement.classList.remove("no-js");
  const canvas = stage.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const nodes = [...stage.querySelectorAll(".sp-node")];
  const panels = [...document.querySelectorAll(".sp-panel")];
  const ts = nodes.map((n) => parseFloat(n.parentElement.style.getPropertyValue("--t")));
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const css = getComputedStyle(document.documentElement);
  const C = { logic: css.getPropertyValue("--logic").trim(), feeling: css.getPropertyValue("--feeling").trim(), rule: css.getPropertyValue("--rule").trim() };
  const PAD = 14;
  let w = 0, h = 0, dpr = 1, active = -1, visible = true, raf = 0, grad = null;

  const amp = (u) => Math.pow(Math.max(0, u - 0.08) / 0.92, 1.7) * Math.min(30, h * 0.26);
  const wave = (u, time) =>
    amp(u) * (Math.sin(u * 15 - time * 0.9) * 0.62 + Math.sin(u * 31 + time * 0.6) * 0.26 + Math.sin(u * 7.3 - time * 0.35) * 0.3);

  function size() {
    const r = stage.getBoundingClientRect();
    w = r.width; h = r.height; dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    grad = ctx.createLinearGradient(PAD, 0, w - PAD, 0);
    grad.addColorStop(0, C.logic); grad.addColorStop(1, C.feeling);
    draw(still ? 2 : performance.now() / 1000);
  }

  function draw(time) {
    ctx.clearRect(0, 0, w, h);
    const mid = h / 2, span = w - PAD * 2;
    // ruled ticks: measured at the logic end, gone by the middle
    ctx.lineWidth = 1; ctx.strokeStyle = C.logic;
    const step = span / Math.round(span / 12);
    for (let x = 0, i = 0; x <= span * 0.55; x += step, i++) {
      const u = x / span;
      ctx.globalAlpha = Math.max(0, 0.5 * (1 - u / 0.55));
      const len = i % 5 === 0 ? 12 : 6;
      ctx.beginPath(); ctx.moveTo(PAD + x, mid - len); ctx.lineTo(PAD + x, mid + len); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.lineWidth = 2; ctx.strokeStyle = grad; ctx.lineJoin = "round"; ctx.lineCap = "round";
    ctx.beginPath();
    for (let x = 0; x <= span; x += 3) {
      const y = mid + wave(x / span, time);
      x ? ctx.lineTo(PAD + x, y) : ctx.moveTo(PAD + x, y);
    }
    ctx.stroke();
    for (let i = 0; i < nodes.length; i++) nodes[i].style.transform = `translate3d(0,${wave(ts[i], time).toFixed(1)}px,0)`;
  }

  function loop(ms) {
    raf = 0;
    if (!visible) return;
    draw(ms / 1000);
    raf = requestAnimationFrame(loop);
  }
  const start = () => { if (!still && !raf && visible) raf = requestAnimationFrame(loop); };

  function setActive(i) {
    if (i === active) return;
    active = i;
    nodes.forEach((n, k) => n.setAttribute("aria-current", k === i ? "true" : "false"));
    panels.forEach((p, k) => p.classList.toggle("is-on", k === i));
  }
  function nearest(clientX) {
    const r = stage.getBoundingClientRect();
    const u = (clientX - r.left - PAD) / (r.width - PAD * 2);
    let best = 0, d = 9;
    ts.forEach((t, i) => { const dd = Math.abs(t - u); if (dd < d) { d = dd; best = i; } });
    return best;
  }

  stage.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" || e.buttons || e.pointerType === "touch") setActive(nearest(e.clientX)); });
  stage.addEventListener("pointerdown", (e) => setActive(nearest(e.clientX)));
  nodes.forEach((n, i) => {
    n.addEventListener("focus", () => setActive(i));
    // on touch the first tap selects; the panel's button opens the page
    n.addEventListener("click", (e) => { if (matchMedia("(hover: none)").matches) e.preventDefault(); });
    n.addEventListener("keydown", (e) => {
      const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (d && nodes[i + d]) { e.preventDefault(); nodes[i + d].focus(); }
    });
  });

  new IntersectionObserver(([en]) => { visible = en.isIntersecting; start(); }).observe(stage);
  document.addEventListener("visibilitychange", () => { visible = !document.hidden; start(); });
  new ResizeObserver(size).observe(stage);
  setActive(0);
  size();
  start();
})();
