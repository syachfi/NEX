/* Video list pages: Inspirational Stories (inspirational.html) and
   Retirement Stories (retirement.html). Settings come from <main>:
     data-kind      the kind of post on Manage Content (default inspirational)
     data-feature   "false": no large newest video at the top, only the grid
     data-by        a label over who posted it, e.g. "Diunggah oleh"
                    (Retirement Stories: typed on Manage Content, free text)
     data-empty     the "Belum ada …" title when nothing is uploaded yet
   Every video uploaded on Manage Content, newest first. The newest one large at the top (only with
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
  const all = store.list(KIND);

  const slot = document.querySelector(".iv-feature-slot");
  const grid = document.querySelector(".iv-grid");
  const more = document.querySelector(".iv-more");
  const count = document.querySelector(".ap-count");
  const empty = document.querySelector(".ap-empty");
  const search = document.querySelector(".ap-search input");
  const sort = document.querySelector(".ap-sort select");

  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const shortDate = (iso) => {
    const [y, m, d] = (iso || "").split("-").map(Number);
    return y ? `${d} ${MONTHS[m - 1]} ${y}` : "";
  };
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const initials = (name) =>
    (name || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  // Initials circle in one of a few NEX colours, always the same per name
  const COLOURS = ["#006298", "#5f8f00", "#0089a8", "#4a5fc1", "#c0612b", "#7a4bb3"];
  const colour = (name) => COLOURS[[...(name || "")].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7) % COLOURS.length];
  const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5z"/></svg>';
  const href = (p) => PAGE + "?id=" + encodeURIComponent(p.id);
  // Description: paragraphs at empty lines, each a list of lines
  const paragraphs = (p) =>
    (p.description || "").replace(/\r\n?/g, "\n").split(/\n\s*\n/)
      .map((t) => t.split("\n").map((l) => l.trim()).filter(Boolean))
      .filter((lines) => lines.length);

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
  // Who posted it: the account's name and unit, saved with the post.
  // Older videos kept a typed "Nama - Unit" instead.
  // Retirement Stories: "Diunggah oleh" is typed as one free text.
  const who = (p) => {
    if (p.uploader) return { name: p.uploader, unit: "" };
    if (p.name) return { name: p.name, unit: p.unit || "" };
    const a = (p.author || "").trim();
    const m = a.match(/^(.*\S)\s+[-–—]\s+(\S[^-–—]*)$/);
    return m ? { name: m[1], unit: m[2].trim() } : { name: a || "Tanpa nama", unit: "" };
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
  const card = (p, k) => {
    const a = el("a", "iv-card");
    a.style.setProperty("--i", k);
    opener(a, p);
    a.append(cover(p), el("h2", "iv-card-title", p.title), meta(p, "iv-meta"));
    return a;
  };
  const feature = (p) => {
    const a = el("a", "iv-feature");
    opener(a, p);
    const text = el("div", "iv-feature-text");
    text.append(el("p", "iv-feature-label", "Terbaru"), el("h2", "iv-feature-title", p.title), meta(p, "iv-meta"));
    // The start of the description, 3 lines then …
    const d = (p.description || "").replace(/\s+/g, " ").trim();
    if (d) text.appendChild(el("p", "iv-feature-desc", d));
    a.append(cover(p, "iv-thumb--large"), text);
    return a;
  };

  // ---------- The list ----------
  let list = [];
  let shown = 0;
  let featured = null;
  function show() {
    const q = search.value.trim().toLowerCase();
    list = q ? all.filter((p) => ([p.title, p.uploader, p.name, p.unit, p.author, p.description].filter(Boolean).join(" ")).toLowerCase().includes(q)) : all.slice();
    if (sort.value === "old") list.reverse();
    // The newest at the top, large, only when the list starts from it
    featured = FEATURE && !q && sort.value === "new" && list.length ? list[0] : null;
    slot.replaceChildren(...(featured ? [feature(featured)] : []));
    grid.replaceChildren();
    shown = 0;
    showMore();
    count.textContent = q ? `${list.length} dari ${all.length} video` : `${all.length} video`;
    empty.hidden = list.length > 0;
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
  document.querySelector(".ap-empty-clear").addEventListener("click", () => {
    search.value = "";
    show();
    search.focus();
  });
  show();

  // No video yet: no search or sort, a note with a link to Manage Content
  if (!all.length) {
    document.querySelector(".ap-tools").hidden = true;
    empty.querySelector(".ap-empty-title").textContent = cfg.empty || "Belum ada inspirational story";
    empty.querySelector(".ap-empty-text").textContent = "Video yang di-upload di Manage Content akan tampil di sini.";
    const link = el("a", "ap-empty-clear", "Upload di Manage Content");
    link.href = "manage.html?tab=" + KIND;
    empty.querySelector(".ap-empty-clear").replaceWith(link);
    return;
  }

  // ---------- One video, large ----------
  // ‹ › and ← → follow the list as it is shown (search and sort included)
  const view = document.querySelector(".iv-view");
  const media = view.querySelector(".iv-view-media");
  const prev = view.querySelector(".bm-view-prev");
  const next = view.querySelector(".bm-view-next");
  let cur = null;
  let url = null; // the playing video's object URL
  let loading = 0;
  const order = () => (list.includes(cur) ? list : all);
  const setUrl = (id) => {
    const u = new URL(location.href);
    if (id) u.searchParams.set("id", id);
    else u.searchParams.delete("id");
    history.replaceState(null, "", u);
  };
  const stop = () => {
    loading++;
    media.querySelectorAll("video").forEach((v) => v.pause());
    media.replaceChildren();
    if (url) URL.revokeObjectURL(url);
    url = null;
  };
  const say = (text) => {
    const box = el("div", "iv-view-note");
    if (cur.image) {
      const img = el("img");
      img.src = cur.image;
      img.alt = "";
      box.appendChild(img);
    }
    box.appendChild(el("p", "", text));
    media.replaceChildren(box);
  };
  async function play(p) {
    const ticket = ++loading;
    say("Memuat video…");
    const blob = await store.getVideo(p.videoKey || p.id).catch(() => null);
    if (ticket !== loading) return; // moved on while loading
    if (!blob) return say("Video tidak ditemukan di browser ini.");
    url = URL.createObjectURL(blob);
    const v = el("video", "iv-video");
    v.src = url;
    v.controls = true;
    v.autoplay = true;
    v.playsInline = true;
    if (p.image) v.poster = p.image;
    media.replaceChildren(v);
    v.play().catch(() => {});
  }
  function open(p) {
    if (!p) return;
    stop();
    cur = p;
    const box = view.querySelector(".bm-who");
    const av = box.querySelector(".bm-avatar");
    const w = who(p);
    av.textContent = initials(w.name);
    av.style.background = colour(w.name);
    const by = box.querySelector(".bm-byline");
    by.replaceChildren(...(BY ? [el("span", "iv-by", BY + " ")] : []), w.name);
    box.querySelector(".bm-unit").textContent = w.unit;
    const d = box.querySelector(".bm-date");
    d.textContent = store.formatDate(p.date);
    d.dateTime = p.date;
    view.querySelector(".bm-view-caption").textContent = p.title || "";
    view.querySelector(".iv-view-length").textContent = p.duration > 0 ? "Durasi " + store.formatDuration(p.duration) : "";
    const desc = view.querySelector(".bm-view-desc");
    desc.replaceChildren(...paragraphs(p).map((lines) => {
      const para = el("p");
      lines.forEach((l, i) => {
        if (i) para.appendChild(el("br"));
        para.appendChild(document.createTextNode(l));
      });
      return para;
    }));
    desc.scrollTop = 0;
    desc.hidden = !desc.childElementCount; // no description: only the title
    const o = order();
    const k = o.indexOf(p);
    prev.disabled = k <= 0;
    next.disabled = k < 0 || k >= o.length - 1;
    showComments();
    setUrl(p.id);
    if (!view.open) view.showModal();
    sizeBox();
    play(p);
  }
  const step = (n) => {
    const o = order();
    const k = o.indexOf(cur) + n;
    if (k >= 0 && k < o.length) open(o[k]);
  };
  const close = () => view.close();
  view.addEventListener("close", () => {
    stop();
    setUrl(null);
  });
  view.querySelector(".bm-view-close").addEventListener("click", close);
  prev.addEventListener("click", () => step(-1));
  next.addEventListener("click", () => step(1));
  // A click outside the box (on the dark backdrop) closes it
  view.addEventListener("click", (e) => { if (e.target === view) close(); });
  view.addEventListener("keydown", (e) => {
    if (e.target.closest("video")) return; // ← → seek in the video
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  });

  // ---------- Comments (as on Best Practice) ----------
  // Oldest first: initials, name and text, then how long ago; "Hapus" on
  // your own. Enter sends, Shift+Enter makes a new line. Signed with the
  // signed-in account (components/content-store.js).
  const cList = view.querySelector(".bm-comment-list");
  const cEmpty = view.querySelector(".bm-comment-empty");
  const cCount = view.querySelector(".bm-comments-count");
  const cForm = view.querySelector(".bm-comment-form");
  const cText = cForm.querySelector(".bm-comment-input");
  const cSend = cForm.querySelector(".bm-comment-send");
  const ago = (t) => {
    const s = Math.max(0, (Date.now() - t) / 1000);
    if (s < 60) return "Baru saja";
    if (s < 3600) return Math.floor(s / 60) + " menit lalu";
    if (s < 86400) return Math.floor(s / 3600) + " jam lalu";
    if (s < 7 * 86400) return Math.floor(s / 86400) + " hari lalu";
    const d = new Date(t);
    return shortDate(d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"));
  };
  const commentEl = (postId, c) => {
    const li = el("li", "bm-comment");
    const av = el("span", "bm-avatar", initials(c.name));
    av.setAttribute("aria-hidden", "true");
    av.style.background = colour(c.name);
    const body = el("div", "bm-comment-body");
    const text = el("p", "bm-comment-text");
    text.append(el("strong", "bm-comment-name-txt", c.name), document.createTextNode(" " + c.text));
    const m = el("p", "bm-comment-meta");
    const when = el("time", "", ago(c.at));
    when.dateTime = new Date(c.at).toISOString();
    m.append(when);
    if (c.name === store.userName()) {
      const del = el("button", "bm-comment-del", "Hapus");
      del.type = "button";
      del.addEventListener("click", () => {
        if (!confirm("Hapus komentar ini?")) return;
        store.removeComment(postId, c.id);
        showComments();
      });
      m.append(del);
    }
    body.append(text, m);
    li.append(av, body);
    return li;
  };
  function showComments(scrollToEnd) {
    if (!cur) return;
    const items = store.comments(cur.id);
    cList.replaceChildren(...items.map((c) => commentEl(cur.id, c)));
    cCount.textContent = items.length ? "(" + items.length + ")" : "";
    cEmpty.hidden = items.length > 0;
    cText.value = "";
    sizeBox();
    if (scrollToEnd) {
      const sc = view.querySelector(".bm-comments-scroll");
      sc.scrollTo({ top: sc.scrollHeight, behavior: "smooth" });
    }
  }
  // The box grows with the text, up to 5 lines
  function sizeBox() {
    cText.style.height = "auto";
    cText.style.height = cText.scrollHeight ? Math.min(cText.scrollHeight, 120) + "px" : "";
    cSend.disabled = !cText.value.trim();
  }
  cText.addEventListener("input", sizeBox);
  cText.addEventListener("keydown", (e) => {
    e.stopPropagation(); // ← → move the cursor, not to another video
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      cForm.requestSubmit();
    }
  });
  cForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = cText.value.trim();
    if (!cur || !text) return;
    try {
      store.addComment(cur.id, store.userName(), text);
    } catch (err) {
      alert("Penyimpanan browser penuh. Komentar tidak tersimpan.");
      return;
    }
    showComments(true);
    cText.focus();
  });

  // ?id=… opens that video
  const id = new URLSearchParams(location.search).get("id");
  if (id) open(all.find((p) => p.id === id));
})();
