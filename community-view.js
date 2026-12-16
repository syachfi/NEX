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
    $(".cv-about-text").replaceChildren(...(p.about || d.about).split(/\n\s*\n/).map((t) => el("p", "", t.trim())));
    // Schedule: meetups from Monday to Sunday, events by date (past ones are
    // left out)
    const hours = (x) => [x.from, x.to].filter(Boolean).map((t) => t.replace(":", ".")).join("–");
    const fill = (sel, list, draw, none) => $(sel).replaceChildren(...(list.length ? list.map(draw) : [el("li", "cv-slot-none", none)]));
    // A meetup: a card with its day in large
    const CLOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" /><path d="M12 7.2V12l3.2 2" /></svg>';
    const PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.5s7-6.3 7-11.6a7 7 0 1 0-14 0c0 5.3 7 11.6 7 11.6z" /><circle cx="12" cy="9.8" r="2.6" /></svg>';
    const meetup = (x) => {
      const li = el("li", "cv-meet");
      li.append(el("p", "cv-meet-day", C.DAYS[x.day]), el("p", "cv-meet-often", C.EVERY[x.every]), el("p", "cv-meet-title", x.title));
      [[CLOCK, hours(x)], [PIN, x.place]].forEach(([icon, text]) => {
        if (!text) return;
        const p = el("p", "cv-meet-fact");
        p.innerHTML = icon;
        p.append(el("span", "", text));
        li.append(p);
      });
      return li;
    };
    const event = (x) => {
      const li = el("li", "cv-slot");
      li.append(el("p", "cv-slot-when", [window.NEXContent.formatDate(x.date), hours(x)].filter(Boolean).join(" · ")), el("p", "cv-slot-title", x.title), el("p", "cv-slot-place", x.place));
      if (x.note) li.append(el("p", "cv-slot-note", x.note));
      return li;
    };
    const by = (key) => (a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0);
    const regular = [...d.schedule.regular].sort(by((x) => ((x.day + 6) % 7) + x.from));
    const events = d.schedule.events.filter((x) => x.date >= C.inDays(0)).sort(by((x) => x.date + x.from));
    $("#schedule").hidden = !regular.length && !events.length;
    fill(".cv-regular", regular, meetup, "Belum ada kegiatan rutin.");
    fill(".cv-events", events, event, "Belum ada acara yang akan datang.");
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

  window.NEXCommunityPage = { id, render, avatar, toast };
})();
