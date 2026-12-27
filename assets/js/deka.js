// Deka. Change how many times you want something in the next ten days and
// watch it spread across them. Days 1 to 9 carry the plan; Day 10 is the
// review. The real product plans in conversation; this shows only the
// spreading, with an even spacing rule written for this page.
whenStyled(() => {
  const root = document.querySelector(".deka");
  if (!root) return;
  const days = [...root.querySelectorAll(".deka-day")].slice(0, 9);
  const goals = [...root.querySelectorAll(".deka-goal")].map((el, i) => ({ el, i, n: +el.dataset.n, c: getComputedStyle(el).getPropertyValue("--c") }));
  const meter = root.querySelector(".deka-meter i"), meterText = root.querySelector(".deka-meter span");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MAX = 9, CAP = 27;

  function plan() {
    const slots = days.map(() => []);
    // the largest goal is placed first; each session takes the emptier of the days beside its ideal spot
    [...goals].sort((a, b) => b.n - a.n).forEach((g) => {
      const mine = new Set();
      for (let k = 0; k < g.n; k++) {
        const ideal = ((k + 0.5) * 9) / g.n - 0.5;
        let best = -1, cost = Infinity;
        for (let d = 0; d < 9; d++) { if (mine.has(d)) continue; const c = slots[d].length * 1.2 + Math.abs(d - ideal); if (c < cost) { cost = c; best = d; } }
        mine.add(best); slots[best].push(g);
      }
    });
    return slots;
  }
  function render() {
    const before = new Map([...root.querySelectorAll(".deka-dot")].map((d) => [d.dataset.k, d.getBoundingClientRect()]));
    const slots = plan(); const seen = {};
    days.forEach((day, d) => {
      day.querySelectorAll(".deka-dot").forEach((x) => x.remove());
      slots[d].sort((a, b) => a.i - b.i).forEach((g) => { const dot = document.createElement("i"); seen[g.i] = (seen[g.i] || 0) + 1; dot.className = "deka-dot"; dot.dataset.k = `${g.i}-${seen[g.i]}`; dot.style.setProperty("--c", g.c); day.append(dot); });
    });
    if (!still) root.querySelectorAll(".deka-dot").forEach((dot) => {
      const a = before.get(dot.dataset.k), b = dot.getBoundingClientRect();
      const kf = a ? [{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px)` }, { transform: "none" }] : [{ transform: "scale(0)" }, { transform: "none" }];
      dot.animate(kf, { duration: 420, easing: "cubic-bezier(0.22,0.61,0.21,1)" });
    });
    const total = goals.reduce((s, g) => s + g.n, 0);
    meter.style.transform = `scaleX(${Math.min(1, total / CAP)})`;
    meterText.textContent = `${total} sessions across 9 days`;
    goals.forEach((g) => { g.el.querySelector("output").textContent = g.n; g.el.querySelector("[data-d='-1']").disabled = g.n <= 0; g.el.querySelector("[data-d='1']").disabled = g.n >= MAX; });
  }
  goals.forEach((g) => g.el.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { g.n = Math.max(0, Math.min(MAX, g.n + +b.dataset.d)); render(); })));
  render();
});
