(function () {
  // Scale the 1440×1024 background (gradients) to cover the whole screen.
  const root = document.documentElement;
  function fitBackground() {
    const cover = Math.max(window.innerWidth / 1440, window.innerHeight / 1024);
    root.style.setProperty("--cover", cover);
  }
  window.addEventListener("resize", fitBackground);
  fitBackground();

  // Mobile menu toggle.
  const toggle = document.querySelector(".menu-toggle");
  const nav = document.getElementById("main-nav");
  function setOpen(open) {
    nav.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Tutup menu" : "Buka menu");
  }
  toggle.addEventListener("click", () => setOpen(!nav.classList.contains("open")));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
  document.addEventListener("click", (e) => {
    if (!nav.contains(e.target) && !toggle.contains(e.target)) setOpen(false);
  });
})();
