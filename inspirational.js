/* Video list pages: Inspirational Stories (inspirational.html) and
   Retirement Stories (retirement.html). Settings come from <main>:
     data-kind      the kind of post on Manage Content (default inspirational)
     data-feature   "false": no large newest video at the top, only the grid
     data-by        a label over who posted it, e.g. "Diunggah oleh"
                    (Retirement Stories: typed on uploading, free text)
     data-only      the only reaction ("❤️" on Retirement Stories), else six
     data-empty     the "Belum ada …" title when nothing is uploaded yet
   Every video uploaded, newest first. The newest one large at the top (only with
   no search and "Terbaru"), the others in a grid of 4, 12 at a time with
   "Muat lebih banyak". The search filters on title, name, unit and description. A card opens
   the video large and plays it; comments under the title, as on Best
   Practice. ?id=<post id> opens that video. */
(() => {
  const store = window.NEXContent;
  if (!store) return;
  const STEP = 12; // cards at first, and added by "Muat lebih banyak"
  const cfg = document.querySelector("main").dataset;
  const KIND = cfg.kind || "inspirational";
  const PAGE = KIND === "inspirational" ? "inspirational.html" : KIND + ".html";
  const FEATURE = cfg.feature !== "false";
  const BY = cfg.by || "";
  const ONLY = cfg.only || "";
  let all = store.list(KIND);
  const manage = window.NEXPostDialog; // adding, editing, deleting (components/post-dialog.js)

  const slot = document.querySelector(".iv-feature-slot");
  const grid = document.querySelector(".iv-grid");
  const more = document.querySelector(".iv-more");
  const count = document.querySelector(".ap-count");
  const empty = document.querySelector(".ap-empty");
  const emptyTitle = empty.querySelector(".ap-empty-title");
  const emptyText = empty.querySelector(".ap-empty-text");
  const emptyBtn = empty.querySelector(".ap-empty-clear");
  const noMatch = [emptyTitle, emptyText].map((e) => e.textContent); // a search without results
  const tools = document.querySelector(".ap-tools");
  const search = document.querySelector(".ap-search input");
  const sort = document.querySelector(".ap-sort select");

  const V = window.NEXVideoView;
  const { shortDate, el, who } = V;
  const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5z"/></svg>';
  const href = (p) => PAGE + "?id=" + encodeURIComponent(p.id);

  // Cover (the video's still frame, whole), ▶ in the middle, its length at
  // the corner. Behind it the same still, blurred, fills the 16:9 frame
  // where the video's own shape leaves room.
  const cover = (p, cls) => {
    const t = el("div", "iv-thumb" + (cls ? " " + cls : ""));
    if (p.image) {
      const bg = el("img", "iv-thumb-bg");
      bg.src = p.image;
      bg.alt = "";
      bg.setAttribute("aria-hidden", "true");
      t.appendChild(bg);
      const img = el("img", "iv-thumb-img");
      img.src = p.image;
      img.alt = "";
      img.loading = "lazy";
      t.appendChild(img);
    }
    const play = el("span", "iv-play");
    play.innerHTML = PLAY;
    t.appendChild(play);
    if (p.duration > 0) t.appendChild(el("span", "iv-length", store.formatDuration(p.duration)));
    return t;
  };
  const opener = (a, p) => {
    a.href = href(p);
    a.addEventListener("click", (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return; // open in a new tab
      e.preventDefault();
      open(p);
    });
  };
  // The name on top, "UNIT • date" under it (as on Best Practice)
  const meta = (p, cls) => {
    const { name, unit } = who(p);
    const m = el("div", cls);
    const sub = el("p", "iv-sub");
    if (unit) sub.append(el("span", "iv-unit", unit));
    const d = el("time", "iv-date", shortDate(p.date));
    d.dateTime = p.date;
    sub.append(d);
    const n = el("p", "iv-author");
    if (BY) n.append(el("span", "iv-by", BY + " "));
    n.append(name);
    m.append(n, sub);
    return m;
  };
  // "⋯" on it, reactions and 💬 under it (💬 opens the video, with its comments)
  const withBar = (a, p) => {
    const item = manage.wrap(a, p);
    item.append(NEXSocial.bar(p.id, { only: ONLY, onComment: () => open(p) }));
    return item;
  };
  const card = (p, k) => {
    const a = el("a", "iv-card");
    a.style.setProperty("--i", k);
    opener(a, p);
    a.append(cover(p), el("h2", "iv-card-title", p.title), meta(p, "iv-meta"));
    return withBar(a, p);
  };
  const feature = (p) => {
    const a = el("a", "iv-feature");
    opener(a, p);
    const text = el("div", "iv-feature-text");
    text.append(el("p", "iv-feature-label", "Terbaru"), el("h2", "iv-feature-title", p.title), meta(p, "iv-meta"));
    // The start of the description, 3 lines then …
    const d = (window.NEXRich ? NEXRich.toText(p.description) : p.description || "").replace(/\s+/g, " ").trim();
    if (d) text.appendChild(el("p", "iv-feature-desc", d));
    a.append(cover(p, "iv-thumb--large"), text);
    return withBar(a, p);
  };

  // ---------- The list ----------
  let list = [];
  let shown = 0;
  let featured = null;
  function show() {
    const q = search.value.trim().toLowerCase();
    list = q ? all.filter((p) => ([p.title, p.uploader, p.name, p.unit, p.author, (window.NEXRich ? NEXRich.toText(p.description) : p.description)].filter(Boolean).join(" ")).toLowerCase().includes(q)) : all.slice();
    if (sort.value === "old") list.reverse();
    // The newest at the top, large, only when the list starts from it
    featured = FEATURE && !q && sort.value === "new" && list.length ? list[0] : null;
    slot.replaceChildren(...(featured ? [feature(featured)] : []));
    grid.replaceChildren();
    shown = 0;
    showMore();
    count.textContent = q ? `${list.length} dari ${all.length} video` : `${all.length} video`;
    empty.hidden = list.length > 0;
    // No video at all: no search or sort, only a note
    const none = !all.length;
    tools.hidden = none;
    emptyTitle.textContent = none ? cfg.empty || "Belum ada inspirational story" : noMatch[0];
    emptyText.textContent = none ? "Klik Add Content di atas untuk menambahkan yang pertama." : noMatch[1];
    emptyBtn.hidden = none; // "Add Content" is at the top of the page
  }
  function showMore() {
    const rest = featured ? list.slice(1) : list;
    const from = shown;
    shown = Math.min(rest.length, shown + STEP);
    grid.append(...rest.slice(from, shown).map((p, k) => card(p, k)));
    more.hidden = shown >= rest.length;
  }
  more.addEventListener("click", showMore);
  search.addEventListener("input", show);
  sort.addEventListener("change", show);
  emptyBtn.addEventListener("click", () => {
    search.value = "";
    show();
    search.focus();
  });
  show();
  manage.onChange = (what) => {
    all = store.list(KIND);
    const had = shown; // as many as were in view, so the page keeps its place
    if (what === "add") {
      search.value = "";
      sort.value = "new";
    }
    show();
    while (shown < had && !more.hidden) showMore();
    if (what === "add") scrollTo({ top: 0, behavior: "smooth" });
  };

  // ---------- One video, large (components/video-view.js) ----------
  // ‹ › and ← → follow the list as it is shown (search and sort included)
  const viewer = V.create(document.querySelector(".iv-view"), { url: true });
  function open(p) {
    if (p) viewer.open(p, { by: BY, only: ONLY, list: (cur) => (list.includes(cur) ? list : all) });
  }

  // ?id=… opens that video
  const id = new URLSearchParams(location.search).get("id");
  if (id) open(all.find((p) => p.id === id));
})();
