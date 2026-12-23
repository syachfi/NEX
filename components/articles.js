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
  // A second one, of GMF Runners (community-v1-0): added later, so it has
  // its own tag (browsers that had the first one get this one too)
  const SAMPLE_ACTIVITY_2 = {
    "date": "2026-12-22",
    "title": "Berlari Bersama: Lebih Jauh, Lebih Seru di Luar Meja Kerja! 🏃‍♂️✨",
    "image": "assets/activity-gmf-runners.webp",
    "name": "Muhammad Ja'far Ashshiddiqi",
    "unit": "THB",
    "community": "community-v1-0",
    "body": "<p>Di kantor kita mengejar <em>deadline</em>, di akhir pekan atau pagi hari kita mengejar matahari bersama!</p><p>Komunitas lari kantor (<em>GMFRunners</em>) bukan cuma soal berapa kilometer yang sudah ditempuh atau seberapa cepat langkah kaki kita. Ini tentang menghirup udara pagi yang segar, saling menyemangati saat tanjakan mulai terasa berat, dan tawa lepas di garis finis sambil menikmati air kelapa atau sarapan bareng.</p><p>Di lintasan lari, tidak ada sekat divisi atau jabatan—yang ada hanya satu langkah kaki yang selaras, obrolan santai tanpa beban kerja, dan tim yang selalu siap menunggu rekannya agar tak ada yang tertinggal sendirian.</p><p><br></p><p>&nbsp; “Berlari sendirian mungkin bisa membuatmu melangkah lebih cepat, tapi berlari bersama komunitas akan membuatmu melangkah jauh lebih bahagia.”&nbsp;&nbsp;</p>"
  };
  const sample = (kind, item, tag = "sample1") => {
    if (!store) return;
    if (store.list(kind).some((p) => p.title === item.title)) {
      try { localStorage.setItem("nex-seed-" + kind + "-" + tag, "1"); } catch (e) { /* ignore */ }
    } else store.seed(kind, tag, [item]);
  };
  sample("article", SAMPLE);
  sample("activity", SAMPLE_ACTIVITY);
  sample("activity", SAMPLE_ACTIVITY_2, "sample2");
  // Employee Activities (NEX Community): an example of Dinas TH
  const SAMPLE_EMPLOYEE = {
    "date": "2026-12-23",
    "title": "Gathering",
    "image": "assets/employee-gathering.webp",
    "name": "Muhammad Ja'far Ashshiddiqi",
    "unit": "THB",
    "dinas": "TH",
    "body": "<p>Sesekali, ruang terbaik untuk saling mengenal bukan ruang rapat, melainkan hamparan rumput hijau di bawah rindang pepohonan. Di gathering&nbsp;kali ini, ritmenya sengaja dipelankan—dari yang terbiasa rebahan santai di atas tikar, berayun di <em>hammock</em>, hingga bernyanyi ditemani petikan gitar.</p><p>Tanpa sekat divisi dan tanpa kejaran tenggat, obrolan ringan mengalir lebih jujur. Ada tawa yang terasa lebih lega, camilan yang saling dibagikan, dan energi baru yang pulang bersama kita ke kantor.</p><p><em>“Kadang kita perlu menepi dari rutinitas agar bisa kembali terhubung—baik dengan alam maupun dengan sesama.”</em></p>"
  };
  sample("employee", SAMPLE_EMPLOYEE);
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
  // Employee Activities on NEX Community: the same, each of one Dinas
  // (components/dinas.js), read on employee-view.html
  window.NEXEmployeeActivities = make("employee", "employee-view.html");
  window.NEXTextPosts = { article: window.NEXArticles, activity: window.NEXActivities, employee: window.NEXEmployeeActivities };
})();
