/*
 * <nex-header> — the default NEX top bar, shared by every page.
 *
 * Usage (inside a positioned container, e.g. .page):
 *   <link rel="stylesheet" href="components/header.css" />
 *   <nex-header active="learning"></nex-header>
 *   <script src="components/header.js"></script>
 *
 * `minimal` (optional) shows the logo only: no menu, avatar or ☰ button.
 * `active` (optional) highlights the current menu item: one of the `key`s below.
 * To add a page, set its `href` here once and every page's header updates.
 * Pages without a design yet point to the Under Construction page.
 */
(function () {
  const soon = (key) => `under-construction.html?page=${key}`;
  const MENU = [
    { key: "learning",  label: "NEX Learning",  href: soon("learning") },
    { key: "library",   label: "NEX Library",   href: soon("library") },
    { key: "talks",     label: "NEX Talks",     href: soon("talks") },
    { key: "community", label: "NEX Community", href: soon("community") },
    { key: "miles",     label: "NEX Miles",     href: soon("miles") },
    { key: "about",     label: "About NEX",     href: soon("about") },
  ];
  const HOME_HREF = "index.html";

  // Shared with pages that need the menu labels (e.g. Under Construction).
  window.NEX_MENU = MENU;

  class NexHeader extends HTMLElement {
    static get observedAttributes() { return ["active"]; }

    // `active` may also be set after the header has rendered.
    attributeChangedCallback(name, _old, value) {
      if (!this.rendered) return;
      this.querySelectorAll(".nav-link").forEach((a) => {
        if (a.dataset.key === value) a.setAttribute("aria-current", "page");
        else a.removeAttribute("aria-current");
      });
    }

    connectedCallback() {
      if (this.rendered) return;
      this.rendered = true;

      const logo = `
          <a class="header-logo" href="${HOME_HREF}" aria-label="NEX Homepage">
            <img src="assets/nex-logo-header.png" alt="NEX" />
          </a>`;

      // `minimal`: logo only, no menu, avatar or ☰ button (e.g. Under Construction).
      if (this.hasAttribute("minimal")) {
        this.innerHTML = `<header class="header">${logo}</header>`;
        return;
      }

      const active = this.getAttribute("active");
      const links = MENU.map((m) => {
        const current = m.key === active ? ' aria-current="page"' : "";
        return `<a href="${m.href}" class="nav-link" data-key="${m.key}"${current}>${m.label}</a>`;
      }).join("");

      this.innerHTML = `
        <header class="header">${logo}
          <nav class="main-nav" id="main-nav" aria-label="Menu utama">${links}</nav>
          <div class="header-right">
            <button class="avatar" type="button" aria-label="Profil pengguna">
              <img src="assets/avatar.png" alt="" />
            </button>
            <button class="menu-toggle" type="button" aria-label="Buka menu" aria-controls="main-nav" aria-expanded="false">
              <svg class="icon-open" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none" />
              </svg>
              <svg class="icon-close" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none" />
              </svg>
            </button>
          </div>
        </header>`;

      this.setupMobileMenu();
    }

    // Small screens only: the nav collapses behind the ☰ button.
    setupMobileMenu() {
      const toggle = this.querySelector(".menu-toggle");
      const nav = this.querySelector(".main-nav");
      const setOpen = (open) => {
        nav.classList.toggle("open", open);
        toggle.setAttribute("aria-expanded", String(open));
        toggle.setAttribute("aria-label", open ? "Tutup menu" : "Buka menu");
      };
      toggle.addEventListener("click", () => setOpen(!nav.classList.contains("open")));
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
      document.addEventListener("click", (e) => {
        if (!nav.contains(e.target) && !toggle.contains(e.target)) setOpen(false);
      });
    }
  }

  customElements.define("nex-header", NexHeader);
})();
