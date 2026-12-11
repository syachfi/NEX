/*
 * NEXBestPractice — every Best Practice post, for the carousel on NEX
 * Learning (newest 5) and the See All page (best-practice.html).
 *
 * A post has: id, date (YYYY-MM-DD), image (any shape; may be empty), name
 * and unit of who uploaded it, caption (short, shown under the post) and
 * description (the full text, no length limit, may be empty; shown when
 * the post is opened). Paragraphs are separated by an empty line.
 * Sample posts have no picture: "shape" (width / height) gives their grey
 * placeholder a shape on the See All page.
 *
 *   NEXBestPractice.all()          → samples + uploads, newest first
 *   NEXBestPractice.href(id)       → link that opens it on See All
 *   NEXBestPractice.byline(p)      → "Name · UNIT" ("Tanpa nama" if none)
 *   NEXBestPractice.initials(p)    → "MJ"
 *   NEXBestPractice.paragraphs(p)  → description split into paragraphs
 *
 * Needs components/content-store.js first for uploads (works without it).
 */
(function () {
  const store = window.NEXContent;
  const P = [
    "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Morbi vitae pharetra nisl. Proin condimentum, est eu placerat tempor, lorem nisi bibendum turpis, aliquam laoreet sapien massa ut odio.",
    "Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium, totam rem aperiam, eaque ipsa quae ab illo inventore veritatis et quasi architecto beatae vitae dicta sunt explicabo.",
    "Ut enim ad minima veniam, quis nostrum exercitationem ullam corporis suscipit laboriosam, nisi ut aliquid ex ea commodi consequatur. Quis autem vel eum iure reprehenderit qui in ea voluptate velit esse.",
  ];
  const PEOPLE = [
    ["Muhammad Ja’far Ashshidiqi", "JKTTHB"],
    ["Rina Kartika", "JKTTQ"],
    ["Adi Nugroho", "JKTMB"],
    ["Siti Rahmawati", "JKTTE"],
    ["Bima Prasetyo", "JKTCC"],
    ["Dewi Lestari", "JKTTHB"],
  ];
  // Shapes (width / height) for the grey sample posts: tall, square, wide…
  const SHAPES = [3 / 4, 1, 4 / 5, 16 / 9, 2 / 3, 4 / 3, 3 / 4, 9 / 16, 1, 3 / 2, 4 / 5, 16 / 10];

  // 20 sample posts, one a day back from 4 December 2026; the first five
  // are the ones in the carousel on NEX Learning.
  const samples = Array.from({ length: 20 }, (_, i) => ({
    id: "bp" + (i + 1),
    date: new Date(Date.UTC(2026, 11, 4 - i)).toISOString().slice(0, 10),
    image: "",
    shape: SHAPES[i % SHAPES.length],
    name: PEOPLE[i % PEOPLE.length][0],
    unit: PEOPLE[i % PEOPLE.length][1],
    caption: `Best Practice ${i + 1} · Lorem ipsum dolor sit amet, consectetur adipiscing`,
    description: i % 4 === 3 ? "" : P.slice(0, 1 + (i % 3)).join("\n\n"),
  }));

  // Uploads first on the same date (already newest first)
  const all = () => {
    const up = (store ? store.list("bestPractice") : []).map((p) => ({ ...p, up: 1 }));
    return [...up, ...samples]
      .map((p, i) => ({ ...p, i }))
      .sort((a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : (b.up || 0) - (a.up || 0) || a.i - b.i));
  };
  const href = (id) => "best-practice.html?id=" + encodeURIComponent(id);
  const byline = (p) => [p.name, p.unit].filter(Boolean).join(" · ") || "Tanpa nama";
  const initials = (p) =>
    (p.name || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const paragraphs = (p) =>
    (p.description || "")
      .replace(/\r\n?/g, "\n")
      .split(/\n\s*\n/)
      .map((x) => x.split("\n").map((l) => l.trim()).filter(Boolean))
      .filter((x) => x.length);

  window.NEXBestPractice = { all, href, byline, initials, paragraphs };
})();
