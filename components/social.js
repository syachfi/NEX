/*
 * Reactions and comments of a post (components/content-store.js keeps them,
 * in this browser only). Styles: components/social.css, and the comments'
 * in best-practice.css.
 *
 *   NEXSocial.bar(postId, { onComment, only })  → the row under a card: the
 *        reactions (a click opens the six to choose from) and 💬, each with
 *        its number (none at 0); onComment: what a click on 💬 does. Without
 *        it there is no 💬 (a post in full: its comments are below).
 *        It follows every change by itself. only: "❤️" gives just that one,
 *        at one click, without a choice (Retirement Stories).
 *
 *   const c = NEXSocial.comments(root)    → the comments in root (markup
 *        .bm-comments + .bm-comment-form, see best-practice.html)
 *        Under each: "Balas". A reply stands right under what it answers,
 *        joined to it by a line, three levels deep (two in narrow lists);
 *        deeper ones stay on the last level and quote what they answer.
 *        More than three replies to a comment are folded.
 *   c.show(postId)                        → that post's comments
 *   c.size()                              → fit the text box (after root opened)
 */
window.NEXSocial = (() => {
  const store = window.NEXContent;
  const BUBBLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5a7.5 7.5 0 0 1-11 6.6L4 19.5l1.4-4.6A7.5 7.5 0 1 1 20 11.5z" /></svg>';
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };

  // ---------- Reactions and 💬 ----------
  const fill = (box) => {
    const id = box.dataset.post;
    const all = store.reactions(id);
    const mine = store.myReaction(id);
    const n = all.reduce((sum, r) => sum + r[1], 0);
    const btn = box.querySelector(".so-react");
    // Up to three kinds, the most given first; a grey 👏 while there are none
    const only = box.dataset.only;
    const show = only ? [only] : n ? all.slice(0, 3).map((r) => r[0]) : ["👏"];
    btn.querySelector(".so-hand").replaceChildren(...show.map((r) => el("span", "", r)));
    btn.classList.toggle("none", !n);
    btn.classList.toggle("mine", !!mine);
    if (only) {
      btn.setAttribute("aria-pressed", String(!!mine));
      btn.setAttribute("aria-label", store.REACTIONS[only] + (n ? ", " + n : ""));
    } else btn.setAttribute("aria-label", "Beri reaksi" + (n ? ", " + n + " reaksi" : "") + (mine ? ", reaksi Anda: " + store.REACTIONS[mine] : ""));
    btn.querySelector(".so-n").textContent = n || "";
    box.querySelectorAll(".so-pick button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.r === mine)));
    const talk = box.querySelector(".so-talk");
    if (!talk) return;
    const c = store.comments(id).length;
    talk.querySelector(".so-n").textContent = c || "";
    talk.setAttribute("aria-label", c ? c + " komentar" : "Tulis komentar");
  };
  const fillAll = (id) => document.querySelectorAll(".so").forEach((b) => { if (!id || b.dataset.post === id) fill(b); });
  addEventListener("nex-social", (e) => fillAll(e.detail));
  // Changed in another tab, or on the post's page before going Back
  addEventListener("storage", () => fillAll());
  addEventListener("pageshow", (e) => { if (e.persisted) fillAll(); });

  // The six to choose from, in a bubble above the button
  let opened = null; // the row whose bubble is open
  const shut = (focus) => {
    if (!opened) return;
    const btn = opened.querySelector(".so-react");
    opened.querySelector(".so-pick").hidden = true;
    btn.setAttribute("aria-expanded", "false");
    opened = null;
    if (focus) btn.focus();
  };
  const unfold = (box) => {
    shut();
    opened = box;
    const pick = box.querySelector(".so-pick");
    pick.hidden = false;
    box.querySelector(".so-react").setAttribute("aria-expanded", "true");
    // Kept inside the screen (or the large view), and below the button when
    // there is no room above it
    pick.style.left = "0px";
    pick.classList.remove("below");
    const frame = box.closest(".bm-view-box");
    const f = frame ? frame.getBoundingClientRect() : { left: 0, right: document.documentElement.clientWidth, top: 64 };
    // (from its own size: while it opens it is drawn a little smaller)
    const at = box.getBoundingClientRect();
    const over = at.left + pick.offsetWidth - (f.right - 10);
    if (over > 0) pick.style.left = -Math.min(over, at.left - f.left - 10) + "px";
    pick.classList.toggle("below", at.top - pick.offsetHeight - 6 < f.top + 4);
  };
  document.addEventListener("click", (e) => { if (opened && !opened.contains(e.target)) shut(); });

  const bar = (id, o = {}) => {
    const box = el("div", "so");
    box.dataset.post = id;
    const btn = el("button", "so-btn so-react");
    btn.type = "button";
    const hand = el("span", "so-hand");
    hand.setAttribute("aria-hidden", "true");
    btn.append(hand, el("span", "so-n"));
    const give = (r) => {
      try {
        store.react(id, r);
      } catch (e) {
        alert("Penyimpanan browser penuh. Reaksi tidak tersimpan.");
        return false;
      }
      btn.classList.toggle("pop", !!store.myReaction(id));
      return true;
    };
    if (o.only) {
      box.dataset.only = o.only;
      // (the one given before may be another, from when there was a choice)
      btn.addEventListener("click", () => give(store.myReaction(id) || o.only));
    } else {
      btn.setAttribute("aria-expanded", "false");
      btn.addEventListener("click", () => (opened === box ? shut() : unfold(box)));
    }
    hand.addEventListener("animationend", () => btn.classList.remove("pop"));

    const pick = el("div", "so-pick");
    pick.hidden = true;
    pick.setAttribute("role", "group");
    pick.setAttribute("aria-label", "Pilih reaksi");
    pick.append(...Object.entries(store.REACTIONS).map(([r, name]) => {
      const b = el("button", "", r);
      b.type = "button";
      b.dataset.r = r;
      b.title = name;
      b.setAttribute("aria-label", name);
      b.addEventListener("click", () => { if (give(r)) shut(true); });
      return b;
    }));
    // Esc closes the bubble (not the large view); ← → go through the six
    // (not to another post)
    box.addEventListener("keydown", (e) => {
      if (opened !== box) return;
      const all = [...pick.children];
      const at = all.indexOf(document.activeElement);
      const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (e.key === "Escape") shut(true);
      else if (step) all[at < 0 ? (step > 0 ? 0 : all.length - 1) : (at + step + all.length) % all.length].focus();
      else return;
      e.preventDefault();
      e.stopPropagation();
    });
    box.append(btn);
    if (!o.only) box.append(pick);

    if (o.onComment) {
      const talk = el("button", "so-btn so-talk");
      talk.type = "button";
      talk.innerHTML = BUBBLE;
      talk.append(el("span", "so-n"));
      talk.addEventListener("click", o.onComment);
      box.append(talk);
    }
    fill(box);
    return box;
  };

  // ---------- Comments (like Instagram on desktop) ----------
  // Oldest first: initials, name and text, then how long ago; "Hapus" on
  // your own. Enter sends, Shift+Enter makes a new line. Signed with the
  // signed-in account.
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const COLOURS = ["#006298", "#5f8f00", "#0089a8", "#4a5fc1", "#c0612b", "#7a4bb3"];
  const colour = (name) => COLOURS[[...(name || "")].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7) % COLOURS.length];
  const initials = (name) => (name || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const ago = (t) => {
    const s = Math.max(0, (Date.now() - t) / 1000);
    if (s < 60) return "Baru saja";
    if (s < 3600) return Math.floor(s / 60) + " menit lalu";
    if (s < 86400) return Math.floor(s / 3600) + " jam lalu";
    if (s < 7 * 86400) return Math.floor(s / 86400) + " hari lalu";
    const d = new Date(t);
    return d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear();
  };
  const comments = (root) => {
    const $ = (s) => root.querySelector(s);
    const list = $(".bm-comment-list");
    const form = $(".bm-comment-form");
    const text = form.querySelector(".bm-comment-input");
    const send = form.querySelector(".bm-comment-send");
    let id = null; // the post whose comments show

    // The box grows with the text, up to 5 lines
    const fit = (box, btn) => {
      box.style.height = "auto";
      // (0 while the view is still closed: then the box keeps its own height)
      box.style.height = box.scrollHeight ? Math.min(box.scrollHeight, 120) + "px" : "";
      btn.disabled = !box.value.trim();
    };
    const size = () => fit(text, send);
    // Enter sends, Shift+Enter is a new line
    const keys = (box, submit) => box.addEventListener("keydown", (e) => {
      e.stopPropagation(); // ← → move the cursor, not to another post
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        submit();
      }
    });
    const put = (t, more) => {
      try {
        return store.addComment(id, store.userName(), t, more);
      } catch (err) {
        alert("Penyimpanan browser penuh. Komentar tidak tersimpan.");
        return null;
      }
    };

    // ----- Replies -----
    const FOLD = 3;           // more than this many are folded at first
    let unfolded = new Set(); // comments whose replies all show
    let answer = null;        // the open reply box: { at, parent, re, name, draft }
    // The reply being answered, on one line; a click goes to it
    const quote = (re) => {
      const c = store.comments(id).find((x) => x.id === re);
      if (!c) return el("p", "bm-quote gone", "Balasan sudah dihapus");
      const b = el("button", "bm-quote");
      b.type = "button";
      b.setAttribute("aria-label", "Membalas " + c.name + ": " + c.text);
      b.append(el("strong", "", c.name.split(/\s+/).slice(0, 2).join(" ")), " " + c.text.replace(/\s+/g, " "));
      b.addEventListener("click", () => {
        const li = list.querySelector('[data-comment="' + re + '"]');
        const its = li.querySelector(".bm-comment-main"); // without its replies
        its.scrollIntoView({ block: "center", behavior: "smooth" });
        its.classList.remove("found");
        void its.offsetWidth; // again when clicked twice
        its.classList.add("found");
      });
      return b;
    };
    const answerBox = () => {
      const box = el("form", "bm-reply-form");
      const t = el("textarea", "bm-comment-input");
      const label = "Balas " + answer.name;
      t.rows = 1;
      t.maxLength = 1000;
      t.value = answer.draft;
      t.placeholder = label + "…";
      t.setAttribute("aria-label", label);
      const cancel = el("button", "bm-reply-cancel", "Batal");
      cancel.type = "button";
      const ok = el("button", "bm-comment-send", "Kirim");
      ok.type = "submit";
      const close = () => {
        const at = answer.at;
        answer = null;
        draw();
        const back = list.querySelector('[data-comment="' + at + '"] .bm-comment-reply');
        if (back) back.focus();
      };
      cancel.addEventListener("click", close);
      t.addEventListener("input", () => { answer.draft = t.value; fit(t, ok); });
      t.addEventListener("keydown", (e) => {
        if (e.key !== "Escape") return;
        e.preventDefault(); // closes the reply, not the post
        e.stopImmediatePropagation();
        close();
      });
      keys(t, () => box.requestSubmit());
      box.addEventListener("submit", (e) => {
        e.preventDefault();
        const said = t.value.trim();
        if (!said) return;
        const made = put(said, { parent: answer.parent, re: answer.re });
        if (!made) return;
        unfolded.add(answer.parent);
        answer = null;
        draw();
        const li = list.querySelector('[data-comment="' + made.id + '"]');
        li.querySelector(".bm-comment-reply").focus({ preventScroll: true });
        li.querySelector(".bm-comment-main").scrollIntoView({ block: "nearest", behavior: "smooth" });
      });
      if (answer.re) box.append(quote(answer.re));
      box.append(t, cancel, ok);
      box.ready = () => { fit(t, ok); t.focus({ preventScroll: true }); box.scrollIntoView({ block: "nearest" }); };
      return box;
    };
    // "Lihat … balasan" of a comment
    const folder = (c, replies) => {
      const open = unfolded.has(c.id);
      const b = el("button", "bm-replies-more", open ? "Sembunyikan balasan" : "Lihat " + replies.length + " balasan");
      b.type = "button";
      b.setAttribute("aria-expanded", String(open));
      b.addEventListener("click", () => {
        if (open) unfolded.delete(c.id);
        else unfolded.add(c.id);
        draw();
        list.querySelector('[data-comment="' + c.id + '"] .bm-replies-more').focus({ preventScroll: true });
      });
      return b;
    };
    // The account's own photo; initials for the others, until there are photos
    const face = (name) => {
      const av = el("span", "bm-avatar");
      av.setAttribute("aria-hidden", "true");
      if (name === store.userName()) {
        const img = el("img");
        img.src = form.querySelector(".bm-comment-me").src;
        img.alt = "";
        av.classList.add("photo");
        av.append(img);
      } else {
        av.textContent = initials(name);
        av.style.background = colour(name);
      }
      return av;
    };
    // c with what answers it. all: every comment of the post; level: 0 for a
    // comment; deepest: the last level that is moved in; under: the one it
    // stands under (when it answers another: a quote)
    const item = (c, all, level, deepest, under) => {
      // All of a comment's replies, at every level
      const replies = c.parent ? [] : all.filter((r) => r.parent === c.id);
      const many = replies.length > FOLD;
      const shown = !many || unfolded.has(c.id);
      const li = el("li", "bm-comment");
      li.dataset.comment = c.id;
      const main = el("div", "bm-comment-main");
      const body = el("div", "bm-comment-body");
      const p = el("p", "bm-comment-text");
      const head = el("p", "bm-comment-head"); // "Name • 5 menit lalu"
      const by = el("strong", "bm-comment-name-txt", c.name);
      by.title = c.name;
      head.append(by, " ");
      if (c.to) p.append(el("span", "bm-comment-to", "@" + c.to), " "); // before there were quotes
      p.append(c.text);
      const meta = el("p", "bm-comment-meta");
      const when = el("time", "", ago(c.at));
      when.dateTime = new Date(c.at).toISOString();
      const reply = el("button", "bm-comment-reply");
      reply.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6 4 11l5 5M4.5 11H14a6 6 0 0 1 6 6v1.5" /></svg>Balas';
      reply.type = "button";
      reply.setAttribute("aria-label", "Balas " + c.name);
      reply.addEventListener("click", () => {
        if (!answer || answer.at !== c.id) answer = { at: c.id, parent: c.parent || c.id, re: c.parent ? c.id : "", name: c.name, draft: "" };
        draw();
        list.querySelector(".bm-reply-form").ready();
      });
      head.append(when);
      meta.append(reply);
      // Only your own comments can be removed
      if (c.name === store.userName()) {
        const del = el("button", "bm-comment-del", "Hapus");
        del.type = "button";
        del.addEventListener("click", () => {
          if (!confirm(replies.length ? "Hapus komentar ini beserta " + replies.length + " balasan?" : c.parent ? "Hapus balasan ini?" : "Hapus komentar ini?")) return;
          if (answer && (answer.at === c.id || answer.parent === c.id)) answer = null;
          store.removeComment(id, c.id);
          draw();
        });
        meta.append(del);
      }
      body.append(head);
      if (c.re && c.re !== under) body.append(quote(c.re));
      body.append(p, meta);
      if (answer && answer.at === c.id) body.append(answerBox());
      if (many) body.append(folder(c, replies));
      main.append(face(c.name), body);
      li.append(main);
      // What answers this one. (A reply whose answered one was deleted
      // stands under the comment.)
      const under1 = (x) => all.filter((r) => r.parent && (all.some((y) => y.id === r.re) ? r.re : r.parent) === x.id);
      const next = shown ? under1(c) : [];
      if (next.length && level < deepest) {
        // On the last level everything below follows in the same list
        const flat = (x) => [x, ...under1(x).flatMap(flat)];
        const ul = el("ul", "bm-replies");
        ul.append(...(level + 1 === deepest ? next.flatMap(flat) : next).map((r) => item(r, all, level + 1, deepest, c.id)));
        li.classList.add("has-replies");
        li.append(ul);
      }
      return li;
    };
    const draw = (toEnd) => {
      const all = store.comments(id);
      const deepest = list.clientWidth >= 480 ? 3 : 2;
      list.replaceChildren(...all.filter((c) => !c.parent).map((c) => item(c, all, 0, deepest)));
      $(".bm-comments-count").textContent = all.length ? "(" + all.length + ")" : "";
      $(".bm-comment-empty").hidden = all.length > 0;
      if (toEnd) {
        const sc = $(".bm-comments-scroll");
        sc.scrollTo({ top: sc.scrollHeight, behavior: "smooth" });
      }
    };
    text.addEventListener("input", size);
    keys(text, () => form.requestSubmit());
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const t = text.value.trim();
      if (!id || !t || !put(t)) return;
      text.value = "";
      size();
      draw(true);
      text.focus();
    });
    return {
      show(postId) {
        id = postId;
        answer = null;
        unfolded = new Set();
        text.value = "";
        size();
        draw();
      },
      size,
    };
  };

  return { bar, comments };
})();
