// Noted. The product's one rule, without sound: playing means listening,
// pausing opens the mic, and the note is pinned three seconds before the
// pause. Drag the waveform to scrub. The waveform is my own track, KMBZ
// (Heartless), read from precomputed peaks. The note text is sample text;
// no audio plays and no mic opens.
whenStyled(() => {
  const root = document.querySelector(".noted-stage");
  if (!root) return;
  const wave = root.querySelector(".noted-wave"), canvas = wave.querySelector("canvas"), ctx = canvas.getContext("2d");
  const clock = root.querySelector(".noted-clock"), state = root.querySelector(".noted-state"), play = root.querySelector(".noted-play"), list = root.querySelector(".noted-notes");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const INK = getComputedStyle(document.body).getPropertyValue("--ink").trim();
  const DUR = 254.7, BACK = 3;
  const SAMPLES = ["Vocal sits too far back here", "Snare needs more room", "Bass and kick fight in this bar", "Bring the pad down a touch", "This fill arrives a beat late"];
  let notes = [{ t: 32, text: "Kick needs more click to cut through" }, { t: 103, text: "Vocal needs more air on top" }];
  let pos = 48, playing = false, listening = false, pending = null, raf = 0, last = 0, w = 0, h = 0, used = 0, visible = false, started = false;

  let peaks = null;
  fetch("/assets/data/noted-peaks.json").then((r) => r.json()).then((d) => { peaks = d.peaks; draw(); }).catch(() => {});
  const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

  function size() {
    const r = wave.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    w = r.width; h = r.height; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); draw();
  }
  function draw() {
    ctx.clearRect(0, 0, w, h);
    const top = 22, mid = top + (h - top) / 2, max = (h - top) / 2 - 2, px = (pos / DUR) * w;
    ctx.fillStyle = INK;
    // drawn as Noted draws it: bars on a 3px pitch, each the loudest peak it covers
    const N = peaks ? Math.min(peaks.length, Math.floor(w / 3)) : 0, step = w / N;
    for (let i = 0; i < N; i++) {
      let p = 0;
      for (let k = Math.floor((i / N) * peaks.length), e = Math.floor(((i + 1) / N) * peaks.length); k < e; k++) p = Math.max(p, peaks[k] / 100);
      const a = Math.max(1, Math.pow(p, 0.7) * max);
      ctx.globalAlpha = (i + 0.5) * step <= px ? 1 : 0.32; ctx.fillRect(i * step, mid - a, step - 1.2, a * 2);
    }
    ctx.globalAlpha = 1; ctx.fillRect(px - 1, top - 4, 2, h - top + 4);
    for (const n of notes.concat(pending ? [pending] : [])) { ctx.beginPath(); ctx.arc((n.t / DUR) * w, 9, n === pending ? 7 : 5.5, 0, 6.2832); n === pending ? (ctx.lineWidth = 2, ctx.strokeStyle = INK, ctx.stroke()) : ctx.fill(); }
    clock.textContent = fmt(pos);
  }
  function renderNotes() {
    list.innerHTML = "";
    for (const n of [...notes].sort((a, b) => a.t - b.t)) { const li = document.createElement("li"), tm = document.createElement("time"), sp = document.createElement("span"); tm.textContent = fmt(n.t); sp.textContent = n.text; li.append(tm, sp); list.append(li); }
  }
  function setState() {
    root.classList.toggle("is-listening", listening);
    play.setAttribute("aria-label", playing ? "Pause and leave a note" : "Play");
    play.innerHTML = playing ? '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3" width="5" height="18" rx="1.5" fill="currentColor"/><rect x="14" y="3" width="5" height="18" rx="1.5" fill="currentColor"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5v17l14-8.500z" fill="currentColor"/></svg>';
    state.textContent = listening ? `The mic is open. Your note pins at ${fmt(pending.t)}, three seconds back.` : playing ? "Playing. The mic is off." : "Press play, then pause where you hear a flaw.";
  }
  function tick(now) {
    raf = 0; if (!playing || !visible) return;
    pos += Math.min(0.1, (now - last) / 1000); last = now;
    if (pos >= DUR) { pos = 0; }
    draw(); raf = requestAnimationFrame(tick);
  }
  function go() { if (!raf && playing && visible) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  play.addEventListener("click", () => {
    started = true;
    if (playing) { playing = false; listening = true; pending = { t: Math.max(0, pos - BACK) }; }
    else { if (listening) { notes.push({ t: pending.t, text: SAMPLES[used++ % SAMPLES.length] }); pending = null; listening = false; renderNotes(); } playing = true; go(); }
    setState(); draw();
  });
  let drag = false;
  const seek = (e) => { const r = wave.getBoundingClientRect(); pos = Math.max(0, Math.min(DUR - 0.1, ((e.clientX - r.left) / r.width) * DUR)); draw(); };
  wave.addEventListener("pointerdown", (e) => { drag = true; wave.setPointerCapture(e.pointerId); seek(e); });
  wave.addEventListener("pointermove", (e) => drag && seek(e));
  wave.addEventListener("pointerup", () => (drag = false)); wave.addEventListener("pointercancel", () => (drag = false));
  wave.addEventListener("keydown", (e) => { const d = e.key === "ArrowRight" ? 5 : e.key === "ArrowLeft" ? -5 : 0; if (d) { e.preventDefault(); pos = Math.max(0, Math.min(DUR - 0.1, pos + d)); draw(); } });
  new ResizeObserver(size).observe(wave);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !started && !still) { started = true; playing = true; setState(); } go(); }, { threshold: 0.4 }).observe(root);
  renderNotes(); setState(); size();
});
