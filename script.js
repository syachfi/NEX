(function () {
  // Fit the 1440×1024 background (soft gradients) to the screen.
  // Wide screens: scaled evenly to cover the screen.
  // Upright screens (phones): stretched to the screen's exact width and
  // height, so both gradients stay in view and the background fills it
  // (the blurred shapes do not show the stretch).
  const root = document.documentElement;
  function fitBackground() {
    // The background box can be taller than innerHeight (it runs behind
    // Safari's bars), so measure the box itself
    const bg = document.querySelector(".bg");
    const w = window.innerWidth;
    const h = Math.max(window.innerHeight, bg ? bg.offsetHeight : 0);
    let sx, sy;
    if (h > w) {
      sx = w / 1440;
      sy = h / 1024;
    } else {
      sx = sy = Math.max(w / 1440, h / 1024);
    }
    root.style.setProperty("--bg-sx", sx);
    root.style.setProperty("--bg-sy", sy);
  }
  window.addEventListener("resize", fitBackground);
  fitBackground();
})();
