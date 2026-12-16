/*
 * NEXCommunities — the GMF communities, for the GMF Community section on
 * NEX Community (community.html).
 *
 * The 26 communities of the "GMF Community" slides (17 Sport, 9 Art &
 * Hobby) are put in once per browser as posts of kind
 * "community" (NEXContent.seed). After that they are edited, removed or
 * added on Manage Content ▸ GMF Community. A community has: title (its
 * name), image (its logo; empty until one is uploaded) and description
 * (a short note, may be empty) and group (its category, a key
 * of CATEGORIES).
 *
 *   NEXCommunities.all()        → newest first; the starting list in slide order
 *   NEXCommunities.GROUPS       → [{ title, of: [categories] }], in the order
 *                                 of See All
 *   NEXCommunities.category(p)  → "sport", "hobby" or "art"
 *   NEXCommunities.CATEGORIES   → their names (the label on the cards)
 *   NEXCommunities.face(p)      → a slide's content (logo, name, note)
 *   NEXCommunities.card(p)      → a row card of the See All list
 *                                 (gmf-community.html)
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
    // Art & Hobby : hobby (from HOBBY_FROM), then art (from ART_FROM)
    "Tamiya Mini 4WD GMF", "Board'N Pass Aero Guild", "English Community of GMF",
    "Under Sky Brewer Community", "GMF Motor Club", "Harmonise Music Community",
    "GMF Comedy Club", "GMF Fotografi", "GMF Choir",
  ];
  const HOBBY_FROM = 17;
  const ART_FROM = 22;
  const CATEGORIES = { sport: "Sport", hobby: "Hobby", art: "Art" };
  const GROUPS = [
    { title: "GMF Community - Sport", of: ["sport"] },
    { title: "GMF Community - Art & Hobby", of: ["hobby", "art"] },
  ];
  // Chosen on Manage Content. The starting list was put in without one: it
  // follows from the place in NAMES (the number in the id). "art-hobby" was
  // briefly one choice: also read from the id, else Hobby.
  const category = (p) => {
    if (CATEGORIES[p.group]) return p.group;
    const m = /^community-v1-(\d+)$/.exec(p.id);
    const i = m ? Number(m[1]) : -1;
    if (i >= ART_FROM) return "art";
    return i >= HOBBY_FROM || p.group === "art-hobby" ? "hobby" : "sport";
  };
  const today = () => {
    const d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  };
  if (store) store.seed("community", "v1", NAMES.map((title) => ({ date: today(), title, image: "", description: "" })));

  const all = () => (store ? store.list("community") : []);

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

  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  // The logo, or the initials while there is none
  const logo = (p) => {
    if (p.image) {
      const img = el("img", "cm-logo");
      img.src = p.image;
      img.alt = "";
      img.draggable = false;
      return img;
    }
    const m = el("span", "cm-mono cm-mono--" + tone(p.title), initials(p.title));
    m.setAttribute("aria-hidden", "true");
    return m;
  };
  // What a slide shows: the logo large, then the name and note on green at
  // the bottom. Lorem ipsum while no note is written on Manage Content
  // (shown only, not saved).
  const face = (p) => {
    const box = el("div", "bp-thumb cm-face");
    const body = el("div", "cm-body");
    const note = el("div", "cm-note");
    note.append(el("p", "", p.description || NOTE_PLACEHOLDER));
    body.append(el("h3", "cm-name", p.title), note);
    box.append(logo(p), body);
    return box;
  };

  // A row card of the See All list: logo left, name and note right, its
  // category on a label in the top right corner
  const card = (p) => {
    const c = el("article", "cl-card");
    const frame = el("div", "cl-frame");
    frame.append(logo(p));
    const body = el("div", "cl-body");
    body.append(el("h3", "cl-name", p.title), el("p", "cl-note", p.description || NOTE_PLACEHOLDER));
    c.append(frame, body, el("span", "cl-tag", CATEGORIES[category(p)]));
    return c;
  };

  window.NEXCommunities = { all, GROUPS, CATEGORIES, category, face, card };
})();
