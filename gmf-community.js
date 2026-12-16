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
  const noMatch = [emptyTitle, emptyText, emptyBtn].map((e) => e.textContent); // a search without results
  const search = document.querySelector(".ap-search input");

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
    // None at all: no search, and a button to add the first one
    const none = !all.length;
    document.querySelector(".ap-tools").hidden = none;
    emptyTitle.textContent = none ? "Belum ada komunitas" : noMatch[0];
    emptyText.textContent = none ? "Klik tombol di bawah untuk menambahkan yang pertama." : noMatch[1];
    emptyBtn.textContent = none ? "Add Content" : noMatch[2];
  };
  search.addEventListener("input", show);
  emptyBtn.addEventListener("click", () => {
    if (!all.length) return manage.add();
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
