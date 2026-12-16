/* One community (community-view.html?id=…). Name, logo, About and activities
   come from Manage Content; leader, members, place and founding date are
   placeholders (NEXCommunities.details) until the real ones exist. Runs
   before learning.js, which fills the Recent Activities cards. */
(() => {
  const C = window.NEXCommunities;
  const $ = (s) => document.querySelector(s);
  const p = C && C.get(new URLSearchParams(location.search).get("id"));
  if (!p) {
    $(".cv-missing").hidden = false;
    $(".cv-crumb-now").textContent = "Tidak ditemukan";
    return;
  }
  const d = C.details(p);
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  // No photos yet: a plain figure
  const PERSON = '<svg viewBox="0 0 48 48"><circle cx="24" cy="19" r="8" /><path d="M8 44c0-9 7-14 16-14s16 5 16 14z" /></svg>';

  document.title = "NEX – " + p.title;
  $(".cv-crumb-now").textContent = p.title;
  $(".cv-name").textContent = p.title;
  $(".cv-logo").append(C.logo(p));
  if (d.cover) {
    $(".cv-hero").classList.add("has-photo");
    $(".cv-hero").style.setProperty("--photo", 'url("' + d.cover + '")');
  }
  $(".cv-count").textContent = d.members.length + " Members";
  $(".cv-founded").textContent = window.NEXContent.formatDate(d.founded);
  $(".cv-founded").dateTime = d.founded;
  $(".cv-place").textContent = d.place;
  $(".cv-avatar").innerHTML = PERSON;
  $(".cv-leader-name").textContent = d.leader.name;
  $(".cv-leader-mail").textContent = d.leader.email;
  // About: its own long text, not the short note of the cards. An empty
  // line starts a new paragraph.
  $(".cv-about-text").append(...(p.about || d.about).split(/\n\s*\n/).map((t) => el("p", "", t.trim())));

  $(".article-grid").dataset.community = p.id;
  $("#recent-activities .see-all").href = "activity.html?community=" + encodeURIComponent(p.id);

  $(".cv-members").append(...d.members.map((m) => {
    const li = el("li", "cv-member");
    const av = el("span", "cv-avatar");
    av.setAttribute("aria-hidden", "true");
    av.innerHTML = PERSON;
    const t = el("div");
    t.append(el("p", "cv-member-name", m.name), el("p", "cv-member-role", m.role));
    li.append(av, t);
    return li;
  }));
  // Setting: opens its (still empty) panel; ✕, Esc or a click beside it closes
  const dialog = $(".cv-dialog");
  $(".cv-setting").addEventListener("click", () => dialog.showModal());
  $(".cv-dialog-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });

  document.querySelectorAll(".cv-hero, .cv-about, .cv-section").forEach((x) => { x.hidden = false; });
})();
