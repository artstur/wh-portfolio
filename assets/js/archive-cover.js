(function () {
  "use strict";

  const cover = document.querySelector("[data-archive-cover]");
  if (!cover) return;

  function initializeIntroduction() {
    const panel = cover.querySelector("[data-cover-intro]");
    const backdrop = panel.querySelector(".cover-intro-backdrop");
    const card = panel.querySelector("#cover-intro-card");
    const toggle = panel.querySelector("[data-intro-close]");
    const icon = toggle.querySelector(".cover-index-arrow");
    const controls = Array.from(panel.querySelectorAll(".cover-index-row"));
    const inactiveBackground = [];
    let open = false;

    function setOpen(next) {
      open = next;
      backdrop.hidden = !open;
      backdrop.style.display = open ? "" : "none";
      toggle.setAttribute("aria-expanded", String(open));
      icon.textContent = open ? "✕" : "≡";

      if (open) {
        panel.setAttribute("role", "dialog");
        panel.setAttribute("aria-modal", "true");
        panel.setAttribute("aria-labelledby", "cover-intro-title");
        toggle.setAttribute("aria-label", toggle.dataset.introClose);

        // Keep the original index, including its close toggle, in the dialog's focus scope.
        for (let branch = panel; branch !== document.body; branch = branch.parentElement) {
          for (const sibling of branch.parentElement.children) {
            if (sibling === branch || !(sibling instanceof HTMLElement) || sibling.inert) continue;
            sibling.inert = true;
            inactiveBackground.push(sibling);
          }
        }
        card.focus();
      } else {
        panel.removeAttribute("role");
        panel.removeAttribute("aria-modal");
        panel.removeAttribute("aria-labelledby");
        toggle.removeAttribute("aria-label");
        inactiveBackground.splice(0).forEach((element) => { element.inert = false; });
        toggle.focus();
      }
    }

    toggle.addEventListener("click", () => setOpen(!open));
    backdrop.addEventListener("click", (event) => {
      if (event.target === backdrop) setOpen(false);
    });
    panel.addEventListener("keydown", (event) => {
      if (!open) return;
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
      }
      if (event.key === "Tab") {
        const index = controls.indexOf(document.activeElement);
        const first = index === 0;
        const last = index === controls.length - 1;
        if (index < 0 || (first && event.shiftKey) || (last && !event.shiftKey)) {
          event.preventDefault();
          controls[event.shiftKey ? controls.length - 1 : 0].focus();
        }
      }
    });
  }

  function seededRandom(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967295;
    };
  }

  function createChipOrbits(elements) {
    const random = seededRandom(42);
    const radii = [0.56, 0.72, 0.88, 1.04];
    const orbits = Array.from({ length: Math.max(11, elements.length) }, (_, index) => ({
      radius: radii[index % radii.length] + random() * 0.05,
      angle: Math.PI + 0.12 + random() * (Math.PI - 0.24),
      speed: (0.008 + random() * 0.014) * (random() > 0.3 ? 1 : -1),
    }));
    // The seeded slots for the first three archive items sit outside the initial viewport.
    const visibleSlots = [5, 9, 10];
    const positions = elements.length <= visibleSlots.length
      ? visibleSlots.slice(visibleSlots.length - elements.length).map((index) => orbits[index])
      : orbits;
    return Array.from(elements, (element, index) => ({ element, ...positions[index] }));
  }

  function rgba(hex) {
    const digits = hex.slice(1);
    const channels = digits.length === 3
      ? Array.from(digits, (digit) => parseInt(digit + digit, 16))
      : digits.match(/../g).map((pair) => parseInt(pair, 16));
    return (opacity) => `rgba(${channels.join(",")},${opacity})`;
  }

  function createArcField(canvas) {
    const context = canvas?.getContext("2d");
    if (!context) return null;

    const random = seededRandom(7);
    const ink = rgba(canvas.dataset.ink);
    const slate = rgba(canvas.dataset.slate);
    const bands = Array.from({ length: 5 }, (_, index) => {
      const radius = 0.52 + index * 0.16 + random() * 0.05;
      const sweep = Math.PI * (0.9 + random() * 0.5);
      return {
        radius,
        sweep,
        start: -Math.PI / 2 - sweep / 2 + (random() - 0.5) * 0.35,
        width: 1 + random() * 1.2,
        color: ink(0.05 + random() * 0.09),
        drift: (random() - 0.5) * 0.02,
      };
    });
    const glints = Array.from({ length: 26 }, () => ({
      band: bands[Math.floor(random() * bands.length)],
      position: random(),
      speed: (0.02 + random() * 0.05) * (random() > 0.5 ? 1 : -1),
      size: 1.1 + random() * 1.6,
    }));
    const trailColor = slate(0.35);
    const pointColor = slate(0.85);
    const shadowColor = slate(0.8);

    function stroke(radius, start, end, color, width) {
      context.beginPath();
      context.arc(0, 0, radius, start, end);
      context.strokeStyle = color;
      context.lineWidth = width;
      context.stroke();
    }

    return (width, height, centerX, centerY, time, delta, speed) => {
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      const pixelWidth = Math.max(1, Math.round(width * scale));
      const pixelHeight = Math.max(1, Math.round(height * scale));
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }

      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.clearRect(0, 0, width, height);
      context.save();
      context.translate(centerX, centerY);
      context.lineCap = "round";

      for (const band of bands) {
        const start = band.start + band.drift * time;
        stroke(band.radius * height, start, start + band.sweep, band.color, band.width);
      }

      for (const glint of glints) {
        glint.position = (glint.position + glint.speed * delta * speed + 1) % 1;
        const band = glint.band;
        const radius = band.radius * height;
        const angle = band.start + band.drift * time + glint.position * band.sweep;
        const trail = 0.045 * Math.sign(glint.speed);
        stroke(radius, angle - trail, angle, trailColor, glint.size * 1.4);

        context.beginPath();
        context.arc(Math.cos(angle) * radius, Math.sin(angle) * radius, glint.size, 0, Math.PI * 2);
        context.fillStyle = pointColor;
        context.shadowColor = shadowColor;
        context.shadowBlur = glint.size * 4;
        context.fill();
        context.shadowBlur = 0;
      }
      context.restore();
    };
  }

  function initializeCoverMotion() {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const plate = cover.querySelector(".cover-plate");
    const slideTemplate = cover.querySelector("[data-cover-slides]");
    const slides = Array.from(slideTemplate?.content.children ?? []);
    const plateUnder = plate?.querySelector(".is-under");
    const chips = cover.querySelector(".cover-chips");
    const orbits = createChipOrbits(cover.querySelectorAll(".cover-chip"));
    const drawArcs = createArcField(cover.querySelector(".cover-arcfield"));

    let plateImage = plate?.querySelector(".cover-plate-img:not(.is-under)");
    let slideIndex = 0;
    let slideTimer = 0;
    let frame = 0;
    let lastFrame = 0;
    let wheelSpeed = 0;
    let glintSpeed = 1;
    let plateMomentum = 0;
    const pointer = { x: 0, y: 0, arcX: 0, arcY: 0 };

    function rotatePlate() {
      slideIndex = (slideIndex + 1) % slides.length;
      const slide = slides[slideIndex];
      const incoming = new Image();
      incoming.className = "cover-plate-img";
      incoming.src = slide.dataset.src;
      incoming.alt = "";
      plateUnder.src = plateImage.src;
      plateImage.replaceWith(incoming);
      plateImage = incoming;
      schedulePlate();
    }

    function schedulePlate() {
      if (slides.length < 2) return;
      const delay = 5600 / (1 + plateMomentum * 3.5);
      plateMomentum *= 0.55;
      slideTimer = window.setTimeout(rotatePlate, delay);
    }

    function draw(time, delta) {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const centerX = width / 2;
      const centerY = height * 1.32;

      for (const orbit of orbits) {
        orbit.angle += (orbit.speed + wheelSpeed) * delta;
        const radius = orbit.radius * height;
        const x = centerX + radius * Math.cos(orbit.angle);
        const y = centerY + radius * Math.sin(orbit.angle);
        orbit.element.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      }

      drawArcs?.(width, height, centerX + pointer.arcX, centerY + pointer.arcY, time, delta, glintSpeed);
    }

    function animate(time) {
      const delta = Math.min(0.05, (time - lastFrame) / 1000);
      lastFrame = time;
      wheelSpeed *= Math.exp(-delta / 0.9);
      if (Math.abs(wheelSpeed) < 0.001) wheelSpeed = 0;
      glintSpeed = 1 + (glintSpeed - 1) * Math.exp(-delta / 0.7);
      pointer.arcX += (pointer.x * 32 - pointer.arcX) * 0.06;
      pointer.arcY += (pointer.y * 32 - pointer.arcY) * 0.06;
      draw(time / 1000, delta);
      frame = window.requestAnimationFrame(animate);
    }

    function refreshMotion() {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(slideTimer);
      if (reducedMotion.matches) {
        pointer.x = pointer.y = pointer.arcX = pointer.arcY = 0;
        if (plate) plate.style.translate = "";
        draw(0, 0);
        return;
      }
      lastFrame = performance.now();
      frame = window.requestAnimationFrame(animate);
      schedulePlate();
    }

    window.addEventListener("pointermove", (event) => {
      if (reducedMotion.matches) return;
      pointer.x = event.clientX / window.innerWidth - 0.5;
      pointer.y = event.clientY / window.innerHeight - 0.5;
      if (plate) plate.style.translate = `${pointer.x * -12}px ${pointer.y * -8}px`;
    }, { passive: true });
    window.addEventListener("wheel", (event) => {
      if (reducedMotion.matches) return;
      const amount = Math.abs(event.deltaY);
      wheelSpeed += event.deltaY * 0.00045;
      glintSpeed = Math.min(3, glintSpeed + amount * 0.004);
      if (orbits.length) plateMomentum = Math.min(1.2, plateMomentum + amount / 2400);
    }, { passive: true });
    window.addEventListener("resize", () => {
      if (reducedMotion.matches) draw(0, 0);
    });
    reducedMotion.addEventListener("change", refreshMotion);

    draw(0, 0);
    if (chips) chips.style.removeProperty("visibility");
    refreshMotion();
  }

  initializeIntroduction();
  initializeCoverMotion();
})();
