/* GMF Community list (gmf-community.html): every community, in the order
   of components/communities.js; the search filters on name and note as
   you type. */
(() => {
  const C = window.NEXCommunities;
  if (!C) return;
  const all = C.all();
  const grid = document.querySelector(".cm-list");
  const count = document.querySelector(".ap-count");
  const empty = document.querySelector(".ap-empty");
  const search = document.querySelector(".ap-search input");

  const show = () => {
    const q = search.value.trim().toLowerCase();
    const list = q ? all.filter((p) => [p.title, p.description].filter(Boolean).join(" ").toLowerCase().includes(q)) : all;
    grid.replaceChildren(...list.map((p, k) => C.card(p, k)));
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
