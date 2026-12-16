/*
 * NEXCommunities — the GMF communities, for the GMF Community section on
 * NEX Community (community.html).
 *
 * The 26 communities of the "GMF Community" slides (17 Sport, 9 Art &
 * Hobby) are put in once per browser as posts of kind
 * "community" (NEXContent.seed). After that they are removed or
 * added on Manage Content ▸ GMF Community, and edited with Setting on their
 * own page (community-setting.js). A community has: title (its
 * name), image (its logo; empty until one is uploaded), description (a
 * short note for the cards, may be empty), about (the long text on its own
 * page, may be empty) and group (its category, a key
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
 *   NEXCommunities.get(id), .href(id) → one community, the link to its page
 *   NEXCommunities.logo(p)      → its logo, or its initials
 *   NEXCommunities.details(p)   → the rest of its page (community-view.html)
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

  const get = (id) => all().find((p) => p.id === id);
  const href = (id) => "community-view.html?id=" + encodeURIComponent(id);

  // PLACEHOLDERS for what was not set yet: leader, members, place,
  // founding date, About, schedule. The same for every community. Only
  // GMF Basketball has a photo (the one in the Figma frame).
  const COVERS = { "community-v1-2": "assets/community-basketball.jpg" };
  const ABOUT = "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Morbi sed ante non nisl tempus finibus. Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium, totam rem aperiam, eaque ipsa quae ab illo inventore veritatis et quasi architecto beatae vitae dicta sunt explicabo.\n\nNemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit, sed quia consequuntur magni dolores eos qui ratione voluptatem sequi nesciunt. Neque porro quisquam est, qui dolorem ipsum quia dolor sit amet, consectetur, adipisci velit.";
  // What is saved with Setting wins; a place or date saved empty stays empty
  // (12 made-up employees, see components/employees.js)
  const DUMMIES = Array.from({ length: 12 }, (_, i) => {
    const name = i % 2 ? "Jane Doe" : "John Doe";
    return { id: (i % 2 ? "781" : "581") + String(i + 1).padStart(3, "0"), name, unit: "THB", photo: "", email: name.toLowerCase().replace(" ", ".") + (i > 1 ? (i >> 1) + 1 : "") + "@gmf-aeroasia.co.id" };
  });
  const or = (v, other) => (v === undefined ? other : v);
  // Roles of members, in the order they are listed. One leader at most.
  const ROLES = { leader: "Leader", vice: "Vice Leader", member: "Member" };
  // Saved before there were roles: p.leader, the leader's place in members
  const withRole = (p) => (m, i) => ({ ...m, role: ROLES[m.role] ? m.role : i === or(p.leader, 0) ? "leader" : "member" });
  // Schedule: what comes back (regular) and what is on one date (events).
  //   regular { title, place, every: a key of EVERY,
  //             days: one or more of 1 (Monday)–6, 0 (Sunday), in that order, from, to }
  //   events  { title, place, date: "2026-12-31", from, to, note,
  //             until: the last day, only when it takes more than one }   (times "17:00" or "")
  const DAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const EVERY = { week: "Setiap minggu", two: "2 minggu sekali", month: "Sebulan sekali" };
  const inDays = (n) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  };
  const at = "GMF AeroAsia";
  const SCHEDULE = () => ({
    regular: [
      { title: "Kumpul rutin", place: at, every: "week", days: [2, 4], from: "17:00", to: "19:00" },
      { title: "Kegiatan akhir pekan", place: at, every: "two", days: [6], from: "07:00", to: "09:00" },
      { title: "Evaluasi bulanan", place: at, every: "month", days: [5], from: "16:30", to: "17:30" },
    ],
    events: [
      { title: "Sambutan member baru", place: at, date: inDays(10), from: "16:00", to: "17:30", note: "Perkenalan member baru, pengenalan kegiatan komunitas, dan sesi tanya jawab." },
      { title: "Community gathering", place: at, date: inDays(24), from: "08:00", to: "12:00", note: "Kumpul bersama seluruh member, terbuka juga untuk keluarga." },
      { title: "Kegiatan bersama antarkomunitas", place: at, date: inDays(45), from: "07:00", to: "11:00", note: "Kegiatan gabungan dengan komunitas lain di GMF." },
    ],
  });
  // Saved before a meetup could be on several days: day, a single one
  const withDays = (s) => ({ ...s, regular: s.regular.map(({ day, ...x }) => ({ ...x, days: x.days || [day] })) });
  // [2, 4] → "Selasa, Kamis", [1, 2, 3, 4, 5] → "Senin–Jumat"
  const WEEK = [1, 2, 3, 4, 5, 6, 0];
  const daysText = (days) => {
    const names = days.map((n) => DAYS[n]);
    const last = names.length - 1;
    const at = days.map((n) => WEEK.indexOf(n));
    if (last === 6) return "Setiap hari";
    if (last >= 2 && at[last] - at[0] === last) return names[0] + "–" + names[last];
    return names.join(", ");
  };
  const lastDay = (x) => x.until || x.date;
  // "26 Desember 2026", "26–28 Desember 2026", "30 Januari – 2 Februari
  // 2027", "30 Desember 2026 – 2 Januari 2027"
  const dateText = (x) => {
    if (!x.date) return "";
    const a = store.formatDate(x.date);
    if (!x.until || x.until === x.date) return a;
    const b = store.formatDate(x.until);
    const [d, m, y] = a.split(" ");
    const [, m2, y2] = b.split(" ");
    if (y !== y2) return a + " – " + b;
    return m === m2 ? d + "–" + b : d + " " + m + " – " + b;
  };
  // An event is kept for a year after its (last) day (Archive on Setting ▸
  // Schedule), then deleted for good
  const yearAgo = inDays(0).replace(/^\d+/, (y) => y - 1);
  all().forEach((p) => {
    const events = p.schedule && p.schedule.events.filter((x) => lastDay(x) > yearAgo);
    if (!events || events.length === p.schedule.events.length) return;
    try {
      store.update("community", p.id, { schedule: { ...p.schedule, events } });
    } catch (e) { /* storage not writable: again next time */ }
  });
  const details = (p) => ({
    cover: or(p.cover, COVERS[p.id] || ""),
    place: or(p.place, "GMF AeroAsia"),
    founded: or(p.founded, "2026-12-16"),
    members: or(p.members, DUMMIES).map(withRole(p)), // { id (nopeg), name, unit, email, photo, role: a key of ROLES }
    about: ABOUT,
    schedule: withDays(p.schedule || SCHEDULE()),
  });

  // A row card of the See All list: logo left, name and note right, its
  // category on a label in the top right corner; opens its page
  const card = (p) => {
    const c = el("a", "cl-card");
    c.href = href(p.id);
    const frame = el("div", "cl-frame");
    frame.append(logo(p));
    const body = el("div", "cl-body");
    body.append(el("h3", "cl-name", p.title), el("p", "cl-note", p.description || NOTE_PLACEHOLDER));
    c.append(frame, body, el("span", "cl-tag", CATEGORIES[category(p)]));
    return c;
  };

  window.NEXCommunities = { all, get, href, GROUPS, CATEGORIES, ROLES, DUMMIES, DAYS, WEEK, daysText, EVERY, inDays, lastDay, dateText, category, logo, face, details, card };
})();
