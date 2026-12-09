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
 * `sticky` (optional) keeps the header at the top of the screen while the
 *   page scrolls (pages longer than one screen, e.g. NEX Learning).
 *
 * Section dropdown: on the page of the active menu item, that item gets a ▾
 * list of the page's own sections — every element with
 * data-nav-section="Label" (and an id). Picking one scrolls to it. Pages
 * without such sections (e.g. the Homepage) show no dropdown.
 * To add a page, set its `href` here once and every page's header updates.
 * Pages without a design yet point to the Under Construction page.
 */
(function () {
  const soon = (key) => `under-construction.html?page=${key}`;
  const MENU = [
    { key: "learning",  label: "NEX Learning",  href: "learning.html" },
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
      const sections = [...document.querySelectorAll("[data-nav-section][id]")];
      const links = MENU.map((m) => {
        const current = m.key === active ? ' aria-current="page"' : "";
        const link = `<a href="${m.href}" class="nav-link" data-key="${m.key}"${current}>${m.label}</a>`;
        if (m.key !== active || !sections.length) return link;
        const items = sections
          .map((s) => `<a class="nav-sub-link" href="#${s.id}">${s.dataset.navSection}</a>`)
          .join("");
        return `
          <div class="nav-item has-sub">${link}
            <button class="nav-sub-toggle" type="button" aria-label="Bagian ${m.label}" aria-controls="nav-sub" aria-expanded="false">
              <img src="assets/icon-chevron-down.png" alt="" />
            </button>
            <div class="nav-sub" id="nav-sub">${items}</div>
          </div>`;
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
      this.setupSectionMenu();
    }

    // Dropdown of the current page's sections (see the note at the top).
    setupSectionMenu() {
      const item = this.querySelector(".nav-item.has-sub");
      if (!item) return;
      const toggle = item.querySelector(".nav-sub-toggle");
      const setOpen = (open) => {
        item.classList.toggle("open", open);
        toggle.setAttribute("aria-expanded", String(open));
      };
      toggle.addEventListener("click", (e) => {
        e.stopPropagation();
        setOpen(!item.classList.contains("open"));
      });
      // Already on this page: its menu label scrolls back to the top.
      item.querySelector(".nav-link").addEventListener("click", (e) => {
        e.preventDefault();
        setOpen(false);
        this.closeMobileMenu();
        history.replaceState(null, "", location.pathname + location.search);
        window.scrollTo({ top: 0 });
      });
      // Picking a section closes the menus and scrolls to it. The address
      // keeps no #section, so a reload starts at the top of the page.
      item.querySelectorAll(".nav-sub-link").forEach((a) =>
        a.addEventListener("click", (e) => {
          const target = document.getElementById(a.hash.slice(1));
          if (target) {
            e.preventDefault();
            target.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
          }
          setOpen(false);
          this.closeMobileMenu();
          a.blur();
        })
      );
      // A reload always opens at the top: no restored scroll, no #section.
      if ("scrollRestoration" in history) history.scrollRestoration = "manual";
      if (location.hash && document.getElementById(location.hash.slice(1))) {
        history.replaceState(null, "", location.pathname + location.search);
      }
      window.scrollTo(0, 0);
      window.addEventListener("load", () => { if (!this.userScrolled) window.scrollTo(0, 0); }, { once: true });
      ["wheel", "touchstart", "keydown"].forEach((t) => window.addEventListener(t, () => { this.userScrolled = true; }, { once: true, passive: true }));
      // Underline the section that fills the middle of the screen.
      const subLinks = [...item.querySelectorAll(".nav-sub-link")];
      if ("IntersectionObserver" in window) {
        const spy = new IntersectionObserver((entries) => {
          entries.forEach((en) => {
            const a = subLinks.find((l) => l.hash === "#" + en.target.id);
            if (!a) return;
            if (en.isIntersecting) a.setAttribute("aria-current", "true");
            else a.removeAttribute("aria-current");
          });
        }, { rootMargin: "-50% 0px -50% 0px" });
        subLinks.forEach((l) => {
          const s = document.getElementById(l.hash.slice(1));
          if (s) spy.observe(s);
        });
      }
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
      document.addEventListener("click", (e) => { if (!item.contains(e.target)) setOpen(false); });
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
      this.closeMobileMenu = () => setOpen(false);
      toggle.addEventListener("click", () => setOpen(!nav.classList.contains("open")));
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
      document.addEventListener("click", (e) => {
        if (!nav.contains(e.target) && !toggle.contains(e.target)) setOpen(false);
      });
    }
  }

  customElements.define("nex-header", NexHeader);

  // Safari on iPhone/iPad: its tool and address bars are see-through, so the
  // page shows behind them. Mark the page so header.css can fade its bottom
  // edge there (scrolling pages only; other browsers are left as they are).
  const ua = navigator.userAgent;
  const iOS = /iP(hone|od|ad)/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const safari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua);
  if (iOS && safari) document.documentElement.classList.add("ios-safari");
})();
