// Site-wide search: the button in the top bar, or Ctrl K (⌘ K on a Mac). The list of pages (/search.json) is
// fetched the first time it is wanted. Results are plain links: the arrow keys walk them, Enter opens one.
(() => {
  const box = document.querySelector(".search"), opener = document.querySelector(".search-open");
  if (!box || !opener || !box.showModal) { opener?.remove(); return; }
  const input = box.querySelector("input"), list = box.querySelector(".search-list");
  const label = box.querySelector(".search-label"), status = box.querySelector(".search-status");
  const mac = /Mac|iPhone|iPad/.test(navigator.platform);
  opener.querySelector("kbd").textContent = mac ? "⌘ K" : "Ctrl K";
  opener.setAttribute("aria-keyshortcuts", mac ? "Meta+K" : "Control+K");

  const fold = (s) => s.normalize("NFKD").replace(/[̀-ͯ'’]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  let pages = null, loading = null;
  const load = () => loading ||= fetch("/search.json").then((r) => { if (!r.ok) throw r; return r.json(); })
    .then((all) => { pages = all.map((p) => ({ ...p, ft: " " + fold(p.t), fs: " " + fold(p.s + " " + p.k), fw: " " + fold(p.w) })); })
    .catch((e) => { loading = null; throw e; });

  // Every word has to be found. A word that starts a word of the title counts most, then the line under it, then the rest.
  const rank = (p, words, whole) => {
    let n = p.ft.trim() === whole ? 30 : p.ft.startsWith(" " + whole) ? 12 : 0;
    for (const w of words) {
      if (p.ft.includes(" " + w)) n += 10;
      else if (p.fs.includes(" " + w)) n += 4;
      else if (p.fw.includes(" " + w)) n += 2;
      else if (w.length > 3 && (p.ft + p.fw).includes(w)) n += 1;
      else return 0;
    }
    return n;
  };
  // The words that matched get the highlighter.
  const marked = (text, words) => {
    const el = document.createElement("span");
    el.className = "search-title";
    if (!words.length) { el.textContent = text; return el; }
    const re = new RegExp("(^|[^\\p{L}\\p{N}])(" + [...words].sort((a, b) => b.length - a.length).join("|") + ")", "giu");
    let at = 0;
    for (const m of text.matchAll(re)) {
      el.append(text.slice(at, m.index + m[1].length));
      const k = document.createElement("mark"); k.textContent = m[2]; el.append(k);
      at = m.index + m[0].length;
    }
    el.append(text.slice(at));
    return el;
  };
  const draw = () => {
    if (!pages) return;
    const whole = fold(input.value), words = whole.split(" ").filter(Boolean);
    const find = (ws) => pages.map((p) => [rank(p, ws, whole), p]).filter(([n]) => n).sort((a, b) => b[0] - a[0]).slice(0, 12).map(([, p]) => p);
    let hits = words.length ? find(words) : pages.filter((p) => p.p), near = false;
    // A misspelt word: try again with just the start of each word.
    if (words.length && !hits.length) {
      hits = find(words.map((w) => (w.length > 4 ? w.slice(0, Math.max(4, Math.floor(w.length * 0.6))) : w))).slice(0, 5);
      near = hits.length > 0;
    }
    list.replaceChildren(...hits.map((p) => {
      const li = document.createElement("li"), a = document.createElement("a");
      const sub = document.createElement("span"), kind = document.createElement("span");
      a.href = p.u; if (/^https?:/.test(p.u)) a.rel = "noopener";
      sub.className = "search-sub"; sub.textContent = p.s;
      kind.className = "search-kind"; kind.textContent = p.k;
      a.append(marked(p.t, words), sub, kind); li.append(a);
      return li;
    }));
    label.textContent = !words.length ? "Good places to start" : near ? "No exact match. These are close:" : hits.length ? "" : `Nothing found for “${input.value.trim()}”. Try a topic, such as motivation or regression.`;
    label.hidden = !label.textContent;
    clearTimeout(draw.t);
    draw.t = setTimeout(() => { status.textContent = words.length && hits.length ? `${hits.length} ${hits.length === 1 ? "result" : "results"}` : ""; }, 500);
    box.querySelector(".search-body").scrollTop = 0;
  };
  const open = () => {
    if (box.open) return;
    const other = document.querySelector("dialog[open]"); if (other) return; // the photo viewer is on top
    input.value = ""; list.replaceChildren(); label.hidden = true;
    box.showModal(); input.focus();
    load().then(draw, () => { label.hidden = false; label.textContent = "Search couldn't load. Check your connection and try again."; });
  };
  opener.addEventListener("click", open);
  opener.addEventListener("pointerenter", () => load().catch(() => {}));
  addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "k") { e.preventDefault(); box.open ? box.close() : open(); }
  });
  input.addEventListener("input", draw);
  box.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); if (input.value.trim()) list.querySelector("a")?.click(); });
  box.querySelector(".search-close").addEventListener("click", () => box.close());
  // A click outside the panel closes it (press and release both outside, so dragging over text does not).
  let out = false;
  const outside = (e) => { const r = box.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
  box.addEventListener("pointerdown", (e) => { out = outside(e); });
  box.addEventListener("click", (e) => { if (out && outside(e)) box.close(); });
  list.addEventListener("click", (e) => { if (e.target.closest("a") && !e.ctrlKey && !e.metaKey && !e.shiftKey) box.close(); });
  box.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { e.preventDefault(); box.close(); return; } // otherwise the first Esc only empties the box
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const links = [...list.querySelectorAll("a")], i = links.indexOf(document.activeElement);
    if (!links.length) return;
    e.preventDefault();
    const to = e.key === "ArrowDown" ? Math.min(i + 1, links.length - 1) : i - 1;
    (to < 0 ? input : links[to]).focus();
  });
})();

// Light or dark: Auto follows the device. The choice is kept on this device, and is put in place before the page
// first paints by a line in the head of base.njk.
(() => {
  const set = document.querySelector(".look"); if (!set) return;
  const root = document.documentElement, calm = matchMedia("(prefers-reduced-motion: reduce)");
  const radio = (v) => set.querySelector(`input[value="${v}"]`);
  radio(root.dataset.look || "auto").checked = true;
  const dark = () => root.dataset.look === "dark" || (!root.dataset.look && matchMedia("(prefers-color-scheme: dark)").matches);
  const apply = (v) => {
    v === "auto" ? delete root.dataset.look : (root.dataset.look = v);
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => { m.content = root.dataset.look ? (v === "dark" ? "#071a10" : "#0d2a1c") : m.media.includes("dark") ? "#071a10" : "#0d2a1c"; });
  };
  set.addEventListener("change", (e) => {
    const v = e.target.value, was = dark();
    try { v === "auto" ? localStorage.removeItem("look") : localStorage.setItem("look", v); } catch { /* private window: it lasts for this page */ }
    const will = v === "dark" || (v === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
    if (was === will || calm.matches || !document.startViewTransition) return apply(v);
    // The new look spreads out from the switch, like ink.
    const r = e.target.closest("label").getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.classList.add("vt-look");
    const vt = document.startViewTransition(() => apply(v));
    vt.ready.then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
      { duration: 520, easing: "cubic-bezier(.45, 0, .2, 1)", pseudoElement: "::view-transition-new(root)" })).catch(() => {});
    vt.finished.catch(() => {}).then(() => root.classList.remove("vt-look"));
  });
  addEventListener("storage", (e) => { if (e.key === "look") { const v = e.newValue || "auto"; apply(v); radio(v).checked = true; } });
})();
