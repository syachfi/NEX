/* One community (community-view.html?id=…). What is not set yet (leader,
   members, place, founding date, About, schedule) shows placeholders
   (NEXCommunities.details); all of it is edited with "Setting"
   (community-setting.js). Runs before learning.js, which fills the Recent
   Activities cards. */
(() => {
  const C = window.NEXCommunities;
  const $ = (s) => document.querySelector(s);
  const id = new URLSearchParams(location.search).get("id");
  if (!C || !C.get(id)) {
    $(".cv-missing").hidden = false;
    $(".cv-crumb-now").textContent = "Tidak ditemukan";
    return;
  }
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  // A photo, or a plain figure while there is none
  const PERSON = '<svg viewBox="0 0 48 48"><circle cx="24" cy="19" r="8" /><path d="M8 44c0-9 7-14 16-14s16 5 16 14z" /></svg>';
  const avatar = (box, photo) => {
    if (!photo) { box.innerHTML = PERSON; return box; }
    const img = el("img");
    img.src = photo;
    img.alt = "";
    box.replaceChildren(img);
    return box;
  };

  // When a meetup or an event (it has a date) is: "Selasa, Kamis •
  // 17.00–19.00"; not weekly: "Jumat • sebulan sekali • …". The parts stand
  // apart with the round dot used elsewhere ("UNIT • date"). Also the rows
  // on Setting ▸ Schedule.
  const when = (x) => {
    const parts = x.days ? [C.daysText(x.days), x.every === "week" ? "" : C.EVERY[x.every].toLowerCase()] : [C.dateText(x)];
    parts.push([x.from, x.to].filter(Boolean).map((t) => t.replace(":", ".")).join("–"));
    const p = el("p", "cv-slot-when");
    p.append(...parts.filter(Boolean).flatMap((t, i) => (i ? [" ", el("span", "", t)] : [el("span", "", t)])));
    return p;
  };

  // Draws the community as it is saved now (again after Setting ▸ Simpan)
  const render = () => {
    const p = C.get(id);
    const d = C.details(p);
    document.title = "NEX – " + p.title;
    $(".cv-crumb-now").textContent = p.title;
    $(".cv-name").textContent = p.title;
    $(".cv-logo").replaceChildren(C.logo(p));
    $(".cv-hero").classList.toggle("has-photo", !!d.cover);
    $(".cv-hero").style.setProperty("--photo", d.cover ? 'url("' + d.cover + '")' : "none");
    $(".cv-count").textContent = d.members.length + (d.members.length === 1 ? " Member" : " Members");
    $(".cv-founded").textContent = window.NEXContent.formatDate(d.founded);
    $(".cv-founded").dateTime = d.founded;
    $(".cv-founded").closest("li").hidden = !d.founded;
    $(".cv-place").textContent = d.place;
    $(".cv-place").closest("li").hidden = !d.place;
    const boss = d.members.find((m) => m.role === "leader");
    $(".cv-leader").hidden = !boss;
    if (boss) {
      avatar($(".cv-leader .cv-avatar"), boss.photo);
      $(".cv-leader-name").textContent = boss.name;
      $(".cv-leader-mail").textContent = boss.email || "";
    }
    // About: its own long text, not the short note of the cards. An empty
    // line starts a new paragraph.
    // Formatted (components/rich-text.js) or, in older ones, plain text.
    const about = $(".cv-about-text");
    if (window.NEXRich) {
      about.classList.add("rt-content");
      about.innerHTML = NEXRich.toHtml(p.about || d.about);
      about.querySelectorAll("a").forEach((a) => { a.target = "_blank"; a.rel = "noopener"; });
    } else about.replaceChildren(...(p.about || d.about).split(/\n\s*\n/).map((t) => el("p", "", t.trim())));
    // Schedule: meetups from Monday to Sunday, events by date (left out once their
    // last day has passed)
    const fill = (sel, list, none) => $(sel).replaceChildren(...(list.length ? list.map((x) => {
      const li = el("li", "cv-slot");
      li.append(el("p", "cv-slot-title", x.title), el("p", "cv-slot-place", x.place), when(x));
      if (x.note) li.append(el("p", "cv-slot-note", x.note));
      return li;
    }) : [el("li", "cv-slot-none", none)]));
    const by = (key) => (a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0);
    const regular = [...d.schedule.regular].sort(by((x) => C.WEEK.indexOf(x.days[0]) + x.from));
    const events = d.schedule.events.filter((x) => C.lastDay(x) >= C.inDays(0)).sort(by((x) => x.date + x.from));
    $("#schedule").hidden = !regular.length && !events.length;
    fill(".cv-regular", regular, "Belum ada kegiatan rutin.");
    fill(".cv-events", events, "Belum ada acara yang akan datang.");
    // Members: the leader first, then vice leaders, then the others
    const order = Object.keys(C.ROLES).flatMap((r) => d.members.filter((m) => m.role === r));
    $("#members").hidden = !order.length;
    $(".cv-members").replaceChildren(...order.map((m) => {
      const li = el("li", "cv-member");
      const av = avatar(el("span", "cv-avatar"), m.photo);
      av.setAttribute("aria-hidden", "true");
      const t = el("div");
      t.append(el("p", "cv-member-name", m.name), el("p", "cv-member-role", C.ROLES[m.role]));
      li.append(av, t);
      return li;
    }));
  };

  let hide = null;
  const toast = (text) => {
    const t = $(".cv-toast");
    t.textContent = text;
    t.classList.add("on");
    clearTimeout(hide);
    hide = setTimeout(() => t.classList.remove("on"), 2600);
  };

  $(".article-grid").dataset.community = id;
  $("#recent-activities .see-all").href = "activity.html?community=" + encodeURIComponent(id);
  document.querySelectorAll(".cv-hero, .cv-about, .cv-section").forEach((x) => { x.hidden = false; });
  render();

  window.NEXCommunityPage = { id, render, avatar, when, toast };
})();
