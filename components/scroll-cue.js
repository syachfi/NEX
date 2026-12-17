/* Scroll cue: three wide arrows at the bottom of the first screen (.lp-hero)
 * that show there is more below. Once the visitor has scrolled down they fade
 * away and stay away for the rest of the visit, also when coming back from
 * another page (sessionStorage, per tab and per page). A new visit or a
 * refresh shows them again. A click goes to the first section.
 * On NEX Learning and NEX Community. Styles: "Scroll cue" in learning.css. */
(() => {
  const KEY = "nex-scrolled:" + location.pathname; // each page its own
  const hero = document.querySelector(".lp-hero");
  let seen = false;
  try {
    const nav = performance.getEntriesByType("navigation")[0];
    if (nav && nav.type === "reload") sessionStorage.removeItem(KEY);
    seen = !!sessionStorage.getItem(KEY);
  } catch (e) { /* no storage: show it */ }
  if (!hero || seen) return;

  const cue = document.createElement("button");
  cue.type = "button";
  cue.className = "scroll-cue";
  cue.setAttribute("aria-label", "Scroll ke bawah");
  cue.innerHTML = '<svg viewBox="0 0 320 96" preserveAspectRatio="none" aria-hidden="true">' +
    '<path d="M6 10 160 42l154-32" /><path d="M6 30 160 62l154-32" /><path d="M6 50 160 82l154-32" /></svg>';
  cue.addEventListener("click", () => hero.nextElementSibling.scrollIntoView());
  hero.append(cue);

  const onScroll = () => {
    if (window.scrollY < 40) return;
    window.removeEventListener("scroll", onScroll);
    try { sessionStorage.setItem(KEY, "1"); } catch (e) { /* gone for this visit */ }
    cue.classList.add("gone");
    setTimeout(() => cue.remove(), 500);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll(); // opened further down already
})();
