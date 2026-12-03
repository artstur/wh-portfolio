(() => {
  "use strict";

  const body = document.querySelector("[data-article-body]");
  if (!body) return;

  const toc = document.querySelector("[data-article-toc]");
  if (toc) {
    const links = [...toc.querySelectorAll("a")];
    const targets = links.map((link) => document.getElementById(link.getAttribute("href").slice(1)));
    let frame;

    const update = () => {
      frame = undefined;
      const line = window.innerHeight * 0.25;
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      let active = 0;
      targets.forEach((target, index) => {
        if (target && target.getBoundingClientRect().top <= line) active = index;
      });
      if (atEnd) active = links.length - 1;
      links.forEach((link, index) => {
        if (index === active) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      });
    };

    const schedule = () => {
      if (frame === undefined) frame = window.requestAnimationFrame(update);
    };

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    update();
  }

  const images = [...body.querySelectorAll("figure img")];
  if (!images.length) return;

  const overlay = document.createElement("div");
  overlay.className = "article-lightbox";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "图片预览");
  overlay.hidden = true;
  overlay.innerHTML =
    '<button class="pill-circle lightbox-close" type="button" aria-label="关闭预览">×</button>' +
    '<img class="lightbox-img" alt="">' +
    '<p class="lightbox-hint">滚轮或双击缩放 · 拖拽平移 · Esc 关闭</p>';
  document.body.appendChild(overlay);

  const preview = overlay.querySelector(".lightbox-img");
  const closeButton = overlay.querySelector(".lightbox-close");
  let trigger;
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;
  let drag;

  const apply = () => {
    preview.style.transform = "translate(" + offsetX + "px, " + offsetY + "px) scale(" + scale + ")";
  };

  const open = (source, image) => {
    trigger = source;
    preview.src = image.currentSrc || image.src;
    preview.alt = image.alt;
    scale = 1;
    offsetX = 0;
    offsetY = 0;
    apply();
    overlay.hidden = false;
    document.documentElement.style.overflow = "hidden";
    closeButton.focus({ preventScroll: true });
  };

  const close = () => {
    overlay.hidden = true;
    document.documentElement.style.removeProperty("overflow");
    preview.removeAttribute("src");
    if (trigger) {
      trigger.focus({ preventScroll: true });
      trigger = undefined;
    }
  };

  images.forEach((image) => {
    const source = image.closest("a") || image;
    if (source === image) {
      image.tabIndex = 0;
      image.setAttribute("role", "button");
      image.setAttribute("aria-label", "放大查看图片");
      image.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        open(image, image);
      });
    }
    source.addEventListener("click", (event) => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      open(source, image);
    });
  });

  closeButton.addEventListener("click", close);

  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) close();
  });

  overlay.addEventListener("wheel", (event) => {
    event.preventDefault();
    scale = Math.min(4, Math.max(1, scale * Math.exp(-event.deltaY * 0.0015)));
    if (scale === 1) {
      offsetX = 0;
      offsetY = 0;
    }
    apply();
  }, { passive: false });

  overlay.addEventListener("dblclick", (event) => {
    if (event.target === closeButton) return;
    scale = scale > 1 ? 1 : 2;
    if (scale === 1) {
      offsetX = 0;
      offsetY = 0;
    }
    apply();
  });

  overlay.addEventListener("pointerdown", (event) => {
    if (event.target === closeButton || scale === 1) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, originX: offsetX, originY: offsetY };
    overlay.setPointerCapture(event.pointerId);
  });

  overlay.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    offsetX = drag.originX + (event.clientX - drag.x);
    offsetY = drag.originY + (event.clientY - drag.y);
    apply();
  });

  const endDrag = (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    drag = undefined;
  };

  overlay.addEventListener("pointerup", endDrag);
  overlay.addEventListener("pointercancel", endDrag);

  document.addEventListener("keydown", (event) => {
    if (overlay.hidden) return;
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (event.key === "Tab") {
      event.preventDefault();
      closeButton.focus({ preventScroll: true });
    }
  });
})();
