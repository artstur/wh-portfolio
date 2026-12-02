(() => {
  "use strict";

  const canvas = document.querySelector("[data-archive-mesh]");
  if (canvas) {
    const mesh = JSON.parse(canvas.dataset.archiveMesh);
    const context = canvas.getContext("2d");
    const texture = document.createElement("canvas");
    const brush = texture.getContext("2d");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const textureScale = 6;
    const photoFadeDuration = 700;
    const photoOpacity = 0.85;
    let animation;
    let grainPattern;
    let photo = null;
    let photoFade = 0;
    let photoStartedAt = 0;

    function length(value, extent) {
      return value.endsWith("%")
        ? (parseFloat(value) / 100) * extent
        : parseFloat(value) / textureScale;
    }

    function grain() {
      const tile = document.createElement("canvas");
      tile.width = tile.height = 128;
      const tileContext = tile.getContext("2d");
      const pixels = tileContext.createImageData(tile.width, tile.height);
      for (let i = 0; i < pixels.data.length; i += 4) {
        const tone = Math.floor(Math.random() * 255);
        pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = tone;
        pixels.data[i + 3] = 13;
      }
      tileContext.putImageData(pixels, 0, 0);
      return context.createPattern(tile, "repeat");
    }

    function paintPhoto(width, height, time) {
      // Cover the texture, then drift slowly so the background stays alive.
      const scale = Math.max(width / photo.width, height / photo.height) * 1.12;
      const drawWidth = photo.width * scale;
      const drawHeight = photo.height * scale;
      const drift = motion.matches ? 0 : Math.sin(time / 60000) * 0.02;
      brush.globalAlpha = photoFade * photoOpacity;
      brush.drawImage(
        photo,
        (width - drawWidth) / 2 + drift * width,
        (height - drawHeight) / 2 + drift * height * 0.4,
        drawWidth,
        drawHeight,
      );
      brush.globalAlpha = 1;
    }

    function draw(time) {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const density = Math.min(window.devicePixelRatio || 1, 2);
      const pixelWidth = Math.round(width * density);
      const pixelHeight = Math.round(height * density);
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
        canvas.style.width = width + "px";
        canvas.style.height = height + "px";
      }

      const textureWidth = Math.max(8, Math.round(width / textureScale));
      const textureHeight = Math.max(8, Math.round(height / textureScale));
      if (texture.width !== textureWidth || texture.height !== textureHeight) {
        texture.width = textureWidth;
        texture.height = textureHeight;
      }

      brush.globalAlpha = 1;
      brush.fillStyle = canvas.dataset.canvasColor;
      brush.fillRect(0, 0, textureWidth, textureHeight);
      brush.globalAlpha = mesh.opacity;

      const radiusX = textureWidth * 0.175;
      const radiusY = textureHeight * 0.175;
      mesh.blobs.forEach((blob, index) => {
        const shift = mesh.animated && !motion.matches
          ? Math.sin(time / 24000 + index * 1.7) * 14 / textureScale
          : 0;
        const x = length(blob.left, textureWidth) + radiusX + shift * (index % 2 === 0 ? 1 : -1);
        const y = textureHeight - length(blob.bottom, textureHeight) - radiusY + shift * 0.6;
        brush.fillStyle = blob.color;
        brush.beginPath();
        brush.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
        brush.fill();
      });

      if (photo) {
        photoFade = motion.matches
          ? 1
          : Math.min(1, (performance.now() - photoStartedAt) / photoFadeDuration);
        paintPhoto(textureWidth, textureHeight, time);
      }

      context.setTransform(density, 0, 0, density, 0, 0);
      context.imageSmoothingQuality = "high";
      context.filter = "blur(14px)";
      context.drawImage(texture, -width * 0.04, -height * 0.04, width * 1.08, height * 1.08);
      context.filter = "none";

      if (mesh.grain && !motion.matches) {
        grainPattern ||= grain();
        context.fillStyle = grainPattern;
        context.fillRect(0, 0, width, height);
      }
    }

    function animate(time) {
      draw(time);
      animation = requestAnimationFrame(animate);
    }

    function refresh() {
      cancelAnimationFrame(animation);
      draw(0);
      if (mesh.animated && !motion.matches) animation = requestAnimationFrame(animate);
    }

    function loadPhoto() {
      const source = canvas.dataset.archivePhoto;
      if (!source) return;
      const image = new Image();
      image.decoding = "async";
      image.addEventListener("load", () => {
        photo = image;
        photoStartedAt = performance.now();
        refresh();
      });
      image.src = source;
    }

    if (context && brush) {
      refresh();
      loadPhoto();
      window.addEventListener("resize", refresh, { passive: true });
      motion.addEventListener("change", refresh);
    }
  }

  document.querySelectorAll("[data-archive-back]").forEach((link) => {
    link.addEventListener("click", (event) => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!document.referrer || new URL(document.referrer).origin !== location.origin) return;
      event.preventDefault();
      history.back();
    });
  });
})();
