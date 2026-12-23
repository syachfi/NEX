/* Manage Content (manage.html, also "Manage Content" beside Add Content on
   each See All page): one tab per section with the list of one's own posts
   (NEXContent.isMine), each with Lihat (where everyone sees it), Edit (the
   form opens in a window; a new picture or video is optional) and Hapus.
   New posts are added with Add Content on the See All pages, so the upload
   form is not shown on this page.
   Storage: components/content-store.js.
   Also runs the form alone, in a <dialog> on each See All page:
   no tabs and no list there; components/post-dialog.js opens it through
   panel.NEXForm and hears "nex-saved" and "nex-cancel". */
(() => {
  const store = window.NEXContent;
  const el = (tag, cls) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    return e;
  };
  const tabs = [...document.querySelectorAll(".mc-tab")];
  const panels = [...document.querySelectorAll(".mc-panel")];

  // Recent Activities ▸ Komunitas: the communities as they are now (they may
  // have been changed on the GMF Community tab)
  const fillCommunities = () => {
    const sel = document.querySelector('.mc-panel[data-kind="activity"] [name="community"]');
    const was = sel.value;
    sel.length = 1;
    NEXCommunities.all().forEach((p) => sel.add(new Option(p.title, p.id)));
    sel.value = was;
    if (sel.selectedIndex < 0) sel.value = "";
  };
  // Employee Activities ▸ Dinas (components/dinas.js). An activity saved
  // with a Dinas no longer in the list keeps it (added to its form only).
  const fillDinas = (panel, keep) => {
    const sel = panel.querySelector('[name="dinas"]');
    if (!sel || !window.NEXDinas) return;
    sel.length = 1;
    NEXDinas.all.forEach((d) => sel.add(new Option(d, d)));
    if (keep && !NEXDinas.all.includes(keep)) sel.add(new Option(keep, keep));
  };

  // Hidden, for making example posts: manage.html?export downloads every
  // post of this browser (pictures included) as nex-posts.json. No button.
  if (document.querySelector(".mc-tabs") && new URLSearchParams(location.search).has("export")) {
    const a = el("a");
    a.href = URL.createObjectURL(new Blob([localStorage.getItem("nex-content-v1") || "{}"], { type: "application/json" }));
    a.download = "nex-posts.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  // ---------- Sections (the open one is kept in ?tab=… for reloads) ----------
  // Grouped by main menu (.mc-group): its button opens a dropdown of its
  // sections; the group of the open section is underlined and shows the
  // section's name beside the menu's.
  const groups = [...document.querySelectorAll(".mc-group")];
  const shut = () => groups.forEach((g) => {
    g.querySelector(".mc-group-menu").hidden = true;
    g.querySelector(".mc-group-btn").setAttribute("aria-expanded", "false");
  });
  groups.forEach((g) => {
    const btn = g.querySelector(".mc-group-btn");
    const now = el("span", "mc-group-now");
    btn.querySelector("svg").before(now);
    btn.addEventListener("click", () => {
      const open = g.querySelector(".mc-group-menu").hidden;
      shut();
      if (!open) return;
      g.querySelector(".mc-group-menu").hidden = false;
      btn.setAttribute("aria-expanded", "true");
      (g.querySelector('.mc-tab[aria-current="true"]') || g.querySelector(".mc-tab")).focus();
    });
  });
  document.addEventListener("click", (e) => { if (!e.target.closest(".mc-group")) shut(); });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const g = groups.find((x) => !x.querySelector(".mc-group-menu").hidden);
    if (!g) return;
    shut();
    g.querySelector(".mc-group-btn").focus();
  });
  const show = (name) => {
    if (name === "activity") fillCommunities();
    tabs.forEach((t) => t.setAttribute("aria-current", String(t.dataset.tab === name)));
    groups.forEach((g) => {
      const tab = g.querySelector('.mc-tab[aria-current="true"]');
      g.classList.toggle("on", !!tab);
      g.querySelector(".mc-group-now").textContent = tab ? tab.textContent : "";
    });
    panels.forEach((p) => { p.hidden = p.id !== "panel-" + name; });
    const url = new URL(location.href);
    url.searchParams.set("tab", name);
    history.replaceState(null, "", url);
  };
  tabs.forEach((t) => t.addEventListener("click", () => { shut(); show(t.dataset.tab); }));
  const start = new URLSearchParams(location.search).get("tab");
  if (tabs.length) show(tabs.some((t) => t.dataset.tab === start) ? start : tabs[0].dataset.tab);

  const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  // Per section: its text fields, which of them is the title / second line
  // in the list, the list picture's shape, the "fill in" message, and
  // whether it takes a video (Inspirational Stories) instead of a picture.
  const KINDS = {
    article:       { fields: ["title", "body"],    main: "title", sub: "body",    thumb: "article", missing: "Isi judul dan isi artikelnya.", byAccount: true },
    // GMF Community (NEX Community): logo (may be empty), name, category. setting: edited
    // with Setting on its own page instead of in this form
    community:     { fields: ["title", "group"], setting: true, main: "title", sub: "community", thumb: "logo", missing: "Isi nama dan pilih kategori komunitasnya.", imageOptional: true },
    // Recent Activities (NEX Community): the same as Article
    activity:      { fields: ["title", "community", "body"], optional: ["community"],    main: "title", sub: "body",    thumb: "article", missing: "Isi judul dan isinya.", byAccount: true },
    // Employee Activities (NEX Community): the same, each of one Dinas
    employee:      { fields: ["title", "dinas", "body"], main: "title", sub: "body", thumb: "article", missing: "Isi judul, pilih Dinas, dan isinya.", byAccount: true },
    bestPractice:  { fields: ["caption", "description"], optional: ["description"], main: "caption", sub: "byline", thumb: "bp", missing: "Isi caption-nya.", byAccount: true },
    inspirational: { fields: ["title", "description"], optional: ["description"], main: "title", sub: "byline", thumb: "is", missing: "Isi judulnya.", video: true, byAccount: true },
    // Retirement Stories: videos like Inspirational. "Diunggah oleh" is typed
    // (free text, not the account), so it can be in the name of a unit or
    // division
    retirement: { fields: ["title", "uploader", "description"], optional: ["description"], main: "title", sub: "byline", thumb: "is", missing: "Isi judul dan Diunggah oleh.", video: true },
  };

  // Manage Content: where a post opens ("Lihat") and its section's See All
  const VIEW = {
    article: "article-view.html?id=", bestPractice: "best-practice.html?id=", inspirational: "inspirational.html?id=",
    retirement: "retirement.html?id=", activity: "activity-view.html?id=", employee: "employee-view.html?id=", community: "community-view.html?id=",
  };
  const SEE_ALL = {
    article: "article.html", bestPractice: "best-practice.html", inspirational: "inspirational.html",
    retirement: "retirement.html", activity: "activity.html", employee: "employee.html", community: "gmf-community.html",
  };
  // A note at the bottom of the page after a change (Manage Content)
  let toastBox = null, toastHide = null;
  const toast = (text) => {
    if (!toastBox) {
      toastBox = el("p", "mc-toast");
      toastBox.setAttribute("role", "status");
      document.body.append(toastBox);
    }
    toastBox.textContent = text;
    toastBox.classList.add("on");
    clearTimeout(toastHide);
    toastHide = setTimeout(() => toastBox.classList.remove("on"), 2600);
  };

  // ---------- One panel per section ----------
  panels.forEach((panel) => {
    const kind = panel.dataset.kind; // a key of KINDS
    const conf = KINDS[kind];
    // Where the posts show: NEX Community for Recent Activities, else NEX Learning
    const PAGE = kind === "activity" || kind === "community" || kind === "employee" ? "NEX Community" : "NEX Learning";
    fillDinas(panel);
    const inDialog = !!panel.closest("dialog");
    const tell = (name, detail) => panel.dispatchEvent(new CustomEvent(name, { detail }));
    const form = panel.querySelector(".mc-form");
    const drop = form.querySelector(".mc-drop");
    const file = form.querySelector('input[type="file"]');
    const preview = form.querySelector(".mc-drop-preview");
    const msg = form.querySelector(".mc-msg");
    const submit = form.querySelector(".mc-submit");
    const list = panel.querySelector(".mc-list");
    const empty = panel.querySelector(".mc-empty");
    const count = panel.querySelector(".mc-count");
    // On the Manage Content page: only the list of one's own posts (new
    // ones are added with Add Content on each See All page); Edit opens the
    // form in a window (a <dialog> kept in the panel)
    const onPage = !inDialog && !!list;
    let editBox = null;
    if (onPage) {
      panel.classList.add("mc-panel--list");
      editBox = el("dialog", "mc-dialog");
      editBox.innerHTML = '<button class="mc-dialog-close" type="button" aria-label="Tutup"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button><div class="mc-dialog-body"></div>';
      editBox.querySelector(".mc-dialog-body").append(form);
      panel.append(editBox);
      const head = panel.querySelector(".mc-uploads-head .mc-form-title");
      if (head) head.firstChild.textContent = "Konten saya ";
      const view = panel.querySelector(".mc-view");
      if (view) { view.href = SEE_ALL[kind]; view.textContent = "Buka See All"; }
    }
    let image = null;    // picture, or the video's still frame
    let video = null;    // video file (Inspirational Stories)
    let duration = 0;
    let editing = null;  // the post being edited, or null when uploading a new one
    const MAX_MB = 300;
    const formTitle = form.querySelector(".mc-form-title");
    const newTitle = formTitle.textContent;
    const submitText = submit.textContent;
    // "Batal" next to the button, only while editing
    const cancel = el("button", "mc-cancel");
    cancel.type = "button";
    cancel.textContent = "Batal";
    cancel.hidden = !inDialog && !onPage;
    submit.before(cancel);

    // Progress while uploading: a bar and "45% · 120 MB dari 270 MB"
    const prog = el("div", "mc-progress");
    prog.hidden = true;
    prog.setAttribute("role", "progressbar");
    prog.setAttribute("aria-valuemin", "0");
    prog.setAttribute("aria-valuemax", "100");
    prog.innerHTML = '<div class="mc-progress-top"><span class="mc-progress-label"></span><span class="mc-progress-pct"></span></div><div class="mc-progress-track"><div class="mc-progress-fill"></div></div>';
    form.querySelector(".mc-actions").before(prog);
    const mb = (b) => (!b ? "0" : b / 1048576 >= 10 ? Math.round(b / 1048576) : (b / 1048576).toFixed(1)) + " MB";
    const progress = (label, done, total) => {
      const pct = total ? Math.round((done / total) * 100) : 0;
      prog.hidden = false;
      prog.querySelector(".mc-progress-label").textContent = label;
      prog.querySelector(".mc-progress-pct").textContent = pct + "%" + (total > 1048576 ? ` · ${mb(done)} dari ${mb(total)}` : "");
      prog.querySelector(".mc-progress-fill").style.width = pct + "%";
      prog.setAttribute("aria-valuenow", String(pct));
      prog.classList.toggle("done", pct >= 100);
    };
    const hideProgress = (later) => setTimeout(() => { prog.hidden = true; }, later ? 2500 : 0);

    // The post's date is the day it is uploaded: no date field
    const say = (text, bad) => {
      msg.textContent = text;
      msg.classList.toggle("bad", !!bad);
    };

    // ---------- Picking a file: checks, "Menyiapkan…", errors in the drop area ----------
    const VIDEO_EXT = /\.(mp4|m4v|webm|mov)$/i;
    const IMAGE_EXT = /\.(jpe?g|png|webp|gif|avif|bmp)$/i;
    const FORMATS = conf.video ? "MP4, WebM atau MOV" : "JPG, PNG atau WebP";
    const dropErr = el("div", "mc-drop-error");
    dropErr.setAttribute("role", "alert");
    dropErr.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" /><path d="M12 7.5v5.5M12 16.4v.1" /></svg><div><strong></strong><span></span></div>';
    const busyNote = el("div", "mc-drop-busy");
    busyNote.innerHTML = '<span class="mc-spinner" aria-hidden="true"></span><span class="mc-busy-text">' + (conf.video ? "Menyiapkan video…" : "Menyiapkan gambar…") + '</span><span class="mc-busy-pct">0%</span><span class="mc-busy-track"><span class="mc-busy-fill"></span></span>';
    const busyProgress = (pct, done, total) => {
      busyNote.querySelector(".mc-busy-pct").textContent = Math.floor(pct) + "%" + (total > 1048576 ? ` · ${sizeText(done)} dari ${sizeText(total)}` : "");
      busyNote.querySelector(".mc-busy-fill").style.width = pct + "%";
    };
    // Read the whole file in 8 MB pieces (0–90%): a file still in the cloud
    // (OneDrive, Google Drive for desktop, a network folder) is fetched now,
    // so the % follows the download; it also proves the file reads to the end.
    const PIECE = 8 * 1048576;
    const readThrough = async (f, pick) => {
      for (let at = 0; at < f.size; at += PIECE) {
        if (pick !== picking) return;
        const end = Math.min(f.size, at + PIECE);
        await f.slice(at, end).arrayBuffer();
        busyProgress((end / f.size) * 90, end, f.size);
      }
    };
    drop.append(dropErr, busyNote);
    const showError = (title, detail) => {
      dropErr.querySelector("strong").textContent = title;
      dropErr.querySelector("span").textContent = (detail || "") + (image ? (conf.video ? " Video" : " Gambar") + " sebelumnya tetap dipakai." : "");
      drop.classList.add("error");
      say("");
    };
    const clearError = () => drop.classList.remove("error");
    const kindOf = (f) =>
      f.type.startsWith("video/") || (!f.type && VIDEO_EXT.test(f.name)) ? "video"
        : f.type.startsWith("image/") || (!f.type && IMAGE_EXT.test(f.name)) ? "image" : "other";
    const sizeText = (b) => (!b ? "0" : b / 1048576 >= 10 ? Math.round(b / 1048576) : (b / 1048576).toFixed(1)) + " MB";
    let picking = 0; // the latest pick wins if several overlap

    const usePicture = async (f, extra) => {
      if (!f) return;
      const pick = ++picking;
      clearError();
      say(extra || "");
      const k = kindOf(f);
      // A wrong file never replaces the one already chosen
      if (conf.video && k !== "video") {
        return showError(k === "image" ? "Ini file gambar, bukan video." : "Format file tidak didukung.", `Gunakan video ${FORMATS}.`);
      }
      if (!conf.video && k !== "image") {
        return showError(k === "video" ? "Ini file video, bukan gambar." : "Format file tidak didukung.", `Gunakan gambar ${FORMATS}.`);
      }
      if (conf.video && f.size > MAX_MB * 1048576) {
        return showError(`Video terlalu besar (${sizeText(f.size)}).`, `Maksimal ${MAX_MB} MB. Perkecil atau potong videonya dulu.`);
      }
      if (!f.size) return showError("File kosong (0 byte).", "Coba ekspor ulang filenya.");
      // "Menyiapkan…" only if it takes a moment, so small files don't flicker
      busyProgress(0, 0, f.size);
      const slow = setTimeout(() => drop.classList.add("loading"), 300);
      try {
        try {
          await readThrough(f, pick);
        } catch (e) {
          throw new Error("unreadable");
        }
        if (pick !== picking) return;
        // 90–100%: cover picture and length
        const got = conf.video ? await store.readVideo(f) : { image: await store.readImage(f) };
        busyProgress(100, f.size, f.size);
        if (pick !== picking) return;
        image = got.image;
        duration = got.duration || 0;
        video = conf.video ? f : null;
        preview.src = image;
        preview.hidden = false;
        drop.classList.add("has-image");
        drop.dataset.duration = conf.video ? store.formatDuration(duration) : "";
      } catch (e) {
        if (pick !== picking) return;
        const why = (e && e.message) || "";
        if (why === "unreadable") showError("File tidak bisa dibaca sampai selesai.", "Mungkin masih terunduh dari cloud atau koneksinya terputus. Coba lagi, atau simpan filenya ke komputer dulu.");
        else if (!conf.video) showError("Gambar tidak bisa dibuka.", "File mungkin rusak. Coba simpan ulang sebagai JPG atau PNG.");
        else if (why === "no-picture") showError("Video ini tidak punya gambar (hanya suara).", "Pilih file video yang berisi gambar.");
        else if (why === "timeout") showError("Video terlalu lama dibaca.", "File mungkin rusak. Coba ekspor ulang sebagai MP4.");
        else showError("Video tidak bisa diputar di browser.", "Biasanya karena format HEVC (misalnya dari iPhone) atau file rusak. Simpan ulang sebagai MP4 (H.264).");
      } finally {
        clearTimeout(slow);
        if (pick === picking) drop.classList.remove("loading");
      }
    };
    file.addEventListener("change", () => {
      const f = file.files[0];
      file.value = ""; // so picking the same file again still works
      usePicture(f);
    });
    ["dragenter", "dragover"].forEach((t) => drop.addEventListener(t, (e) => {
      e.preventDefault();
      drop.classList.add("dragging");
    }));
    ["dragleave", "drop"].forEach((t) => drop.addEventListener(t, () => drop.classList.remove("dragging")));
    drop.addEventListener("drop", (e) => {
      e.preventDefault();
      const files = [...e.dataTransfer.files];
      if (!files.length) return showError("Yang di-drop bukan file.", `Tarik file ${conf.video ? "video" : "gambar"} dari folder komputer.`);
      usePicture(files[0], files.length > 1 ? `${files.length} file di-drop, hanya file pertama yang dipakai.` : "");
    });

    const reset = () => {
      picking++; // a picture still being prepared is dropped
      form.reset();
      image = video = null;
      duration = 0;
      drop.dataset.duration = "";
      preview.hidden = true;
      preview.removeAttribute("src");
      drop.classList.remove("has-image");
      clearError();
    };

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const text = Object.fromEntries(conf.fields.map((k) => [k, form.elements[k].value.trim()]));
      if (drop.classList.contains("loading")) return say(conf.video ? "Tunggu, video sedang disiapkan." : "Tunggu, gambar sedang disiapkan.", true);
      if (!image && !conf.imageOptional) return say(conf.video ? "Pilih video dulu." : "Pilih gambar dulu.", true);
      const missing = Object.entries(text).find(([k, v]) => !v && !(conf.optional || []).includes(k));
      if (missing) return say(conf.missing, true);
      submit.disabled = cancel.disabled = true;
      form.classList.add("busy");
      say("");
      if (editing) {
        await saveEdit(text);
        form.classList.remove("busy");
        submit.disabled = cancel.disabled = false;
        return;
      }
      let post = null;
      try {
        // Article, Best Practice and Inspirational Stories: name and unit
        // come from the signed-in account
        const who = conf.byAccount ? { name: store.account.name, unit: store.account.unit } : {};
        if (conf.video) {
          const size = video.size;
          progress("Mengunggah video…", 0, size);
          post = store.add(kind, { date: today(), image, ...who, ...text, duration, video: true });
          await store.putVideo(post.id, video, (done) => progress("Mengunggah video…", done, size));
        } else {
          progress("Mengunggah gambar…", 0, 1);
          post = store.add(kind, { date: today(), image, ...who, ...text });
        }
        progress("Selesai", 1, 1);
        reset();
        render();
        say("Ter-upload. Sudah tampil di " + PAGE + ".");
        hideProgress(!inDialog);
        tell("nex-saved", "add");
      } catch (err) {
        if (post) store.remove(kind, post.id);
        hideProgress();
        say("Penyimpanan browser penuh. Hapus beberapa post lalu coba lagi.", true);
      }
      form.classList.remove("busy");
      submit.disabled = cancel.disabled = false;
    });

    // ---------- Edit ----------
    // The post fills the form (its picture or video still frame in the drop
    // area); "Simpan perubahan" keeps the new text (the upload date stays) and, if one was
    // picked, the new picture or video. "Batal" goes back to a new upload.
    const startEdit = (p) => {
      reset();
      editing = p;
      if (kind === "employee") fillDinas(panel, p.dinas);
      conf.fields.forEach((k) => {
        // Older Retirement posts showed the account instead of a typed
        // "Diunggah oleh": that is filled in, so Edit can save them
        const old = k === "uploader" ? [p.name, p.unit].filter(Boolean).join(" · ") : "";
        form.elements[k].value = (k === "body" ? p.body || p.summary : p[k]) || old || "";
      });
      image = p.image || null;
      duration = p.duration || 0;
      // (A community may have no logo yet: then the empty drop area shows)
      if (image) {
        preview.src = image;
        preview.hidden = false;
        drop.classList.add("has-image");
      }
      drop.dataset.duration = conf.video ? store.formatDuration(duration) : "";
      formTitle.textContent = "Edit " + newTitle.replace(/^(Upload|Tambah) /, "");
      submit.textContent = "Simpan perubahan";
      cancel.hidden = false;
      form.classList.add("editing");
      say(conf.video ? "Pilih video baru hanya kalau mau mengganti videonya." : "Pilih gambar baru hanya kalau mau menggantinya.");
      render();
      if (onPage) {
        editBox.showModal();
        editBox.querySelector(".mc-dialog-body").scrollTop = 0;
        keep();
      } else if (!inDialog) form.scrollIntoView({ behavior: "smooth", block: "start" });
      form.elements[conf.fields[0]].focus({ preventScroll: true });
    };
    const stopEdit = () => {
      editing = null;
      reset();
      formTitle.textContent = newTitle;
      submit.textContent = submitText;
      cancel.hidden = !inDialog && !onPage;
      form.classList.remove("editing");
      if (onPage && editBox.open) editBox.close();
      render();
    };
    // Manage Content: closing the edit window (Batal, ×, Esc, a click beside
    // it) asks first if something was changed
    const closeEdit = () => {
      if (form.classList.contains("busy")) return;
      if (dirtyNow() && !confirm("Perubahan belum disimpan. Tutup saja?")) return;
      stopEdit();
      say("");
    };
    if (onPage) {
      editBox.querySelector(".mc-dialog-close").addEventListener("click", closeEdit);
      editBox.addEventListener("cancel", (e) => {
        if (e.target !== editBox) return;
        e.preventDefault();
        closeEdit();
      });
      let outside = false;
      editBox.addEventListener("pointerdown", (e) => { outside = e.target === editBox; });
      editBox.addEventListener("click", (e) => { if (outside && e.target === editBox) closeEdit(); });
    }
    cancel.addEventListener("click", () => {
      if (inDialog) return tell("nex-cancel");
      if (onPage) return closeEdit();
      stopEdit();
      say("");
    });
    // For components/post-dialog.js
    const state = () => JSON.stringify(conf.fields.map((k) => form.elements[k].value));
    let opened = { text: "", image: null };
    const keep = () => { opened = { text: state(), image }; };
    const dirtyNow = () => state() !== opened.text || image !== opened.image || !!video;
    const ready = () => {
      if (kind === "activity") fillCommunities();
      if (kind === "employee") fillDinas(panel);
    };
    panel.NEXForm = {
      // preset: fields already filled in, e.g. { community: id }
      add: (preset) => {
        ready();
        stopEdit();
        say("");
        Object.entries(preset || {}).forEach(([k, v]) => { form.elements[k].value = v; });
        keep();
        form.elements[conf.fields[0]].focus();
      },
      edit: (p) => { ready(); startEdit(p); keep(); },
      dirty: dirtyNow,
      busy: () => form.classList.contains("busy"),
    };
    const saveEdit = async (text) => {
      const id = editing.id;
      const changes = { image, ...text };
      // A post saved before it kept who posted it gets the account's
      if (conf.byAccount && !editing.name && !editing.author) Object.assign(changes, { name: store.account.name, unit: store.account.unit });
      try {
        if (conf.video && video) {
          // New video: saved under a new key first, the old one removed after
          const oldKey = editing.videoKey || id;
          const key = id + "-" + Date.now().toString(36);
          const size = video.size;
          progress("Mengunggah video baru…", 0, size);
          try {
            await store.putVideo(key, video, (done) => progress("Mengunggah video baru…", done, size));
          } catch (e) {
            store.deleteVideo(key).catch(() => {});
            throw e;
          }
          store.update(kind, id, { ...changes, duration, videoKey: key, videoSrc: undefined });
          store.deleteVideo(oldKey).catch(() => {});
        } else {
          progress("Menyimpan…", 0, 1);
          store.update(kind, id, changes);
        }
        progress("Selesai", 1, 1);
        hideProgress(!inDialog && !onPage);
        stopEdit();
        say("Perubahan disimpan. Sudah tampil di " + PAGE + ".");
        if (onPage) toast("Perubahan disimpan.");
        tell("nex-saved", "edit");
      } catch (err) {
        hideProgress();
        say("Penyimpanan browser penuh. Hapus beberapa post lalu coba lagi.", true);
      }
    };

    const render = () => {
      if (!list) return; // the form alone, in a dialog
      const posts = store.list(kind).filter((p) => store.isMine(kind, p));
      list.textContent = "";
      count.textContent = posts.length ? `(${posts.length})` : "";
      empty.hidden = posts.length > 0;
      posts.forEach((p) => {
        const li = document.createElement("li");
        li.className = "mc-item" + (editing && editing.id === p.id ? " editing" : "");
        const thumb = document.createElement("div");
        thumb.className = "mc-item-thumb mc-item-thumb--" + conf.thumb;
        if (p.image) {
          const img = document.createElement("img");
          img.src = p.image;
          img.alt = "";
          thumb.appendChild(img);
        }
        if (p.video) thumb.dataset.duration = store.formatDuration(p.duration);
        const body = document.createElement("div");
        body.className = "mc-item-body";
        const date = document.createElement("p");
        date.className = "mc-item-date";
        date.textContent = store.formatDate(p.date);
        const title = document.createElement("p");
        title.className = "mc-item-title";
        title.textContent = p[conf.main];
        body.append(date, title);
        if (conf.sub) {
          const sub = document.createElement("p");
          sub.className = "mc-item-desc";
          // "byline": name · unit (older videos kept a typed "author");
          // older articles kept a "summary"
          const byline = p.uploader ? "Diunggah oleh " + p.uploader : [p.name, p.unit].filter(Boolean).join(" · ") || p.author || "Tanpa nama";
          // "community": its category, then the note
          const inGroup = () => [NEXCommunities.CATEGORIES[NEXCommunities.category(p)], p.description].filter(Boolean).join(" · ");
          sub.textContent = (conf.sub === "community" ? inGroup() : conf.sub === "byline" ? byline : conf.sub === "body" && window.NEXRich ? NEXRich.toText(p.body || p.summary) : p[conf.sub] || p.summary || "").replace(/\s+/g, " "); // older articles kept a "summary"
          body.appendChild(sub);
        }
        const del = document.createElement("button");
        del.type = "button";
        del.className = "mc-delete";
        del.textContent = "Hapus";
        del.setAttribute("aria-label", "Hapus " + title.textContent);
        del.addEventListener("click", () => {
          if (!confirm("Hapus post ini dari " + PAGE + "?")) return;
          store.remove(kind, p.id);
          if (editing && editing.id === p.id) stopEdit();
          render();
          say("");
          if (onPage) toast("Sudah dihapus.");
        });
        // "Lihat": the post where everyone sees it
        const look = el("a", "mc-edit mc-look");
        look.href = VIEW[kind] + encodeURIComponent(p.id);
        look.textContent = "Lihat";
        look.setAttribute("aria-label", "Lihat " + title.textContent);
        const edit = document.createElement(conf.setting ? "a" : "button");
        edit.className = "mc-edit";
        if (conf.setting) {
          edit.href = NEXCommunities.href(p.id) + "&setting";
          edit.textContent = "Atur";
          edit.setAttribute("aria-label", "Atur " + title.textContent);
        } else {
          edit.type = "button";
          edit.textContent = editing && editing.id === p.id ? "Sedang diedit" : "Edit";
          edit.disabled = !!(editing && editing.id === p.id);
          edit.setAttribute("aria-label", "Edit " + title.textContent);
          edit.addEventListener("click", () => startEdit(p));
        }
        const actions = document.createElement("div");
        actions.className = "mc-item-actions";
        actions.append(look, edit, del);
        li.append(thumb, body, actions);
        list.appendChild(li);
      });
    };
    render();
  });
})();
