// The highlighter: select words in a note or an article and mark them in yellow. Marks are kept in this browser only
// (localStorage), put back on the next visit, and listed at the end of the page to copy.
(() => {
  const ROOTS = ".takeaways ul, .prose, .faq", SKIP = "svg, script, style, summary, button, .be-live";
  const prose = document.querySelector(".entry > .prose");
  if (!prose) return;
  const key = "marks:" + location.pathname;
  let marks = [];
  try { marks = JSON.parse(localStorage.getItem(key)) || []; } catch { /* nothing kept yet, or storage is off */ }
  const save = () => { try { marks.length ? localStorage.setItem(key, JSON.stringify(marks)) : localStorage.removeItem(key); } catch { /* they last for this visit */ } };

  // The page's words as one long string, and where each text node sits in it. Marks are kept as places in that string.
  const read = () => {
    const nodes = []; let text = "";
    for (const root of document.querySelectorAll(ROOTS)) {
      const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n; (n = walk.nextNode());) { if (n.parentElement.closest(SKIP)) continue; nodes.push({ n, at: text.length }); text += n.data; }
      text += "\n";
    }
    return { nodes, text };
  };
  const paint = (m, fresh) => {
    for (const { n, at } of read().nodes) {
      const from = Math.max(0, m.s - at), to = Math.min(n.length, m.s + m.t.length - at);
      if (from >= to || !n.data.slice(from, to).trim()) continue;
      const piece = from ? n.splitText(from) : n;
      if (to - from < piece.length) piece.splitText(to - from);
      const el = document.createElement("mark");
      el.className = "my-mark" + (fresh ? " fresh" : ""); el.dataset.s = m.s;
      piece.replaceWith(el); el.append(piece);
    }
  };
  const wipe = (m) => document.querySelectorAll(`.my-mark[data-s="${m.s}"]`).forEach((el) => { const p = el.parentNode; el.replaceWith(...el.childNodes); p.normalize(); });

  // Marks made before a note was edited are looked for again; one whose words are gone is left out, not lost.
  const { text } = read(), lost = [], plain = text.replaceAll("’", "'"); // either apostrophe will do
  marks = marks.filter((m) => {
    if (!m || typeof m.t !== "string") return false;
    if (text.slice(m.s, m.s + m.t.length) === m.t) return true;
    const i = plain.indexOf(m.t.replaceAll("’", "'"));
    if (i < 0) { lost.push(m); return false; }
    m.s = i; m.t = text.slice(i, i + m.t.length); return true;
  });
  marks.forEach((m) => paint(m));

  const pen = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m9 15 9.3-10.2a1.8 1.8 0 0 1 2.6 0 1.8 1.8 0 0 1 0 2.5L11.5 17.3 8 18l1-3Z"/><path d="M3 21h9"/></svg>';
  const tip = document.createElement("p"); tip.className = "marker-tip";
  prose.before(tip);
  const panel = document.createElement("section");
  panel.className = "my-marks"; panel.id = "your-highlights"; panel.tabIndex = -1; panel.setAttribute("aria-labelledby", "marks-title");
  panel.innerHTML = '<h2 id="marks-title">Your highlights</h2><p class="muted">Only you can see these. They are kept in this browser.</p><ul></ul><p class="my-marks-actions"><button type="button" class="chip" data-copy>Copy them all</button><button type="button" class="chip" data-clear>Clear them all</button></p><p class="sr-only" role="status"></p>';
  (document.querySelector(".entry > .faq") || prose).after(panel);
  const say = panel.querySelector('[role="status"]'), neat = (s) => s.replace(/\s+/g, " ").trim();
  const list = () => {
    marks.sort((a, b) => a.s - b.s);
    panel.hidden = !marks.length;
    tip.innerHTML = pen + (marks.length
      ? `<span>${marks.length === 1 ? "1 highlight" : marks.length + " highlights"} on this page. <a href="#your-highlights">See ${marks.length === 1 ? "it" : "them"}</a></span>`
      : '<span>Select any words to <mark>highlight</mark> them.</span>');
    panel.querySelector("ul").replaceChildren(...marks.map((m) => {
      const li = document.createElement("li"), go = document.createElement("button"), no = document.createElement("button");
      go.type = no.type = "button"; go.className = "my-marks-go"; go.append(Object.assign(document.createElement("span"), { textContent: neat(m.t) }));
      go.addEventListener("click", () => {
        const el = document.querySelector(`.my-mark[data-s="${m.s}"]`); if (!el) return;
        const shut = el.closest("details:not([open])"); if (shut) shut.open = true;
        el.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      });
      no.className = "my-marks-no"; no.textContent = "×"; no.setAttribute("aria-label", "Remove this highlight: " + neat(m.t).slice(0, 60));
      no.addEventListener("click", () => { remove(m); say.textContent = "Highlight removed"; (panel.hidden ? tip : panel).focus?.({ preventScroll: true }); });
      li.append(go, no); return li;
    }));
  };
  const remove = (m) => { wipe(m); marks = marks.filter((x) => x !== m); store(); };
  const store = () => { const shown = marks; marks = [...shown, ...lost]; save(); marks = shown; list(); };
  const add = (s, e) => {
    const all = read().text;
    while (s < e && /\s/.test(all[s])) s++;
    while (e > s && /\s/.test(all[e - 1])) e--;
    if (e - s < 2) return;
    // A selection that stops inside a word takes the whole word.
    const letter = /[\p{L}\p{N}\p{M}]/u;
    while (s > 0 && letter.test(all[s]) && letter.test(all[s - 1])) s--;
    while (e < all.length && letter.test(all[e - 1]) && letter.test(all[e])) e++;
    // A mark drawn over another one joins it.
    for (const m of marks.filter((m) => m.s < e && m.s + m.t.length > s)) { s = Math.min(s, m.s); e = Math.max(e, m.s + m.t.length); wipe(m); marks = marks.filter((x) => x !== m); }
    const m = { s, t: all.slice(s, e) };
    marks.push(m); paint(m, true); store();
    say.textContent = "Highlighted";
  };
  const copyBtn = panel.querySelector("[data-copy]");
  copyBtn.addEventListener("click", async () => {
    const title = document.querySelector(".entry-head h1").textContent.trim();
    try { await navigator.clipboard.writeText(`${title}\n${location.origin + location.pathname}\n\n${marks.map((m) => "• " + neat(m.t)).join("\n")}\n`); copyBtn.textContent = "Copied"; }
    catch { copyBtn.textContent = "Couldn't copy"; }
    setTimeout(() => { copyBtn.textContent = "Copy them all"; }, 2000);
  });
  // Clearing everything asks once more, in the same button.
  const clearBtn = panel.querySelector("[data-clear]");
  clearBtn.addEventListener("click", () => {
    if (!clearBtn.dataset.sure) { clearBtn.dataset.sure = "1"; clearBtn.textContent = "Press again to clear"; setTimeout(() => { delete clearBtn.dataset.sure; clearBtn.textContent = "Clear them all"; }, 3000); return; }
    marks.forEach(wipe); marks = []; store();
  });
  list();

  // The button that appears by a selection, or by a mark that is tapped.
  const pop = document.createElement("button");
  pop.type = "button"; pop.className = "marker-pop"; pop.hidden = true;
  document.body.append(pop);
  const touch = matchMedia("(hover: none)");
  let act = null;
  const place = (r, word, fn) => {
    act = fn; pop.innerHTML = pen + word; pop.hidden = false;
    const w = pop.offsetWidth, h = pop.offsetHeight;
    const above = !touch.matches && r.top > h + 80; // a phone's own copy menu sits above the words
    pop.style.left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), document.documentElement.clientWidth - w - 8) + scrollX + "px";
    pop.style.top = (above ? r.top - h - 10 : Math.min(r.bottom + (touch.matches ? 34 : 10), innerHeight - h - 12)) + scrollY + "px";
  };
  const hide = () => { pop.hidden = true; act = null; };
  const look = () => {
    const sel = getSelection();
    if (!sel.rangeCount || sel.isCollapsed) { if (!act || act.kind !== "mark") hide(); return; }
    const range = sel.getRangeAt(0);
    let s = -1, e = -1;
    for (const { n, at } of read().nodes) {
      if (!range.intersectsNode(n)) continue;
      const from = n === range.startContainer ? range.startOffset : 0, to = n === range.endContainer ? range.endOffset : n.length;
      if (from >= to) continue;
      if (s < 0) s = at + from;
      e = at + to;
    }
    if (s < 0 || e - s < 2) return hide();
    const rects = range.getClientRects(), all = range.getBoundingClientRect();
    place(touch.matches || rects.length < 2 ? all : rects[0], "Highlight", () => { add(s, e); getSelection().removeAllRanges(); });
  };
  let held = false, wait = 0;
  addEventListener("pointerdown", (e) => { if (pop.contains(e.target)) return; held = e.pointerType === "mouse"; if (act?.kind === "mark") hide(); });
  addEventListener("pointerup", () => { held = false; clearTimeout(wait); wait = setTimeout(look, 20); });
  document.addEventListener("selectionchange", () => { clearTimeout(wait); if (!held) wait = setTimeout(look, 250); });
  pop.addEventListener("pointerdown", (e) => e.preventDefault()); // keeps the words selected
  pop.addEventListener("click", () => { const fn = act; hide(); fn?.(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") hide(); });
  document.addEventListener("click", (e) => {
    const el = e.target.closest?.(".my-mark");
    if (!el || e.target.closest("a") || !getSelection().isCollapsed) return;
    const m = marks.find((x) => String(x.s) === el.dataset.s); if (!m) return;
    const fn = () => remove(m); fn.kind = "mark";
    clearTimeout(wait); setTimeout(() => place(el.getBoundingClientRect(), "Remove", fn), 30);
  });
})();
