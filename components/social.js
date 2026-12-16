/*
 * Applause and comments of a post (components/content-store.js keeps them,
 * in this browser only). Styles: components/social.css, and the comments'
 * in best-practice.css.
 *
 *   NEXSocial.bar(postId, { onComment })  → the row under a card: 👏 (click
 *        to give or take back) and 💬, each with its number (none at 0);
 *        onComment: what a click on 💬 does
 *   NEXSocial.clap(postId)                → only 👏, with words (a post in full)
 *   Both follow every change by themselves.
 *
 *   const c = NEXSocial.comments(root)    → the comments in root (markup
 *        .bm-comments + .bm-comment-form, see best-practice.html)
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

  // ---------- 👏 and 💬 ----------
  const fill = (box) => {
    const id = box.dataset.post;
    const n = store.claps(id);
    const mine = store.clapped(id);
    const clap = box.querySelector(".so-clap");
    const words = box.classList.contains("so--words");
    clap.setAttribute("aria-pressed", String(mine));
    clap.setAttribute("aria-label", (mine ? "Batalkan applause" : "Beri applause") + (n ? ", " + n + " applause" : ""));
    clap.querySelector(".so-n").textContent = words ? (n ? n + " applause" : "Beri applause") : n || "";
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

  const make = (id, cls) => {
    const box = el("div", cls);
    box.dataset.post = id;
    const clap = el("button", "so-btn so-clap");
    clap.type = "button";
    const hand = el("span", "so-hand", "👏");
    hand.setAttribute("aria-hidden", "true");
    clap.append(hand, el("span", "so-n"));
    clap.addEventListener("click", () => {
      try {
        store.toggleClap(id);
      } catch (e) {
        alert("Penyimpanan browser penuh. Applause tidak tersimpan.");
        return;
      }
      clap.classList.toggle("pop", store.clapped(id));
    });
    hand.addEventListener("animationend", () => clap.classList.remove("pop"));
    box.append(clap);
    return box;
  };
  const bar = (id, o = {}) => {
    const box = make(id, "so");
    const talk = el("button", "so-btn so-talk");
    talk.type = "button";
    talk.innerHTML = BUBBLE;
    talk.append(el("span", "so-n"));
    if (o.onComment) talk.addEventListener("click", o.onComment);
    box.append(talk);
    fill(box);
    return box;
  };
  const clap = (id) => {
    const box = make(id, "so so--words");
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
    const size = () => {
      text.style.height = "auto";
      // (0 while the view is still closed: then the box keeps its own height)
      text.style.height = text.scrollHeight ? Math.min(text.scrollHeight, 120) + "px" : "";
      send.disabled = !text.value.trim();
    };
    const item = (c) => {
      const li = el("li", "bm-comment");
      const av = el("span", "bm-avatar", initials(c.name));
      av.setAttribute("aria-hidden", "true");
      av.style.background = colour(c.name);
      const body = el("div", "bm-comment-body");
      const p = el("p", "bm-comment-text");
      p.append(el("strong", "bm-comment-name-txt", c.name), document.createTextNode(" " + c.text));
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
          store.removeComment(id, c.id);
          draw();
        });
        meta.append(del);
      }
      body.append(p, meta);
      li.append(av, body);
      return li;
    };
    const draw = (toEnd) => {
      const all = store.comments(id);
      list.replaceChildren(...all.map(item));
      $(".bm-comments-count").textContent = all.length ? "(" + all.length + ")" : "";
      $(".bm-comment-empty").hidden = all.length > 0;
      if (toEnd) {
        const sc = $(".bm-comments-scroll");
        sc.scrollTo({ top: sc.scrollHeight, behavior: "smooth" });
      }
    };
    text.addEventListener("input", size);
    text.addEventListener("keydown", (e) => {
      e.stopPropagation(); // ← → move the cursor, not to another post
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        form.requestSubmit();
      }
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const t = text.value.trim();
      if (!id || !t) return;
      try {
        store.addComment(id, store.userName(), t);
      } catch (err) {
        alert("Penyimpanan browser penuh. Komentar tidak tersimpan.");
        return;
      }
      text.value = "";
      size();
      draw(true);
      text.focus();
    });
    return {
      show(postId) {
        id = postId;
        text.value = "";
        size();
        draw();
      },
      size,
    };
  };

  return { bar, clap, comments };
})();
