// The Teach Project. A drawing of an infinity room: the same frame and the
// same few shapes repeated into depth, the way mirrors facing each other
// repeat a room. It is a diagram, not a photograph. Moving across it
// shifts the point the room recedes to.
whenStyled(() => {
  const stage = document.querySelector(".room-stage");
  if (!stage) return;
  const canvas = stage.querySelector("canvas"), ctx = canvas.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const css = getComputedStyle(document.body), INK = css.getPropertyValue("--night-ink").trim(), ACC = css.getPropertyValue("--accent").trim();
  let w = 0, h = 0, tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, visible = false, t0 = performance.now();
  function size() { const r = stage.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2); w = r.width; h = r.height; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); draw(0); }
  function shape(kind, x, y, s) {
    ctx.beginPath();
    if (kind === 0) ctx.arc(x, y, s, 0, 6.2832);
    else if (kind === 1) { ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.92, y + s * 0.72); ctx.lineTo(x - s * 0.92, y + s * 0.72); ctx.closePath(); }
    else ctx.rect(x - s * 0.82, y - s * 0.82, s * 1.64, s * 1.64);
    ctx.stroke();
  }
  function draw(time) {
    ctx.clearRect(0, 0, w, h);
    const LAYERS = 16, vx = w / 2 + cx * w * 0.22, vy = h / 2 + cy * h * 0.22, drift = still ? 0 : (time * 0.00012) % 1;
    for (let i = LAYERS; i >= 0; i--) {
      const z = (i + drift) / LAYERS, k = Math.pow(1 - z, 2.1);            // 1 at the glass, 0 at the vanishing point
      const x = vx + (w / 2 - vx) * k, y = vy + (h / 2 - vy) * k, fw = w * 0.94 * k, fh = h * 0.9 * k;
      ctx.globalAlpha = Math.min(1, k * 1.4) * 0.85; ctx.lineWidth = Math.max(0.6, 1.6 * k);
      ctx.strokeStyle = INK; ctx.strokeRect(x - fw / 2, y - fh / 2, fw, fh);
      ctx.strokeStyle = ACC;
      const s = Math.min(fw, fh) * 0.13;
      shape(0, x - fw * 0.27, y + fh * 0.08, s); shape(1, x, y - fh * 0.1, s * 1.1); shape(2, x + fw * 0.27, y + fh * 0.1, s * 0.9);
    }
    ctx.globalAlpha = 1;
  }
  function frame(now) { raf = 0; if (!visible) return; cx += (tx - cx) * 0.06; cy += (ty - cy) * 0.06; draw(now - t0); raf = requestAnimationFrame(frame); }
  stage.addEventListener("pointermove", (e) => { const r = stage.getBoundingClientRect(); tx = ((e.clientX - r.left) / r.width - 0.5) * 2; ty = ((e.clientY - r.top) / r.height - 0.5) * 2; if (still) { cx = tx; cy = ty; draw(0); } });
  stage.addEventListener("pointerleave", () => { tx = ty = 0; });
  new ResizeObserver(size).observe(stage);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting && !still; if (visible && !raf) raf = requestAnimationFrame(frame); }).observe(stage);
  size();
});

// MELOMANIA. The member card, turning under the pointer.
whenStyled(() => {
  const stage = document.querySelector(".card-stage");
  if (!stage) return;
  const card = stage.querySelector(".mcard"), sheen = stage.querySelector(".mcard-sheen");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let tx = 0.25, ty = -0.2, cx = 0, cy = 0, raf = 0, visible = false, idle = true, t0 = performance.now();
  function apply() { card.style.transform = `rotateY(${(cx * 16).toFixed(2)}deg) rotateX(${(-cy * 12).toFixed(2)}deg)`; sheen.style.transform = `translate3d(${(cx * 34).toFixed(1)}%,${(cy * 10).toFixed(1)}%,0)`; }
  function frame(now) {
    raf = 0; if (!visible) return;
    if (idle) { const t = (now - t0) / 1000; tx = Math.sin(t * 0.5) * 0.55; ty = Math.cos(t * 0.37) * 0.3; }
    cx += (tx - cx) * 0.07; cy += (ty - cy) * 0.07; apply(); raf = requestAnimationFrame(frame);
  }
  stage.addEventListener("pointermove", (e) => { const r = stage.getBoundingClientRect(); idle = false; tx = ((e.clientX - r.left) / r.width - 0.5) * 2; ty = ((e.clientY - r.top) / r.height - 0.5) * 2; if (still) { cx = tx; cy = ty; apply(); } });
  stage.addEventListener("pointerleave", () => { idle = true; t0 = performance.now(); });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting && !still; if (visible && !raf) raf = requestAnimationFrame(frame); }).observe(stage);
  cx = tx; cy = ty; apply();
});
