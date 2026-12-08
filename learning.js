/* NEX Learning page: the Best Practice carousel (see learning.css).
   Each slide gets its distance from the middle (--m), its size (--k) and a
   data-pos of 0, ±1, ±2 or "out". The row wraps around: after slot 10 comes
   slot 1. Arrows, a click on a side post, ← → keys and a swipe move it. */
(() => {
  const X = [0, 1.385, 2.505, 3.625]; // centre of each position, in --bp-u
  const SIDE = 0.654;                 // side posts are 0.654× the middle one

  document.querySelectorAll("[data-carousel]").forEach((root) => {
    const slides = [...root.querySelectorAll(".bp-slide")];
    const caption = root.querySelector(".bp-caption");
    const n = slides.length;
    let cur = 0;

    const render = () => {
      slides.forEach((s, k) => {
        let o = (((k - cur) % n) + n) % n;
        if (o > n / 2) o -= n;
        const a = Math.min(Math.abs(o), 3);
        s.style.setProperty("--m", Math.sign(o) * X[a]);
        s.style.setProperty("--k", o === 0 ? 1 : SIDE);
        s.style.zIndex = 10 - a;
        s.dataset.pos = a === 0 ? "0" : a === 3 ? "out" : (o < 0 ? "-" : "+") + a;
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
    const stage = root.querySelector(".bp-stage");
    stage.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") x0 = e.clientX; });
    stage.addEventListener("pointerup", (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
    });

    render();
  });
})();
