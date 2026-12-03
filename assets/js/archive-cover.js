(() => {
  "use strict";

  const cover = document.querySelector("[data-archive-cover]");
  if (!cover) return;

  const parallax = window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)");

  function reset() {
    cover.style.removeProperty("--cover-x");
    cover.style.removeProperty("--cover-y");
  }

  cover.addEventListener("pointermove", (event) => {
    if (!parallax.matches || event.pointerType !== "mouse") return;

    const bounds = cover.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    cover.style.setProperty("--cover-x", `${x * Math.min(12, bounds.width * 0.012)}px`);
    cover.style.setProperty("--cover-y", `${y * Math.min(10, bounds.height * 0.012)}px`);
  }, { passive: true });
  cover.addEventListener("pointerleave", reset);
  parallax.addEventListener("change", reset);
})();
