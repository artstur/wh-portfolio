(function () {
  "use strict";

  const cards = document.querySelector(".temi-slider");
  const thumb = document.querySelector(".temi-drag-wrap .scroller.cc-temi");
  if (!cards || !thumb) return;

  const viewport = cards.closest("main");
  const track = thumb.parentElement;
  const toolbar = thumb.closest(".toolbar-list");
  const markers = document.querySelectorAll(".timeline.cc-temi .marker");
  const images = cards.querySelectorAll("[data-parallax]");
  const narrow = window.matchMedia("(max-width: 767px)");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const hubLabel = cards.closest("section").getAttribute("aria-label");

  let limit = 0;
  let trackTravel = 0;
  let position = 0;
  let target = 0;
  let frame = 0;
  let frameTime = 0;
  let currentMarker = -1;
  let drag = null;
  let suppressClick = false;

  function clamp(value) {
    return Math.max(0, Math.min(limit, value));
  }

  function resist(value) {
    const edge = clamp(value);
    return edge + Math.max(-90, Math.min(90, (value - edge) * 0.35));
  }

  function ease(value, destination, elapsed, duration) {
    const remaining = (destination - value) * Math.exp(-elapsed / duration);
    return Math.abs(remaining) < 0.05 ? destination : destination - remaining;
  }

  function paint() {
    const progress = limit ? clamp(position) / limit : 0;
    cards.style.transform = `translate3d(${-position}px, 0, 0)`;
    thumb.style.transform = `translateX(${progress * trackTravel}px)`;
    const parallax = !narrow.matches && !reduced.matches;
    const offset = Math.max(-31, Math.min(31, position * 0.04));
    for (const image of images) {
      image.style.transform = parallax ? `translate3d(${offset}px, 0, 0)` : "";
    }

    thumb.setAttribute("aria-valuenow", String(Math.round(progress * 100)));
    const nextMarker = Math.round(progress * (markers.length - 1));
    if (nextMarker === currentMarker) return;
    currentMarker = nextMarker;
    markers.forEach((marker, index) => {
      marker.classList.toggle("active", index === currentMarker);
      marker.classList.toggle("semi-active", Math.abs(index - currentMarker) === 1);
    });
  }

  function jump(value) {
    window.cancelAnimationFrame(frame);
    frame = 0;
    position = target = clamp(value);
    paint();
  }

  function animate(now) {
    frame = 0;
    const elapsed = Math.min(0.05, (now - frameTime) / 1000);
    frameTime = now;
    target = ease(target, clamp(target), elapsed, 0.18);
    position = ease(position, resist(target), elapsed, 0.14);
    paint();
    if (position !== target || target !== clamp(target)) {
      frame = window.requestAnimationFrame(animate);
    }
  }

  function wheel(event) {
    if (!event.cancelable || event.ctrlKey || event.metaKey || !limit || drag) return;
    event.preventDefault();

    const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
    const unit = [1, 16, viewport.clientWidth][event.deltaMode] || 1;
    const destination = target + delta * unit * 1.36;
    if (reduced.matches) {
      jump(destination);
      return;
    }

    target = resist(destination);
    if (!frame) {
      frameTime = performance.now();
      frame = window.requestAnimationFrame(animate);
    }
  }

  function beginDrag(event) {
    if (narrow.matches || event.button !== 0 || !limit || drag) return;
    if (event.currentTarget === thumb && !trackTravel) return;
    suppressClick = false;
    drag = {
      pointer: event.pointerId,
      startX: event.clientX,
      startPosition: clamp(position),
      handle: event.currentTarget,
      moved: false,
    };
  }

  function moveDrag(event) {
    if (!drag || drag.pointer !== event.pointerId) return;
    const distance = event.clientX - drag.startX;
    if (!drag.moved) {
      if (Math.abs(distance) < 5) return;
      drag.moved = true;
      drag.handle.setPointerCapture(event.pointerId);
      drag.handle.style.cursor = "grabbing";
      suppressClick = drag.handle === cards;
    }

    const scale = drag.handle === thumb ? limit / trackTravel : -1;
    jump(drag.startPosition + distance * scale);
  }

  function endDrag(event) {
    if (!drag || (event && drag.pointer !== event.pointerId)) return;
    if (drag.handle.hasPointerCapture(drag.pointer)) {
      drag.handle.releasePointerCapture(drag.pointer);
    }
    drag.handle.style.cursor = drag.handle === thumb ? "grab" : "";
    drag = null;
  }

  function resize() {
    const desktop = !narrow.matches;
    endDrag();
    window.removeEventListener("wheel", wheel);
    if (desktop) window.addEventListener("wheel", wheel, { passive: false });

    // Keep browser focus scrolling from moving the viewport independently of the track.
    viewport.style.overflow = desktop && CSS.supports("overflow", "clip") ? "clip" : "";
    cards.style.userSelect = desktop ? "none" : "";
    thumb.style.cursor = desktop ? "grab" : "";
    thumb.style.touchAction = desktop ? "none" : "";

    const gutter = parseFloat(getComputedStyle(cards).marginLeft) || 0;
    const lastCard = cards.lastElementChild;
    const contentWidth = lastCard ? lastCard.offsetLeft + lastCard.offsetWidth + gutter : 0;
    limit = desktop ? Math.max(0, contentWidth - viewport.clientWidth) : 0;
    toolbar.hidden = !limit;
    thumb.tabIndex = limit ? 0 : -1;
    trackTravel = Math.max(0, track.clientWidth - thumb.offsetWidth);
    jump(position);
  }

  thumb.setAttribute("role", "slider");
  thumb.setAttribute("aria-label", hubLabel);
  thumb.setAttribute("aria-controls", cards.id);
  thumb.setAttribute("aria-valuemin", "0");
  thumb.setAttribute("aria-valuemax", "100");
  thumb.addEventListener("keydown", (event) => {
    const step = viewport.clientWidth * 0.15;
    const destinations = {
      ArrowLeft: position - step,
      ArrowDown: position - step,
      ArrowRight: position + step,
      ArrowUp: position + step,
      PageDown: position - viewport.clientWidth,
      PageUp: position + viewport.clientWidth,
      Home: 0,
      End: limit,
    };
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    jump(destinations[event.key]);
  });

  cards.addEventListener("focusin", (event) => {
    if (narrow.matches || !event.target.matches(":focus-visible")) return;
    viewport.scrollLeft = 0;
    const frameBounds = viewport.getBoundingClientRect();
    const cardBounds = event.target.getBoundingClientRect();
    const leftShift = Math.min(0, cardBounds.left - frameBounds.left);
    const rightShift = Math.max(0, cardBounds.right - frameBounds.right);
    const shift = leftShift + rightShift;
    jump(position + shift);
  });

  cards.addEventListener("click", (event) => {
    if (!suppressClick || event.detail === 0) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClick = false;
  }, true);

  cards.addEventListener("pointerdown", beginDrag);
  thumb.addEventListener("pointerdown", beginDrag);
  window.addEventListener("pointermove", moveDrag);
  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);
  window.addEventListener("blur", () => endDrag());
  window.addEventListener("resize", resize);
  narrow.addEventListener("change", resize);
  reduced.addEventListener("change", () => jump(position));
  resize();
})();
