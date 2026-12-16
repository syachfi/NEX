/*
 * NEXPostDialog — adding, editing and deleting posts on a "See All" page
 * (article.html; the other See All pages can follow).
 *
 * The page holds <dialog class="mc-dialog"> with the section's upload form
 * (.mc-panel, the same form as on Manage Content, run by manage.js), so load
 * manage.css, and manage.js before this file. null without that dialog.
 *
 *   NEXPostDialog.add()        → opens the empty form
 *   NEXPostDialog.edit(post)   → opens the form filled with a post
 *   NEXPostDialog.menu(post)   → the "⋯" button of a card, with Edit and Hapus
 *   NEXPostDialog.onChange = (what) => …   after "add", "edit" or "delete"
 */
window.NEXPostDialog = (() => {
  const dialog = document.querySelector(".mc-dialog");
  const panel = dialog && dialog.querySelector(".mc-panel");
  const form = panel && panel.NEXForm;
  if (!form) return null;
  const api = { onChange: () => {} };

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
    else form.add();
    dialog.querySelector(".mc-dialog-body").scrollTop = 0;
  };
  const close = () => {
    if (form.busy()) return; // still saving
    if (form.dirty() && !confirm("Perubahan belum disimpan. Tutup saja?")) return;
    dialog.close();
  };
  api.add = () => open(null);
  api.edit = (post) => open(post);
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

  api.menu = (post) => {
    const name = post.title || post.caption || "post ini";
    const box = document.createElement("div");
    box.className = "mc-more";
    box.innerHTML =
      '<button class="mc-more-btn" type="button" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg></button>' +
      '<div class="mc-more-list" hidden><button type="button">Edit</button><button class="mc-more-del" type="button">Hapus</button></div>';
    const [btn, edit, del] = box.querySelectorAll("button");
    btn.setAttribute("aria-label", "Edit atau hapus " + name);
    btn.addEventListener("click", () => {
      const was = opened === box;
      shut();
      if (was) return;
      opened = box;
      box.querySelector(".mc-more-list").hidden = false;
      btn.setAttribute("aria-expanded", "true");
    });
    edit.addEventListener("click", () => { shut(); open(post); });
    del.addEventListener("click", () => {
      shut();
      if (!confirm("Hapus \"" + name + "\"?")) return;
      window.NEXContent.remove(panel.dataset.kind, post.id);
      toast("Sudah dihapus.");
      api.onChange("delete");
    });
    return box;
  };
  return api;
})();
