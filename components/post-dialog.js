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
 *   NEXPostDialog.wrap(card)   → the card in its wrapper (.ap-item); editing
 *                                and deleting are on Manage Content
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

  // A card as it was given, in the wrapper the pages lay out. (Cards had a
  // "⋯" with Edit and Hapus: that is done on Manage Content now, user
  // 2026-12-23.)
  api.wrap = (card) => {
    const item = document.createElement("div");
    item.className = "ap-item";
    // Its turn in the fade-in, now of the whole card
    item.style.setProperty("--i", card.style.getPropertyValue("--i") || "0");
    item.append(card);
    return item;
  };
  return api;
})();
