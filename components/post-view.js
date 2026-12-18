/* NEXPostView — one Best Practice post, large, in a <dialog class="bm-view">
   (markup in best-practice.html and learning.html): the picture whole on
   the left; on the right who posted it and when, the caption, the
   description (3 lines, scrolls for the rest) and the comments. ‹ › and
   ← → go to the newer / older post.
     const v = NEXPostView.create(dialog, { url: true, onClose(post) {} })
     v.open(post, { list: () => posts })
   Used by the See All page (best-practice.js) and by the Best Practice
   carousel on NEX Learning (learning.js), so a click on a post opens it
   right there. Needs components/content-store.js, best-practices.js and social.js. */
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
      // Formatted text (components/rich-text.js), or plain paragraphs in
      // older posts
      if (window.NEXRich) {
        desc.classList.add("rt-content");
        desc.innerHTML = NEXRich.toHtml(p.description);
        desc.querySelectorAll("a").forEach((a) => { a.target = "_blank"; a.rel = "noopener"; });
      } else desc.replaceChildren(...BP.paragraphs(p).map((lines) => {
        const para = el("p");
        lines.forEach((l, i) => {
          if (i) para.appendChild(el("br"));
          para.appendChild(document.createTextNode(l));
        });
        return para;
      }));
      desc.scrollTop = 0;
      desc.hidden = !desc.textContent.trim() && !desc.querySelector("img, hr"); // no description: only the caption
      talk.show(p.id);
      reactSlot.replaceChildren(NEXSocial.bar(p.id));
      prev.disabled = k === 0;
      next.disabled = k === all.length - 1;
      setUrl(p.id);
      if (!view.open) view.showModal();
      talk.size();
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

    // ---------- Reactions and comments (components/social.js) ----------
    const talk = NEXSocial.comments(view);
    const reactSlot = view.querySelector(".bm-view-text").appendChild(el("div"));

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
