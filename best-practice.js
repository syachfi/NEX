/* Best Practice wall (best-practice.html): masonry, newest first.
   Each post goes into the shortest column, in order, so the newest posts
   fill the top row from left to right and the rest follow below. 4 columns
   on wide screens, 3 on tablets, 2 on phones. Pictures keep their own
   shape. A click opens the post large. */
(() => {
  const BP = window.NEXBestPractice;
  const store = window.NEXContent;
  if (!BP) return;
  const STEP = 12; // posts at first, and added by "Muat lebih banyak"
  const manage = window.NEXPostDialog; // adding, editing, deleting (components/post-dialog.js)
  let all = BP.all();
  const grid = document.querySelector(".bm-grid");
  const more = document.querySelector(".bm-more");
  const PV = window.NEXPostView;
  const { shortDate, longDate, colour, el, fillWho } = PV;

  // ---------- Search and sort ----------
  const empty = document.querySelector(".ap-empty");
  const emptyTitle = empty.querySelector(".ap-empty-title");
  const emptyText = empty.querySelector(".ap-empty-text");
  const emptyBtn = empty.querySelector(".ap-empty-clear");
  const noMatch = [emptyTitle, emptyText].map((e) => e.textContent); // a search without results
  const search = document.querySelector(".ap-search input");
  const sort = document.querySelector(".ap-sort select");
  let list = []; // the posts on the wall: all, or those that match, in order
  const pick = () => {
    const q = search.value.trim().toLowerCase();
    list = q ? all.filter((p) => [p.caption, (window.NEXRich ? NEXRich.toText(p.description) : p.description), p.name, p.unit].filter(Boolean).join(" ").toLowerCase().includes(q)) : all.slice();
    if (sort.value === "old") list.reverse();
    document.querySelector(".bm-count").textContent = q ? `${list.length} dari ${all.length} post` : `${all.length} post`;
    empty.hidden = list.length > 0;
    // No post at all: no search or sort, only a note
    const none = !all.length;
    document.querySelector(".ap-tools").hidden = none;
    emptyTitle.textContent = none ? "Belum ada best practice" : noMatch[0];
    emptyText.textContent = none ? "Klik Add Content di atas untuk menambahkan yang pertama." : noMatch[1];
    emptyBtn.hidden = none; // "Add Content" is at the top of the page
  };
  pick();

  // ---------- Cards (made once, then moved between columns) ----------
  const cards = new Map();
  const card = (p) => {
    if (cards.has(p.id)) return cards.get(p.id);
    const a = el("a", "bm-card");
    a.href = BP.href(p.id);
    const thumb = el("div", "bm-thumb");
    let ready = Promise.resolve();
    if (p.image) {
      const img = el("img");
      img.src = p.image;
      img.alt = p.caption || "";
      thumb.appendChild(img);
      // Its shape is known once decoded: the column heights stay right
      ready = img.decode().then(
        () => { thumb.style.aspectRatio = img.naturalWidth + " / " + img.naturalHeight; },
        () => {}
      );
    } else {
      thumb.style.aspectRatio = String(p.shape || 3 / 4);
    }
    const who = el("div", "bm-who");
    const sub = el("span", "bm-sub");
    sub.append(el("span", "bm-unit"), el("time", "bm-date"));
    who.append(el("span", "bm-avatar"), el("span", "bm-byline"), sub);
    who.querySelector(".bm-avatar").setAttribute("aria-hidden", "true");
    fillWho(who, p, shortDate(p.date));
    a.append(thumb, who, el("p", "bm-caption", p.caption));
    a.addEventListener("click", (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return; // open in a new tab
      e.preventDefault();
      open(p);
    });
    // "⋯" on it, reactions and 💬 under it (💬 opens the post, with its comments)
    const c = { a, box: manage.wrap(a, p), ready };
    c.box.append(NEXSocial.bar(p.id, { onComment: () => open(p) }));
    c.box.addEventListener("animationend", () => c.box.classList.add("in"), { once: true });
    cards.set(p.id, c);
    return c;
  };

  // ---------- Masonry ----------
  let shown = 0;
  let cols = [];
  const colCount = () => (matchMedia("(max-width: 640px)").matches ? 2 : matchMedia("(max-width: 1000px)").matches ? 3 : 4);
  const shortest = () => cols.reduce((a, b) => (b.offsetHeight < a.offsetHeight ? b : a));
  const place = (list) => {
    // New cards fade in one after another (--i); after that never again,
    // also when a resize moves them to other columns (.in)
    list.forEach((c, i) => {
      c.box.style.setProperty("--i", i);
      shortest().appendChild(c.box);
    });
  };
  const layout = () => {
    cols = Array.from({ length: colCount() }, () => el("div", "bm-col"));
    grid.replaceChildren(...cols);
    place(list.slice(0, shown).map(card));
  };
  let turn = 0; // a change while pictures are still loading starts over
  const showMore = async (n) => {
    const mine = turn;
    const from = shown;
    shown = Math.min(list.length, shown + n);
    const add = list.slice(from, shown).map(card);
    await Promise.all(add.map((c) => c.ready));
    if (mine !== turn) return;
    if (!cols.length) layout();
    else place(add);
    more.hidden = shown >= list.length;
  };
  more.addEventListener("click", () => showMore(STEP));
  // The wall again from the start, with its first n posts
  const restart = (n) => {
    pick();
    turn++;
    shown = 0;
    cols = [];
    return showMore(n);
  };
  search.addEventListener("input", () => restart(STEP));
  sort.addEventListener("change", () => restart(STEP));
  emptyBtn.addEventListener("click", () => {
    search.value = "";
    restart(STEP);
    search.focus();
  });
  manage.onChange = async (what) => {
    const n = Math.max(STEP, shown); // as many as were in view
    all = BP.all();
    if (what === "add") { // the new one is first
      search.value = "";
      sort.value = "new";
    }
    cards.clear();
    const y = scrollY;
    await restart(n);
    if (what === "add") scrollTo({ top: 0, behavior: "smooth" });
    else scrollTo(0, y);
  };
  let lastCount = colCount();
  window.addEventListener("resize", () => {
    if (colCount() !== lastCount) { lastCount = colCount(); layout(); }
  });

  // ---------- One post, large (components/post-view.js) ----------
  // Closing goes back to the post it came from on the wall
  const viewer = PV.create(document.querySelector(".bm-view"), {
    url: true,
    onClose(p) {
      const c = p && cards.get(p.id);
      if (c && c.a.isConnected) c.a.focus({ preventScroll: false });
    },
  });
  // ‹ › follow the wall as it is shown (search and sort included)
  const open = (p) => { if (p) viewer.open(p, { list: () => (list.includes(p) ? list : all) }); };

  // Start: the first 12; ?id=… (from NEX Learning) opens that post
  showMore(STEP).then(() => {
    const id = new URLSearchParams(location.search).get("id");
    if (id) open(all.find((p) => p.id === id));
  });
})();
