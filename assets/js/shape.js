// Taste Shape. A small WebGL viewer with no library behind it.
// It draws the shape function itself, r = R exp(u), where u is a real
// spherical harmonic, so each mode of the alphabet is computed live. When
// the printable STL is present it loads that as "my shape".
// Drag to turn. On touch, sideways turns and vertical still scrolls.
whenStyled(() => {
  const stage = document.querySelector(".shape-stage");
  if (!stage) return;
  const canvas = stage.querySelector("canvas");
  const gl = canvas.getContext("webgl", { antialias: true, alpha: false, powerPreference: "low-power" });
  if (!gl) { stage.classList.add("no-gl"); return; }
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = matchMedia("(max-width: 700px)").matches;
  const NT = small ? 72 : 110, NP = NT * 2, COLS = NP + 1, COUNT = (NT + 1) * COLS;

  const vs = `attribute vec3 p; attribute vec3 n; uniform mat3 R; uniform vec2 S; varying vec3 vN; varying vec3 vP;
    void main(){ vec3 q = R * p; vN = R * n; vP = q; float z = 1.0 / (1.0 - q.z * 0.16); gl_Position = vec4(q.x * S.x * z, q.y * S.y * z, -q.z * 0.3, 1.0); }`;
  const fs = `precision mediump float; varying vec3 vN; varying vec3 vP;
    void main(){ vec3 N = normalize(vN); vec3 V = vec3(0.0, 0.0, 1.0);
      vec3 L1 = normalize(vec3(-0.45, 0.75, 0.6)); vec3 L2 = normalize(vec3(0.7, -0.2, 0.5));
      float d1 = max(dot(N, L1), 0.0) * 0.75 + 0.25; float d2 = max(dot(N, L2), 0.0);
      vec3 base = vec3(0.56, 0.84, 0.22);
      vec3 c = base * (0.16 + 0.80 * d1 * d1 + 0.16 * d2);
      float s1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 70.0); float s2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 24.0);
      float f = pow(1.0 - max(N.z, 0.0), 2.5);
      c += vec3(1.0, 1.0, 0.92) * (s1 * 0.55 + s2 * 0.10); c = mix(c, c * vec3(0.30, 0.42, 0.16), f * 0.7);
      gl_FragColor = vec4(pow(c, vec3(0.9)), 1.0); }`;
  const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(prog); gl.useProgram(prog);
  const aP = gl.getAttribLocation(prog, "p"), aN = gl.getAttribLocation(prog, "n"), uR = gl.getUniformLocation(prog, "R"), uS = gl.getUniformLocation(prog, "S");
  gl.enable(gl.DEPTH_TEST); gl.clearColor(0.0706, 0.0784, 0.0627, 1);

  // ---- the sphere grid and the harmonics on it ----
  const dir = new Float32Array(COUNT * 3), cosT = new Float32Array(NT + 1), phi = new Float32Array(COLS);
  for (let i = 0; i <= NT; i++) { const th = (i / NT) * Math.PI; cosT[i] = Math.cos(th); for (let j = 0; j < COLS; j++) { const ph = (j / NP) * 2 * Math.PI, k = (i * COLS + j) * 3; phi[j] = ph; dir[k] = Math.sin(th) * Math.cos(ph); dir[k + 1] = Math.cos(th); dir[k + 2] = Math.sin(th) * Math.sin(ph); } }
  const idx = new Uint16Array(NT * NP * 6);
  for (let i = 0, o = 0; i < NT; i++) for (let j = 0; j < NP; j++) { const a = i * COLS + j, b = a + COLS; idx[o++] = a; idx[o++] = a + 1; idx[o++] = b; idx[o++] = b; idx[o++] = a + 1; idx[o++] = b + 1; }
  function legendre(l, m, x) {
    let pmm = 1; const s = Math.sqrt(Math.max(0, 1 - x * x));
    for (let i = 1; i <= m; i++) pmm *= -(2 * i - 1) * s;
    if (l === m) return pmm;
    let p1 = x * (2 * m + 1) * pmm; if (l === m + 1) return p1;
    let p = 0; for (let k = m + 2; k <= l; k++) { p = (x * (2 * k - 1) * p1 - (k + m - 1) * pmm) / (k - m); pmm = p1; p1 = p; }
    return p;
  }
  // log radius u for one mode, scaled so its peak is `amp`
  function mode(l, m, amp) {
    const u = new Float32Array(COUNT); let max = 0;
    for (let i = 0; i <= NT; i++) { const P = legendre(l, m, cosT[i]); for (let j = 0; j < COLS; j++) { const v = P * Math.cos(m * phi[j]); u[i * COLS + j] = v; if (Math.abs(v) > max) max = Math.abs(v); } }
    for (let k = 0; k < COUNT; k++) u[k] = (u[k] / max) * amp;
    return u;
  }
  const pos = new Float32Array(COUNT * 3), nor = new Float32Array(COUNT * 3);
  function build(u) {
    for (let k = 0; k < COUNT; k++) { const r = Math.exp(u[k]) * 0.62; pos[k * 3] = dir[k * 3] * r; pos[k * 3 + 1] = dir[k * 3 + 1] * r; pos[k * 3 + 2] = dir[k * 3 + 2] * r; }
    for (let i = 0; i <= NT; i++) for (let j = 0; j < COLS; j++) {
      const k = (i * COLS + j) * 3;
      if (i === 0 || i === NT) { nor[k] = 0; nor[k + 1] = i ? -1 : 1; nor[k + 2] = 0; continue; }
      const jl = ((j - 1 + NP) % NP), jr = (j + 1) % NP;
      const a = (i * COLS + jl) * 3, b = (i * COLS + jr) * 3, c = ((i - 1) * COLS + j) * 3, d = ((i + 1) * COLS + j) * 3;
      const ax = pos[b] - pos[a], ay = pos[b + 1] - pos[a + 1], az = pos[b + 2] - pos[a + 2];
      const bx = pos[d] - pos[c], by = pos[d + 1] - pos[c + 1], bz = pos[d + 2] - pos[c + 2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const L = Math.hypot(nx, ny, nz) || 1;
      nor[k] = nx / L; nor[k + 1] = ny / L; nor[k + 2] = nz / L;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, bufP); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufN); gl.bufferData(gl.ARRAY_BUFFER, nor, gl.DYNAMIC_DRAW);
  }
  const bufP = gl.createBuffer(), bufN = gl.createBuffer(), bufI = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufI); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);

  // ---- the STL, when it is there ----
  let stl = null, showStl = false;
  async function loadStl(src) {
    const buf = await (await fetch(src)).arrayBuffer(), dv = new DataView(buf), n = dv.getUint32(80, true);
    if (84 + n * 50 !== buf.byteLength) throw new Error("not a binary STL");
    const P = new Float32Array(n * 9), N = new Float32Array(n * 9); const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let t = 0, o = 84; t < n; t++, o += 50) for (let v = 0; v < 9; v++) { const x = dv.getFloat32(o + 12 + v * 4, true); P[t * 9 + v] = x; if (x < lo[v % 3]) lo[v % 3] = x; if (x > hi[v % 3]) hi[v % 3] = x; }
    const c = lo.map((l, i) => (l + hi[i]) / 2), s = 1.5 / Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
    for (let t = 0; t < n; t++) {
      const k = t * 9; for (let v = 0; v < 9; v++) P[k + v] = (P[k + v] - c[v % 3]) * s;
      const ax = P[k + 3] - P[k], ay = P[k + 4] - P[k + 1], az = P[k + 5] - P[k + 2], bx = P[k + 6] - P[k], by = P[k + 7] - P[k + 1], bz = P[k + 8] - P[k + 2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const L = Math.hypot(nx, ny, nz) || 1;
      for (let v = 0; v < 3; v++) { N[k + v * 3] = nx / L; N[k + v * 3 + 1] = ny / L; N[k + v * 3 + 2] = nz / L; }
    }
    const bp = gl.createBuffer(), bn = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bp); gl.bufferData(gl.ARRAY_BUFFER, P, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, bn); gl.bufferData(gl.ARRAY_BUFFER, N, gl.STATIC_DRAW);
    stl = { bp, bn, count: n * 3 };
  }

  // ---- drawing ----
  let yaw = 0.6, pitch = -0.35, vy = 0, vp = 0, dragging = false, visible = false, raf = 0, last = 0;
  let from = null, to = mode(4, 2, 0.34), cur = new Float32Array(COUNT), morphT = 1, w = 0, h = 0;
  cur.set(to); build(cur);
  function size() {
    const r = stage.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    w = Math.round(r.width * dpr); h = Math.round(r.height * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    kick();
  }
  function render() {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    gl.uniformMatrix3fv(uR, false, [cy, sy * sp, -sy * cp, 0, cp, sp, sy, -cy * sp, cy * cp]);
    const k = Math.min(w, h); gl.uniform2f(uS, k / w, k / h);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const s = showStl && stl;
    gl.bindBuffer(gl.ARRAY_BUFFER, s ? stl.bp : bufP); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, s ? stl.bn : bufN); gl.enableVertexAttribArray(aN); gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 0, 0);
    if (s) gl.drawArrays(gl.TRIANGLES, 0, stl.count); else gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
  }
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    let busy = false;
    if (morphT < 1) {
      morphT = Math.min(1, morphT + dt / 0.7); const e = morphT * morphT * (3 - 2 * morphT);
      for (let k = 0; k < COUNT; k++) cur[k] = from[k] + (to[k] - from[k]) * e;
      build(cur); busy = true;
    }
    if (!dragging) {
      yaw += vy; pitch += vp; vy *= 0.94; vp *= 0.94;
      if (Math.abs(vy) + Math.abs(vp) > 0.0004) busy = true;
      if (!still) { yaw += dt * 0.22; busy = true; }
    }
    pitch = Math.max(-1.3, Math.min(1.3, pitch));
    render();
    if (visible && (busy || dragging)) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  let px = 0, py = 0;
  stage.addEventListener("pointerdown", (e) => { if (e.target.closest("button")) return; dragging = true; px = e.clientX; py = e.clientY; vy = vp = 0; stage.setPointerCapture(e.pointerId); kick(); });
  stage.addEventListener("pointermove", (e) => { if (!dragging) return; const dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY; vy = dx * 0.008; vp = e.pointerType === "touch" ? 0 : dy * 0.008; yaw += vy; pitch += vp; });
  const end = () => { dragging = false; kick(); };
  stage.addEventListener("pointerup", end); stage.addEventListener("pointercancel", end);
  stage.addEventListener("keydown", (e) => { const d = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.15], ArrowDown: [0, 0.15] }[e.key]; if (d && e.target === stage) { e.preventDefault(); yaw += d[0]; pitch += d[1]; kick(); } });

  const tag = stage.querySelector(".shape-tag"), btns = [...stage.querySelectorAll("[data-mode]")];
  btns.forEach((b) => b.addEventListener("click", async () => {
    btns.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    if (b.dataset.mode === "stl") {
      if (!stl) { tag.textContent = "Loading the model"; try { await loadStl(b.dataset.src); } catch { tag.textContent = "The model could not be read"; return; } }
      showStl = true; tag.textContent = b.dataset.label; return kick();
    }
    const [l, m] = b.dataset.mode.split(",").map(Number);
    showStl = false; from = cur.slice(); to = mode(l, m, l > 8 ? 0.42 : 0.34); morphT = still ? 0.999 : 0; tag.textContent = `l = ${l}, m = ${m}`; kick();
  }));
  new ResizeObserver(size).observe(stage);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }).observe(stage);
  addEventListener("beforeprint", render);
  size();
  const first = btns.find((b) => b.dataset.mode === "stl"); if (first) first.click();
});
