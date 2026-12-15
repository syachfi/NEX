/* NEX Community (community.html): fills the GMF Community section with the
   first 6 communities (components/communities.js); grey cards while there
   is none. Runs before learning.js, which then makes the sections come in
   as they scroll into view. */
(() => {
  const C = window.NEXCommunities;
  const grid = document.querySelector(".cm-home");
  if (!C || !grid) return;
  const list = C.all();
  if (list.length) {
    grid.replaceChildren(...list.slice(0, 6).map((p) => C.card(p)));
    return;
  }
  grid.classList.add("ghost");
  grid.setAttribute("aria-hidden", "true");
  const bar = (w) => {
    const b = document.createElement("span");
    b.className = "lp-ghost-bar";
    b.style.width = w + "%";
    return b;
  };
  grid.replaceChildren(...Array.from({ length: 6 }, () => {
    const c = document.createElement("div");
    c.className = "cm-card";
    const f = document.createElement("div");
    f.className = "cm-frame";
    const n = document.createElement("div");
    n.className = "cm-name";
    n.append(bar(85), bar(50));
    c.append(f, n);
    return c;
  }));
})();
