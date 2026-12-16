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

  // No post yet: a note with a button to add the first one
  const none = el("div", "bm-empty");
  const addFirst = el("button", "bm-more", "Add Content");
  addFirst.type = "button";
  addFirst.addEventListener("click", manage.add);
  none.append(el("p", "bm-empty-title", "Belum ada best practice"), el("p", "bm-empty-text", "Klik tombol di bawah untuk menambahkan yang pertama."), addFirst);
  grid.after(none);
  const top = () => {
    document.querySelector(".bm-count").textContent = `${all.length} post`;
    none.hidden = all.length > 0;
  };
  top();

  // ---------- Cards (made once, then moved between columns) ----------
  const cards = new Map();
  const card = (p, k) => {
    if (cards.has(p.id)) return cards.get(p.id);
    const a = el("a", "bm-card");
    a.href = BP.href(p.id);
    a.dataset.k = k;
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
    a.addEventListener("animationend", () => a.classList.add("in"), { once: true });
    a.addEventListener("click", (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return; // open in a new tab
      e.preventDefault();
      open(k);
    });
    const c = { a, box: manage.wrap(a, p), ready };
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
      c.a.style.setProperty("--i", i);
      shortest().appendChild(c.box);
    });
  };
  const layout = () => {
    cols = Array.from({ length: colCount() }, () => el("div", "bm-col"));
    grid.replaceChildren(...cols);
    place(all.slice(0, shown).map((p, k) => card(p, k)));
  };
  let turn = 0; // a change while pictures are still loading starts over
  const showMore = async (n) => {
    const mine = turn;
    const from = shown;
    shown = Math.min(all.length, shown + n);
    const add = all.slice(from, shown).map((p, k) => card(p, from + k));
    await Promise.all(add.map((c) => c.ready));
    if (mine !== turn) return;
    if (!cols.length) layout();
    else place(add);
    more.hidden = shown >= all.length;
  };
  more.addEventListener("click", () => showMore(STEP));
  manage.onChange = async (what) => {
    const n = Math.max(STEP, shown); // as many as were in view
    all = BP.all();
    top();
    turn++;
    cards.clear();
    shown = 0;
    cols = [];
    const y = scrollY;
    await showMore(n);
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
  const open = (k) => { if (all[k]) viewer.open(all[k], { list: () => all }); };

  // Start: the first 12; ?id=… (from NEX Learning) opens that post
  showMore(STEP).then(() => {
    const id = new URLSearchParams(location.search).get("id");
    const k = id ? all.findIndex((p) => p.id === id) : -1;
    if (k >= 0) open(k);
  });
})();
