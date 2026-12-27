// Rentletter. A picture of the idea behind Fit, not the product's scoring.
// Every known part counts the same here, and a part nobody can know, such
// as rental history for a newcomer, is left out instead of counting as zero.
whenStyled(() => {
  const root = document.querySelector(".fit");
  if (!root) return;
  const $ = (s) => root.querySelector(s);
  const parts = ["ability", "truth", "conduct"], none = $("#fit-none");
  const btns = [...root.querySelectorAll("[data-fit]")];
  const level = { ability: 2, truth: 1, conduct: 2 };

  function render() {
    const known = parts.filter((p) => p !== "conduct" || !none.checked);
    const share = known.reduce((s, p) => s + level[p] + 1, 0) / (known.length * 3);
    for (const p of parts) {
      const el = $(`[data-part="${p}"]`), on = known.includes(p);
      el.classList.toggle("is-off", !on);
      el.querySelector(".fit-bar i").style.transform = `scaleX(${on ? (level[p] + 1) / 3 : 0})`;
    }
    btns.forEach((b) => {
      b.setAttribute("aria-pressed", String(+b.dataset.level === level[b.dataset.fit]));
      b.disabled = b.dataset.fit === "conduct" && none.checked;
    });
    // the bar moves with the word, in three steps
    const outcome = share > 0.8 ? 2 : share > 0.5 ? 1 : 0;
    $(".fit-word").textContent = ["Weak", "Fair", "Strong"][outcome];
    $(".fit-total i").style.transform = `scaleX(${(outcome + 1) / 3})`;
    $(".fit-state").textContent = none.checked ? "Two of three parts are known." : "All three parts are known.";
    $(".fit-why").textContent = none.checked
      ? "Rental history is left out, so having none does not count against them."
      : "Each part adds to the picture of this applicant.";
  }
  btns.forEach((b) => b.addEventListener("click", () => { level[b.dataset.fit] = +b.dataset.level; render(); }));
  none.addEventListener("input", render);
  render();
});
