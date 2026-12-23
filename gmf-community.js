/* GMF Community list (gmf-community.html): every community, in two groups
   (Sport, Art & Hobby: components/communities.js); the search filters on name and note as
   you type. */
(() => {
  const C = window.NEXCommunities;
  if (!C) return;
  let all = C.all();
  // Add Content, and "⋯" on a card: Setting (its page, with the panel open)
  // and Hapus (components/post-dialog.js)
  const manage = window.NEXPostDialog;
  const card = (p) => manage.wrap(C.card(p), p, C.href(p.id) + "&setting");
  const box = document.querySelector(".cl-groups");
  const count = document.querySelector(".ap-count");
  const empty = document.querySelector(".ap-empty");
  const emptyTitle = empty.querySelector(".ap-empty-title");
  const emptyText = empty.querySelector(".ap-empty-text");
  const emptyBtn = empty.querySelector(".ap-empty-clear");
  const noMatch = [emptyTitle, emptyText].map((e) => e.textContent); // a search without results
  const search = document.querySelector(".ap-search input");

  // Recent Activities of the communities: the newest three, as cards of the
  // Recent Activities list (article.js): picture, date, title, text, then
  // the community (or the person, for one of no community)
  const A = window.NEXActivities;
  const recent = A ? A.all().slice(0, 3) : [];
  if (recent.length) {
    const el = (tag, cls, text) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text) e.textContent = text;
      return e;
    };
    document.querySelector(".cl-recent-grid").replaceChildren(...recent.map((p, k) => {
      const a = el("a", "ap-card");
      a.href = A.href(p.id);
      a.style.setProperty("--i", k);
      const thumb = el("div", "ap-thumb");
      if (p.image) {
        const img = el("img");
        img.src = p.image;
        img.alt = "";
        thumb.appendChild(img);
      }
      const date = el("time", "ap-date", window.NEXContent ? NEXContent.formatDate(p.date) : p.date);
      date.dateTime = p.date;
      a.append(thumb, date, el("h3", "ap-card-title", p.title), el("p", "ap-desc", A.excerpt(p)));
      const group = p.community && C.get(p.community);
      const by = group ? group.title : [p.name, p.unit].filter(Boolean).join(" · ");
      if (by) a.append(el("p", "ap-by", by));
      return a;
    }));
    document.querySelector(".cl-recent").hidden = false;
  }

  const show = () => {
    const q = search.value.trim().toLowerCase();
    const list = q ? all.filter((p) => [p.title, p.description].filter(Boolean).join(" ").toLowerCase().includes(q)) : all;
    // A group without a match is left out
    box.replaceChildren(...C.GROUPS.flatMap((g) => {
      const own = list.filter((p) => g.of.includes(C.category(p)));
      if (!own.length) return [];
      const sec = document.createElement("section");
      sec.className = "cl-group";
      const head = document.createElement("h2");
      head.className = "cl-group-title";
      head.textContent = g.title;
      const num = document.createElement("span");
      num.className = "cl-group-count";
      num.textContent = own.length + " komunitas";
      head.append(" ", num);
      const grid = document.createElement("div");
      grid.className = "cl-grid";
      grid.append(...own.map(card));
      sec.append(head, grid);
      return [sec];
    }));
    count.textContent = q ? list.length + " dari " + all.length + " komunitas" : all.length + " komunitas";
    empty.hidden = list.length > 0;
    // None at all: no search, only a note
    const none = !all.length;
    document.querySelector(".ap-tools").hidden = none;
    emptyTitle.textContent = none ? "Belum ada komunitas" : noMatch[0];
    emptyText.textContent = none ? "Klik Add Content di atas untuk menambahkan yang pertama." : noMatch[1];
    emptyBtn.hidden = none; // "Add Content" is at the top of the page
  };
  search.addEventListener("input", show);
  emptyBtn.addEventListener("click", () => {
    search.value = "";
    show();
    search.focus();
  });
  show();
  manage.onChange = (what) => {
    const had = new Set(all.map((p) => p.id));
    all = C.all();
    if (what === "add") search.value = "";
    show();
    // The new one into view: it is in the group of its category
    const added = what === "add" && all.find((p) => !had.has(p.id));
    const link = added && [...box.querySelectorAll(".cl-card")].find((a) => a.getAttribute("href") === C.href(added.id));
    if (link) link.scrollIntoView({ behavior: "smooth", block: "center" });
  };
})();
