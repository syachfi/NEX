/*
 * NEXContent — posts uploaded on the Manage Content page (manage.html).
 *
 * Temporary, for the mockup: there is no server yet, so posts are kept in
 * this browser's localStorage. They show on NEX Learning in this browser
 * only (not on other devices), and clearing the browser's data removes them.
 * Pictures are shrunk to at most 1600px on their long side before saving.
 *
 *   NEXContent.list("article" | "bestPractice" | "inspirational")  → newest first
 *   NEXContent.add(kind, { date, image, title, summary | caption | author })
 *   NEXContent.remove(kind, id)
 *   NEXContent.readImage(file)                   → Promise<data URL>
 *   NEXContent.formatDate("2026-12-04")          → "4 Desember 2026"
 */
(function () {
  const KEY = "nex-content-v1";
  const KINDS = ["article", "bestPractice", "inspirational"];

  const load = () => {
    try {
      const data = JSON.parse(localStorage.getItem(KEY)) || {};
      KINDS.forEach((k) => { if (!Array.isArray(data[k])) data[k] = []; });
      return data;
    } catch (e) {
      return { article: [], bestPractice: [], inspirational: [] };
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

  const remove = (kind, id) => {
    const data = load();
    data[kind] = data[kind].filter((p) => p.id !== id);
    save(data);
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

  window.NEXContent = { list, add, remove, readImage, formatDate };
})();
