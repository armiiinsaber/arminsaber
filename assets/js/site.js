// Shared by every page. Images below the first screen wait until they are
// within 300px of the viewport. The browser's own lazy loading starts far
// earlier than that, thousands of pixels away on a slow connection.
(() => {
  const images = [...document.querySelectorAll("img[data-src]")];
  const load = (img) => {
    if (!img.dataset.src) return;
    img.sizes = img.dataset.sizes; img.srcset = img.dataset.srcset; img.src = img.dataset.src;
    delete img.dataset.src;
  };
  const near = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { load(e.target); near.unobserve(e.target); }
  }, { rootMargin: "300px 0px" });
  images.forEach((img) => near.observe(img));
  // a printed page needs every image; start on the shortcut, before the dialog
  const all = () => images.forEach(load);
  addEventListener("beforeprint", all);
  addEventListener("keydown", (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "p") all(); });
  document.documentElement.classList.remove("no-js");
})();
