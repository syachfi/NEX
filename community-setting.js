/* Setting of one community (the button on community-view.html's welcome
   card). Four tabs: Tampilan (cover, logo, name, founded, place), Tentang
   (category, short note, About), Schedule and Member. "Simpan" saves all of
   it to the community (components/content-store.js, this browser) and
   redraws the page. Adding and removing communities: Manage Content.
   Needs community-view.js (window.NEXCommunityPage) and
   components/employees.js first. */
(() => {
  const page = window.NEXCommunityPage;
  if (!page) return;
  const C = window.NEXCommunities;
  const store = window.NEXContent;
  const dialog = document.querySelector(".cv-dialog");
  const form = dialog.querySelector("form");
  const $ = (s) => dialog.querySelector(s);
  const f = form.elements;
  const msg = $(".cs-msg");
  const saveBtn = $(".cs-save");
  const list = $(".cs-members");

  let cover, logo;      // data URL (or a file of the site), "" = none
  let members = [];     // [{ id (nopeg), name, unit, email, photo, role }]
  const boss = () => members.find((m) => m.role === "leader");
  let before = "";      // what was there on opening, to notice changes
  let busy = 0;         // pictures still being read

  const say = (text, bad) => {
    msg.textContent = text || "";
    msg.classList.toggle("bad", !!bad);
  };

  // ---------- Tabs ----------
  const tabs = [...dialog.querySelectorAll(".cs-tab")];
  const show = (name) => {
    tabs.forEach((t) => {
      const on = t.dataset.tab === name;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
    $(".cs-body").scrollTop = 0;
  };
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => show(t.dataset.tab));
    t.addEventListener("keydown", (e) => {
      const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!step) return;
      const next = tabs[(i + step + tabs.length) % tabs.length];
      show(next.dataset.tab);
      next.focus();
    });
  });

  // ---------- Pictures ----------
  const read = async (input, max, use) => {
    const file = input.files[0];
    input.value = ""; // the same file can be picked again
    if (!file) return;
    say("");
    busy++;
    try {
      use(await store.readImage(file, max));
    } catch (e) {
      say("Gambar tidak bisa dibuka. Pakai JPG, PNG atau WebP.", true);
    }
    busy--;
  };
  const drawPictures = () => {
    const c = $(".cs-cover");
    c.style.backgroundImage = cover ? 'url("' + cover + '")' : "";
    $(".cs-cover-remove").hidden = !cover;
    $(".cs-logo").replaceChildren(C.logo({ id: page.id, title: f.title.value || "?", image: logo }));
    $(".cs-logo-remove").hidden = !logo;
  };
  f.coverFile.addEventListener("change", () => read(f.coverFile, 1400, (src) => { cover = src; drawPictures(); }));
  f.logoFile.addEventListener("change", () => read(f.logoFile, 600, (src) => { logo = src; drawPictures(); }));
  $(".cs-cover-remove").addEventListener("click", () => { cover = ""; drawPictures(); });
  $(".cs-logo-remove").addEventListener("click", () => { logo = ""; drawPictures(); });
  f.title.addEventListener("input", drawPictures); // the initials follow the name

  // ---------- Members ----------
  // Members are employees (components/employees.js): nopeg, name, unit,
  // e-mail and photo belong to the person and can't be changed here, only
  // the role in this community. The leader's row shows the
  // e-mail that stands on the welcome card.
  const span = (cls, text) => {
    const e = document.createElement("span");
    e.className = cls;
    e.textContent = text;
    return e;
  };
  const about = (m) => [m.id && "Nopeg " + m.id, m.unit].filter(Boolean).join(" · ");
  const mark = () => members.forEach((m, i) => {
    const li = list.children[i];
    const on = m.role === "leader";
    li.classList.toggle("leader", on);
    li.querySelector(".cs-role").value = m.role;
    li.querySelector(".cs-mail").hidden = !on || !m.email;
  });
  const drawMembers = () => {
    $(".cs-count").textContent = "(" + members.length + ")";
    $(".cs-none").hidden = members.length > 0;
    list.replaceChildren(...members.map((m, i) => {
      const li = document.createElement("li");
      li.className = "cs-member";
      li.innerHTML =
        '<span class="cs-photo"><span class="cv-avatar" aria-hidden="true"></span></span>' +
        '<div class="cs-who"></div><select class="cs-role"></select>' +
        '<button class="cs-remove" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button>';
      const role = li.querySelector(".cs-role");
      page.avatar(li.querySelector(".cv-avatar"), m.photo);
      li.querySelector(".cs-who").append(span("cs-who-name", m.name), span("cs-who-about", about(m)), span("cs-mail", m.email));
      role.append(...Object.entries(C.ROLES).map(([k, text]) => new Option(text, k)));
      role.setAttribute("aria-label", "Role " + m.name);
      role.addEventListener("change", () => {
        // One leader: the one before becomes a member
        if (role.value === "leader" && boss()) boss().role = "member";
        m.role = role.value;
        mark();
      });
      const del = li.querySelector(".cs-remove");
      del.setAttribute("aria-label", "Hapus " + m.name);
      del.addEventListener("click", () => {
        members.splice(i, 1);
        drawMembers();
        if (!find.hidden) look();
        (list.querySelectorAll(".cs-remove")[Math.min(i, members.length - 1)] || addBtn).focus();
      });
      return li;
    }));
    mark();
  };

  // ---------- Add Member: find an employee by nopeg or name ----------
  const addBtn = $(".cs-add");
  const find = $(".cs-find");
  const query = $(".cs-find-input");
  const found = $(".cs-found");
  const note = $(".cs-find-note");
  let turn = 0; // only the latest search counts
  const toggleFind = (on) => {
    find.hidden = !on;
    addBtn.setAttribute("aria-expanded", String(on));
    query.value = "";
    look();
  };
  const add = (p) => {
    // New ones on top, where they are seen
    members.unshift({ id: p.id, name: p.name, unit: p.unit, email: p.email, photo: p.photo || "", role: members.length ? "member" : "leader" });
    drawMembers();
    query.value = "";
    look(p.name + " ditambahkan. Cari lagi untuk menambah yang lain.");
    query.focus();
  };
  async function look(text) {
    const mine = ++turn;
    const q = query.value.trim();
    const people = q ? await window.NEXEmployees.search(q, 6).catch(() => null) : [];
    if (mine !== turn) return;
    found.replaceChildren(...(people || []).map((p) => {
      const li = document.createElement("li");
      const b = document.createElement("button");
      const has = members.some((m) => m.id === p.id);
      b.type = "button";
      b.disabled = has;
      const face = page.avatar(span("cv-avatar", ""), p.photo);
      face.setAttribute("aria-hidden", "true");
      b.append(face, span("cs-who-name", p.name), span("cs-who-about", about(p)), span("cs-found-do", has ? "Sudah member" : "Tambah"));
      b.addEventListener("click", () => add(p));
      li.append(b);
      return li;
    }));
    note.textContent = text || (!q ? "Ketik nopeg atau nama, lalu pilih orangnya. Sementara memakai data contoh."
      : !people ? "Data pegawai tidak bisa dibuka. Coba lagi."
        : people.length ? "" : "Pegawai tidak ditemukan. Coba nopeg atau nama lain.");
  }
  addBtn.addEventListener("click", () => {
    toggleFind(find.hidden);
    if (!find.hidden) query.focus();
  });
  query.addEventListener("input", () => look());
  find.addEventListener("keydown", (e) => {
    const free = [...found.querySelectorAll("button:not(:disabled)")];
    const at = free.indexOf(document.activeElement);
    if (e.key === "Escape") { // closes the search, not the whole panel
      toggleFind(false);
      addBtn.focus();
    } else if (e.key === "ArrowDown") (free[at + 1] || free[at] || query).focus();
    else if (e.key === "ArrowUp") (free[at - 1] || query).focus();
    else if (e.key === "Enter" && e.target === query) { // adds the only match; never saves the form
      if (free.length === 1) free[0].click();
    } else return;
    e.preventDefault();
    e.stopPropagation();
  });

  // ---------- Schedule ----------
  let plan = { regular: [], events: [] }; // see components/communities.js
  let planBefore = "";
  // A short row each; "Edit" opens its fields in place, one at a time
  let opened = null;
  const isPast = (x) => !!x.date && C.lastDay(x) < C.inDays(0);
  // Saved events whose date has passed: apart from the plan, to look at
  // only (deleted after a year, see components/communities.js)
  let archive = [];
  const archiveBox = document.querySelector(".cv-archive"); // a window over this one
  $(".cs-archive").addEventListener("click", () => {
    archiveBox.showModal();
    archiveBox.querySelector(".cv-archive-body").scrollTop = 0;
  });
  archiveBox.querySelector(".cv-dialog-close").addEventListener("click", () => archiveBox.close());
  archiveBox.addEventListener("click", (e) => { if (e.target === archiveBox) archiveBox.close(); }); // beside it
  const summary = (x) => {
    const text = document.createElement("div");
    text.className = "cs-who";
    text.append(span("cs-who-name", x.title.trim() || "Belum diberi nama"), page.when(x), span("cs-who-about", x.place));
    return text;
  };
  const drawArchive = () => {
    $(".cs-archive-count").textContent = "(" + archive.length + ")";
    archiveBox.querySelector(".cs-none").hidden = archive.length > 0;
    archiveBox.querySelector(".cs-slots").replaceChildren(...archive.map((x) => {
      const li = document.createElement("li");
      li.className = "cs-slot-row";
      const text = summary(x);
      if (x.note) text.append(span("cs-who-about cs-slot-note", x.note));
      li.append(text);
      return li;
    }));
  };
  const PAST = "Tanggal ini sudah lewat. Setelah disimpan, acaranya masuk Archive dan tidak bisa diubah lagi.";
  const slotOf = (x) => [...dialog.querySelectorAll(".cs-slots > li")].find((li) => li.planItem === x);
  const openSlot = (x) => {
    opened = x;
    drawSlots("regular");
    drawSlots("events");
  };
  const field = (label, control, cls) => {
    const l = document.createElement("label");
    l.className = "cs-field" + (cls ? " " + cls : "");
    l.append(span("cs-label", label), control);
    return l;
  };
  const drawSlots = (kind) => {
    const ul = $('.cs-slots[data-list="' + kind + '"]');
    ul.replaceChildren(...plan[kind].map((x, i) => {
      const li = document.createElement("li");
      li.planItem = x;
      li.className = "cs-slot";
      const input = (key, type) => {
        const n = document.createElement(type === "long" ? "textarea" : "input");
        if (type === "long") n.rows = 3;
        else n.type = type;
        n.value = x[key] || "";
        if (type === "text") n.maxLength = 80;
        if (type === "long") n.maxLength = 300;
        n.dataset.key = key;
        n.addEventListener("input", () => { x[key] = n.value; });
        return n;
      };
      const select = (key, options, use) => {
        const n = document.createElement("select");
        n.append(...options.map(([v, text]) => new Option(text, v)));
        n.value = x[key];
        n.addEventListener("change", () => { x[key] = use(n.value); });
        return n;
      };
      const del = document.createElement("button");
      del.type = "button";
      del.className = "cs-remove";
      del.setAttribute("aria-label", "Hapus " + (x.title || "jadwal ini"));
      del.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>';
      del.addEventListener("click", () => {
        plan[kind].splice(i, 1);
        drawSlots(kind);
        (ul.querySelectorAll(".cs-remove")[Math.min(i, plan[kind].length - 1)] || $('[data-add="' + kind + '"]')).focus();
      });
      if (x !== opened) {
        li.className = "cs-slot-row";
        const text = summary(x);
        if (isPast(x)) text.append(span("cs-hint", PAST));
        const edit = document.createElement("button");
        edit.type = "button";
        edit.className = "cs-edit";
        edit.textContent = "Edit";
        edit.setAttribute("aria-label", "Edit " + (x.title || "jadwal ini"));
        edit.addEventListener("click", () => {
          openSlot(x);
          const now = slotOf(x);
          now.querySelector("input").focus({ preventScroll: true });
          now.scrollIntoView({ block: "nearest" });
        });
        li.append(text, edit, del);
        return li;
      }
      // Folds the fields again; saving is still "Simpan"
      const done = document.createElement("button");
      done.type = "button";
      done.className = "cs-edit cs-done";
      done.textContent = "OK";
      done.addEventListener("click", () => {
        openSlot(null);
        slotOf(x).querySelector(".cs-edit").focus();
      });
      li.append(field(kind === "events" ? "Nama acara" : "Nama kegiatan", input("title", "text"), "wide"), del);
      if (kind === "events") {
        const date = input("date", "date");
        const past = span("cs-hint cs-past", PAST);
        const check = () => { past.hidden = !isPast(x); };
        // One day, or from – until with the checkbox on
        const until = input("until", "date");
        const first = field("Tanggal", date, "half");
        const last = field("Tanggal selesai", until, "half");
        const more = document.createElement("label");
        more.className = "cs-check full";
        const box = document.createElement("input");
        box.type = "checkbox";
        box.checked = x.until !== undefined;
        more.append(box, "More than one day");
        const range = () => {
          const on = box.checked;
          if (on) x.until = until.value;
          else delete x.until;
          li.classList.toggle("more", on);
          last.hidden = !on;
          first.querySelector(".cs-label").textContent = on ? "Tanggal mulai" : "Tanggal";
          check();
        };
        box.addEventListener("change", range);
        [date, until].forEach((n) => n.addEventListener("input", () => { until.min = date.value; check(); }));
        until.min = date.value;
        range();
        li.append(more, first, last, field("Jam mulai", input("from", "time"), "time"), field("Jam selesai", input("to", "time"), "time"), field("Tempat", input("place", "text"), "full"), field("Keterangan", input("note", "long"), "full"), past);
      } else {
        // One button per day, Monday first; any number of them can be on
        const days = document.createElement("div");
        days.className = "cs-field full";
        days.setAttribute("role", "group");
        days.setAttribute("aria-label", "Hari");
        const row = document.createElement("div");
        row.className = "cs-days";
        row.append(...C.WEEK.map((n, k) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "cs-day";
          b.textContent = C.DAYS[n];
          if (!k) b.dataset.key = "days";
          b.setAttribute("aria-pressed", String(x.days.includes(n)));
          b.addEventListener("click", () => {
            const on = !x.days.includes(n);
            x.days = C.WEEK.filter((d) => (d === n ? on : x.days.includes(d)));
            b.setAttribute("aria-pressed", String(on));
          });
          return b;
        }));
        days.append(span("cs-label", "Hari (bisa lebih dari satu)"), row);
        li.append(days, field("Berulang", select("every", Object.entries(C.EVERY), String), "half"),
          field("Jam mulai", input("from", "time")), field("Jam selesai", input("to", "time")), field("Tempat", input("place", "text"), "full"));
      }
      li.append(done);
      return li;
    }));
  };
  dialog.querySelectorAll("[data-add]").forEach((b) => b.addEventListener("click", () => {
    const kind = b.dataset.add;
    // On top, where it is seen; the page puts them in order
    plan[kind].unshift({ title: "", place: f.place.value.trim(), ...(kind === "events" ? { date: "", note: "" } : { every: "week", days: [] }), from: "", to: "" });
    openSlot(plan[kind][0]);
    slotOf(opened).querySelector("input").focus();
  }));
  // The first thing that is not right: [kind, place in the list, field, why]
  const planWrong = () => {
    for (const kind of ["regular", "events"]) {
      for (const [i, x] of plan[kind].entries()) {
        if (!x.title.trim()) return [kind, i, "title", "Isi namanya, atau hapus jadwal ini."];
        if (kind === "regular" && !x.days.length) return [kind, i, "days", "Pilih minimal satu hari."];
        if (kind === "events" && !x.date) return [kind, i, "date", "Isi tanggal acaranya."];
        if (x.until === "") return [kind, i, "until", "Isi tanggal selesainya, atau matikan More than one day."];
        if (x.until && x.until <= x.date) return [kind, i, "until", "Tanggal selesai harus setelah tanggal mulai."];
        if (x.to && !x.from) return [kind, i, "from", "Isi jam mulainya."];
        if (!x.until && x.to && x.to <= x.from) return [kind, i, "to", "Jam selesai harus setelah jam mulai."];
      }
    }
    return null;
  };

  // ---------- Open, close ----------
  const state = () => JSON.stringify([cover, logo, members, plan, ...["title", "founded", "place", "group", "description", "about"].map((k) => f[k].value)]);
  const open = () => {
    const p = C.get(page.id);
    const d = C.details(p);
    form.reset();
    cover = d.cover;
    logo = p.image || "";
    f.title.value = p.title;
    f.founded.value = d.founded;
    f.place.value = d.place;
    f.group.value = C.category(p);
    f.description.value = p.description || "";
    f.about.value = p.about || "";
    members = d.members.map((m) => ({ id: m.id || "", name: m.name, unit: m.unit || "", email: m.email || "", photo: m.photo || "", role: m.role }));
    plan = JSON.parse(JSON.stringify(d.schedule));
    archive = plan.events.filter(isPast).sort((a, b) => (C.lastDay(a) < C.lastDay(b) ? 1 : C.lastDay(a) > C.lastDay(b) ? -1 : 0));
    plan.events = plan.events.filter((x) => !isPast(x));
    drawArchive();
    planBefore = JSON.stringify(plan);
    openSlot(null);
    drawPictures();
    drawMembers();
    toggleFind(false);
    say("");
    show("look");
    before = state();
    dialog.showModal();
  };
  const close = () => {
    if (state() !== before && !confirm("Perubahan belum disimpan. Tutup saja?")) return;
    dialog.close();
  };
  document.querySelector(".cv-setting").addEventListener("click", open);
  $(".cv-dialog-close").addEventListener("click", close);
  $(".cs-cancel").addEventListener("click", close);
  dialog.addEventListener("cancel", (e) => {
    if (e.target !== dialog) return; // a file window closed without a choice
    e.preventDefault();
    close();
  });
  // A click beside the panel (not one that began inside, e.g. selecting text)
  let outside = false;
  dialog.addEventListener("pointerdown", (e) => { outside = e.target === dialog; });
  dialog.addEventListener("click", (e) => { if (outside && e.target === dialog) close(); });

  // ---------- Save ----------
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (busy) return say("Tunggu, gambar sedang disiapkan.", true);
    const text = (k) => f[k].value.trim();
    const wrong = (tab, field, why) => { show(tab); field.focus(); say(why, true); };
    if (!text("title")) return wrong("look", f.title, "Isi nama komunitasnya.");
    const bad = planWrong();
    if (bad) {
      openSlot(plan[bad[0]][bad[1]]);
      return wrong("plan", slotOf(opened).querySelector('[data-key="' + bad[2] + '"]'), bad[3]);
    }
    const tidy = (list) => list.map((x) => ({ ...x, title: x.title.trim(), place: x.place.trim(), ...(x.note === undefined ? {} : { note: x.note.trim() }) }));
    // The example schedule is not saved as the community's own until changed
    const own = JSON.stringify(plan) !== planBefore ? { schedule: { regular: tidy(plan.regular), events: [...tidy(plan.events), ...archive] } } : {};
    saveBtn.disabled = true;
    try {
      store.update("community", page.id, {
        title: text("title"), image: logo, cover, founded: f.founded.value, place: text("place"),
        group: f.group.value, description: text("description"), about: text("about"),
        members, ...own,
      });
      page.render();
      dialog.close();
      page.toast("Perubahan disimpan.");
    } catch (err) {
      say("Penyimpanan browser penuh. Coba foto yang lebih kecil, atau hapus beberapa post di Manage Content.", true);
    }
    saveBtn.disabled = false;
  });

  // Manage Content ▸ GMF Community ▸ Atur opens the panel at once
  const url = new URL(location.href);
  if (url.searchParams.has("setting")) {
    url.searchParams.delete("setting");
    history.replaceState(null, "", url);
    open();
  }
})();
