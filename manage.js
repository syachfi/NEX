/* Manage Content (manage.html): Article / Best Practice tabs, the upload
   form of each, and the list of posts uploaded so far (with delete).
   Storage: components/content-store.js. */
(() => {
  const store = window.NEXContent;
  const tabs = [...document.querySelectorAll(".mc-tab")];
  const panels = [...document.querySelectorAll(".mc-panel")];

  // ---------- Tabs (the open one is kept in ?tab=… for reloads) ----------
  const show = (name) => {
    tabs.forEach((t) => {
      const on = t.dataset.tab === name;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach((p) => { p.hidden = p.id !== "panel-" + name; });
    const url = new URL(location.href);
    url.searchParams.set("tab", name);
    history.replaceState(null, "", url);
  };
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => show(t.dataset.tab));
    t.addEventListener("keydown", (e) => {
      const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!step) return;
      const next = tabs[(i + step + tabs.length) % tabs.length];
      next.focus();
      show(next.dataset.tab);
    });
  });
  const start = new URLSearchParams(location.search).get("tab");
  show(tabs.some((t) => t.dataset.tab === start) ? start : tabs[0].dataset.tab);

  const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  // ---------- One panel per section ----------
  panels.forEach((panel) => {
    const kind = panel.dataset.kind; // "article" | "bestPractice"
    const form = panel.querySelector(".mc-form");
    const drop = form.querySelector(".mc-drop");
    const file = form.querySelector('input[type="file"]');
    const preview = form.querySelector(".mc-drop-preview");
    const msg = form.querySelector(".mc-msg");
    const submit = form.querySelector(".mc-submit");
    const list = panel.querySelector(".mc-list");
    const empty = panel.querySelector(".mc-empty");
    const count = panel.querySelector(".mc-count");
    let image = null;

    form.elements.date.value = today();

    const say = (text, bad) => {
      msg.textContent = text;
      msg.classList.toggle("bad", !!bad);
    };

    const usePicture = async (f) => {
      if (!f) return;
      if (!f.type.startsWith("image/")) return say("File harus berupa gambar.", true);
      say("Menyiapkan gambar…");
      try {
        image = await store.readImage(f);
        preview.src = image;
        preview.hidden = false;
        drop.classList.add("has-image");
        say("");
      } catch (e) {
        image = null;
        say("Gambar tidak bisa dibaca. Coba file lain.", true);
      }
    };
    file.addEventListener("change", () => usePicture(file.files[0]));
    ["dragenter", "dragover"].forEach((t) => drop.addEventListener(t, (e) => {
      e.preventDefault();
      drop.classList.add("dragging");
    }));
    ["dragleave", "drop"].forEach((t) => drop.addEventListener(t, () => drop.classList.remove("dragging")));
    drop.addEventListener("drop", (e) => {
      e.preventDefault();
      usePicture(e.dataTransfer.files[0]);
    });

    const reset = () => {
      form.reset();
      form.elements.date.value = today();
      image = null;
      preview.hidden = true;
      preview.removeAttribute("src");
      drop.classList.remove("has-image");
    };

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = kind === "article"
        ? { title: form.elements.title.value.trim(), summary: form.elements.summary.value.trim() }
        : { caption: form.elements.caption.value.trim() };
      if (!image) return say("Pilih gambar dulu.", true);
      if (!form.elements.date.value) return say("Isi tanggalnya.", true);
      const missing = Object.entries(text).find(([, v]) => !v);
      if (missing) return say(kind === "article" ? "Isi judul dan ringkasannya." : "Isi caption-nya.", true);
      submit.disabled = true;
      try {
        store.add(kind, { date: form.elements.date.value, image, ...text });
        reset();
        render();
        say("Ter-upload. Sudah tampil di NEX Learning.");
      } catch (err) {
        say("Penyimpanan browser penuh. Hapus beberapa post lalu coba lagi.", true);
      }
      submit.disabled = false;
    });

    const render = () => {
      const posts = store.list(kind);
      list.textContent = "";
      count.textContent = posts.length ? `(${posts.length})` : "";
      empty.hidden = posts.length > 0;
      posts.forEach((p) => {
        const li = document.createElement("li");
        li.className = "mc-item";
        const thumb = document.createElement("div");
        thumb.className = "mc-item-thumb mc-item-thumb--" + (kind === "article" ? "article" : "bp");
        const img = document.createElement("img");
        img.src = p.image;
        img.alt = "";
        thumb.appendChild(img);
        const body = document.createElement("div");
        body.className = "mc-item-body";
        const date = document.createElement("p");
        date.className = "mc-item-date";
        date.textContent = store.formatDate(p.date);
        const title = document.createElement("p");
        title.className = "mc-item-title";
        title.textContent = kind === "article" ? p.title : p.caption;
        body.append(date, title);
        if (kind === "article") {
          const sum = document.createElement("p");
          sum.className = "mc-item-desc";
          sum.textContent = p.summary;
          body.appendChild(sum);
        }
        const del = document.createElement("button");
        del.type = "button";
        del.className = "mc-delete";
        del.textContent = "Hapus";
        del.setAttribute("aria-label", "Hapus " + title.textContent);
        del.addEventListener("click", () => {
          if (!confirm("Hapus post ini dari NEX Learning?")) return;
          store.remove(kind, p.id);
          render();
          say("");
        });
        li.append(thumb, body, del);
        list.appendChild(li);
      });
    };
    render();
  });
})();
