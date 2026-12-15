/*
 * NEXCommunities — the GMF communities, for the GMF Community section on
 * NEX Community (community.html) and its See All page (gmf-community.html).
 *
 * The 26 communities of the "GMF Community" slides (17 Sport, 9 Art &
 * Hobby; no categories shown) are put in once per browser as posts of kind
 * "community" (NEXContent.seed). After that they are edited, removed or
 * added on Manage Content ▸ GMF Community. A community has: title (its
 * name), image (its logo; empty until one is uploaded) and description
 * (a short note, may be empty).
 *
 *   NEXCommunities.all()        → newest first; the starting list in slide order
 *   NEXCommunities.tint(src)    → Promise<"rgb(…)">: a pastel of the logo's
 *                                 main colour, for the frame behind it
 *
 * Needs components/content-store.js first.
 */
(function () {
  const store = window.NEXContent;
  const NAMES = [
    // Sport
    "GMF Runners", "Garuda Maintenis Facility", "GMF Basketball",
    "GMF Fun Football Community", "GMF Aero Golf", "GMF Badminton Community",
    "GMF AeroAsia Futsal Club", "Black Eagle Shooting Club", "GMF E-Sport Community",
    "GMF Cycling Community", "GMF Archery Team", "GMF Ping Pong Community",
    "GMF Taekwondo", "GMF Volleyball", "GMF Catur", "GMF Billiard Club", "GMF Padel Club",
    // Art & Hobby
    "Tamiya Mini 4WD GMF", "Board'N Pass Aero Guild", "English Community of GMF",
    "Under Sky Brewer Community", "GMF Motor Club", "Harmonise Music Community",
    "GMF Comedy Club", "GMF Fotografi", "GMF Choir",
  ];
  const today = () => {
    const d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  };
  if (store) store.seed("community", "v1", NAMES.map((title) => ({ date: today(), title, image: "", description: "" })));

  const all = () => (store ? store.list("community") : []);

  // The logo's main colour (its coloured pixels, not white, black or
  // see-through), mixed 82% with white. Plain or empty logos: NEX light blue.
  const FALLBACK = "rgb(226, 238, 245)";
  const cache = new Map();
  const tint = (src) => {
    if (!src) return Promise.resolve(FALLBACK);
    if (cache.has(src)) return cache.get(src);
    const p = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const c = document.createElement("canvas");
          c.width = c.height = 40;
          const x = c.getContext("2d");
          x.drawImage(img, 0, 0, 40, 40);
          const d = x.getImageData(0, 0, 40, 40).data;
          let r = 0, g = 0, b = 0, n = 0;
          for (let i = 0; i < d.length; i += 4) {
            const [R, G, B, A] = [d[i], d[i + 1], d[i + 2], d[i + 3]];
            const max = Math.max(R, G, B), min = Math.min(R, G, B);
            if (A < 128 || max - min < 40) continue; // see-through, white, grey or black
            r += R; g += G; b += B; n++;
          }
          if (n < 20) return resolve(FALLBACK);
          const mix = (v) => Math.round(v / n * 0.18 + 255 * 0.82);
          resolve("rgb(" + mix(r) + ", " + mix(g) + ", " + mix(b) + ")");
        } catch (e) { resolve(FALLBACK); }
      };
      img.onerror = () => resolve(FALLBACK);
      img.src = src;
    });
    cache.set(src, p);
    return p;
  };

  // One card: the frame (logo in the middle), the name, then the note.
  const card = (p, k) => {
    const el = (tag, cls, text) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text) e.textContent = text;
      return e;
    };
    const c = el("article", "cm-card");
    if (k !== undefined) c.style.setProperty("--i", k);
    const frame = el("div", "cm-frame");
    frame.style.background = FALLBACK;
    if (p.image) {
      const img = el("img", "cm-logo");
      img.src = p.image;
      img.alt = "Logo " + p.title;
      img.loading = "lazy";
      frame.appendChild(img);
      tint(p.image).then((col) => { frame.style.background = col; });
    }
    c.append(frame, el("h3", "cm-name", p.title));
    if (p.description) c.append(el("p", "cm-note", p.description));
    return c;
  };

  window.NEXCommunities = { all, tint, card };
})();
