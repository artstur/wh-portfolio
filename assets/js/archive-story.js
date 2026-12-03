(function () {
  "use strict";

  const story = document.querySelector("[data-story]");
  if (!story) return;

  const rail = story.querySelector(".storia-rail");
  const ticks = [...rail.querySelectorAll(".spine_item")];
  const stage = story.querySelector(".storia-stage");
  const firstEntry = stage.firstElementChild.cloneNode(true);
  const entries = [...story.querySelectorAll("[data-story-event]")];
  const controls = story.querySelectorAll("[data-story-step]");
  const status = story.querySelector("[data-story-status]");
  const narrow = window.matchMedia("(max-width: 767px)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const dotPulse = story.dataset.dotPulse === "true";
  const tickSpacing = 84;
  const lastIndex = entries.length;

  let current = 0;
  let displayed = 0;
  let position = 0;
  let destination = 0;
  let frame;
  let lastFrame;
  let stageTimer;
  let drag;

  function clampIndex(index) {
    return Math.min(lastIndex, Math.max(0, index));
  }

  function indexAt(offset) {
    return clampIndex(Math.round(-offset / tickSpacing));
  }

  function updateStage() {
    if (stageTimer !== undefined) window.clearTimeout(stageTimer);
    stageTimer = undefined;
    if (current === displayed) {
      stage.firstElementChild.classList.remove("is-out");
      return;
    }

    const restoreFocus = stage.contains(document.activeElement);
    const entry = current === 0 ? firstEntry : entries[current - 1].content;
    stage.replaceChildren(entry.cloneNode(true));
    displayed = current;
    const date = stage.firstElementChild.dataset.storyDate;
    const title = stage.querySelector(".stage-title").textContent;
    status.textContent = date ? `${date} ${title}` : title;
    if (restoreFocus) stage.querySelector(".stage-cta a").focus({ preventScroll: true });
  }

  function renderRail() {
    rail.style.transform = `translateY(${position}px)`;
    const nearest = indexAt(position);
    if (nearest === current) return;
    current = nearest;

    ticks.forEach(function (tick, index) {
      const active = index === current;
      tick.classList.toggle("current", active);
      tick.classList.toggle("is-near", Math.abs(index - current) <= 2);
      tick.classList.toggle("tick-pulse", active && dotPulse);
      const title = tick.querySelector(".spine_title");
      if (title) title.hidden = active;
    });

    controls.forEach(function (button) {
      const target = clampIndex(current + Number(button.dataset.storyStep));
      button.setAttribute("aria-disabled", String(target === current));
    });

    if (reducedMotion.matches || current === displayed) {
      updateStage();
    } else if (stageTimer === undefined) {
      stage.firstElementChild.classList.add("is-out");
      stageTimer = window.setTimeout(updateStage, 240);
    }
  }

  function animateRail(time) {
    frame = undefined;
    const elapsed = Math.min(50, Math.max(0, time - lastFrame));
    lastFrame = time;
    position += (destination - position) * (1 - Math.exp(-elapsed / 160));
    if (Math.abs(destination - position) < 0.05) position = destination;
    renderRail();
    if (position !== destination) frame = window.requestAnimationFrame(animateRail);
  }

  function moveTo(offset, immediate = false) {
    destination = Math.min(0, Math.max(-lastIndex * tickSpacing, offset));
    if (immediate || reducedMotion.matches) {
      if (frame !== undefined) window.cancelAnimationFrame(frame);
      frame = undefined;
      position = destination;
      renderRail();
    } else if (frame === undefined && position !== destination) {
      lastFrame = performance.now();
      frame = window.requestAnimationFrame(animateRail);
    }
  }

  function step(amount) {
    moveTo(-clampIndex(indexAt(destination) + amount) * tickSpacing);
  }

  story.addEventListener("click", function (event) {
    const button = event.target.closest("[data-story-step]");
    if (button && button.getAttribute("aria-disabled") !== "true") {
      step(Number(button.dataset.storyStep));
    }
  });

  story.addEventListener("keydown", function (event) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    switch (event.key) {
      case "ArrowUp":
      case "ArrowLeft":
        step(-1);
        break;
      case "ArrowDown":
      case "ArrowRight":
        step(1);
        break;
      case "Home":
        moveTo(0);
        break;
      case "End":
        moveTo(-lastIndex * tickSpacing);
        break;
      default:
        return;
    }
    event.preventDefault();
  });

  story.addEventListener("wheel", function (event) {
    if (narrow.matches || event.ctrlKey || drag) return;
    const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
    if (delta === 0) return;
    const pixels = [1, 16, story.clientHeight][event.deltaMode] ?? 1;
    event.preventDefault();
    moveTo(destination - delta * pixels * tickSpacing / 1000);
  }, { passive: false });

  story.addEventListener("pointerdown", function (event) {
    if (!event.isPrimary || event.button !== 0 || event.target.closest("a, button")) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, origin: position, movement: 0, axis: null };
  });

  window.addEventListener("pointermove", function (event) {
    if (!drag || event.pointerId !== drag.id) return;
    const deltaX = event.clientX - drag.x;
    const deltaY = event.clientY - drag.y;
    if (drag.axis === null) {
      if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < 8) return;
      drag.axis = Math.abs(deltaX) > Math.abs(deltaY) ? "x" : "y";
      story.setPointerCapture(event.pointerId);
      story.style.userSelect = "none";
    }
    event.preventDefault();
    drag.movement = drag.axis === "x" ? deltaX : deltaY;
    moveTo(drag.origin + drag.movement * 0.75, true);
  }, { passive: false });

  function finishDrag(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const { axis, origin, movement } = drag;
    drag = undefined;
    if (!axis) return;
    story.style.removeProperty("user-select");

    const start = indexAt(origin);
    let target = indexAt(position);
    if (event.type === "pointerup" && target === start && Math.abs(movement) >= 30) {
      target = clampIndex(start - Math.sign(movement));
    }
    moveTo(-target * tickSpacing);
  }

  window.addEventListener("pointerup", finishDrag);
  window.addEventListener("pointercancel", finishDrag);
  story.addEventListener("lostpointercapture", function (event) {
    // Moving touch capture from a child to the story also fires this event on the child.
    if (event.target === story) finishDrag(event);
  });

  reducedMotion.addEventListener("change", function () {
    if (!reducedMotion.matches) return;
    moveTo(destination, true);
    updateStage();
  });

  function openLinkedStage() {
    const key = window.location.hash.slice(1);
    const linkedIndex = ticks.findIndex(tick => tick.dataset.storyKey === key);
    if (linkedIndex === -1) return;
    moveTo(-linkedIndex * tickSpacing, true);
    updateStage();
  }

  window.addEventListener("hashchange", openLinkedStage);
  openLinkedStage();
})();
