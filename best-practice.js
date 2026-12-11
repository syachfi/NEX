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
  const all = BP.all();
  const grid = document.querySelector(".bm-grid");
  const more = document.querySelector(".bm-more");
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const shortDate = (iso) => {
    const [y, m, d] = (iso || "").split("-").map(Number);
    return y ? `${d} ${MONTHS[m - 1]} ${y}` : "";
  };
  const longDate = (iso) => (store ? store.formatDate(iso) : shortDate(iso));
  // Initials circle in one of a few NEX colours, always the same per name
  const COLOURS = ["#006298", "#5f8f00", "#0089a8", "#4a5fc1", "#c0612b", "#7a4bb3"];
  const colour = (name) => COLOURS[[...(name || "")].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7) % COLOURS.length];
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const fillWho = (box, p, dateText) => {
    const av = box.querySelector(".bm-avatar");
    av.textContent = BP.initials(p);
    av.style.background = colour(p.name);
    box.querySelector(".bm-byline").textContent = BP.byline(p);
    const t = box.querySelector(".bm-date");
    t.textContent = dateText;
    t.dateTime = p.date;
  };

  document.querySelector(".bm-count").textContent = `${all.length} post`;
  // No post yet: a note with a link to Manage Content
  if (!all.length) {
    const box = el("div", "bm-empty");
    box.append(el("p", "bm-empty-title", "Belum ada best practice"), el("p", "bm-empty-text", "Best practice yang di-upload di Manage Content akan tampil di sini."));
    const link = el("a", "bm-more", "Upload di Manage Content");
    link.href = "manage.html?tab=best-practice";
    box.appendChild(link);
    grid.replaceWith(box);
    return;
  }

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
    who.append(el("span", "bm-avatar"), el("span", "bm-byline"), el("time", "bm-date"));
    who.querySelector(".bm-avatar").setAttribute("aria-hidden", "true");
    fillWho(who, p, shortDate(p.date));
    a.append(thumb, who, el("p", "bm-caption", p.caption));
    a.addEventListener("animationend", () => a.classList.add("in"), { once: true });
    a.addEventListener("click", (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return; // open in a new tab
      e.preventDefault();
      open(k);
    });
    const c = { a, ready };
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
      shortest().appendChild(c.a);
    });
  };
  const layout = () => {
    cols = Array.from({ length: colCount() }, () => el("div", "bm-col"));
    grid.replaceChildren(...cols);
    place(all.slice(0, shown).map((p, k) => card(p, k)));
  };
  const showMore = async () => {
    const from = shown;
    shown = Math.min(all.length, shown + STEP);
    const add = all.slice(from, shown).map((p, k) => card(p, from + k));
    await Promise.all(add.map((c) => c.ready));
    if (!cols.length) layout();
    else place(add);
    more.hidden = shown >= all.length;
  };
  more.addEventListener("click", showMore);
  let lastCount = colCount();
  window.addEventListener("resize", () => {
    if (colCount() !== lastCount) { lastCount = colCount(); layout(); }
  });

  // ---------- One post, large ----------
  const view = document.querySelector(".bm-view");
  const media = view.querySelector(".bm-view-media");
  const prev = view.querySelector(".bm-view-prev");
  const next = view.querySelector(".bm-view-next");
  let cur = -1;
  const setUrl = (id) => {
    const url = new URL(location.href);
    if (id) url.searchParams.set("id", id);
    else url.searchParams.delete("id");
    history.replaceState(null, "", url);
  };
  function open(k) {
    const p = all[k];
    if (!p) return;
    cur = k;
    media.replaceChildren();
    if (p.image) {
      const img = el("img");
      img.src = p.image;
      img.alt = p.caption || "";
      media.appendChild(img);
      media.classList.remove("empty");
    } else {
      const ph = el("div", "bm-view-ph");
      ph.style.aspectRatio = String(p.shape || 3 / 4);
      media.appendChild(ph);
      media.classList.add("empty");
    }
    fillWho(view.querySelector(".bm-who"), p, longDate(p.date));
    view.querySelector(".bm-view-caption").textContent = p.caption || "";
    const desc = view.querySelector(".bm-view-desc");
    desc.replaceChildren(...BP.paragraphs(p).map((lines) => {
      const para = el("p");
      lines.forEach((l, i) => {
        if (i) para.appendChild(el("br"));
        para.appendChild(document.createTextNode(l));
      });
      return para;
    }));
    view.querySelector(".bm-view-info").scrollTop = 0;
    prev.disabled = k === 0;
    next.disabled = k === all.length - 1;
    setUrl(p.id);
    if (!view.open) view.showModal();
  }
  const close = () => view.close();
  view.addEventListener("close", () => {
    setUrl(null);
    // Back to the post it came from on the wall
    const c = all[cur] && cards.get(all[cur].id);
    if (c && c.a.isConnected) c.a.focus({ preventScroll: false });
  });
  view.querySelector(".bm-view-close").addEventListener("click", close);
  prev.addEventListener("click", () => open(cur - 1));
  next.addEventListener("click", () => open(cur + 1));
  // A click outside the box (on the dark backdrop) closes it
  view.addEventListener("click", (e) => { if (e.target === view) close(); });
  view.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" && cur > 0) open(cur - 1);
    if (e.key === "ArrowRight" && cur < all.length - 1) open(cur + 1);
  });

  // Start: the first 12; ?id=… (from NEX Learning) opens that post
  showMore().then(() => {
    const id = new URLSearchParams(location.search).get("id");
    const k = id ? all.findIndex((p) => p.id === id) : -1;
    if (k >= 0) open(k);
  });
})();
