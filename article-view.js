/* One article in full (article-view.html?id=…): date, title, picture and
   the whole text, then links to the next newer and older articles. */
(() => {
  const A = window.NEXArticles;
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

  const cover = $(".av-cover");
  if (a.image) {
    const img = document.createElement("img");
    img.src = a.image;
    img.alt = "";
    cover.appendChild(img);
  }

  // Paragraphs where the writer left an empty line; a single line break
  // stays a line break inside the paragraph.
  $(".av-body").replaceChildren(...A.paragraphs(a).map((lines) => {
    const p = document.createElement("p");
    lines.forEach((l, i) => {
      if (i) p.appendChild(document.createElement("br"));
      p.appendChild(document.createTextNode(l));
    });
    return p;
  }));
  $(".av-article").hidden = false;

  // Next newer (left) and older (right) article
  const near = (sel, b) => {
    if (!b) return;
    const link = $(sel);
    link.href = A.href(b.id);
    link.querySelector("span").textContent = b.title;
    link.hidden = false;
  };
  near(".av-newer", all[k - 1]);
  near(".av-older", all[k + 1]);
  $(".av-more").hidden = all.length < 2;
  $(".av-all-wrap").hidden = false;
})();
