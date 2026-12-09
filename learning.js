/* NEX Learning page: Article order (newest first) and the Best Practice
   carousel (see learning.css). Each slide gets its distance from the middle
   (--m), its size (--k) and a data-pos of 0, ±1, ±2 or "out". The row wraps around: after slot 10 comes
   slot 1. Arrows, a click on a side post, ← → keys and a swipe move it. */
(() => {
  const X = [0, 1.497, 2.729, 3.849]; // centre of each position, in --bp-u
  const K = [1, 0.8, 0.654, 0.654];   // size of each position, × the middle post

  // Article: newest post first (data-date, YYYY-MM-DD). Phones show only the
  // first one (learning.css); desktop shows all three.
  document.querySelectorAll(".article-grid").forEach((grid) => {
    [...grid.querySelectorAll(".article-card")]
      .map((c, i) => ({ c, i, d: c.dataset.date || "" }))
      .sort((a, b) => (b.d > a.d ? 1 : b.d < a.d ? -1 : a.i - b.i))
      .forEach(({ c }) => grid.appendChild(c));
  });

  document.querySelectorAll("[data-carousel]").forEach((root) => {
    // Newest post first (data-date, YYYY-MM-DD): it starts in the middle and
    // › goes to older posts. Posts without a date keep their place at the end.
    const slides = [...root.querySelectorAll(".bp-slide")]
      .map((s, i) => ({ s, i, d: s.dataset.date || "" }))
      .sort((a, b) => (b.d > a.d ? 1 : b.d < a.d ? -1 : a.i - b.i))
      .map((x) => x.s);
    const caption = root.querySelector(".bp-caption");
    const n = slides.length;
    let cur = 0;

    const render = () => {
      slides.forEach((s, k) => {
        let o = (((k - cur) % n) + n) % n;
        if (o > n / 2) o -= n;
        const a = Math.min(Math.abs(o), 3);
        s.style.setProperty("--m", Math.sign(o) * X[a]);
        s.style.setProperty("--k", K[a]);
        s.style.zIndex = 10 - a;
        s.dataset.pos = a === 0 ? "0" : a === 3 ? "out" : (o < 0 ? "-" : "+") + a;
        s.dataset.side = o < 0 ? "-" : o > 0 ? "+" : "0";
        s.setAttribute("aria-hidden", String(o !== 0));
      });
      caption.classList.add("changing");
      setTimeout(() => {
        caption.textContent = slides[cur].dataset.caption || "";
        caption.classList.remove("changing");
      }, caption.textContent ? 180 : 0);
    };
    const go = (step) => {
      cur = (((cur + step) % n) + n) % n;
      render();
    };

    root.querySelector(".bp-prev").addEventListener("click", () => go(-1));
    root.querySelector(".bp-next").addEventListener("click", () => go(1));
    slides.forEach((s) =>
      s.addEventListener("click", () => {
        if (swiped) return; // the swipe already moved it
        const p = s.dataset.pos;
        if (p !== "0" && p !== "out") go(Number(p));
      })
    );
    root.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    });

    // Swipe on touch screens
    let x0 = null;
    let swiped = false;
    const stage = root.querySelector(".bp-stage");
    stage.addEventListener("pointerdown", (e) => {
      swiped = false;
      if (e.pointerType !== "mouse") x0 = e.clientX;
    });
    stage.addEventListener("pointerup", (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 40) {
        swiped = true;
        go(dx < 0 ? 1 : -1);
      }
    });
    stage.addEventListener("pointercancel", () => { x0 = null; });

    // Arrows: centred under the "e" of the title (2nd letter; on phones the
    // "B", 1st letter), the right one the same distance from the right side.
    const title = root.closest("section")?.querySelector(".lp-section-title");
    const placeArrows = () => {
      const text = title && title.firstChild;
      if (!text || text.nodeType !== 3 || text.length < 2) return;
      const r = document.createRange();
      const i = matchMedia("(max-width: 900px)").matches ? 0 : 1;
      r.setStart(text, i);
      r.setEnd(text, i + 1);
      const e = r.getBoundingClientRect();
      const x = e.left + e.width / 2 - root.getBoundingClientRect().left;
      root.style.setProperty("--bp-arrow-x", x + "px");
    };
    placeArrows();
    window.addEventListener("resize", placeArrows);
    if (document.fonts) document.fonts.ready.then(placeArrows);

    render();
  });
})();
