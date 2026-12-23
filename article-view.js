/* One article in full (article-view.html?id=…): title, who posted it and
   the upload date, picture and
   the whole text, then links to the next newer and older articles. */
(() => {
  // Article (article-view.html) or Recent Activity (activity-view.html)
  const A = window.NEXTextPosts[document.querySelector("main").dataset.kind || "article"];
  const store = window.NEXContent;
  const $ = (s) => document.querySelector(s);
  const id = new URLSearchParams(location.search).get("id");
  const all = A ? A.all() : [];
  const k = all.findIndex((a) => a.id === id);
  const a = all[k];

  if (!a) {
    $(".av-missing").hidden = false;
    $(".av-crumb-now").textContent = "Tidak ditemukan";
    return;
  }

  document.title = "NEX – " + a.title;
  $(".av-crumb-now").textContent = a.title;
  const date = $(".av-date");
  date.textContent = store ? store.formatDate(a.date) : a.date;
  date.dateTime = a.date;
  $(".av-title").textContent = a.title;

  // Who posted it: initials in a colour (the same per name, as on Best
  // Practice), the name, then "UNIT • date". Articles saved before this
  // kept no name: only the date shows. An activity of a community is
  // posted as the community: its logo (or initials) and its name, no unit.
  const C = window.NEXCommunities;
  const group = a.community && C && C.get(a.community);
  // An Employee Activity is posted as its Dinas (initials in a colour)
  const dinas = document.querySelector("main").dataset.kind === "employee" && a.dinas;
  const name = dinas || (group ? group.title : a.name || "");
  const av = $(".av-avatar");
  if (group) {
    const mark = C.logo(group);
    av.classList.add("is-group");
    if (mark.tagName === "IMG") av.replaceChildren(mark);
    else {
      av.textContent = mark.textContent;
      av.style.background = { blue: "#00609c", green: "#5b8a00", teal: "#1f8679" }[mark.className.split("--")[1]] || "#006298";
    }
    $(".av-name").textContent = name;
  } else if (name) {
    const COLOURS = ["#006298", "#5f8f00", "#0089a8", "#4a5fc1", "#c0612b", "#7a4bb3"];
    av.textContent = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
    av.style.background = COLOURS[[...name].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7) % COLOURS.length];
    $(".av-name").textContent = name;
    $(".av-unit").textContent = dinas ? "" : a.unit || "";
  } else {
    $(".av-who").classList.add("no-name");
  }

  const cover = $(".av-cover");
  if (a.image) {
    const img = document.createElement("img");
    img.src = a.image;
    img.alt = "";
    cover.appendChild(img);
  }

  // The text as written: formatted (components/rich-text.js, cleaned again
  // here), or in older posts paragraphs where the writer left an empty line
  const body = $(".av-body");
  if (window.NEXRich) {
    body.innerHTML = NEXRich.toHtml(a.body);
    body.querySelectorAll("a").forEach((l) => { l.target = "_blank"; l.rel = "noopener"; });
  } else body.replaceChildren(...A.paragraphs(a).map((lines) => {
    const p = document.createElement("p");
    lines.forEach((l, i) => {
      if (i) p.appendChild(document.createElement("br"));
      p.appendChild(document.createTextNode(l));
    });
    return p;
  }));
  $(".av-article").hidden = false;

  // Reactions and comments
  $(".av-react").append(NEXSocial.bar(a.id));
  NEXSocial.comments($(".av-talk")).show(a.id);
  // From 💬 on a card: straight to the comments, once the picture has its height
  if (location.hash === "#komentar") {
    const img = cover.querySelector("img");
    (img ? img.decode().catch(() => {}) : Promise.resolve()).then(() => $(".av-talk").scrollIntoView());
  }

  // Next newer (left) and older (right) article, with its picture if it
  // has one
  const near = (sel, b) => {
    if (!b) return;
    const link = $(sel);
    link.href = A.href(b.id);
    link.querySelector("span").textContent = b.title;
    if (b.image) {
      const img = document.createElement("img");
      img.src = b.image;
      img.alt = "";
      link.prepend(img);
    }
    link.hidden = false;
  };
  near(".av-newer", all[k - 1]);
  near(".av-older", all[k + 1]);
  $(".av-more").hidden = all.length < 2;
  $(".av-all-wrap").hidden = false;
})();
