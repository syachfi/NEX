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
  // One example article, so NEX Learning is not empty on a first visit. It is
  // put in once per browser as an ordinary post (edited or removed like any
  // other; a removed one does not come back). A browser that already has an
  // article with the same title keeps its own and gets no copy.
  const SAMPLE = {
    "date": "2026-12-18",
    "title": "Kebersihan Kantor: Budaya Kerja yang Dimulai dari Hal Kecil",
    "image": "assets/article-kebersihan-kantor.jpg",
    "name": "Muhammad Ja'far Ashshiddiqi",
    "unit": "THB",
    "body": "<p>Kantor yang bersih bukan sekadar tugas tim kebersihan, melainkan cerminan dari budaya kerja yang saling peduli. Ketika setiap orang meluangkan waktu sejenak untuk merapikan area kerjanya, suasana kantor terasa lebih segar, produktif, dan menyenangkan untuk ditempati sepanjang hari.</p><h3>Tiga Kebiasaan Sederhana di Tempat Kerja</h3><ul><li><p><strong>Jaga Meja Tetap Ringkas (Desk Hygiene):</strong> Luangkan 2 menit sebelum pulang untuk menyusun dokumen, merapikan kabel, dan membuang sampah kecil ke tempatnya.</p></li><li><p><strong>Bertanggung Jawab di Pantry:</strong> Segera cuci cangkir atau wadah makan setelah digunakan. Jangan biarkan peralatan kotor menumpuk di wastafel.</p></li><li><p><strong>Rapikan Ruang Rapat Usai Dipakai:</strong> Kembalikan kursi ke tempat semula dan pastikan tidak ada gelas atau kertas tertinggal untuk pengguna berikutnya.</p></li></ul>"
  };
  // The same for Recent Activities on NEX Community
  const SAMPLE_ACTIVITY = {
    "date": "2026-12-18",
    "title": "Lebih dari Sekadar Tempat Kerja: Ketika Kantor Menjadi Rumah Komunitas",
    "image": "assets/activity-kantor-rumah-komunitas.jpg",
    "name": "Muhammad Ja'far Ashshiddiqi",
    "unit": "THB",
    "community": "",
    "body": "<p>Di balik setiap proyek yang selesai dan target yang tercapai, ada denyut kehidupan yang lebih mendalam di kantor: <strong>komunitas</strong>.</p><p>Kantor bukan lagi sekadar jajaran meja dan komputer, melainkan ruang tempat bertemunya berbagai cerita, latar belakang, dan hobi. Di sudut-sudut santai inilah kolaborasi sejati dimulai—dari sekadar berbagi rekomendasi kopi, berdiskusi santai di papan komunitas (<em>Community Hub</em>), hingga saling mendukung tanpa sekat divisi.</p>"
  };
  const sample = (kind, item) => {
    if (!store) return;
    if (store.list(kind).some((p) => p.title === item.title)) {
      try { localStorage.setItem("nex-seed-" + kind + "-sample1", "1"); } catch (e) { /* ignore */ }
    } else store.seed(kind, "sample1", [item]);
  };
  sample("article", SAMPLE);
  sample("activity", SAMPLE_ACTIVITY);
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
