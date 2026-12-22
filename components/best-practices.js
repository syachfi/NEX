/*
 * NEXBestPractice — every Best Practice post, for the carousel on NEX
 * Learning (newest 5) and the See All page (best-practice.html).
 *
 * A post has: id, date (YYYY-MM-DD), image (any shape; may be empty), name
 * and unit of who uploaded it, caption (short, shown under the post) and
 * description (the full text, no length limit, may be empty; shown when
 * the post is opened). Paragraphs are separated by an empty line.
 *
 *   NEXBestPractice.all()          → the uploads (Manage Content), newest first
 *   NEXBestPractice.href(id)       → link that opens it on See All
 *   NEXBestPractice.byline(p)      → "Name · UNIT" ("Tanpa nama" if none)
 *   NEXBestPractice.initials(p)    → "MJ"
 *   NEXBestPractice.paragraphs(p)  → description split into paragraphs
 *
 * Needs components/content-store.js first for uploads (works without it).
 */
(function () {
  const store = window.NEXContent;
  // Example posts, so the page is not empty on a first visit: put in once
  // per browser as ordinary posts (edited or removed like any other; a
  // removed one does not come back), newest first. A browser that already
  // has a post with the same caption keeps its own and gets no copy.
  const SAMPLES = [
    {
      "date": "2026-12-22",
      "image": "assets/best-practice-1.webp",
      "name": "Muhammad Ja'far Ashshiddiqi",
      "unit": "THB",
      "caption": "INTEGRITAS",
      "description": ""
    },
    {
      "date": "2026-12-22",
      "image": "assets/best-practice-2.webp",
      "name": "Muhammad Ja'far Ashshiddiqi",
      "unit": "THB",
      "caption": "Kerja Hijau",
      "description": ""
    },
    {
      "date": "2026-12-22",
      "image": "assets/best-practice-3.webp",
      "name": "Muhammad Ja'far Ashshiddiqi",
      "unit": "THB",
      "caption": "Kerja Cerdas, Hidup Seimbang",
      "description": ""
    },
    {
      "date": "2026-12-22",
      "image": "assets/best-practice-4.webp",
      "name": "Muhammad Ja'far Ashshiddiqi",
      "unit": "THB",
      "caption": "Upgrade Skill, Kuasai Masa Depan",
      "description": ""
    },
    {
      "date": "2026-12-22",
      "image": "assets/best-practice-5.webp",
      "name": "Muhammad Ja'far Ashshiddiqi",
      "unit": "THB",
      "caption": "Tubuh Sehat, Kerja Bersemangat",
      "description": ""
    },
    {
      "date": "2026-12-22",
      "image": "assets/best-practice-6.webp",
      "name": "Muhammad Ja'far Ashshiddiqi",
      "unit": "THB",
      "caption": "Wujudkan Mimpi",
      "description": ""
    },
    {
      "date": "2026-12-22",
      "image": "assets/best-practice-7.webp",
      "name": "Muhammad Ja'far Ashshiddiqi",
      "unit": "THB",
      "caption": "BERSAMA KITA HEBAT!",
      "description": ""
    },
    {
      "date": "2026-12-22",
      "image": "assets/best-practice-8.webp",
      "name": "Muhammad Ja'far Ashshiddiqi",
      "unit": "THB",
      "caption": "Utamakan Keselamatan",
      "description": ""
    }
  ];
  if (store) {
    const have = new Set(store.list("bestPractice").map((p) => p.caption));
    const add = SAMPLES.filter((p) => !have.has(p.caption));
    if (add.length) store.seed("bestPractice", "sample1", add);
    else try { localStorage.setItem("nex-seed-bestPractice-sample1", "1"); } catch (e) { /* ignore */ }
  }
  const samples = [];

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
