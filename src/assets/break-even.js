// The live break-even chart: four sliders, one chart. The sums are in breakEven(), which the tests check.
export const breakEven = ({ price, variable, fixed, sales }) => {
  const each = price - variable, profit = sales * each - fixed;
  const units = each > 0 ? Math.ceil(fixed / each - 1e-9) : Infinity; // whole bags, as a shop would count them
  return { each, units, point: each > 0 ? fixed / each : Infinity, revenue: units * price, profit };
};
export const inr = (n) => (n < 0 ? "−₹" : "₹") + Math.abs(Math.round(n)).toLocaleString("en-IN");

const XMAX = 2000, YMAX = 1000000;
const draw = (v, W, H) => {
  const r = breakEven(v), small = W < 460;
  const L = small ? 38 : 52, R = 14, T = 30, B = 50;
  const x = (u) => +(L + (u / XMAX) * (W - L - R)).toFixed(1), y = (m) => +(H - B - (m / YMAX) * (H - T - B)).toFixed(1);
  const rev = (u) => u * v.price, cost = (u) => v.fixed + u * v.variable;
  const poly = (a, b) => `${x(a)},${y(rev(a))} ${x(b)},${y(rev(b))} ${x(b)},${y(cost(b))} ${x(a)},${y(cost(a))}`;
  const p = Math.min(r.point, XMAX), q = v.sales, win = r.profit >= 0;
  const on = r.point <= XMAX && rev(r.point) <= YMAX;
  let s = `<svg class="fig be-fig" viewBox="0 0 ${W} ${H}" role="img" aria-label="Break-even chart. Sales cross total cost at ${r.units === Infinity ? "no point" : r.units.toLocaleString("en-IN") + " bags"}.">`;
  s += `<defs><clipPath id="be-clip"><rect x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}"/></clipPath></defs>`;
  s += `<g class="f-grid">${[250000, 500000, 750000, 1000000].map((m) => `<line x1="${L}" y1="${y(m)}" x2="${W - R}" y2="${y(m)}"/>`).join("")}</g>`;
  s += `<g clip-path="url(#be-clip)"><polygon class="f-l1" points="${poly(0, p)}"/>`;
  if (p < XMAX) s += `<polygon class="f-l2" points="${poly(p, XMAX)}"/>`;
  if (q > p) s += `<polygon class="f-acc" points="${poly(p, q)}"/>`;
  s += `<line class="f-dash" x1="${x(0)}" y1="${y(v.fixed)}" x2="${x(XMAX)}" y2="${y(v.fixed)}"/><line class="be-cost" x1="${x(0)}" y1="${y(cost(0))}" x2="${x(XMAX)}" y2="${y(cost(XMAX))}"/><line class="be-sales" x1="${x(0)}" y1="${y(0)}" x2="${x(XMAX)}" y2="${y(rev(XMAX))}"/>`;
  s += `<line class="be-now" x1="${x(q)}" y1="${T}" x2="${x(q)}" y2="${y(0)}"/><line class="be-gap${win ? "" : " loss"}" x1="${x(q)}" y1="${y(rev(q))}" x2="${x(q)}" y2="${y(cost(q))}"/>`;
  if (on) s += `<line class="be-drop" x1="${x(p)}" y1="${y(rev(p))}" x2="${x(p)}" y2="${y(0)}"/>`;
  s += `</g><line class="f-axis" x1="${L}" y1="${y(0)}" x2="${W - R}" y2="${y(0)}"/><line class="f-axis" x1="${L}" y1="${y(0)}" x2="${L}" y2="${T - 6}"/>`;
  const ticks = [0, 500, 1000, 1500, 2000];
  s += `<g class="be-tick">${ticks.map((u) => `<text x="${x(u)}" y="${H - B + 25}" text-anchor="${u === XMAX ? "end" : "middle"}">${u.toLocaleString("en-IN")}</text>`).join("")}${[2.5, 5, 7.5, 10].map((m) => `<text x="${L - 7}" y="${y(m * 100000) + 4}" text-anchor="end">${m}</text>`).join("")}<text x="${small ? 4 : 10}" y="14">₹ lakh</text><text x="${W - R}" y="${H - 6}" text-anchor="end">Bags a month</text></g>`;
  // The grip on the baseline says the chart itself can be dragged.
  s += `<g class="be-grip"><circle cx="${x(q)}" cy="${y(0)}" r="9"/><path d="M${x(q) - 2.5} ${y(0) - 3.5}v7M${x(q) + 2.5} ${y(0) - 3.5}v7"/></g>`;
  if (on) {
    const px = x(p), py = y(rev(p)), left = px - L > 120;
    s += `<circle class="f-dot" cx="${px}" cy="${py}" r="7"/><text class="be-name" x="${left ? px - 14 : px + 16}" y="${left ? Math.max(py - 10, T + 14) : Math.min(py + 24, y(0) - 10)}" text-anchor="${left ? "end" : "start"}">Break-even</text>`;
  }
  return s + "</svg>";
};

if (typeof document !== "undefined") for (const box of document.querySelectorAll("[data-break-even]")) {
  const chart = box.querySelector(".be-chart"), inputs = [...box.querySelectorAll("input")];
  const reset = box.querySelector(".be-reset"), status = box.querySelector('[role="status"]');
  const start = Object.fromEntries(inputs.map((i) => [i.name, +i.defaultValue]));
  const by = Object.fromEntries(inputs.map((i) => [i.name, i]));
  const read = () => Object.fromEntries(inputs.map((i) => [i.name, +i.value]));
  const words = (v, r) => r.each <= 0 ? `Each bag ${r.each ? "loses " + inr(-r.each) : "earns nothing"}, so selling more can't help.`
    : r.profit > 0 ? `At ${v.sales.toLocaleString("en-IN")} bags you make a profit of ${inr(r.profit)}.`
    : r.profit < 0 ? `At ${v.sales.toLocaleString("en-IN")} bags you make a loss of ${inr(-r.profit)}.`
    : `At ${v.sales.toLocaleString("en-IN")} bags you make no profit and no loss.`;
  let said = 0;
  const show = (v = read(), quiet) => {
    const r = breakEven(v);
    if (chart.clientWidth) chart.innerHTML = draw(v, Math.round(chart.clientWidth), Math.round(chart.clientHeight)); // until it has a size, the observer below waits
    box.querySelector("[data-bep]").textContent = r.units === Infinity ? "Never" : r.units.toLocaleString("en-IN");
    box.querySelector(".be-unit").textContent = r.units === Infinity ? "breaks even at this price" : "bags a month to break even";
    box.querySelector("[data-line]").textContent = words(v, r);
    box.classList.toggle("is-loss", r.profit < 0);
    for (const i of inputs) {
      const n = v[i.name], t = i.name === "sales" ? Math.round(n).toLocaleString("en-IN") : inr(Math.round(n / i.step) * i.step);
      box.querySelector(`[data-for="${i.name}"]`).textContent = t;
      i.setAttribute("aria-valuetext", i.name === "sales" ? t + " bags" : t);
      i.style.setProperty("--p", ((n - i.min) / (i.max - i.min)) * 100 + "%");
    }
    reset.hidden = inputs.every((i) => +i.value === start[i.name]);
    clearTimeout(said);
    if (!quiet) said = setTimeout(() => { status.textContent = `${box.querySelector(".be-big").textContent}. ${words(v, r)}`; }, 700);
  };
  box.classList.add("on");
  let w = 0;
  new ResizeObserver(() => { if (chart.clientWidth !== w) { w = chart.clientWidth; show(undefined, true); } }).observe(chart);

  // Once, as it comes into view, the price slides up and back to show that the chart is live. Any touch ends it.
  let demo = 0;
  const stop = () => { if (!demo) return; cancelAnimationFrame(demo); demo = 0; by.price.value = start.price; show(undefined, true); };
  box.addEventListener("input", () => { if (demo) { cancelAnimationFrame(demo); demo = 0; } show(); });
  box.addEventListener("pointerdown", stop); box.addEventListener("focusin", stop);
  if (matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) {
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return;
      io.disconnect();
      if (!inputs.every((i) => +i.value === start[i.name]) || box.contains(document.activeElement)) return;
      let t0 = 0;
      const step = (t) => {
        t0 ||= t + 350;
        const k = Math.min(1, Math.max(0, (t - t0) / 1900)), price = start.price + 130 * Math.sin(Math.PI * k) ** 2;
        by.price.value = k < 1 ? price : start.price;
        show({ ...read(), price: k < 1 ? price : start.price }, true);
        demo = k < 1 ? requestAnimationFrame(step) : 0;
      };
      demo = requestAnimationFrame(step);
    }, { threshold: 0.7 });
    io.observe(chart);
  }
  reset.addEventListener("click", () => { inputs.forEach((i) => (i.value = start[i.name])); show(); by.price.focus({ preventScroll: true }); });

  // Dragging across the chart moves the bags sold. Up and down still scrolls the page on a phone.
  const drag = (e) => {
    const r = chart.getBoundingClientRect(), L = r.width < 460 ? 38 : 52;
    const u = ((e.clientX - r.left - L) / (r.width - L - 14)) * XMAX;
    by.sales.value = Math.round(Math.min(XMAX, Math.max(0, u)) / 50) * 50; show();
  };
  chart.addEventListener("pointerdown", (e) => { if (e.button) return; chart.setPointerCapture(e.pointerId); if (e.pointerType === "mouse") { e.preventDefault(); drag(e); } });
  chart.addEventListener("pointermove", (e) => { if (chart.hasPointerCapture(e.pointerId)) drag(e); });
}
