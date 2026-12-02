// Scale the 1440×1024 Figma frame to the window width, keeping exact proportions.
(function () {
  const FRAME_W = 1440;
  const FRAME_H = 1024;
  const viewport = document.querySelector(".viewport");
  const frame = document.querySelector(".frame");

  function fit() {
    const scale = document.documentElement.clientWidth / FRAME_W;
    frame.style.transform = `scale(${scale})`;
    viewport.style.height = `${FRAME_H * scale}px`;
  }

  window.addEventListener("resize", fit);
  fit();
})();
