/*
 * NEXContent — posts uploaded on the Manage Content page (manage.html).
 *
 * Temporary, for the mockup: there is no server yet, so posts are kept in
 * this browser's localStorage. They show on NEX Learning in this browser
 * only (not on other devices), and clearing the browser's data removes them.
 * Pictures are shrunk to at most 1280px on their long side (WebP) before
 * saving; larger ones kept earlier are shrunk the same way on a page load.
 *
 *   NEXContent.list("article" | "bestPractice" | "inspirational" | "retirement" | "activity" | "community" | "employee")  → newest first
 *   NEXContent.add(kind, { date, image, title, summary | caption | author })
 *   NEXContent.update(kind, id, changes)        → the post after the change
 *   NEXContent.remove(kind, id)                 (also removes its comments)
 *
 * Comments on a post (Best Practice, opened large), oldest first, kept in
 * this browser too (localStorage "nex-comments-v1"):
 *   NEXContent.comments(postId)                 → [{ id, name, text, at }]
 *     a reply has also parent (the comment it stands under; one level only)
 *     and, when it answers another reply, re (that reply's id)
 *   NEXContent.addComment(postId, name, text, { parent, re })  → the new one
 *   NEXContent.removeComment(postId, commentId) (its replies too)
 *
 * Reactions on a post, one per person (localStorage "nex-claps-v1"):
 *   NEXContent.REACTIONS                        → { "❤️": "Suka", … }, the ones to choose from
 *   NEXContent.reactions(postId)                → [["❤️", 3], …], most given first
 *   NEXContent.myReaction(postId)               → the signed-in account's, or ""
 *   NEXContent.react(postId, emoji)             → give it (instead of the one
 *                                                 before); the same again takes it back
 * After a change of comments or reactions the window gets "nex-social"
 * (detail: the post's id).
 *
 *   NEXContent.account                          → who is signed in: { name, unit }
 *   NEXContent.userName()                       → the name comments are signed with
 *   NEXContent.isMine(kind, post)               → uploaded by the signed-in account?
 *   NEXContent.readImage(file)                   → Promise<data URL>
 *   NEXContent.formatDate("2026-12-04")          → "4 Desember 2026"
 *
 * Videos (Inspirational and Retirement Stories) are too big for localStorage: the file goes
 * to this browser's IndexedDB (kept by post id), the post keeps a still frame
 * (image) and the length in seconds (duration).
 *   NEXContent.readVideo(file)        → Promise<{ image, duration }>
 *   NEXContent.putVideo(id, file, onProgress(saved, total)) → Promise
 *     (saved in 8 MB pieces, so progress is real)
 *   NEXContent.getVideo(id)           → Promise<Blob | undefined>
 *   NEXContent.formatDuration(83)     → "1:23"
 */
(function () {
  const KEY = "nex-content-v1";
  const KINDS = ["article", "bestPractice", "inspirational", "retirement", "activity", "community", "employee"];

  const load = () => {
    try {
      const data = JSON.parse(localStorage.getItem(KEY)) || {};
      KINDS.forEach((k) => { if (!Array.isArray(data[k])) data[k] = []; });
      return data;
    } catch (e) {
      return { article: [], bestPractice: [], inspirational: [], retirement: [], activity: [], community: [], employee: [] };
    }
  };
  const save = (data) => localStorage.setItem(KEY, JSON.stringify(data));

  // Newest date first; on the same date, the latest upload first.
  const byNewest = (a, b) =>
    a.date !== b.date ? (a.date < b.date ? 1 : -1) : (b.created || 0) - (a.created || 0);

  const list = (kind) => load()[kind].slice().sort(byNewest);

  // Throws if the browser's storage is full. owner: the account that
  // uploaded it (Manage Content lists one's own posts).
  const add = (kind, item) => {
    const data = load();
    const post = { ...item, owner: account.name, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), created: Date.now() };
    data[kind].push(post);
    save(data);
    return post;
  };

  // Edit a post (Manage Content ▸ Edit). Throws if the storage is full.
  const update = (kind, id, changes) => {
    const data = load();
    const post = data[kind].find((p) => p.id === id);
    if (!post) return null;
    Object.assign(post, changes, { edited: Date.now() });
    save(data);
    return post;
  };

  // A post's video is kept under videoKey (set when the video was replaced
  // on Edit), or else under the post's id.
  const remove = (kind, id) => {
    const data = load();
    const post = data[kind].find((p) => p.id === id);
    data[kind] = data[kind].filter((p) => p.id !== id);
    save(data);
    deleteVideo((post && post.videoKey) || id).catch(() => {});
    const c = loadComments();
    if (c[id]) { delete c[id]; saveComments(c); }
    const l = loadClaps();
    if (l[id]) { delete l[id]; saveClaps(l); }
  };

  // A starting list (e.g. the GMF communities), put in once per browser:
  // after that they are ordinary posts, edited or removed on Manage Content
  // (a removed one does not come back). Kept in the order given.
  const seed = (kind, tag, items) => {
    const flag = "nex-seed-" + kind + "-" + tag;
    if (localStorage.getItem(flag)) return;
    const data = load();
    const at = Date.now();
    items.forEach((it, i) => data[kind].push({ ...it, id: kind + "-" + tag + "-" + i, created: at - i }));
    try {
      save(data);
      localStorage.setItem(flag, "1");
    } catch (e) { /* storage full: try again next time */ }
  };

  // ---------- Comments ----------
  const CKEY = "nex-comments-v1";
  const loadComments = () => {
    try { return JSON.parse(localStorage.getItem(CKEY)) || {}; } catch (e) { return {}; }
  };
  const saveComments = (c) => localStorage.setItem(CKEY, JSON.stringify(c));
  const comments = (postId) => (loadComments()[postId] || []).slice();
  // Throws if the browser's storage is full.
  const addComment = (postId, name, text, { parent, re } = {}) => {
    const c = loadComments();
    const item = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, text, at: Date.now() };
    if (parent) item.parent = parent;
    if (re) item.re = re;
    (c[postId] = c[postId] || []).push(item);
    saveComments(c);
    changed(postId);
    return item;
  };
  const removeComment = (postId, commentId) => {
    const c = loadComments();
    c[postId] = (c[postId] || []).filter((x) => x.id !== commentId && x.parent !== commentId);
    if (!c[postId].length) delete c[postId];
    saveComments(c);
    changed(postId);
  };
  const changed = (postId) => dispatchEvent(new CustomEvent("nex-social", { detail: postId }));
  // The signed-in account. There is no login page yet: for now every
  // upload and comment is made as this person.
  const account = Object.freeze({ name: "Muhammad Ja'far Ashshiddiqi", unit: "THB" });
  const userName = () => account.name;
  // Is it the signed-in account's post? By its owner, or (posts saved before
  // owners were kept) by the name it shows. Posts with neither are the
  // account's too (Retirement Stories keep a typed uploader), except the
  // communities put in at the start.
  const isMine = (kind, p) => {
    const who = p.owner || p.name;
    return who ? who === account.name : kind !== "community";
  };

  // ---------- Reactions: { postId: { name: emoji } } ----------
  // (At first there was only 👏, kept as { postId: [names] })
  const LKEY = "nex-claps-v1";
  const REACTIONS = Object.freeze({ "❤️": "Suka", "😁": "Senang", "👏": "Applause", "😱": "Kaget", "😢": "Sedih", "👀": "Menyimak" });
  const loadClaps = () => {
    try { return JSON.parse(localStorage.getItem(LKEY)) || {}; } catch (e) { return {}; }
  };
  const saveClaps = (l) => localStorage.setItem(LKEY, JSON.stringify(l));
  const given = (l, postId) => {
    const g = l[postId] || {};
    return Array.isArray(g) ? Object.fromEntries(g.map((name) => [name, "👏"])) : g;
  };
  const reactions = (postId) => {
    const all = Object.values(given(loadClaps(), postId));
    return Object.keys(REACTIONS)
      .map((r) => [r, all.filter((x) => x === r).length])
      .filter((x) => x[1])
      .sort((a, b) => b[1] - a[1]);
  };
  const myReaction = (postId) => given(loadClaps(), postId)[userName()] || "";
  // Throws if the browser's storage is full.
  const react = (postId, emoji) => {
    const l = loadClaps();
    const g = given(l, postId);
    if (g[userName()] === emoji) delete g[userName()];
    else g[userName()] = emoji;
    if (Object.keys(g).length) l[postId] = g;
    else delete l[postId];
    saveClaps(l);
    changed(postId);
  };

  // ---------- Video files (IndexedDB "nex-media", store "videos") ----------
  let dbp = null;
  const db = () =>
    (dbp = dbp || new Promise((resolve, reject) => {
      const req = indexedDB.open("nex-media", 1);
      req.onupgradeneeded = () => req.result.createObjectStore("videos");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    }));
  const tx = (mode, fn) =>
    db().then((d) => new Promise((resolve, reject) => {
      const t = d.transaction("videos", mode);
      const req = fn(t.objectStore("videos"));
      t.oncomplete = () => resolve(req && req.result);
      t.onerror = t.onabort = () => reject(t.error);
    }));
  // A video is kept as pieces "<id>:0", "<id>:1", … plus "<id>" →
  // { pieces, type }; each piece is its own save, so onProgress reports
  // what is really stored.
  const PIECE = 8 * 1024 * 1024;
  const putVideo = async (id, file, onProgress) => {
    const pieces = Math.max(1, Math.ceil(file.size / PIECE));
    for (let i = 0; i < pieces; i++) {
      const part = file.slice(i * PIECE, Math.min(file.size, (i + 1) * PIECE));
      await tx("readwrite", (st) => st.put(part, id + ":" + i));
      if (onProgress) onProgress(Math.min(file.size, (i + 1) * PIECE), file.size);
    }
    await tx("readwrite", (st) => st.put({ pieces, type: file.type }, id));
  };
  const getVideo = async (id) => {
    const meta = await tx("readonly", (st) => st.get(id));
    if (!meta || meta instanceof Blob) return meta; // older uploads: one Blob
    const parts = await tx("readonly", (st) => st.getAll(IDBKeyRange.bound(id + ":", id + ":￿")));
    if (parts.length !== meta.pieces) return undefined; // not completely saved
    // keys sort as text (":10" before ":2"): put the pieces back in order
    const keys = await tx("readonly", (st) => st.getAllKeys(IDBKeyRange.bound(id + ":", id + ":￿")));
    const ordered = keys.map((k, i) => [Number(k.slice(id.length + 1)), parts[i]]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    return new Blob(ordered, { type: meta.type });
  };
  const deleteVideo = (id) =>
    tx("readwrite", (st) => {
      st.delete(IDBKeyRange.bound(id + ":", id + ":￿"));
      return st.delete(id);
    });

  // Video → a still frame (JPEG data URL, at most 1280px wide, from 1s in or
  // a tenth of the way for short clips) and its length in seconds.
  // Fails with Error("unsupported") if this browser can't play it (e.g. HEVC
  // in Chrome, a broken file), "no-picture" for sound only, "timeout".
  const readVideo = (file, max = 1280) =>
    new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const v = document.createElement("video");
      let over = false;
      const fail = (why) => {
        if (over) return;
        over = true;
        clearTimeout(timer);
        URL.revokeObjectURL(url);
        v.removeAttribute("src");
        reject(new Error(why));
      };
      const timer = setTimeout(() => fail("timeout"), 20000);
      v.muted = true;
      v.playsInline = true;
      v.preload = "auto";
      v.onerror = () => fail("unsupported");
      v.onloadedmetadata = () => {
        if (!v.videoWidth) return fail("no-picture");
        v.currentTime = Math.min(1, (isFinite(v.duration) ? v.duration : 0) / 10);
      };
      v.onseeked = () => {
        if (over) return;
        over = true;
        clearTimeout(timer);
        const scale = Math.min(1, max / v.videoWidth);
        const c = document.createElement("canvas");
        c.width = Math.round(v.videoWidth * scale);
        c.height = Math.round(v.videoHeight * scale);
        c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
        const duration = isFinite(v.duration) ? Math.round(v.duration) : 0;
        URL.revokeObjectURL(url);
        resolve({ image: encode(c), duration });
      };
      v.src = url;
    });

  const formatDuration = (sec) => {
    sec = Math.max(0, Math.round(sec || 0));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s2 = String(sec % 60).padStart(2, "0");
    return h ? `${h}:${String(m).padStart(2, "0")}:${s2}` : `${m}:${s2}`;
  };

  // The browser keeps only about 5 MB for the whole site, so pictures are
  // kept small: WebP (JPEG where the browser cannot make WebP), quality .8.
  const encode = (c) => {
    const webp = c.toDataURL("image/webp", 0.8);
    return webp.startsWith("data:image/webp") ? webp : c.toDataURL("image/jpeg", 0.8);
  };
  const IMAGE_MAX = 1280;
  // Picture (a file, or a data URL already kept) → data URL, long side at
  // most max px, on white (for PNGs with see-through parts).
  const readImage = (file, max = IMAGE_MAX) =>
    new Promise((resolve, reject) => {
      const own = typeof file !== "string";
      const url = own ? URL.createObjectURL(file) : file;
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement("canvas");
        c.width = Math.round(img.naturalWidth * scale);
        c.height = Math.round(img.naturalHeight * scale);
        const g = c.getContext("2d");
        g.fillStyle = "#fff";
        g.fillRect(0, 0, c.width, c.height);
        g.drawImage(img, 0, 0, c.width, c.height);
        if (own) URL.revokeObjectURL(url);
        resolve(encode(c));
      };
      img.onerror = () => { if (own) URL.revokeObjectURL(url); reject(new Error("not an image")); };
      img.src = url;
    });

  // Pictures kept before this were large JPEGs (1600px, quality .85) and
  // fill the storage after a few posts. Once per page load, each picture
  // over BIG characters is made again the small way; only the pictures are
  // swapped, in the posts as they are saved by then.
  const BIG = 200000;
  const shrinkKept = async () => {
    const found = new Set();
    const walk = (x) => {
      if (typeof x === "string") { if (x.startsWith("data:image") && x.length > BIG) found.add(x); }
      else if (x && typeof x === "object") Object.values(x).forEach(walk);
    };
    walk(load());
    if (!found.size) return;
    const swap = new Map();
    for (const old of found) {
      try {
        const small = await readImage(old);
        if (small.length < old.length) swap.set(old, small);
      } catch (e) { /* keep it */ }
    }
    if (!swap.size) return;
    const put = (x) => {
      if (typeof x === "string") return swap.get(x) || x;
      if (Array.isArray(x)) return x.map(put);
      if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, put(v)]));
      return x;
    };
    try { save(put(load())); } catch (e) { /* ignore */ }
  };
  setTimeout(() => shrinkKept(), 500);

  const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli",
    "Agustus", "September", "Oktober", "November", "Desember"];
  const formatDate = (iso) => {
    const [y, m, d] = (iso || "").split("-").map(Number);
    return y && m && d ? `${d} ${MONTHS[m - 1]} ${y}` : "";
  };

  // Example Inspirational Stories (and Retirement Stories below), so the page is not empty on a first visit:
  // put in once per browser as ordinary posts (edited or removed like any
  // other). Their videos and covers are files of the site (videoSrc), not in
  // this browser's storage. A browser that already has a video with the same
  // title keeps its own and gets no copy.
  const SAMPLE_INSPIRATIONAL = [
    {
      "date": "2026-12-18",
      "title": "Di Sela Jam Kosong: Saat Meja Kafetaria Menjadi Jembatan Silaturahmi dan Bonding Tim",
      "name": "Muhammad Ja'far Ashshiddiqi",
      "unit": "THB",
      "image": "assets/videos/inspirational-kafetaria.jpg",
      "video": true,
      "videoSrc": "assets/videos/inspirational-kafetaria.mp4",
      "duration": 5,
      "description": "<p>Dalam dinamika dunia kerja, \"jam kosong\"—baik karena proyek yang baru selesai, menunggu persetujuan klien, atau jeda di antara jadwal rapat—sering kali dianggap sebagai waktu senggang yang biasa saja. Namun bagi tim yang kompak, jeda waktu ini adalah kesempatan emas untuk sejenak keluar dari kubikel, berjalan ke kafetaria, dan duduk bersama tanpa beban pekerjaan.</p><p>Di balik obrolan santai dan tawa di meja makan, ada ikatan erat (<em>bonding</em>) dan jalinan silaturahmi yang terbangun dengan cara yang paling alami.</p><h3>Mengapa Hangout di Kafetaria Saat Jam Kosong Itu Penting?</h3><p>Ketika laptop ditutup dan cangkir kopi mulai terisi, suasana formal kantor langsung mencair. Kegiatan berkumpul di kafetaria saat waktu senggang membawa dampak besar bagi kekompakan tim:</p><ul><li><p><strong>Mencairkan Sekat Hierarki:</strong> Saat duduk melingkar di meja kafetaria, tidak ada lagi batasan jabatan atau divisi. Semua orang adalah rekan yang sedang menikmati waktu bersama, berbagi cerita tentang hobi, keluarga, hingga rekomendasi kuliner.</p></li><li><p><strong>Membangun Kepercayaan (<em>Psychological Safety</em>):</strong> Obrolan kasual membuat anggota tim saling mengenal kepribadian satu sama lain di luar urusan pekerjaan. Ketika tim saling memahami sebagai manusia, kolaborasi saat bekerja pun akan jauh lebih lancar dan minim miskomunikasi.</p></li><li><p><strong>Menyegarkan Pikiran (<em>Recharge</em> Bersama):</strong> Daripada hanya berdiam diri di meja kerja sambil menatap layar, berinteraksi dan tertawa bersama rekan kerja terbukti menurunkan tingkat stres secara signifikan.</p></li><li><p><strong>Menyambut Anggota Baru secara Alami:</strong> Bagi karyawan baru, diajak <em>hangout</em> ke kafetaria saat jam kosong adalah cara paling hangat untuk merasa diterima tanpa tekanan formalitas orientasi.</p></li></ul>"
    },
    {
      "date": "2026-12-18",
      "title": "Belajar Saling Melindungi: Ketika Simulasi Keselamatan Kantor Dibawa ke Luar Ruangan",
      "name": "Muhammad Ja'far Ashshiddiqi",
      "unit": "THB",
      "image": "assets/videos/inspirational-simulasi-keselamatan.jpg",
      "video": true,
      "videoSrc": "assets/videos/inspirational-simulasi-keselamatan.mp4",
      "duration": 5,
      "description": "<p>Ada satu momen di mana seluruh hirarki kantor melebur menjadi satu barisan yang setara: saat alarm evakuasi berbunyi dan semua orang berjalan menuju titik kumpul di halaman luar. Di luar ruang kerja, di bawah sinar matahari pagi, latihan keselamatan (<em>safety drill</em>) bukan lagi sekadar instruksi di layar komputer, melainkan pengalaman nyata tentang pentingnya kesiapan bersama.</p><p>Keselamatan bukan hanya soal teori, tapi tentang apa yang kita lakukan bersama saat situasi tak terduga datang.</p><h3>Ketika Halaman Kantor Menjadi Ruang Belajar Bersama</h3><p>Membawa edukasi keselamatan ke luar ruangan memberikan perspektif baru bagi seluruh tim:</p><ul><li><p><strong>Menghidupkan Titik Kumpul (Assembly Point):</strong> Banyak karyawan yang hanya tahu rambu \"Titik Kumpul\" sebagai hiasan halaman. Melalui latihan evakuasi berkala, setiap orang tahu persis ke mana harus melangkah tanpa panik jika terjadi gempa atau keadaan darurat lainnya.</p></li><li><p><strong>Praktik Langsung Alat Pemadam (APAR):</strong> Memegang dan mengoperasikan tabung pemadam api secara langsung di area terbuka memberikan rasa percaya diri. Tim tidak lagi ragu bagaimana mencabut pin, mengarahkan corong, dan menyapu sumber api kecil.</p></li><li><p><strong>Simulasi P3K dan Tanggap Darurat:</strong> Di area terbuka, tim belajar menangani situasi darurat—mulai dari menangani luka ringan, memahami isi kotak pertolongan pertama, hingga mengoordinasikan bantuan medis darurat secara teratur.</p></li><li><p><strong>Solidaritas Tanpa Sekat:</strong> Di lapangan, manajer, staf, hingga tim keamanan berbaur bersama. Semua orang belajar memantau kelengkapan rekan di barisan dan memastikan tidak ada satu pun yang tertinggal di dalam gedung.</p></li></ul>"
    },
    {
      "date": "2026-12-18",
      "title": "Ruang Rapi, Ide Mengalir: Bagaimana Lingkungan Kerja Modern Membentuk Budaya Tim",
      "name": "Muhammad Ja'far Ashshiddiqi",
      "unit": "THB",
      "image": "assets/videos/inspirational-ruang-rapi.jpg",
      "video": true,
      "videoSrc": "assets/videos/inspirational-ruang-rapi.mp4",
      "duration": 5,
      "description": "<p>Di banyak kantor, masalah terbesar sering kali bukan kurangnya jam kerja atau minimnya rapat, melainkan ruang yang terlalu bising secara visual dan mental. Meja yang penuh tumpukan lama, sudut diskusi yang kaku, serta area bersama yang terabaikan membuat energi tim habis sebelum sempat menyentuh inti persoalan.</p><p>Sebaliknya, ruang kerja modern yang terang dan tertata memberi sinyal yang berbeda: ide boleh mengalir, diskusi boleh terbuka, dan setiap orang punya tanggung jawab yang sama atas kenyamanan bersama.</p><h3>Dari Papan Visi ke Meja Diskusi</h3><p>Kolaborasi yang sehat jarang lahir dari instruksi satu arah. Ia tumbuh di ruang yang memudahkan orang untuk berhenti sejenak, menempelkan catatan, menguji asumsi, lalu menyepakati langkah berikutnya.</p><ul><li><p><strong>Visualisasi yang jelas:</strong> Menaruh peta ide atau <em>vision map</em> di area terbuka membantu semua divisi melihat gambaran besar tanpa harus menunggu rekap mingguan.</p></li><li><p><strong>Ritme diskusi yang cair:</strong> Kombinasi meja kerja utama, <em>lounge</em> santai, dan sudut kopi membuat percakapan teknis maupun ringan bisa terjadi secara alami.</p></li><li><p><strong>Kepemilikan bersama:</strong> Saat ruang terasa milik semua orang, kebiasaan merapikan meja, mengembalikan kursi, dan menjaga kebersihan tidak lagi terasa seperti beban.</p></li></ul><h3>Kebersihan Kecil yang Menjaga Momentum</h3><p>Budaya kerja sering kali terlihat paling jujur di detail yang paling sepele. Cangkir yang langsung dibilas, kabel yang tertata, dan permukaan meja yang bersih menjaga standar tim tetap tinggi—bahkan saat tenggat waktu sedang ketat.</p>"
    }
  ];
  // The same for Retirement Stories
  const SAMPLE_RETIREMENT = [
    {
      "date": "2026-12-18",
      "title": "Terima Kasih atas Setiap Cerita",
      "uploader": "THB",
      "image": "assets/videos/retirement-terima-kasih.jpg",
      "video": true,
      "videoSrc": "assets/videos/retirement-terima-kasih.mp4",
      "duration": 5,
      "description": "<p>Bertahun-tahun ruang kerja ini menjadi lebih hidup karena ketelitian, senyum, dan cara Ibu merawat detail kecil yang sering luput dari perhatian. Dari bimbingan sabar di tengah tenggat hingga kehangatan saat tim saling menguatkan, jejak Ibu akan terus terasa di setiap langkah kami.</p><p>Selamat memasuki masa purna tugas, Ibu. Semoga hari-hari berikutnya dipenuhi kesehatan, waktu yang lega, dan kebahagiaan yang selalu terjaga.</p>"
    },
    {
      "date": "2026-12-18",
      "title": "Babak Baru Setelah Bertahun-Tahun Menjaga Rumah Bersama: Kisah Pensiun di Kantor",
      "uploader": "THB",
      "image": "assets/videos/retirement-babak-baru.jpg",
      "video": true,
      "videoSrc": "assets/videos/retirement-babak-baru.mp4",
      "duration": 5,
      "description": "<p>Pensiun di lingkungan kerja sering kali terasa seperti menutup satu buku tebal yang penuh catatan kaki berharga. Di ruang kerja yang terang dan tertata, perpisahan seorang senior bukan sekadar seremoni singkat, melainkan momen jeda untuk mengakui jejak yang sudah ia tinggalkan—dari cara ia menenangkan rapat yang tegang, membimbing junior, hingga menjaga standar kerapian ruang bersama.&nbsp;&nbsp;</p>"
    }
  ];
  const sample = (kind, items) => {
    const have = new Set(list(kind).map((p) => p.title));
    const add = items.filter((p) => !have.has(p.title));
    if (add.length) seed(kind, "sample1", add);
    else try { localStorage.setItem("nex-seed-" + kind + "-sample1", "1"); } catch (e) { /* ignore */ }
  };
  sample("inspirational", SAMPLE_INSPIRATIONAL);
  sample("retirement", SAMPLE_RETIREMENT);

  window.NEXContent = { list, seed, add, update, remove, comments, addComment, removeComment, REACTIONS, reactions, myReaction, react, account, userName, isMine, readImage, formatDate, readVideo, putVideo, getVideo, deleteVideo, formatDuration };
})();
