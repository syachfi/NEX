/* NEX Community (community.html): fills the GMF Community section with all
   the communities (components/communities.js); grey cards while there
   is none. Runs before learning.js, which then makes the sections come in
   as they scroll into view. */
(() => {
  const C = window.NEXCommunities;
  const grid = document.querySelector(".cm-home");
  if (!C || !grid) return;
  const list = C.all();
  if (list.length) {
    grid.replaceChildren(...list.map((p) => C.card(p)));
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
    const b = document.createElement("div");
    b.className = "cm-body";
    const n = document.createElement("div");
    n.className = "cm-name";
    n.append(bar(80), bar(95), bar(60));
    b.append(n);
    c.append(f, b);
    return c;
  }));
})();
