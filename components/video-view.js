/* NEXVideoView — one video, large, in a <dialog class="bm-view iv-view">
   (markup in inspirational.html, retirement.html and learning.html): the
   video on the left, played at once from this browser's IndexedDB; on the
   right who posted it and when, the title and length, the description and
   the comments. ‹ › and ← → go to the newer / older video.
     const v = NEXVideoView.create(dialog, { url: true })  // url: keep ?id=…
     v.open(post, { list: (cur) => posts, by: "Diunggah oleh" })
   Used by the See All pages (inspirational.js) and by the video carousels
   on NEX Learning (learning.js), so a click on a video opens it right
   there. The helpers (who, initials, colour, …) are shared too. */
(() => {
  const store = window.NEXContent;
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
  // Description: paragraphs at empty lines, each a list of lines
  const paragraphs = (p) =>
    (p.description || "").replace(/\r\n?/g, "\n").split(/\n\s*\n/)
      .map((t) => t.split("\n").map((l) => l.trim()).filter(Boolean))
      .filter((lines) => lines.length);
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

  function create(view, opts = {}) {
    // ---------- One video, large ----------
    // ‹ › and ← → follow the list given to open() (list(cur) → posts)
    const media = view.querySelector(".iv-view-media");
    const prev = view.querySelector(".bm-view-prev");
    const next = view.querySelector(".bm-view-next");
    let cur = null;
    let url = null; // the playing video's object URL
    let loading = 0;
    let BY = "";           // label before the name, e.g. "Diunggah oleh"
    let lister = () => []; // the posts ‹ › go through
    const order = () => { const o = lister(cur) || []; return o.includes(cur) ? o : [cur]; };
    const setUrl = (id) => {
      if (!opts.url) return; // NEX Learning: the address stays as it is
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
    function show(p) {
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
      if (k >= 0 && k < o.length) show(o[k]);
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

    return {
      open(p, o = {}) {
        BY = o.by || "";
        lister = o.list || (() => [p]);
        show(p);
      },
      get isOpen() { return view.open; },
      get current() { return cur; }, // the video shown (or last shown)
    };
  }

  window.NEXVideoView = { create, who, initials, colour, shortDate, el, paragraphs };
})();
