/* Article list (article.html): every article, newest first, 9 a page
   (3 rows of 3). The search filters on title and text as you type; the
   sort turns the order round; the page numbers below go through the pages
   (the page is kept in the address as ?page=N). A card opens the article
   in full (article-view.html). The card shows the start of the article's
   text, cut at 3 lines with "…" (the title at 2). */
(() => {
  const PER_PAGE = 9;
  const store = window.NEXContent;
  // Article (article.html) or Recent Activities (activity.html): <main
  // data-kind data-noun data-empty> say which, and the words to use
  const cfg = document.querySelector("main").dataset;
  const KIND = cfg.kind || "article";
  const NOUN = cfg.noun || "artikel";
  const A = window.NEXTextPosts[KIND]; // uploads (components/articles.js)
  // activity.html?community=…: only that community's activities, with the
  // community in the path at the top
  const com = KIND === "activity" && window.NEXCommunities && NEXCommunities.get(new URLSearchParams(location.search).get("community"));
  const load = () => A.all().filter((p) => !com || p.community === com.id);
  let all = load();
  // Adding, editing and deleting on this page (components/post-dialog.js);
  // pages without it point to Manage Content
  const manage = window.NEXPostDialog || null;
  if (com) {
    const here = document.querySelector('.ap-crumbs [aria-current="page"]');
    const link = document.createElement("a");
    link.href = NEXCommunities.href(com.id);
    link.textContent = com.title;
    here.before(link, here.previousElementSibling.cloneNode(true));
  }

  const grid = document.querySelector(".ap-grid");
  const pages = document.querySelector(".ap-pages");
  const count = document.querySelector(".ap-count");
  const empty = document.querySelector(".ap-empty");
  const emptyTitle = empty.querySelector(".ap-empty-title");
  const emptyText = empty.querySelector(".ap-empty-text");
  const emptyBtn = empty.querySelector(".ap-empty-clear");
  const noMatch = [emptyTitle, emptyText, emptyBtn].map((e) => e.textContent); // a search without results
  const tools = document.querySelector(".ap-tools");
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
    a.href = A.href(p.id);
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
    a.append(thumb, date, el("h2", "ap-card-title", p.title), el("p", "ap-desc", A.excerpt(p)));
    // Who wrote it: "Name · UNIT" (older articles kept no name)
    const by = [p.name, p.unit].filter(Boolean).join(" · ");
    if (by) a.append(el("p", "ap-by", by));
    if (!manage) return a;
    const item = el("div", "ap-item");
    item.append(a, manage.menu(p));
    return item;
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
    let list = q ? all.filter((p) => [p.title, p.body, p.name, p.unit].filter(Boolean).join(" ").toLowerCase().includes(q)) : all.slice();
    if (sort.value === "old") list.reverse();
    const last = Math.max(1, Math.ceil(list.length / PER_PAGE));
    page = Math.min(Math.max(1, to), last);

    grid.replaceChildren(...list.slice((page - 1) * PER_PAGE, page * PER_PAGE).map(card));
    count.textContent = q
      ? `${list.length} dari ${all.length} ${NOUN}`
      : `${all.length} ${NOUN}`;
    empty.hidden = list.length > 0;
    // No article at all: no search or sort, and a button to add the first one
    const none = !all.length;
    tools.hidden = none;
    emptyTitle.textContent = none ? cfg.empty || "Belum ada article" : noMatch[0];
    emptyText.textContent = !none ? noMatch[1]
      : manage ? "Klik tombol di bawah untuk menambahkan yang pertama."
        : (cfg.label || "Article") + " yang di-upload di Manage Content akan tampil di sini.";
    emptyBtn.textContent = !none ? noMatch[2] : manage ? "Tambah " + (cfg.label || "Article") : "Upload di Manage Content";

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
  emptyBtn.addEventListener("click", () => {
    if (!all.length) {
      if (manage) manage.add();
      else location.href = "manage.html?tab=" + KIND;
      return;
    }
    search.value = "";
    show(1);
    search.focus();
  });
  if (manage) {
    document.querySelector(".ap-add").addEventListener("click", manage.add);
    manage.onChange = (what) => {
      all = load();
      if (what === "add") { // the new one is first on the first page
        search.value = "";
        sort.value = "new";
      }
      show(what === "add" ? 1 : page, what === "add");
    };
  }
  show(page);
})();
