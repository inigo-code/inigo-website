// The App Playbook page: copy buttons, the whole file to the clipboard, and the stage list that follows the reader.
const status = () => document.getElementById("pb-status");
const say = (msg) => { const s = status(); if (s) { s.textContent = ""; requestAnimationFrame(() => (s.textContent = msg)); } };

const done = (btn, label) => {
  const was = btn.dataset.label || btn.textContent;
  btn.dataset.label = was;
  btn.textContent = label;
  btn.classList.add("is-done");
  clearTimeout(btn._t);
  btn._t = setTimeout(() => { btn.textContent = was; btn.classList.remove("is-done"); }, 2200);
};

const copyText = async (text) => {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    const t = Object.assign(document.createElement("textarea"), { value: text });
    t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
    document.body.append(t); t.select();
    const ok = document.execCommand("copy"); t.remove(); return ok;
  }
};

const init = () => {
  document.addEventListener("click", async (e) => {
    const one = e.target.closest("[data-copy]");
    const file = e.target.closest("[data-copy-file]");
    if (one) {
      const el = document.querySelector(one.dataset.copy);
      if (el && (await copyText(el.textContent.trim()))) { done(one, "Copied"); say("Copied to the clipboard"); }
    } else if (file) {
      try {
        // ClipboardItem with a promise keeps Safari's user-gesture rule happy while the file loads.
        const get = fetch(file.dataset.copyFile).then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); });
        let ok = false;
        if (window.ClipboardItem && navigator.clipboard?.write) {
          try {
            await navigator.clipboard.write([new ClipboardItem({ "text/plain": get.then((t) => new Blob([t], { type: "text/plain" })) })]);
            ok = true;
          } catch { /* fall back below */ }
        }
        if (!ok && !(await copyText(await get))) throw new Error("copy");
        done(file, "Copied. Paste it into your agent");
        say("The whole playbook is on your clipboard");
      } catch {
        done(file, "Couldn't copy. Use Download");
        say("Copying didn't work here. Use the download button instead.");
      }
    }
  });

  // The stage list marks the stage being read.
  const links = [...document.querySelectorAll(".pb-index a")];
  if (links.length) {
    const stages = links.map((a) => document.getElementById(a.hash.slice(1))).filter(Boolean);
    let current = null, queued = false;
    const mark = () => {
      queued = false;
      const line = innerHeight * 0.4;
      let on = stages[0];
      for (const s of stages) { if (s.getBoundingClientRect().top <= line) on = s; else break; }
      if (on === current) return;
      current = on;
      links.forEach((a) => {
        const is = a.hash === "#" + on.id;
        a.classList.toggle("is-current", is);
        if (is) a.setAttribute("aria-current", "step"); else a.removeAttribute("aria-current");
      });
    };
    addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(mark); } }, { passive: true });
    mark();
  }

  // Cards rise in once, as the rest of the site does.
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!calm && "IntersectionObserver" in window) {
    const rise = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); rise.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    document.querySelectorAll(".pb-steps > li, .pb-stage, .pb-skills > li, .pb-rule-grid > li, .pb-trap-list > li").forEach((el) => {
      if (el.getBoundingClientRect().top < innerHeight * 0.9) return;
      const i = [...el.parentElement.children].indexOf(el) % 3;
      el.style.setProperty("--d", (el.matches(".pb-stage") ? 0 : i * 70) + "ms");
      el.classList.add("rv");
      el.addEventListener("transitionend", function end(ev) {
        if (ev.target !== el || ev.propertyName !== "opacity") return;
        el.classList.remove("rv", "in"); el.style.removeProperty("--d"); el.removeEventListener("transitionend", end);
      });
      rise.observe(el);
    });
  }
};

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
