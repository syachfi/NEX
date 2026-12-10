/*
 * NEXArticles — every Article, for NEX Learning (newest 3), the Article
 * list (article.html) and the article itself (article-view.html).
 *
 * An article has: id, date (YYYY-MM-DD), title, image (may be empty) and
 * body, the full text the writer wrote (no length limit). Paragraphs are
 * separated by an empty line. The cards show the start of the body, cut at
 * 3 lines with "…" (and the title at 2 lines) by CSS.
 *
 *   NEXArticles.all()        → samples + uploads (Manage Content), newest first
 *   NEXArticles.get(id)      → one article, or undefined
 *   NEXArticles.href(id)     → link to read it
 *   NEXArticles.excerpt(a)   → the body on one line, for a card
 *   NEXArticles.paragraphs(a)→ the body split into paragraphs (arrays of lines)
 *
 * Needs components/content-store.js first for uploads (works without it).
 */
(function () {
  const store = window.NEXContent;
  const P = [
    "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Morbi vitae pharetra nisl. Proin condimentum, est eu placerat tempor, lorem nisi bibendum turpis, aliquam laoreet sapien massa ut odio. Duis congue lacinia libero, id congue dolor efficitur quis.",
    "Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium, totam rem aperiam, eaque ipsa quae ab illo inventore veritatis et quasi architecto beatae vitae dicta sunt explicabo. Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit.",
    "Ut enim ad minima veniam, quis nostrum exercitationem ullam corporis suscipit laboriosam, nisi ut aliquid ex ea commodi consequatur. Quis autem vel eum iure reprehenderit qui in ea voluptate velit esse quam nihil molestiae consequatur.",
    "At vero eos et accusamus et iusto odio dignissimos ducimus qui blanditiis praesentium voluptatum deleniti atque corrupti quos dolores et quas molestias excepturi sint occaecati cupiditate non provident, similique sunt in culpa qui officia deserunt mollitia animi.",
    "Nam libero tempore, cum soluta nobis est eligendi optio cumque nihil impedit quo minus id quod maxime placeat facere possimus, omnis voluptas assumenda est, omnis dolor repellendus. Temporibus autem quibusdam et aut officiis debitis aut rerum necessitatibus saepe eveniet.",
  ];

  // Sample articles: 14, one a day back from 4 December 2026
  const samples = Array.from({ length: 14 }, (_, i) => ({
    id: "s" + (i + 1),
    date: new Date(Date.UTC(2026, 11, 4 - i)).toISOString().slice(0, 10),
    title: `Article ${i + 1} · Lorem ipsum dolor sit amet, consectetur adipiscing elit`,
    image: "",
    body: P.slice(0, 3 + (i % 3)).join("\n\n"),
  }));

  // Uploads first on the same date (they are already newest first).
  // Older uploads kept a short "summary" instead of a body.
  const all = () => {
    const up = (store ? store.list("article") : []).map((p) => ({ ...p, body: p.body || p.summary || "", up: 1 }));
    return [...up, ...samples]
      .map((a, i) => ({ ...a, i }))
      .sort((a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : (b.up || 0) - (a.up || 0) || a.i - b.i));
  };
  const get = (id) => all().find((a) => a.id === id);
  const href = (id) => "article-view.html?id=" + encodeURIComponent(id);
  const excerpt = (a) => (a.body || "").replace(/\s+/g, " ").trim();
  const paragraphs = (a) =>
    (a.body || "")
      .replace(/\r\n?/g, "\n")
      .split(/\n\s*\n/)
      .map((p) => p.split("\n").map((l) => l.trim()).filter(Boolean))
      .filter((p) => p.length);

  window.NEXArticles = { all, get, href, excerpt, paragraphs };
})();
