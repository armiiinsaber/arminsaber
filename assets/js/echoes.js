// Echoes. The real map render, with a ripple leaving each echo on it.
// Positions are the echoes in the render itself. The rings use the
// product's own ripple curve (cubic-bezier(0.16, 1, 0.3, 1), scale 0.22
// to 1) and are flattened to sit on the tilted ground.
whenStyled(() => {
  const stage = document.querySelector(".echo-stage");
  if (!stage) return;
  const img = stage.querySelector("img"), canvas = stage.querySelector("canvas"), ctx = canvas.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // x, y as fractions of the 3:2 render
  const ECHOES = [[0.396, 0.029], [0.24, 0.073], [0.179, 0.14], [0.3, 0.128], [0.405, 0.134], [0.291, 0.173], [0.258, 0.367], [0.54, 0.369], [0.343, 0.061], [0.358, 0.129], [0.455, 0.254], [0.254, 0.298]];
  const INK = getComputedStyle(document.body).getPropertyValue("--night").trim();
  const POS = [0.32, 0.22]; // matches object-position in the stylesheet
  let w = 0, h = 0, pts = [], ripples = [], raf = 0, visible = false, next = 0;

  // the product's easing, solved numerically once into a table
  const ease = (() => {
    const bz = (t, a, b) => 3 * a * (1 - t) * (1 - t) * t + 3 * b * (1 - t) * t * t + t * t * t;
    const tab = [];
    for (let i = 0; i <= 100; i++) { let lo = 0, hi = 1; for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2; bz(m, 0.16, 0.3) < i / 100 ? (lo = m) : (hi = m); } tab.push(bz(lo, 1, 1)); }
    return (x) => tab[Math.max(0, Math.min(100, Math.round(x * 100)))];
  })();

  function size() {
    const r = stage.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    w = r.width; h = r.height;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // object-fit: cover, so map render fractions into the cropped box
    const s = Math.max(w / 3, h / 2), iw = 3 * s, ih = 2 * s;
    const ox = (w - iw) * POS[0], oy = (h - ih) * POS[1];
    pts = ECHOES.map(([x, y]) => [ox + x * iw, oy + y * ih, s]);
    if (still) drawStill();
  }
  function ring(x, y, r, a) {
    ctx.globalAlpha = a; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.52, 0, 0, 6.2832); ctx.stroke();
  }
  function drawStill() {
    ctx.clearRect(0, 0, w, h); ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
    for (const [x, y, s] of pts) { ring(x, y, s * 0.05, 0.5); ring(x, y, s * 0.1, 0.25); }
    ctx.globalAlpha = 1;
  }
  function emit(i, now) { ripples.push({ i, t0: now }); }
  function frame(now) {
    raf = 0;
    if (!visible) return;
    if (now > next) { emit(Math.floor(Math.random() * pts.length), now); next = now + 900 + Math.random() * 900; }
    ctx.clearRect(0, 0, w, h); ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
    ripples = ripples.filter((r) => now - r.t0 < 5200);
    for (const r of ripples) {
      const [x, y, s] = pts[r.i];
      for (let k = 0; k < 3; k++) {
        const t = (now - r.t0 - k * 600) / 4000;
        if (t <= 0 || t >= 1) continue;
        const e = ease(t);
        ring(x, y, s * 0.2 * (0.22 + 0.78 * e), 0.75 * (1 - t) * (1 - t));
      }
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(frame);
  }
  stage.addEventListener("pointerdown", (e) => {
    if (still) return;
    const b = stage.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    let best = 0, d = Infinity;
    pts.forEach((p, i) => { const dd = Math.hypot(p[0] - x, p[1] - y); if (dd < d) { d = dd; best = i; } });
    emit(best, performance.now());
  });
  new ResizeObserver(size).observe(stage);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting && !still; if (visible && !raf) raf = requestAnimationFrame(frame); }, { threshold: 0.15 }).observe(stage);
  addEventListener("beforeprint", drawStill);
  size();
});
