(function () {
  // Scale the 1440×1024 background (gradients) to cover the whole screen.
  const root = document.documentElement;
  function fitBackground() {
    const cover = Math.max(window.innerWidth / 1440, window.innerHeight / 1024);
    root.style.setProperty("--cover", cover);
  }
  window.addEventListener("resize", fitBackground);
  fitBackground();
})();
