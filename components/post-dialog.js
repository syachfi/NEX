/*
 * NEXPostDialog — adding, editing and deleting posts on a "See All" page
 * (Article, Best Practice, Inspirational and Retirement Stories, Recent
 * Activities, GMF Community).
 *
 * The page holds <dialog class="mc-dialog"> with the section's upload form
 * (.mc-panel, the same form as on Manage Content, run by manage.js), so load
 * manage.css, and manage.js before this file. The page's "Add Content"
 * button (.ap-add) opens it.
 *
 *   NEXPostDialog.preset = {}  → fields filled in on adding, e.g. { community }
 *   NEXPostDialog.add()        → opens the empty form
 *   NEXPostDialog.edit(post)   → opens the form filled with a post
 *   NEXPostDialog.wrap(card, post, settingHref) → the card with a "⋯" button:
 *                                Edit (or a link "Setting") and Hapus
 *   NEXPostDialog.onChange = (what) => …   after "add", "edit" or "delete"
 */
window.NEXPostDialog = (() => {
  const dialog = document.querySelector(".mc-dialog");
  const panel = dialog && dialog.querySelector(".mc-panel");
  const form = panel && panel.NEXForm;
  if (!form) return null;
  const api = { onChange: () => {}, preset: null };

  const toastBox = document.createElement("p");
  toastBox.className = "mc-toast";
  toastBox.setAttribute("role", "status");
  document.body.append(toastBox);
  let hide = null;
  const toast = (text) => {
    toastBox.textContent = text;
    toastBox.classList.add("on");
    clearTimeout(hide);
    hide = setTimeout(() => toastBox.classList.remove("on"), 2600);
  };

  // ---------- The form ----------
  const open = (post) => {
    dialog.showModal();
    if (post) form.edit(post);
    else form.add(api.preset);
    dialog.querySelector(".mc-dialog-body").scrollTop = 0;
  };
  const close = () => {
    if (form.busy()) return; // still saving
    if (form.dirty() && !confirm("Perubahan belum disimpan. Tutup saja?")) return;
    dialog.close();
  };
  api.add = () => open(null);
  api.edit = (post) => open(post);
  const addBtn = document.querySelector(".ap-add");
  if (addBtn) addBtn.addEventListener("click", api.add);
  // Beside it, "Manage Content": one's own posts of this section, on the
  // Manage Content page (its tab: manage.html?tab=…), to view, edit or delete
  if (addBtn) {
    const kind = panel.dataset.kind;
    const tab = kind === "bestPractice" ? "best-practice" : kind;
    const actions = document.createElement("div");
    actions.className = "ap-actions";
    const link = document.createElement("a");
    link.className = "ap-manage";
    link.href = "manage.html?tab=" + tab;
    link.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10" /></svg><span>Manage Content</span>';
    addBtn.replaceWith(actions);
    actions.append(link, addBtn);
  }
  dialog.querySelector(".mc-dialog-close").addEventListener("click", close);
  panel.addEventListener("nex-cancel", close);
  panel.addEventListener("nex-saved", (e) => {
    dialog.close();
    toast(e.detail === "add" ? "Berhasil ditambahkan." : "Perubahan disimpan.");
    api.onChange(e.detail);
  });
  dialog.addEventListener("cancel", (e) => {
    if (e.target !== dialog) return; // a file window closed without a choice
    e.preventDefault();
    close();
  });
  // A click beside the panel (not one that began inside, e.g. selecting text)
  let outside = false;
  dialog.addEventListener("pointerdown", (e) => { outside = e.target === dialog; });
  dialog.addEventListener("click", (e) => { if (outside && e.target === dialog) close(); });

  // ---------- "⋯" on a card ----------
  let opened = null; // the menu that is open
  const shut = () => {
    if (!opened) return;
    opened.querySelector(".mc-more-list").hidden = true;
    opened.querySelector(".mc-more-btn").setAttribute("aria-expanded", "false");
    opened = null;
  };
  document.addEventListener("click", (e) => { if (opened && !opened.contains(e.target)) shut(); });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !opened) return;
    const btn = opened.querySelector(".mc-more-btn");
    shut();
    btn.focus();
  });

  const menu = (post, settingHref) => {
    const name = post.title || post.caption || "post ini";
    const box = document.createElement("div");
    box.className = "mc-more";
    box.innerHTML =
      '<button class="mc-more-btn" type="button" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg></button>' +
      '<div class="mc-more-list" hidden>' + (settingHref ? '<a>Setting</a>' : '<button type="button">Edit</button>') + '<button class="mc-more-del" type="button">Hapus</button></div>';
    const [btn, edit, del] = box.querySelectorAll("button, a");
    btn.setAttribute("aria-label", (settingHref ? "Setting" : "Edit") + " atau hapus " + name);
    btn.addEventListener("click", () => {
      const was = opened === box;
      shut();
      if (was) return;
      opened = box;
      box.querySelector(".mc-more-list").hidden = false;
      btn.setAttribute("aria-expanded", "true");
    });
    if (settingHref) edit.href = settingHref;
    else edit.addEventListener("click", () => { shut(); open(post); });
    del.addEventListener("click", () => {
      shut();
      if (!confirm("Hapus \"" + name + "\"?")) return;
      window.NEXContent.remove(panel.dataset.kind, post.id);
      toast("Sudah dihapus.");
      api.onChange("delete");
    });
    return box;
  };
  api.wrap = (card, post, settingHref) => {
    const item = document.createElement("div");
    item.className = "ap-item";
    // Its turn in the fade-in, now of the whole card
    item.style.setProperty("--i", card.style.getPropertyValue("--i") || "0");
    item.append(card, menu(post, settingHref)); // the "⋯" beside the link, not in it
    return item;
  };
  return api;
})();
