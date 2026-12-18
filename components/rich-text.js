/*
 * NEXRich — the full text of an Article or a Recent Activity, written with
 * formatting: headings, bold / italic / underline / strikethrough, bullet
 * and numbered lists, indent, alignment, quotes, links, pictures and lines.
 *
 * The text is kept as HTML in the post's "body". Posts written before this
 * kept plain text (paragraphs split by an empty line); they still show, and
 * become HTML once edited. Only the tags and attributes listed below are
 * kept (clean), also from pasted text (e.g. from Word), when saving and
 * when showing.
 *
 *   NEXRich.isHtml(body)   → written with the editor?
 *   NEXRich.clean(html)    → the HTML with only what is allowed
 *   NEXRich.toHtml(body)   → HTML to show, also for plain text
 *   NEXRich.toText(body)   → the words on one line, for cards and search
 *
 * The editor: <textarea data-rich> (in the upload form, manage.js) becomes a
 * toolbar and a writing area; the textarea, hidden, keeps the HTML, so the
 * form reads and fills it as before. Pictures are shrunk to 1200px.
 * Styles: components/rich-text.css (.rt-content: how the text looks, the
 * same while writing and when reading).
 */
window.NEXRich = (() => {
  const BLOCKS = ["P", "H2", "H3", "UL", "OL", "LI", "BLOCKQUOTE"];
  // Tags kept (some renamed); anything else is dropped but its text kept
  const RENAME = { B: "STRONG", I: "EM", STRIKE: "S", DEL: "S", DIV: "P", H1: "H2", H4: "H3", H5: "H3", H6: "H3" };
  const KEEP = new Set(["P", "H2", "H3", "UL", "OL", "LI", "BLOCKQUOTE", "STRONG", "EM", "U", "S", "A", "IMG", "BR", "HR"]);
  const DROP = new Set(["SCRIPT", "STYLE", "TITLE", "META", "LINK", "IFRAME", "OBJECT", "EMBED", "SVG", "MATH", "TEMPLATE", "NOSCRIPT", "VIDEO", "AUDIO", "CANVAS", "FORM", "INPUT", "BUTTON", "SELECT", "TEXTAREA"]);
  const ALIGN = ["left", "center", "right", "justify"];
  const SAFE_HREF = /^(https?:|mailto:)/i;
  const SAFE_SRC = /^(data:image\/(png|jpe?g|gif|webp);base64,|https?:)/i;

  const isHtml = (body) => /^\s*<(p|h2|h3|ul|ol|blockquote|hr)[\s>/]/i.test(body || "");

  const hasBlock = (node) => [...node.childNodes].some((c) => c.nodeType === 1 && (BLOCKS.includes(c.tagName) || c.tagName === "DIV" || /^H\d$/.test(c.tagName)));

  // A copy of `from`'s children with only what is allowed, into `to`
  const copy = (from, to, doc) => {
    from.childNodes.forEach((n) => {
      if (n.nodeType === 3) { to.append(doc.createTextNode(n.nodeValue)); return; }
      if (n.nodeType !== 1 || DROP.has(n.tagName)) return;
      let tag = RENAME[n.tagName] || n.tagName;
      // A div around other blocks only groups them: keep the blocks
      if (n.tagName === "DIV" && hasBlock(n)) tag = "";
      // A paragraph inside a paragraph (pasted): its text, on a new line
      if (tag === "P" && to.closest && to.closest("p, h2, h3")) {
        if (to.childNodes.length) to.append(doc.createElement("br"));
        tag = "";
      }
      if (!KEEP.has(tag)) { copy(n, to, doc); return; }
      const el = doc.createElement(tag);
      if (tag === "A") {
        const href = (n.getAttribute("href") || "").trim();
        if (!SAFE_HREF.test(href)) { copy(n, to, doc); return; }
        el.setAttribute("href", href);
      }
      if (tag === "IMG") {
        const src = n.getAttribute("src") || "";
        if (!SAFE_SRC.test(src)) return;
        el.setAttribute("src", src);
        el.setAttribute("alt", n.getAttribute("alt") || "");
      }
      if (["P", "H2", "H3", "LI", "BLOCKQUOTE"].includes(tag)) {
        const a = (n.style && n.style.textAlign) || n.getAttribute("align") || "";
        if (ALIGN.includes(a) && a !== "left") el.style.textAlign = a;
      }
      if (tag !== "IMG" && tag !== "BR" && tag !== "HR") copy(n, el, doc);
      // An empty line keeps a line break, so it has height and takes the cursor
      if (["P", "H2", "H3", "LI"].includes(tag) && !el.childNodes.length) el.append(doc.createElement("br"));
      to.append(el);
    });
  };

  const clean = (html) => {
    const doc = new DOMParser().parseFromString("<body>" + (html || "") + "</body>", "text/html");
    const out = doc.createElement("div");
    copy(doc.body, out, doc);
    // Text and inline tags straight in the top level go into paragraphs
    let p = null;
    [...out.childNodes].forEach((n) => {
      const block = n.nodeType === 1 && (BLOCKS.includes(n.tagName) || n.tagName === "HR");
      if (block) { p = null; return; }
      if (!p) { p = doc.createElement("p"); n.before(p); }
      p.append(n);
    });
    // A list item straight in the top level goes into a list
    out.querySelectorAll(":scope > li").forEach((li) => {
      const ul = doc.createElement("ul");
      li.before(ul);
      ul.append(li);
    });
    // No empty lines at the start or the end
    const blank = (n) => n && n.tagName === "P" && !n.textContent.trim() && !n.querySelector("img");
    while (blank(out.firstElementChild)) out.firstElementChild.remove();
    while (blank(out.lastElementChild)) out.lastElementChild.remove();
    if (!out.textContent.trim() && !out.querySelector("img, hr")) return "";
    return out.innerHTML;
  };

  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const toHtml = (body) => {
    if (isHtml(body)) return clean(body);
    return (body || "")
      .replace(/\r\n?/g, "\n")
      .split(/\n\s*\n/)
      .map((p) => p.split("\n").map((l) => l.trim()).filter(Boolean))
      .filter((p) => p.length)
      .map((lines) => "<p>" + lines.map(esc).join("<br>") + "</p>")
      .join("");
  };
  const toText = (body) => {
    if (!isHtml(body)) return (body || "").replace(/\s+/g, " ").trim();
    const doc = new DOMParser().parseFromString(body, "text/html");
    doc.querySelectorAll("p, h2, h3, li, blockquote, br").forEach((n) => n.after(" "));
    return doc.body.textContent.replace(/\s+/g, " ").trim();
  };

  // ---------- The editor ----------
  const I = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + "</svg>";
  const ICONS = {
    ul: I('<circle cx="5" cy="7" r="1.3" class="f"/><circle cx="5" cy="12" r="1.3" class="f"/><circle cx="5" cy="17" r="1.3" class="f"/><path d="M10 7h10M10 12h10M10 17h10"/>'),
    ol: I('<path d="M10 7h10M10 12h10M10 17h10"/><text x="2.4" y="9" class="t">1</text><text x="2.4" y="14.2" class="t">2</text><text x="2.4" y="19.4" class="t">3</text>'),
    outdent: I('<path d="M11 7h9M11 12h9M11 17h9M3 12l4-3v6z"/>'),
    indent: I('<path d="M11 7h9M11 12h9M11 17h9M7 12 3 9v6z"/>'),
    left: I('<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>'),
    center: I('<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>'),
    right: I('<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>'),
    justify: I('<path d="M4 6h16M4 10h16M4 14h16M4 18h16"/>'),
    quote: I('<path d="M6 17c-1.5-1-2-2.6-2-4.5C4 9.5 6 7.5 9 7M15 17c-1.5-1-2-2.6-2-4.5 0-3 2-5 5-5.5"/>'),
    link: I('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
    image: I('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m4 18 5-5 4 4 3-3 4 4"/>'),
    hr: I('<path d="M3 12h18M8 7h8M8 17h8" />'),
    undo: I('<path d="M9 7 4 12l5 5M4.5 12H14a6 6 0 0 1 0 12"/>'),
    redo: I('<path d="m15 7 5 5-5 5M19.5 12H10a6 6 0 0 0 0 12"/>'),
    clear: I('<path d="M6 5h12M12 5 9 19M4 20 20 4"/>'),
  };
  // [command, label, icon or letter]; "|" separates groups
  const TOOLS = [
    "block", "|",
    ["bold", "Tebal (Ctrl+B)", "<b>B</b>"], ["italic", "Miring (Ctrl+I)", "<i>I</i>"], ["underline", "Garis bawah (Ctrl+U)", "<u>U</u>"], ["strikeThrough", "Coret", "<s>S</s>"], "|",
    ["insertUnorderedList", "Bullet", ICONS.ul], ["insertOrderedList", "Penomoran", ICONS.ol], ["outdent", "Kurangi indent", ICONS.outdent], ["indent", "Tambah indent", ICONS.indent], "|",
    ["justifyLeft", "Rata kiri", ICONS.left], ["justifyCenter", "Rata tengah", ICONS.center], ["justifyRight", "Rata kanan", ICONS.right], ["justifyFull", "Rata kiri-kanan", ICONS.justify], "|",
    ["quote", "Kutipan", ICONS.quote], ["link", "Link", ICONS.link], ["image", "Gambar", ICONS.image], ["insertHorizontalRule", "Garis pemisah", ICONS.hr], "|",
    ["undo", "Urungkan (Ctrl+Z)", ICONS.undo], ["redo", "Ulangi (Ctrl+Y)", ICONS.redo], ["removeFormat", "Hapus format", ICONS.clear],
  ];
  const STATES = ["bold", "italic", "underline", "strikeThrough", "insertUnorderedList", "insertOrderedList", "justifyCenter", "justifyRight", "justifyFull"];

  const editor = (ta) => {
    const field = ta.closest(".mc-field, .cs-field");
    // A label would pass every click inside it to the first button
    let box = field;
    if (field && field.tagName === "LABEL") {
      box = document.createElement("div");
      box.className = field.className;
      field.replaceWith(box);
      box.append(...field.childNodes);
    }
    const caption = box && box.querySelector(":scope > span");
    if (caption && !caption.id) caption.id = "rt-" + Math.random().toString(36).slice(2, 8);

    const wrap = document.createElement("div");
    wrap.className = "rt";
    const bar = document.createElement("div");
    bar.className = "rt-bar";
    bar.setAttribute("role", "toolbar");
    bar.setAttribute("aria-label", "Format teks");
    const area = document.createElement("div");
    area.className = "rt-area rt-content";
    area.contentEditable = "true";
    area.setAttribute("role", "textbox");
    area.setAttribute("aria-multiline", "true");
    if (caption) area.setAttribute("aria-labelledby", caption.id);
    area.dataset.placeholder = (ta.placeholder || "").replace(/\s*Untuk paragraf baru.*$/, "");
    const picker = document.createElement("input");
    picker.type = "file";
    picker.accept = "image/*";
    picker.hidden = true;
    wrap.append(bar, area, picker);
    ta.after(wrap);
    ta.hidden = true;
    ta.required = false; // checked by the form itself (a hidden field can't be)

    // ---- The HTML in the textarea ----
    let html = "";
    const desc = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value");
    const sync = () => {
      html = clean(area.innerHTML);
      desc.set.call(ta, html);
      area.classList.toggle("empty", !html);
    };
    const fill = (body) => {
      area.innerHTML = toHtml(body) || "<p><br></p>";
      sync();
    };
    // The form sets and reads .value as for a plain textarea
    Object.defineProperty(ta, "value", { configurable: true, get: () => html, set: (v) => fill(v) });
    ta.form && ta.form.addEventListener("reset", () => fill(""));
    fill(desc.get.call(ta));

    // ---- Where the cursor was (a click on the toolbar's list takes it away) ----
    let range = null;
    document.addEventListener("selectionchange", () => {
      const s = getSelection();
      if (s.rangeCount && area.contains(s.anchorNode)) { range = s.getRangeAt(0).cloneRange(); states(); }
    });
    // Back to it, unless the cursor is still in the text (the buttons keep it there)
    const back = () => {
      const s = getSelection();
      if (s.rangeCount && area.contains(s.anchorNode) && document.activeElement === area) return;
      area.focus({ preventScroll: true });
      if (range) { s.removeAllRanges(); s.addRange(range); }
    };
    // Chrome puts a new list inside the paragraph it came from (<p><ol>):
    // the list is taken out
    const unnest = () => {
      area.querySelectorAll(":scope > p > ol, :scope > p > ul, :scope > h2 > ol, :scope > h2 > ul, :scope > h3 > ol, :scope > h3 > ul").forEach((list) => {
        const p = list.parentElement;
        const rest = [...p.childNodes].filter((n) => n !== list && !(n.nodeName === "BR" || (n.nodeType === 3 && !n.nodeValue.trim())));
        if (rest.length) p.after(list);
        else p.replaceWith(list);
      });
    };
    // A list or paragraph change sends the cursor to the start of the line
    // in Chrome (it rebuilds the text): it goes back to the same letter,
    // counted from the start of the text
    const offsetOf = (node, off) => {
      const r = document.createRange();
      r.setStart(area, 0);
      r.setEnd(node, off);
      return r.toString().length;
    };
    // start: the letter begins a piece of text (then not the end of the one before)
    const pointAt = (n, start) => {
      const walk = document.createTreeWalker(area, NodeFilter.SHOW_TEXT);
      let last = null;
      while (walk.nextNode()) {
        last = walk.currentNode;
        if (n < last.length || (n === last.length && !start)) return [last, n];
        n -= last.length;
      }
      return last ? [last, last.length] : null;
    };
    const run = (cmd, arg) => {
      back();
      const s = getSelection();
      // Only when the cursor is in text (on an empty line Chrome's place is right)
      const keep = /List|formatBlock|indent|outdent|justify/.test(cmd) && s.rangeCount && area.contains(s.anchorNode) && s.anchorNode.nodeType === 3 && s.focusNode.nodeType === 3;
      const was = keep ? [offsetOf(s.anchorNode, s.anchorOffset), offsetOf(s.focusNode, s.focusOffset), s.anchorOffset === 0, s.focusOffset === 0] : null;
      document.execCommand(cmd, false, arg);
      unnest();
      if (was) {
        const a = pointAt(was[0], was[2]);
        const b = pointAt(was[1], was[3]);
        if (a && b) s.setBaseAndExtent(a[0], a[1], b[0], b[1]);
      }
      sync();
      states();
    };

    // ---- Toolbar ----
    const block = document.createElement("select");
    block.className = "rt-block";
    block.setAttribute("aria-label", "Jenis paragraf");
    block.innerHTML = '<option value="p">Paragraf</option><option value="h2">Judul</option><option value="h3">Subjudul</option>';
    block.addEventListener("change", () => run("formatBlock", "<" + block.value + ">"));
    const buttons = {};
    let group = null;
    TOOLS.forEach((t) => {
      if (t === "|" || !group) { group = document.createElement("div"); group.className = "rt-group"; bar.append(group); if (t === "|") return; }
      if (t === "block") { group.append(block); return; }
      const [cmd, label, face] = t;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "rt-btn";
      b.title = label;
      b.setAttribute("aria-label", label.replace(/ \(.*\)$/, ""));
      if (STATES.includes(cmd)) b.setAttribute("aria-pressed", "false");
      b.innerHTML = face;
      // Keeps the cursor in the text
      b.addEventListener("mousedown", (e) => e.preventDefault());
      b.addEventListener("click", () => act(cmd));
      buttons[cmd] = b;
      group.append(b);
    });

    const act = (cmd) => {
      if (cmd === "quote") {
        const now = (document.queryCommandValue("formatBlock") || "").toLowerCase();
        return run("formatBlock", now === "blockquote" ? "<p>" : "<blockquote>");
      }
      if (cmd === "link") {
        back();
        const sel = getSelection();
        const url = prompt("Alamat link (https://…)", "https://");
        if (!url || url === "https://") return;
        const href = /^(https?:|mailto:)/i.test(url) ? url : "https://" + url;
        back();
        if (sel.isCollapsed) document.execCommand("insertHTML", false, '<a href="' + esc(href).replace(/"/g, "&quot;") + '">' + esc(url) + "</a>");
        else document.execCommand("createLink", false, href);
        return sync();
      }
      if (cmd === "image") { picker.click(); return; }
      // Indent moves list items in and out (a sub-list); a paragraph stays put
      if (cmd === "indent" || cmd === "outdent") {
        const s = getSelection();
      const at = s.rangeCount && area.contains(s.anchorNode) ? s.anchorNode : range && range.startContainer;
        const li = at && (at.nodeType === 1 ? at : at.parentElement).closest("li");
        if (!li || !area.contains(li)) return;
      }
      if (cmd === "insertHorizontalRule") return run("insertHorizontalRule");
      run(cmd);
    };

    const states = () => {
      STATES.forEach((c) => {
        let on = false;
        try { on = document.queryCommandState(c); } catch (e) { /* not known */ }
        buttons[c].setAttribute("aria-pressed", String(on));
      });
      const b = (document.queryCommandValue("formatBlock") || "p").toLowerCase();
      block.value = b === "h2" || b === "h3" ? b : "p";
      buttons.quote.classList.toggle("on", b === "blockquote");
    };

    // ---- Pictures: from the button, pasted or dropped ----
    const store = window.NEXContent;
    const addPictures = async (files) => {
      for (const f of files) {
        if (!/^image\//.test(f.type)) continue;
        try {
          const src = await store.readImage(f, 1200);
          back();
          document.execCommand("insertHTML", false, '<p><img src="' + src + '" alt=""></p><p><br></p>');
          sync();
        } catch (e) { /* not a picture the browser can read */ }
      }
    };
    picker.addEventListener("change", () => { addPictures([...picker.files]); picker.value = ""; });

    // ---- Pasted text keeps its formatting, cleaned ----
    area.addEventListener("paste", (e) => {
      const d = e.clipboardData;
      if (!d) return;
      const files = [...d.files].filter((f) => /^image\//.test(f.type));
      e.preventDefault();
      if (files.length && !d.getData("text/html")) return addPictures(files);
      const pasted = d.getData("text/html");
      const text = d.getData("text/plain");
      const add = pasted ? clean(pasted) : toHtml(text.includes("\n") ? text.replace(/\n/g, "\n\n") : text);
      if (!add) return;
      // One line of text goes into the paragraph the cursor is in
      document.execCommand("insertHTML", false, !pasted && !text.includes("\n") ? esc(text) : add);
      sync();
    });
    area.addEventListener("drop", (e) => {
      const files = [...(e.dataTransfer ? e.dataTransfer.files : [])].filter((f) => /^image\//.test(f.type));
      if (!files.length) return;
      e.preventDefault();
      e.stopPropagation(); // not the form's drop area
      const at = document.caretRangeFromPoint ? document.caretRangeFromPoint(e.clientX, e.clientY) : null;
      if (at) range = at;
      addPictures(files);
    });
    // Links open in a new tab only when reading, not while writing
    area.addEventListener("click", (e) => { if (e.target.closest("a")) e.preventDefault(); });
    area.addEventListener("input", sync);
    // New paragraphs are <p>, not <div>
    area.addEventListener("focus", () => document.execCommand("defaultParagraphSeparator", false, "p"));
    // The field is empty but for one empty paragraph: keep that one
    area.addEventListener("keydown", (e) => {
      if ((e.key === "Backspace" || e.key === "Delete") && !html && area.children.length <= 1) e.preventDefault();
    });
    states();
  };

  document.querySelectorAll("textarea[data-rich]").forEach(editor);
  return { isHtml, clean, toHtml, toText, editor };
})();
