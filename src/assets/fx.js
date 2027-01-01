// The motion layer, kept quiet: letters that flip up once at the foot of the page, and figures that count up.
// (The dot sculptures are in dots.js.) Nothing here runs when the visitor asks for reduced motion, and the page reads
// the same without it.
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;

  // Split a heading into words and letters that can flip up one after another.
  // Screen readers get the plain text once; the pieces are hidden from them.
  const split = (el, letters = true) => {
    if (!el || el.dataset.split) return;
    el.dataset.split = letters ? "letters" : "words";
    const label = el.textContent.replace(/\s+/g, " ").trim();
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 1) { walk(n); return; }
        if (n.nodeType !== 3 || !n.textContent.trim()) return;
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(part); return; }
          const w = document.createElement("span");
          w.className = "w"; w.setAttribute("aria-hidden", "true");
          if (letters) {
            [...part].forEach((c) => {
              const s = document.createElement("span");
              s.className = "ch"; s.textContent = c; s.style.setProperty("--i", i++);
              w.append(s);
            });
          } else { w.textContent = part; w.style.setProperty("--i", i++); }
          frag.append(w);
        });
        n.replaceWith(frag);
      });
    };
    walk(el);
    const sr = document.createElement("span");
    sr.className = "sr-only"; sr.textContent = label;
    el.append(sr);
  };

  split(document.querySelector(".brand-giant"));
  split(document.querySelector(".closing h2"), false);

  // Things that play once when they scroll into view.
  const seen = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      seen.unobserve(en.target);
      if (en.target.dataset.count) count(en.target); else en.target.classList.add("in");
    });
  }, { rootMargin: "0px 0px -12% 0px" });
  document.querySelectorAll(".brand-giant, .closing h2").forEach((el) => seen.observe(el));

  // Figures count up from zero: "150+" runs 0 → 150 and keeps its "+".
  const count = (el) => {
    const end = +el.dataset.count, tail = el.dataset.tail || "", t0 = performance.now();
    const dur = 1200 + Math.min(end * 2, 900);
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur), eased = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
      el.textContent = Math.round(end * eased) + tail;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  document.querySelectorAll(".big-num, .cv-stat-num, .years-num").forEach((el) => {
    const m = el.textContent.trim().match(/^(\d+)(\D*)$/);
    if (!m || +m[1] < 2) return;
    el.dataset.count = m[1]; el.dataset.tail = m[2];
    el.setAttribute("aria-label", el.textContent.trim());
    el.textContent = "0" + m[2];
    seen.observe(el);
  });
  // A page printed before its figures scrolled into view still prints the real numbers.
  addEventListener("beforeprint", () => document.querySelectorAll("[data-count]").forEach((el) => {
    seen.unobserve(el); el.textContent = el.dataset.count + (el.dataset.tail || "");
  }));
})();
