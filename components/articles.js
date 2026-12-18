/*
 * NEXArticles — every Article, for NEX Learning (newest 3), the Article
 * list (article.html) and the article itself (article-view.html).
 *
 * An article has: id, date (YYYY-MM-DD), title, image (may be empty) and
 * body, the full text the writer wrote (no length limit): formatted HTML
 * (components/rich-text.js), or in older posts plain text where paragraphs
 * are separated by an empty line. The cards show the start of the body, cut at
 * 3 lines with "…" (and the title at 2 lines) by CSS.
 *
 *   NEXArticles.all()        → the uploads (Manage Content), newest first
 *   NEXArticles.get(id)      → one article, or undefined
 *   NEXArticles.href(id)     → link to read it
 *   NEXArticles.excerpt(a)   → the body on one line, for a card
 *   NEXArticles.paragraphs(a)→ the body split into paragraphs (arrays of lines)
 *
 * The same for Recent Activities on NEX Community (kind "activity",
 * read on activity-view.html): NEXActivities, with the same functions.
 * NEXTextPosts[kind] gives either one.
 *
 * Needs components/content-store.js first for uploads (works without it).
 */
(function () {
  const store = window.NEXContent;
  // No sample articles: every article is uploaded on Manage Content.
  const samples = [];

  const make = (kind, view) => {
    // Uploads first on the same date (they are already newest first).
    // Older uploads kept a short "summary" instead of a body.
    const all = () => {
      const up = (store ? store.list(kind) : []).map((p) => ({ ...p, body: p.body || p.summary || "", up: 1 }));
      return [...up, ...samples]
        .map((a, i) => ({ ...a, i }))
        .sort((a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : (b.up || 0) - (a.up || 0) || a.i - b.i));
    };
    const get = (id) => all().find((a) => a.id === id);
    const href = (id) => view + "?id=" + encodeURIComponent(id);
    // The words only (the body may be formatted: components/rich-text.js)
    const excerpt = (a) => (window.NEXRich ? NEXRich.toText(a.body) : (a.body || "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
    const paragraphs = (a) =>
      (a.body || "")
        .replace(/\r\n?/g, "\n")
        .split(/\n\s*\n/)
        .map((p) => p.split("\n").map((l) => l.trim()).filter(Boolean))
        .filter((p) => p.length);

    return { all, get, href, excerpt, paragraphs };
  };

  window.NEXArticles = make("article", "article-view.html");
  window.NEXActivities = make("activity", "activity-view.html");
  window.NEXTextPosts = { article: window.NEXArticles, activity: window.NEXActivities };
})();
