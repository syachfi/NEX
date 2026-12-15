/*
 * NEXCommunities — the GMF communities, for the GMF Community section on
 * NEX Community (community.html).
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
 *   NEXCommunities.card(p)      → the card: logo (or initials) left, name
 *                                 and note right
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

  // Initials while there is no logo: the first letters of the name's own
  // words (GMF, Community, Club… left out, as every name has them), so
  // "GMF Aero Golf" → "AG", "GMF Runners" → "RU".
  const SKIP = /^(gmf|community|club|team|of|the|guild)$/i;
  const initials = (name) => {
    const all = String(name || "").replace(/[^\p{L}\p{N}\s'-]/gu, " ").split(/[\s-]+/).filter(Boolean);
    const w = all.filter((x) => !SKIP.test(x));
    const use = w.length ? w : all;
    if (!use.length) return "?";
    if (use.length === 1) return use[0].replace(/'/g, "").slice(0, 2).toUpperCase();
    return (use[0][0] + use[1][0]).toUpperCase();
  };
  // …in one of the NEX logo's colours, the same each time for a name
  const NOTE_PLACEHOLDER = "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Morbi sed ante non nisl tempus.";
  const TONES = ["blue", "green", "teal"];
  const tone = (name) => {
    let h = 0;
    for (const ch of String(name)) h = (h * 31 + ch.codePointAt(0)) >>> 0;
    return TONES[h % TONES.length];
  };

  // One card: the frame (logo, or initials) on the left; name and note on
  // the right.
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
    if (p.image) {
      frame.style.background = FALLBACK;
      const img = el("img", "cm-logo");
      img.src = p.image;
      img.alt = "Logo " + p.title;
      img.loading = "lazy";
      frame.appendChild(img);
      tint(p.image).then((col) => { frame.style.background = col; });
    } else {
      frame.classList.add("cm-mono", "cm-mono--" + tone(p.title));
      frame.setAttribute("aria-hidden", "true");
      frame.textContent = initials(p.title);
    }
    const body = el("div", "cm-body");
    body.append(el("h3", "cm-name", p.title));
    // Every card has a note under the name: lorem ipsum until one is
    // written on Manage Content (shown only, not saved)
    const note = el("p", "cm-note", p.description || NOTE_PLACEHOLDER);
    if (!p.description) note.classList.add("cm-note--empty");
    body.append(note);
    c.append(frame, body);
    return c;
  };

  window.NEXCommunities = { all, tint, card };
})();
