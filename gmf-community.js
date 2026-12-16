/* GMF Community list (gmf-community.html): every community, in two groups
   (Sport, Art & Hobby: components/communities.js); the search filters on name and note as
   you type. */
(() => {
  const C = window.NEXCommunities;
  if (!C) return;
  const all = C.all();
  const box = document.querySelector(".cl-groups");
  const count = document.querySelector(".ap-count");
  const empty = document.querySelector(".ap-empty");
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
      grid.append(...own.map(C.card));
      sec.append(head, grid);
      return [sec];
    }));
    count.textContent = q ? list.length + " dari " + all.length + " komunitas" : all.length + " komunitas";
    empty.hidden = list.length > 0;
  };
  search.addEventListener("input", show);
  document.querySelector(".ap-empty-clear").addEventListener("click", () => {
    search.value = "";
    show();
    search.focus();
  });
  show();

  // None yet: no search, a note with a link to Manage Content
  if (!all.length) {
    document.querySelector(".ap-tools").hidden = true;
    empty.querySelector(".ap-empty-title").textContent = "Belum ada komunitas";
    empty.querySelector(".ap-empty-text").textContent = "Komunitas yang ditambahkan di Manage Content akan tampil di sini.";
    const link = document.createElement("a");
    link.className = "ap-empty-clear";
    link.href = "manage.html?tab=community";
    link.textContent = "Tambah di Manage Content";
    empty.querySelector(".ap-empty-clear").replaceWith(link);
  }
})();
