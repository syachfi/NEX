/* NEXPostView — one Best Practice post, large, in a <dialog class="bm-view">
   (markup in best-practice.html and learning.html): the picture whole on
   the left; on the right who posted it and when, the caption, the
   description (3 lines, scrolls for the rest) and the comments. ‹ › and
   ← → go to the newer / older post.
     const v = NEXPostView.create(dialog, { url: true, onClose(post) {} })
     v.open(post, { list: () => posts })
   Used by the See All page (best-practice.js) and by the Best Practice
   carousel on NEX Learning (learning.js), so a click on a post opens it
   right there. Needs components/content-store.js and best-practices.js. */
(() => {
  const BP = window.NEXBestPractice;
  const store = window.NEXContent;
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
    // The name on top, "UNIT • date" under it
    box.querySelector(".bm-unit").textContent = p.unit || "";
    box.querySelector(".bm-byline").textContent = p.name || "Tanpa nama";
    const t = box.querySelector(".bm-date");
    t.textContent = dateText;
    t.dateTime = p.date;
  };

  function create(view, opts = {}) {
    // ---------- One post, large ----------
    const media = view.querySelector(".bm-view-media");
    const prev = view.querySelector(".bm-view-prev");
    const next = view.querySelector(".bm-view-next");
    let cur = -1;
    let all = [];         // the posts ‹ › go through (given to open())
    const setUrl = (id) => {
      if (!opts.url) return; // NEX Learning: the address stays as it is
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
      desc.scrollTop = 0;
      desc.hidden = !desc.childElementCount; // no description: only the caption
      showComments();
      prev.disabled = k === 0;
      next.disabled = k === all.length - 1;
      setUrl(p.id);
      if (!view.open) view.showModal();
      sizeBox();
    }
    const close = () => view.close();
    view.addEventListener("close", () => {
      setUrl(null);
      if (opts.onClose) opts.onClose(all[cur]);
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

    // ---------- Comments (like Instagram on desktop) ----------
    // Under the description, oldest first: initials, name and text, then
    // how long ago and "Hapus". The box at the bottom: Enter sends,
    // Shift+Enter makes a new line. The name is asked once and kept.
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
      const av = el("span", "bm-avatar", BP.initials(c));
      av.setAttribute("aria-hidden", "true");
      av.style.background = colour(c.name);
      const body = el("div", "bm-comment-body");
      const text = el("p", "bm-comment-text");
      text.append(el("strong", "bm-comment-name-txt", c.name), document.createTextNode(" " + c.text));
      const meta = el("p", "bm-comment-meta");
      const when = el("time", "", ago(c.at));
      when.dateTime = new Date(c.at).toISOString();
      meta.append(when);
      // Only your own comments can be removed
      if (c.name === store.userName()) {
        const del = el("button", "bm-comment-del", "Hapus");
        del.type = "button";
        del.addEventListener("click", () => {
          if (!confirm("Hapus komentar ini?")) return;
          store.removeComment(postId, c.id);
          showComments();
        });
        meta.append(del);
      }
      body.append(text, meta);
      li.append(av, body);
      return li;
    };
    function showComments(scrollToEnd) {
      const p = all[cur];
      if (!p || !store) return;
      const list = store.comments(p.id);
      cList.replaceChildren(...list.map((c) => commentEl(p.id, c)));
      cCount.textContent = list.length ? "(" + list.length + ")" : "";
      cEmpty.hidden = list.length > 0;
      cText.value = "";
      sizeBox();
      if (scrollToEnd) {
        const sc = view.querySelector(".bm-comments-scroll");
        sc.scrollTo({ top: sc.scrollHeight, behavior: "smooth" });
      }
    }
    // The box grows with the text, up to 5 lines
    const sizeBox = () => {
      cText.style.height = "auto";
      // (0 while the view is still closed: then the box keeps its own height)
      cText.style.height = cText.scrollHeight ? Math.min(cText.scrollHeight, 120) + "px" : "";
      cSend.disabled = !cText.value.trim();
    };
    cText.addEventListener("input", sizeBox);
    cText.addEventListener("keydown", (e) => {
      e.stopPropagation(); // ← → move the cursor, not to another post
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        cForm.requestSubmit();
      }
    });
    cForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const p = all[cur];
      const text = cText.value.trim();
      const name = store.userName();
      if (!p || !text || !name) return;
      try {
        store.addComment(p.id, name, text);
      } catch (err) {
        alert("Penyimpanan browser penuh. Komentar tidak tersimpan.");
        return;
      }
      showComments(true);
      cText.focus();
    });

    return {
      open(p, o = {}) {
        all = (o.list ? o.list() : null) || [p];
        let k = all.indexOf(p);
        if (k < 0) { all = [p]; k = 0; }
        open(k);
      },
      get isOpen() { return view.open; },
      get current() { return all[cur]; }, // the post shown (or last shown)
    };
  }

  window.NEXPostView = { create, colour, shortDate, longDate, el, fillWho };
})();
