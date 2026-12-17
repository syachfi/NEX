/*
 * NEXContent — posts uploaded on the Manage Content page (manage.html).
 *
 * Temporary, for the mockup: there is no server yet, so posts are kept in
 * this browser's localStorage. They show on NEX Learning in this browser
 * only (not on other devices), and clearing the browser's data removes them.
 * Pictures are shrunk to at most 1600px on their long side before saving.
 *
 *   NEXContent.list("article" | "bestPractice" | "inspirational" | "retirement" | "activity" | "community")  → newest first
 *   NEXContent.add(kind, { date, image, title, summary | caption | author })
 *   NEXContent.update(kind, id, changes)        → the post after the change
 *   NEXContent.remove(kind, id)                 (also removes its comments)
 *
 * Comments on a post (Best Practice, opened large), oldest first, kept in
 * this browser too (localStorage "nex-comments-v1"):
 *   NEXContent.comments(postId)                 → [{ id, name, text, at }]
 *     a reply has also parent (the comment it stands under; one level only)
 *     and, when it answers another reply, to (that person's name)
 *   NEXContent.addComment(postId, name, text, { parent, to })  → the new one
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
  const KINDS = ["article", "bestPractice", "inspirational", "retirement", "activity", "community"];

  const load = () => {
    try {
      const data = JSON.parse(localStorage.getItem(KEY)) || {};
      KINDS.forEach((k) => { if (!Array.isArray(data[k])) data[k] = []; });
      return data;
    } catch (e) {
      return { article: [], bestPractice: [], inspirational: [], retirement: [], activity: [], community: [] };
    }
  };
  const save = (data) => localStorage.setItem(KEY, JSON.stringify(data));

  // Newest date first; on the same date, the latest upload first.
  const byNewest = (a, b) =>
    a.date !== b.date ? (a.date < b.date ? 1 : -1) : (b.created || 0) - (a.created || 0);

  const list = (kind) => load()[kind].slice().sort(byNewest);

  // Throws if the browser's storage is full.
  const add = (kind, item) => {
    const data = load();
    const post = { ...item, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), created: Date.now() };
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
  const addComment = (postId, name, text, { parent, to } = {}) => {
    const c = loadComments();
    const item = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, text, at: Date.now() };
    if (parent) item.parent = parent;
    if (to) item.to = to;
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
        resolve({ image: c.toDataURL("image/jpeg", 0.85), duration });
      };
      v.src = url;
    });

  const formatDuration = (sec) => {
    sec = Math.max(0, Math.round(sec || 0));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s2 = String(sec % 60).padStart(2, "0");
    return h ? `${h}:${String(m).padStart(2, "0")}:${s2}` : `${m}:${s2}`;
  };

  // Picture → JPEG data URL, long side at most 1600px, on white (for PNGs
  // with see-through parts).
  const readImage = (file, max = 1600) =>
    new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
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
        URL.revokeObjectURL(url);
        resolve(c.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("not an image")); };
      img.src = url;
    });

  const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli",
    "Agustus", "September", "Oktober", "November", "Desember"];
  const formatDate = (iso) => {
    const [y, m, d] = (iso || "").split("-").map(Number);
    return y && m && d ? `${d} ${MONTHS[m - 1]} ${y}` : "";
  };

  window.NEXContent = { list, seed, add, update, remove, comments, addComment, removeComment, REACTIONS, reactions, myReaction, react, account, userName, readImage, formatDate, readVideo, putVideo, getVideo, deleteVideo, formatDuration };
})();
