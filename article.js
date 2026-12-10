/* Article list (article.html): every article, newest first, 9 a page
   (3 rows of 3). The search filters on title and summary as you type; the
   sort turns the order round; the page numbers below go through the pages
   (the page is kept in the address as ?page=N). A card opens the article
   (not built yet: Under Construction for now). */
(() => {
  const PER_PAGE = 9;
  const store = window.NEXContent;
  const LOREM = "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Morbi vitae pharetra nisl. Proin condimentum, est eu placerat tempor, lorem nisi bibendum turpis, aliquam laoreet sapien massa ut odio. Duis congue lacinia libero, id congue dolor efficitur quis.";

  // Sample posts: 14 articles, one a day back from 4 December 2026. The
  // first three are the ones on NEX Learning.
  const samples = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(Date.UTC(2026, 11, 4 - i));
    return {
      date: d.toISOString().slice(0, 10),
      title: `Article ${i + 1} · Lorem ipsum dolor sit amet, consectetur adipiscing elit`,
      summary: LOREM,
      image: "",
    };
  });
  // Uploads (Manage Content, this browser) come first on the same date.
  const all = [...(store ? store.list("article") : []).map((p) => ({ ...p, up: 1 })), ...samples]
    .map((p, i) => ({ ...p, i }))
    .sort((a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : (b.up || 0) - (a.up || 0) || a.i - b.i));

  const grid = document.querySelector(".ap-grid");
  const pages = document.querySelector(".ap-pages");
  const count = document.querySelector(".ap-count");
  const empty = document.querySelector(".ap-empty");
  const search = document.querySelector(".ap-search input");
  const sort = document.querySelector(".ap-sort select");
  const fmt = (iso) => (store ? store.formatDate(iso) : iso);

  const params = new URLSearchParams(location.search);
  let page = Math.max(1, parseInt(params.get("page"), 10) || 1);

  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const card = (p, k) => {
    const a = el("a", "ap-card");
    a.href = "under-construction.html?page=learning";
    a.style.setProperty("--i", k);
    const thumb = el("div", "ap-thumb");
    if (p.image) {
      const img = el("img");
      img.src = p.image;
      img.alt = "";
      img.loading = "lazy";
      thumb.appendChild(img);
    }
    const date = el("time", "ap-date", fmt(p.date));
    date.dateTime = p.date;
    a.append(thumb, date, el("h2", "ap-card-title", p.title), el("p", "ap-desc", p.summary));
    return a;
  };

  // Page numbers: ‹ 1 2 3 … ›, with … when there are many pages
  const numbers = (cur, last) => {
    if (last <= 7) return Array.from({ length: last }, (_, i) => i + 1);
    const set = [1, last, cur - 1, cur, cur + 1].filter((n) => n >= 1 && n <= last);
    const list = [...new Set(set)].sort((a, b) => a - b);
    return list.flatMap((n, i) => (i && n - list[i - 1] > 1 ? ["…", n] : [n]));
  };
  const pageBtn = (label, to, opts = {}) => {
    const b = el("button", "ap-page" + (opts.cls ? " " + opts.cls : ""));
    b.type = "button";
    b.innerHTML = label;
    if (opts.aria) b.setAttribute("aria-label", opts.aria);
    if (opts.current) b.setAttribute("aria-current", "page");
    if (opts.disabled) b.disabled = true;
    else if (!opts.current) b.addEventListener("click", () => show(to, true));
    return b;
  };
  const CHEV = '<svg viewBox="0 0 14 24" aria-hidden="true"><path d="M12 2 2 12l10 10" /></svg>';

  function show(to, scroll) {
    const q = search.value.trim().toLowerCase();
    let list = q ? all.filter((p) => (p.title + " " + p.summary).toLowerCase().includes(q)) : all.slice();
    if (sort.value === "old") list.reverse();
    const last = Math.max(1, Math.ceil(list.length / PER_PAGE));
    page = Math.min(Math.max(1, to), last);

    grid.replaceChildren(...list.slice((page - 1) * PER_PAGE, page * PER_PAGE).map(card));
    count.textContent = q
      ? `${list.length} dari ${all.length} artikel`
      : `${all.length} artikel`;
    empty.hidden = list.length > 0;

    pages.replaceChildren();
    if (last > 1) {
      pages.append(pageBtn(CHEV, page - 1, { cls: "ap-prev", aria: "Halaman sebelumnya", disabled: page === 1 }));
      numbers(page, last).forEach((n) =>
        pages.append(n === "…" ? el("span", "ap-gap", "…") : pageBtn(String(n), n, { current: n === page, aria: "Halaman " + n }))
      );
      pages.append(pageBtn(CHEV, page + 1, { cls: "ap-next", aria: "Halaman berikutnya", disabled: page === last }));
    }

    const url = new URL(location.href);
    if (page > 1) url.searchParams.set("page", page);
    else url.searchParams.delete("page");
    history.replaceState(null, "", url);

    // A new page starts at the top of the list (below the sticky header)
    if (scroll) document.querySelector(".ap-head").scrollIntoView({ behavior: "smooth" });
  }

  search.addEventListener("input", () => show(1));
  sort.addEventListener("change", () => show(1));
  document.querySelector(".ap-empty-clear").addEventListener("click", () => {
    search.value = "";
    show(1);
    search.focus();
  });
  show(page);
})();
