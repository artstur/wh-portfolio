(function () {
  "use strict";

  const story = document.querySelector("[data-story]");
  if (!story) return;

  const entries = [...story.querySelectorAll("[data-story-entry]")];
  const links = [...story.querySelectorAll("[data-story-key]")];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let activeKey = "";
  let frame;

  function markCurrent(key) {
    if (!key || key === activeKey) return;
    activeKey = key;
    links.forEach(function (link) {
      if (link.dataset.storyKey === key) {
        link.setAttribute("aria-current", "true");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  function updateCurrent() {
    frame = undefined;
    const threshold = Math.min(window.innerHeight * 0.35, 320);
    let current = entries[0];
    for (const entry of entries) {
      if (entry.getBoundingClientRect().top <= threshold) current = entry;
      else break;
    }
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
      current = entries[entries.length - 1];
    }
    markCurrent(current.id);
  }

  function scheduleUpdate() {
    if (frame === undefined) frame = window.requestAnimationFrame(updateCurrent);
  }

  function scrollToEntry(entry, updateHash = false) {
    if (updateHash) history.pushState(null, "", `#${entry.id}`);
    entry.scrollIntoView({
      behavior: reducedMotion.matches ? "auto" : "smooth",
      block: "start"
    });
    markCurrent(entry.id);
  }

  links.forEach(function (link) {
    link.addEventListener("click", function (event) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const entry = document.getElementById(link.dataset.storyKey);
      if (!entry) return;
      event.preventDefault();
      scrollToEntry(entry, true);
    });
  });

  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate);
  window.addEventListener("hashchange", function () {
    const entry = document.getElementById(window.location.hash.slice(1));
    if (entry && entries.includes(entry)) scrollToEntry(entry);
  });

  updateCurrent();
})();
