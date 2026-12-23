/* NEX Learning page: Article order (newest first) and the carousels of
   Best Practice and Inspirational Stories (see learning.css). Each slide gets
   its distance from the middle (--m), its size (--k) and a data-pos of 0, ±1,
   ±2 (Best Practice only) or "out". The row wraps around: after slot 5 comes
   slot 1 (SLOTS). Arrows, a click on a side post, ← → keys and a swipe move it;
   it also moves on its own every 3 seconds (AUTO_MS), the same for every post;
   dots under the caption show where it is. Sections fade in as they scroll
   into view. */
(() => {
  // Per carousel (data-carousel="…"): the centre of each position, in --bp-u
  // (the last one is "out", off the row), its size × the middle post, and
  // the kind of post uploaded on Manage Content.
  const SLOTS = 5; // posts per carousel (the newest ones)
  const LAYOUTS = {
    // 5 in view: middle, 0.8× and 0.654× on each side
    "best-practice": { X: [0, 1.497, 2.729, 3.849], K: [1, 0.8, 0.654, 0.654], kind: "bestPractice" },
    // 3 in view: middle 530 wide, sides 313 (Figma), 25 apart
    "inspirational": { X: [0, 1.4265, 2.3], K: [1, 0.5906, 0.5906], kind: "inspirational", video: true },
    // Retirement Stories: the same as Inspirational; under the video
    // "Diunggah oleh" and the typed uploader (a name, unit or division)
    "retirement": { X: [0, 1.4265, 2.3], K: [1, 0.5906, 0.5906], kind: "retirement", video: true, by: "Diunggah oleh ", only: "❤️" },
    // GMF Community (NEX Community page): every community (slots), with
    // "1 / 26" instead of dots when there are many; name and note on the
    // card itself (components/communities.js). The outermost posts run off
    // the row's ends.
    "community": { X: [0, 1.477, 2.689, 3.8], K: [1, 0.8, 0.654, 0.654], kind: "community", slots: Infinity },
  };

  // Every post is uploaded on Manage Content (components/content-store.js),
  // newest first; there are no sample posts. A section with no post yet
  // shows its layout in grey (placeholder posts, bars for the text), so the
  // page keeps its shape; See All pages say "Belum ada …" instead.
  const store = window.NEXContent;
  const uploads = (kind) => (store ? store.list(kind) : []);
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const picture = (box, src, alt) => {
    const img = el("img");
    img.src = src;
    img.alt = alt || "";
    box.appendChild(img);
    return box;
  };
  // Grey bars standing in for lines of text (widths in %)
  const bars = (box, widths) => {
    widths.forEach((w) => {
      const b = el("span", "lp-ghost-bar");
      b.style.width = w + "%";
      box.appendChild(b);
    });
    return box;
  };
  // Newest date first (uploads are already newest first).
  const newestFirst = (items) =>
    items
      .map((x, i) => ({ x, i, d: x.dataset.date || "", u: x.dataset.uploaded ? 0 : 1 }))
      .sort((a, b) => (b.d > a.d ? 1 : b.d < a.d ? -1 : a.u - b.u || a.i - b.i))
      .map((o) => o.x);

  // Article: the newest three (components/articles.js),
  // each a link to the full article. The card shows the start of its text,
  // cut at 3 lines with "…" and the title at 2 (learning.css). Phones show
  // only the first one; desktop shows all three.
  // (The same for Recent Activities on NEX Community: data-kind="activity")
  document.querySelectorAll(".article-grid").forEach((grid) => {
    const A = (window.NEXTextPosts || {})[grid.dataset.kind || "article"];
    if (!A) return;
    // data-community (community-view.html): only that community's activities
    const only = grid.dataset.community;
    const list = A.all().filter((p) => !only || p.community === only);
    if (!list.length) {
      // Three grey cards: picture, date, 2-line title, 3-line text
      grid.classList.add("ghost");
      grid.setAttribute("aria-hidden", "true");
      grid.replaceChildren(...[0, 1, 2].map(() => {
        const card = el("div", "article-card");
        card.append(
          el("div", "article-thumb"),
          bars(el("p", "article-date"), [30]),
          bars(el("h3", "article-title"), [92, 58]),
          bars(el("p", "article-desc"), [100, 96, 70])
        );
        return card;
      }));
      return;
    }
    grid.replaceChildren(...list.slice(0, 3).map((p) => {
      const card = el("a", "article-card");
      card.href = A.href(p.id);
      const thumb = el("div", "article-thumb");
      if (p.image) picture(thumb, p.image, "");
      card.append(
        thumb,
        el("p", "article-date", store ? store.formatDate(p.date) : p.date),
        el("h3", "article-title", p.title),
        el("p", "article-desc", A.excerpt(p))
      );
      // Employee Activities (NEX Community): the Dinas it is of, under the text
      if (grid.dataset.kind === "employee" && p.dinas) card.append(el("p", "article-by", p.dinas));
      return card;
    }));
  });

  document.querySelectorAll("[data-carousel]").forEach((root) => {
    const { X, K, kind, video: videos, by: byLabel = "", only, slots = SLOTS } = LAYOUTS[root.dataset.carousel] || LAYOUTS["best-practice"];
    const vis = X.length - 2; // positions in view on each side

    // The newest uploaded posts fill the SLOTS slots.
    const stage0 = root.querySelector(".bp-stage");
    const arrow = root.querySelector(".bp-prev");
    // Best Practice: the newest posts of components/best-practices.js
    // (the same as on See All); the middle post opens on See All.
    const BP = kind === "bestPractice" && window.NEXBestPractice;
    if (BP) {
      root.querySelectorAll(".bp-slide").forEach((x) => x.remove());
      BP.all().slice(0, SLOTS).forEach((p) => {
        const s = el("article", "bp-slide");
        s.dataset.date = p.date;
        s.dataset.caption = p.caption || "";
        s.dataset.href = BP.href(p.id); // fallback: open it on See All
        s.post = p;
        const t = el("div", "bp-thumb");
        if (p.image) picture(t, p.image, p.caption);
        s.appendChild(t);
        stage0.insertBefore(s, arrow);
      });
    }
    const CM = kind === "community" && window.NEXCommunities;
    if (CM) CM.all().forEach((p) => {
      const s = el("article", "bp-slide");
      s.dataset.date = p.date;
      s.dataset.caption = p.title; // read out by screen readers
      s.dataset.href = CM.href(p.id); // the middle one opens its page
      s.post = p;
      s.appendChild(CM.face(p));
      stage0.insertBefore(s, arrow);
    });
    if (!BP && !CM) uploads(kind).forEach((p) => {
      const s = el("article", "bp-slide");
      s.dataset.date = p.date;
      s.dataset.uploaded = "true";
      if (p.caption) s.dataset.caption = p.caption;
      if (p.title) s.dataset.title = p.title;
      // Who posted it: "Name · UNIT" (older videos kept a typed author)
      const by = p.uploader || [p.name, p.unit].filter(Boolean).join(" · ") || p.author;
      if (by) s.dataset.author = byLabel + by;
      s.post = p; // opened large on a click (video carousels)
      if (p.video) { s.dataset.videoId = p.videoKey || p.id; s.dataset.duration = p.duration || 0; }
      s.appendChild(picture(el("div", "bp-thumb"), p.image, p.caption || p.title));
      stage0.insertBefore(s, arrow);
    });
    // Newest post first (data-date, YYYY-MM-DD): it starts in the middle and
    // › goes to older posts. Posts without a date keep their place at the end.
    let slides = newestFirst([...root.querySelectorAll(".bp-slide")])
      .filter((s, i) => i < slots || (s.remove(), false));
    // No post yet: grey posts in the same places and grey bars for the
    // caption. It still moves like a real one (on its own, arrows, dots,
    // swipe), so its motion can be seen; nothing opens.
    const ghost = !slides.length;
    if (ghost) {
      root.classList.add("ghost");
      slides = Array.from({ length: SLOTS }, () => {
        const s = el("article", "bp-slide");
        s.appendChild(el("div", "bp-thumb"));
        stage0.insertBefore(s, arrow);
        return s;
      });
    }
    // Caption: its [data-field] children show the middle post's data-…
    // (title, author); without them it shows data-caption.
    const caption = root.querySelector(".bp-caption");
    const fields = [...caption.querySelectorAll("[data-field]")];
    const n = slides.length;
    let cur = 0;
    // One post: no arrows
    root.classList.toggle("single", n < 2);

    // Dots under the caption, one per post: the current one is a short bar
    // that fills up while it waits for the next post (AUTO_MS); a click on
    // a dot goes to that post.
    const dots = el("div", "bp-dots");
    dots.setAttribute("role", "group");
    dots.setAttribute("aria-label", "Pilih post");
    const dotBtns = slides.map((s, k) => {
      const d = el("button", "bp-dot");
      d.type = "button";
      d.setAttribute("aria-label", "Post " + (k + 1) + " dari " + n);
      d.addEventListener("click", () => {
        let step = (((k - cur) % n) + n) % n;
        if (step > n / 2) step -= n;
        if (step) go(step);
      });
      dots.appendChild(d);
      return d;
    });
    // Too many for dots: "1 / 26"
    const counter = n > 10 ? el("p", "bp-count") : null;
    if (n > 1) caption.after(counter || dots);

    // Video carousels (Inspirational and Retirement Stories): each post gets
    // a ▶ button and its length. A click on the middle video opens it large
    // right here (components/video-view.js: plays at once, description and
    // comments; ‹ › go through this carousel's videos). The carousel waits
    // while it is open.
    const isVideo = videos && !ghost;
    const viewDlg = document.querySelector(".iv-view");
    const viewer = isVideo && viewDlg && window.NEXVideoView
      ? (viewDlg.viewer = viewDlg.viewer || NEXVideoView.create(viewDlg))
      : null;
    const openVideo = (s) => {
      if (!viewer || !s.post) return;
      clearTimeout(timer);
      root.classList.remove("ticking");
      openedHere = viewer;
      viewer.open(s.post, { by: byLabel.trim(), only, list: () => slides.map((x) => x.post) });
    };
    // Closed: the carousel stops at the post last seen in the large view
    // (‹ › there may have gone to another one), then moves on as before.
    let openedHere = null;
    const backFrom = () => {
      const v = openedHere;
      openedHere = null;
      if (v) {
        const k = slides.findIndex((x) => x.post === v.current);
        if (k >= 0 && k !== cur) { cur = k; render(); }
      }
      autoplay();
    };
    if (viewDlg) viewDlg.addEventListener("close", backFrom);
    // Best Practice: a click on the middle post opens it large right here
    // (components/post-view.js), as the videos do; the carousel waits.
    const postDlg = BP && document.querySelector(".bm-view:not(.iv-view)");
    const postViewer = postDlg && window.NEXPostView
      ? (postDlg.viewer = postDlg.viewer || NEXPostView.create(postDlg))
      : null;
    const openPost = (s) => {
      clearTimeout(timer);
      root.classList.remove("ticking");
      openedHere = postViewer;
      postViewer.open(s.post, { list: () => slides.map((x) => x.post) });
    };
    if (postDlg) postDlg.addEventListener("close", backFrom);
    if (isVideo) {
      slides.forEach((s) => {
        const t = s.querySelector(".bp-thumb");
        const btn = el("button", "is-play");
        btn.type = "button";
        btn.setAttribute("aria-label", "Putar video: " + (s.dataset.title || ""));
        btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5z"/></svg>';
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (swiped) return;
          const p = s.dataset.pos;
          if (p === "0") openVideo(s);
          else if (p !== "out") go(Number(p));
        });
        t.appendChild(btn);
        if (Number(s.dataset.duration) > 0) t.appendChild(el("span", "is-duration", store.formatDuration(s.dataset.duration)));
      });
    }

    const render = () => {
      slides.forEach((s, k) => {
        let o = (((k - cur) % n) + n) % n;
        if (o > n / 2) o -= n;
        const a = Math.min(Math.abs(o), vis + 1);
        s.style.setProperty("--m", Math.sign(o) * X[a]);
        s.style.setProperty("--k", K[a]);
        // Wrapping round from one end to the other (with 5 posts all in
        // view): no slide across the row, it fades out and in at its new end.
        const jump = s.prevO !== undefined && s.prevO * o < 0;
        s.prevO = o;
        if (jump) s.classList.add("jump");
        s.style.zIndex = 10 - a;
        s.dataset.pos = a === 0 ? "0" : a > vis ? "out" : (o < 0 ? "-" : "+") + a;
        s.dataset.side = o < 0 ? "-" : o > 0 ? "+" : "0";
        // Outermost post in view (or sliding out): faded towards the edge
        s.toggleAttribute("data-edge", a >= vis && a > 0);
        s.setAttribute("aria-hidden", String(o !== 0));
        if (jump) {
          void s.offsetWidth; // place it at the new end while hidden
          requestAnimationFrame(() => s.classList.remove("jump"));
        }
      });
      dotBtns.forEach((d, k) => {
        d.classList.toggle("on", k === cur);
        if (k === cur) d.setAttribute("aria-current", "true");
        else d.removeAttribute("aria-current");
      });
      if (counter) counter.textContent = (cur + 1) + " / " + n;
      caption.classList.add("changing");
      const d = slides[cur].dataset;
      const shown = fields.length ? fields.some((x) => x.textContent) : caption.textContent;
      setTimeout(() => {
        if (fields.length) fields.forEach((x) => { x.textContent = d[x.dataset.field] || ""; });
        else caption.textContent = d.caption || "";
        caption.classList.remove("changing");
      }, shown ? 180 : 0);
    };
    const go = (step) => {
      cur = (((cur + step) % n) + n) % n;
      render();
      autoplay(); // a move by hand restarts the count
    };

    // Auto slide: the next (older) post every AUTO_MS, the same for every post
    // (the mouse resting on it does not hold it: after scrolling down the
    // pointer often lands there, which kept the first post up too long).
    // Waits while a video plays, while the keyboard is in it, while it is
    // off-screen or the tab is hidden; never runs for "reduce motion" users.
    const AUTO_MS = 3000;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let timer = null;
    let keyFocus = false;
    let onScreen = false;
    root.style.setProperty("--auto-ms", AUTO_MS + "ms");
    function autoplay() {
      clearTimeout(timer);
      root.classList.remove("ticking"); // the dot's bar starts again from empty
      if ((viewer && viewer.isOpen) || (postViewer && postViewer.isOpen) || keyFocus || !onScreen || document.hidden || still.matches || n < 2) return;
      void root.offsetWidth;
      root.classList.add("ticking");
      timer = setTimeout(() => go(1), AUTO_MS);
    }
    root.addEventListener("focusin", (e) => { keyFocus = e.target.matches(":focus-visible"); autoplay(); });
    root.addEventListener("focusout", (e) => {
      if (!root.contains(e.relatedTarget)) { keyFocus = false; autoplay(); }
    });
    document.addEventListener("visibilitychange", autoplay);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([en]) => { onScreen = en.isIntersecting; autoplay(); }, { threshold: 0.5 })
        .observe(root);
    } else {
      onScreen = true;
    }

    root.querySelector(".bp-prev").addEventListener("click", () => go(-1));
    root.querySelector(".bp-next").addEventListener("click", () => go(1));
    slides.forEach((s) =>
      s.addEventListener("click", () => {
        if (swiped) return; // the swipe already moved it
        const p = s.dataset.pos;
        if (p === "0" && postViewer && s.post) openPost(s); // the post, large, here
        else if (p === "0" && s.dataset.href) location.href = s.dataset.href; // open it on See All
        else if (p === "0" && isVideo) openVideo(s); // the video, large, here
        else if (p !== "0" && p !== "out") go(Number(p));
      })
    );
    root.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    });

    // Swipe on touch screens
    let x0 = null;
    let swiped = false;
    const stage = root.querySelector(".bp-stage");
    stage.addEventListener("pointerdown", (e) => {
      swiped = false;
      if (e.target.closest("video")) return; // dragging the video's own controls
      if (e.pointerType !== "mouse") x0 = e.clientX;
    });
    stage.addEventListener("pointerup", (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 40) {
        swiped = true;
        go(dx < 0 ? 1 : -1);
      }
    });
    stage.addEventListener("pointercancel", () => { x0 = null; });

    // Arrows: centred under the "e" of the title (2nd letter; on phones the
    // "B", 1st letter), the right one the same distance from the right side.
    const title = root.closest("section")?.querySelector(".lp-section-title");
    const placeArrows = () => {
      const text = title && title.firstChild;
      if (!text || text.nodeType !== 3 || text.length < 2) return;
      const r = document.createRange();
      const i = matchMedia("(max-width: 900px)").matches ? 0 : 1;
      r.setStart(text, i);
      r.setEnd(text, i + 1);
      const e = r.getBoundingClientRect();
      const x = e.left + e.width / 2 - root.getBoundingClientRect().left;
      root.style.setProperty("--bp-arrow-x", x + "px");
    };
    placeArrows();
    window.addEventListener("resize", placeArrows);
    if (document.fonts) document.fonts.ready.then(placeArrows);

    render();
  });

  // Sections come in as they scroll into view: the title, then the posts,
  // then See All, each rising a little while fading in (learning.css), once.
  // Not for "reduce motion" users, nor without IntersectionObserver.
  if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.documentElement.classList.add("reveal-on");
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const sec = en.target;
        sec.classList.add("in");
        io.unobserve(sec);
        // Done: back to their own transitions (e.g. See All's hover), no delay
        const parts = sec.querySelectorAll(".rv");
        setTimeout(() => parts.forEach((p) => p.classList.remove("rv")), parts.length * 90 + 800);
      });
    }, { rootMargin: "0px 0px -15% 0px" });
    document.querySelectorAll(".lp-section").forEach((sec) => {
      const parts = sec.querySelectorAll(".lp-section-title, .article-card, .bp-carousel, .see-all");
      parts.forEach((p, i) => { p.classList.add("rv"); p.style.setProperty("--rv-i", i); });
      io.observe(sec);
    });
  }
})();
