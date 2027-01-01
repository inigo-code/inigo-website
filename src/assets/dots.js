// Dot sculptures: thousands of small dots that gather into a 3D shape.
// Home page: a book, a bell surface and a tree, taking turns (.hero, with its three tabs and a pause button).
// Other pages: one shape beside the title (.head-motif). data-dots names it; without a name, the page's own line
// drawing is traced in dots.
// The line drawings are what browsers without WebGL or scripts show. base.njk hides them from the first paint with the
// class "dots-on", so they never flash up before the dots; `plain` brings them back if dots can't be drawn.
// Shapes sit in a box of about -1…1, y up. Each dot is [x, y, z, heat, size]: heat 0 is pale green, 1 is yellow.
const plain = () => document.documentElement.classList.remove("dots-on");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const TAU = Math.PI * 2;
let seed = 1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(TAU * rnd());

// ---- Building blocks ----
const tube = (o, a, b, n, r, heat, size = 1) => {
  for (let i = 0; i < n; i++) {
    const t = (i + rnd()) / n, q = rnd() * TAU, s = r * Math.sqrt(rnd());
    o.push([a[0] + (b[0] - a[0]) * t + Math.cos(q) * s, a[1] + (b[1] - a[1]) * t + Math.sin(q) * s, a[2] + (b[2] - a[2]) * t + (rnd() - .5) * 2 * s, heat, size]);
  }
};
const ball = (o, c, n, r, heat, size = 1) => {
  for (let i = 0; i < n; i++) { // evenly over the surface
    const y = 1 - 2 * (i + .5) / n, q = i * 2.39996, s = Math.sqrt(1 - y * y);
    o.push([c[0] + Math.cos(q) * s * r, c[1] + y * r, c[2] + Math.sin(q) * s * r, heat, size]);
  }
};
const box = (o, c, d, n, heat, size = 1) => {
  const [w, h, l] = d, area = [w * h, w * h, w * l, w * l, h * l, h * l], sum = area.reduce((a, b) => a + b);
  area.forEach((f, k) => {
    for (let i = 0, m = Math.round(n * f / sum); i < m; i++) {
      const u = rnd() - .5, v = rnd() - .5, s = k % 2 ? .5 : -.5;
      const p = k < 2 ? [u, v, s] : k < 4 ? [u, s, v] : [s, u, v];
      o.push([c[0] + p[0] * w, c[1] + p[1] * h, c[2] + p[2] * l, heat, size]);
    }
  });
  const e = Math.round(n * .035); // crisp edges
  for (const x of [-.5, .5]) for (const y of [-.5, .5]) {
    tube(o, [c[0] + x * w, c[1] + y * h, c[2] - l / 2], [c[0] + x * w, c[1] + y * h, c[2] + l / 2], e, .004, heat, size * 1.1);
    tube(o, [c[0] + x * w, c[1] - h / 2, c[2] + y * l], [c[0] + x * w, c[1] + h / 2, c[2] + y * l], e, .004, heat, size * 1.1);
    tube(o, [c[0] - w / 2, c[1] + x * h, c[2] + y * l], [c[0] + w / 2, c[1] + x * h, c[2] + y * l], e, .004, heat, size * 1.1);
  }
};
const NODES = [[-1, 0, .1], [-.5, .5, -.25], [-.45, -.45, .3], [.05, .08, .05], [.1, -.62, -.25], [.5, .6, .2], [.55, -.28, .35], [1, .12, -.1]];
const EDGES = [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4], [1, 5], [3, 5], [3, 6], [4, 6], [5, 7], [6, 7]];
const SHORT = new Set(["0,2", "2,3", "3,6", "6,7"]), ON = new Set([0, 2, 3, 6, 7]);
const network = (o, n, place, r = .1, thick = .016) => {
  const pts = NODES.map(place), len = EDGES.map(([a, b]) => Math.hypot(...pts[a].map((v, i) => v - pts[b][i])));
  const all = len.reduce((a, l, i) => a + l * (SHORT.has(EDGES[i] + "") ? 2.4 : 1), 0);
  pts.forEach((p, i) => ball(o, p, Math.round(n * .55 / pts.length), ON.has(i) ? r : r * .8, ON.has(i) ? 1 : 0, 1));
  EDGES.forEach(([a, b], i) => {
    const hot = SHORT.has(a + "," + b);
    tube(o, pts[a], pts[b], Math.round(n * .45 * len[i] * (hot ? 2.4 : 1) / all), hot ? thick : thick * .4, hot ? 1 : 0, hot ? 1 : .85);
  });
};

// ---- Shapes ----
const shapes = {
  // An open book, one page mid-turn, and a network with its shortest path rising off the pages
  book(n) {
    const o = [], lift = (u) => .17 * Math.sin(Math.PI * Math.pow(u, .62)) * (1 - u * .35), W = 1.05, D = .7;
    for (const side of [-1, 1]) {
      for (let k = 0; k < n * .1; k++) { const u = Math.sqrt(rnd()) , v = rnd() * 2 - 1; o.push([side * u * W, lift(u) - .5, v * D, 0, .5]); } // paper
      for (let row = 0; row < 9; row++) { // lines of text; one on each page is highlighted
        const z = -D * .78 + row * D * .195, hot = row === (side < 0 ? 2 : 5), end = row % 4 === 3 ? .6 : .9, m = n * (hot ? .021 : .0105);
        for (let k = 0; k < m; k++) { const u = .12 + (end - .12) * (k / m); o.push([side * u * W, lift(u) - .488, z + (rnd() - .5) * (hot ? .075 : .014), hot ? 1 : 0, hot ? .95 : 1]); }
      }
      for (let layer = 0; layer < 5; layer++) { // the block of pages under it
        const y = -.515 - layer * .022, m = n * .0125;
        for (let k = 0; k < m; k++) { const u = k / m; o.push([side * u * (W + layer * .006), lift(u) * (1 - layer * .13) + y, D, 0, .7]); }
        for (let k = 0; k < m * .7; k++) o.push([side * (W + layer * .006), lift(1) + y, (k / (m * .7) * 2 - 1) * D, 0, .7]);
      }
      tube(o, [side * (W + .06), -.63, -D - .05], [side * (W + .06), -.63, D + .05], n * .008, .008, 1, .9); // the cover's edge
      tube(o, [0, -.63, D + .05], [side * (W + .06), -.63, D + .05], n * .007, .008, 1, .9);
    }
    for (let k = 0; k < n * .05; k++) { // the turning page
      const u = rnd(), v = rnd() * 2 - 1, q = 1.05 + u * .75; o.push([Math.cos(q) * u * .9 + .02, Math.sin(q) * u * .62 - .46, v * D, 0, .55]);
    }
    const m = o.length, left = n - m;
    network(o, left * .86, (p) => [p[0] * .74, .5 + p[1] * .44, p[2] * .9], .062, .012);
    while (o.length < n) { const t = rnd(), q = rnd() * TAU, r = .12 + t * .6 * rnd(); o.push([Math.cos(q) * r, -.34 + t * .75, Math.sin(q) * r * .6, rnd() < .5 ? 1 : 0, .6]); } // on its way up
    return o;
  },
  // The normal distribution in two directions: a surface, yellow inside one standard deviation
  bell(n) {
    const o = [], g = Math.floor(Math.sqrt(n * .78 / (Math.PI / 4))), f = (r) => 1.25 * Math.exp(-r * r * 4.6) - .58;
    for (let i = 0; i < g; i++) for (let j = 0; j < g; j++) {
      const x = (i / (g - 1) * 2 - 1) * 1.15, z = (j / (g - 1) * 2 - 1) * 1.15, r = Math.hypot(x, z);
      if (r < 1.15) o.push([x, f(r), z, r < .33 ? 1 : 0, r < .33 ? 1 : .55 + .35 * Math.exp(-r * r)]);
    }
    for (const r of [.33, .66, .99]) for (let k = 0, m = n * .05 * (r + .35); k < m; k++) { const q = k / m * TAU; o.push([Math.cos(q) * r, f(r) + .008, Math.sin(q) * r, r < .5 ? 1 : 0, 1.15]); }
    while (o.length < n) { const x = gauss() * .33, z = gauss() * .33, r = Math.hypot(x, z); o.push([x, f(r) + .06 + rnd() * rnd() * .8, z, rnd() < .6 ? 1 : 0, .7]); } // answers falling into place
    return o;
  },
  // A tree whose crown is a heart
  tree(n) {
    const o = [], tips = [], inside = (x, y, z) => { const a = x * x + 2.25 * z * z + y * y - 1; return a * a * a - x * x * y * y * y - .1125 * z * z * y * y * y; };
    const grow = (p, yaw, up, len, w, d) => {
      const e = [p[0] + Math.sin(up) * Math.cos(yaw) * len, p[1] + Math.cos(up) * len, p[2] + Math.sin(up) * Math.sin(yaw) * len];
      tube(o, p, e, Math.round(n * len * w * 1.55) + 8, w, 0, .85);
      if (!d) { tips.push(e); return; }
      for (let k = 0; k < 3; k++) grow(e, yaw + k * TAU / 3 + rnd() * .5, Math.min(1.15, .42 + rnd() * .3 + (3 - d) * .12), len * .68, w * .58, d - 1);
    };
    grow([0, -1, 0], 0, 0, .52, .062, 3);
    for (let k = 0; k < 7; k++) { const q = k / 7 * TAU; tube(o, [0, -.94, 0], [Math.cos(q) * .24, -1.01, Math.sin(q) * .24], n * .004, .022, 0, .8); } // roots
    for (let k = 0; k < n * .075; k++) { const r = Math.sqrt(k / (n * .075)) * .95, q = k * 2.39996; o.push([Math.cos(q) * r, -1.01 + Math.sin(r * 7 + q) * .008, Math.sin(q) * r, 0, .5]); } // ground
    for (let k = 0; k < n * .01; k++) { const r = Math.sqrt(rnd()) * .7, q = rnd() * TAU; o.push([Math.cos(q) * r, -.99, Math.sin(q) * r, 1, .9]); } // fallen leaves
    const clumps = Array.from({ length: 90 }, () => { let p; do p = [rnd() * 2.6 - 1.3, rnd() * 2.6 - 1.2, rnd() * 1.6 - .8]; while (Math.abs(inside(...p) + .03) > .1); return p; });
    while (o.length < n) { // leaves, in clumps, most of them near the heart's skin
      const c = clumps[rnd() * clumps.length | 0], loose = rnd() < .28;
      const p = loose ? [rnd() * 2.6 - 1.3, rnd() * 2.6 - 1.2, rnd() * 1.6 - .8] : [c[0] + gauss() * .13, c[1] + gauss() * .13, c[2] + gauss() * .13], v = inside(...p);
      if (v > 0 || (v < -.35 && rnd() < .8)) continue;
      o.push([p[0] * .8, p[1] * .74 + .2, p[2] * .85, rnd() < .74 ? 1 : 0, .65 + rnd() * .5]);
    }
    return o;
  },
  net(n) { const o = []; network(o, n, (p) => [p[0] * .95, p[1] * 1.05, p[2] * 1.5], .13, .024); return o; },
  bars(n) {
    const o = [], h = [.5, .8, .66, 1.12, 1.5];
    h.forEach((v, i) => box(o, [-.84 + i * .42, v / 2 - .8, 0], [.27, v, .27], n * .165, i === 4 ? 1 : 0, .8));
    const top = h.map((v, i) => [-.84 + i * .42, v - .8 + .2, .0]);
    for (let i = 0; i < 4; i++) tube(o, top[i], top[i + 1], n * .02, .014, 1);
    top.forEach((p) => ball(o, p, n * .012, .045, 1));
    return o;
  },
  scatter(n) {
    const o = [];
    for (let i = 0; i < 34; i++) { const x = -.9 + i * .0545, e = gauss() * .2; ball(o, [x, x * .68 + e, gauss() * .22], n * .021, .05, 0, .85); }
    tube(o, [-1.05, -.71, 0], [1.05, .71, 0], n * .14, .02, 1);
    tube(o, [-1.1, -.95, 0], [1.1, -.95, 0], n * .04, .006, 0, .8); tube(o, [-1.1, -.95, 0], [-1.1, .95, 0], n * .035, .006, 0, .8);
    return o;
  },
  // The feasible region of a linear programming problem, with its best corner marked
  region(n) {
    const o = [], P = [[-.95, -.8], [.5, -.8], [.72, -.25], [.15, .5], [-.95, .78]], hit = ([x, y]) => P.every((a, i) => { const b = P[(i + 1) % 5]; return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) >= 0; });
    for (let gx = -1, s = 2 / Math.sqrt(n * .75); gx < 1; gx += s) for (let gy = -1; gy < 1; gy += s) if (hit([gx, gy])) o.push([gx, gy, 0, 0, .6]);
    P.forEach((a, i) => { const b = P[(i + 1) % 5]; tube(o, [...a, 0], [...b, 0], n * .045, .014, 0); ball(o, [...a, 0], n * .018, i === 3 ? .1 : .055, i === 3 ? 1 : 0); });
    tube(o, [-.5, .93, .12], [.9, .01, .12], n * .09, .016, 1);
    tube(o, [-1.1, -.8, 0], [1.1, -.8, 0], n * .035, .006, 0); tube(o, [-.95, -1, 0], [-.95, 1, 0], n * .035, .006, 0);
    return o;
  },
  matrix(n) {
    const o = [];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) box(o, [(j - 1.5) * .48, (1.5 - i) * .48, i === j ? .16 : 0], [.33, .33, .2], n * .046, i === j ? 1 : 0, .8);
    for (const s of [-1, 1]) { tube(o, [s * 1.12, -1, 0], [s * 1.12, 1, 0], n * .03, .012, 0); for (const y of [-1, 1]) tube(o, [s * 1.12, y, 0], [s * .98, y, 0], n * .005, .012, 0); }
    return o;
  },
  queue(n) {
    const o = [];
    for (let i = 0; i < 5; i++) { const x = -1.05 + i * .36, z = .22 - i * .06, hot = i === 4; ball(o, [x, .2, z], n * .04, .105, hot ? 1 : 0, .85); for (let k = 0; k < n * .085; k++) { const t = rnd(), q = rnd() * TAU, r = .15 * (1 - t * .45) * (t > .93 ? rnd() : 1); o.push([x + Math.cos(q) * r, -.52 + t * .56, z + Math.sin(q) * r, hot ? 1 : 0, .75]); } }
    box(o, [.86, -.3, 0], [.5, .46, .5], n * .2, 0, .8); ball(o, [.86, .36, -.05], n * .045, .12, 0, .85);
    return o;
  },
  clock(n) {
    const o = [];
    for (let k = 0; k < n * .5; k++) { const q = rnd() * TAU, w = rnd() * TAU, r = .92 + Math.cos(w) * .06; o.push([Math.cos(q) * r, Math.sin(q) * r, Math.sin(w) * .1, 0, .85]); }
    for (let k = 0; k < 12; k++) { const q = k / 12 * TAU, a = k % 3 ? .74 : .66; tube(o, [Math.cos(q) * a, Math.sin(q) * a, .03], [Math.cos(q) * .8, Math.sin(q) * .8, .03], n * .014, .014, 0); }
    tube(o, [0, 0, .05], [0, .58, .05], n * .1, .026, 1); tube(o, [0, 0, .05], [.38, .2, .05], n * .08, .03, 1); ball(o, [0, 0, .05], n * .03, .06, 1);
    return o;
  },
};
// A line drawing, traced in dots and given some thickness
const trace = (svg, n) => {
  const o = [], lines = [...svg.children].filter((e) => e.getTotalLength).map((e) => [e, e.getTotalLength(), e.classList.contains("a")]);
  const all = lines.reduce((a, [, l, hot]) => a + l * (hot ? 1.7 : 1), 0);
  for (const [e, l, hot] of lines) for (let i = 0, m = Math.round(n * l * (hot ? 1.7 : 1) / all); i < m; i++) {
    const p = e.getPointAtLength(l * (i + rnd()) / m), q = rnd() * TAU, r = Math.sqrt(rnd()) * (hot ? .019 : .013), z = (i % 4) / 3 - .5;
    o.push([(p.x - 120) / 104 + Math.cos(q) * r, (120 - p.y) / 104 + Math.sin(q) * r, z * (hot ? .1 : .15) + (hot ? .12 : 0), hot ? 1 : 0, hot ? 1 : .85]);
  }
  return o;
};
// Exactly n dots, in an order that lets one shape flow across into the next
const fit = (o, n) => {
  while (o.length > n) o.splice(rnd() * o.length | 0, 1);
  const have = o.length; while (o.length < n) { const p = o[rnd() * have | 0]; o.push([p[0] + gauss() * .004, p[1] + gauss() * .004, p[2], p[3], p[4]]); }
  return o.map((p) => [p, p[0] + p[1] * .3 + rnd() * .5]).sort((a, b) => a[1] - b[1]).map((p) => p[0]);
};

const VERT = `
attribute vec4 a, b; attribute vec3 s;
uniform vec2 size, centre, mouse; uniform vec4 turn; uniform float scale, m, t, px, live; varying vec3 col; varying float al;
void main() {
  float p = clamp(m * 1.55 - s.z * .55, 0., 1.); p = p * p * p * (p * (p * 6. - 15.) + 10.);
  vec3 v = mix(a.xyz, b.xyz, p);
  vec3 away = vec3(sin(s.z * 91.), cos(s.z * 57.), sin(s.z * 33. + 1.));
  v += away * sin(p * 3.14159) * .32;
  v += live * .0065 * vec3(sin(t + s.z * 40.), sin(t * 1.2 + s.z * 70.), cos(t * .9 + s.z * 20.));
  v = vec3(v.x * turn.x + v.z * turn.y, v.y, v.z * turn.x - v.x * turn.y);
  v = vec3(v.x, v.y * turn.z - v.z * turn.w, v.z * turn.z + v.y * turn.w);
  float f = 1. / (1. - v.z * .24);
  vec2 q = centre + vec2(v.x, -v.y) * f * scale;
  vec2 d = q - mouse; float l = length(d), reach = scale * .34;
  q += live * d / (l + .01) * 26. * pow(max(0., 1. - l / reach), 2.);
  float heat = mix(a.w, b.w, p), near = clamp(v.z * .5 + .5, 0., 1.);
  col = mix(mix(vec3(.40, .58, .48), vec3(.90, .96, .91), near), mix(vec3(.80, .69, .05), vec3(1., .92, .16), near), heat);
  al = mix(.38, 1., near);
  gl_PointSize = max(1.1 * px, mix(s.x, s.y, p) * px * scale * .0098 * f * mix(1., 1.16, heat));
  gl_Position = vec4(q / size * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
}`;
const FRAG = `precision mediump float; varying vec3 col; varying float al;
void main() { float d = length(gl_PointCoord - .5) * 2.; float e = al * (1. - smoothstep(.72, 1., d)); if (e < .02) discard; gl_FragColor = vec4(col * e, e); }`;

// Draws one canvas. `space` is the element the shape fills; the canvas may be larger, so dots can stray past it.
const sculpture = (canvas, space, sets, { tilt, count, sway, pointerArea }) => {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const u = Object.fromEntries(["size", "centre", "mouse", "turn", "scale", "m", "t", "px", "live"].map((k) => [k, gl.getUniformLocation(pr, k)]));
  const seeds = Float32Array.from({ length: count }, rnd);
  const buf = (name, n) => { const b = gl.createBuffer(), at = gl.getAttribLocation(pr, name); return (data) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, n, gl.FLOAT, false, 0, 0); }; };
  const putA = buf("a", 4), putB = buf("b", 4), putS = buf("s", 3);
  const flat = (o) => { const v = new Float32Array(count * 4), z = new Float32Array(count); o.forEach((p, i) => { v.set(p.slice(0, 4), i * 4); z[i] = p[4]; }); return { v, z }; };
  // Where the dots set off from: a loose haze round the shape itself. It thins out with no edge of its own and stays
  // inside the canvas, whose straight sides would otherwise cut it into a square.
  const haze = ({ v }) => flat(Array.from({ length: count }, (_, i) => {
    const near = .5 + rnd() * .6, p = [0, 1, 2].map((j) => v[i * 4 + j] * near + gauss() * .34), l = Math.hypot(...p), k = l > .9 ? (.9 + .6 * (1 - Math.exp((.9 - l) / .6))) / l : 1;
    return [p[0] * k, p[1] * k, p[2] * k, v[i * 4 + 3], .5];
  }));
  let from, to, m = 1, began = 0, dur = 1700, W = 1, H = 1, ratio = 1, cx = 0, cy = 0, scale = 1;
  let tiltFrom = tilt[0], tiltTo = tilt[0], yaw = 0, pitch = 0, aimYaw = 0, aimPitch = 0, mx = -1e4, my = -1e4, raf = 0, seen = true, last = 0, clock = 0;
  const load = () => {
    putA(from.v); putB(to.v);
    const s = new Float32Array(count * 3); for (let i = 0; i < count; i++) { s[i * 3] = from.z[i]; s[i * 3 + 1] = to.z[i]; s[i * 3 + 2] = seeds[i]; } putS(s);
  };
  const size = () => {
    const c = canvas.getBoundingClientRect(), s = space.getBoundingClientRect();
    ratio = Math.min(devicePixelRatio || 1, 2); W = c.width; H = c.height; if (!W || !H) return;
    const w = Math.round(W * ratio), h = Math.round(H * ratio); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    cx = s.left - c.left + s.width / 2; cy = s.top - c.top + s.height / 2; scale = Math.min(s.width / 2.55, s.height / 2.25);
  };
  const ease = (x) => 1 - Math.pow(1 - x, 3);
  const draw = (now) => {
    raf = 0; if (!to) return;
    const dt = Math.min(50, now - (last || now)); last = now; clock += dt;
    if (began) { m = Math.min(1, (now - began) / dur); if (m === 1) began = 0; }
    yaw += (aimYaw - yaw) * .06; pitch += (aimPitch - pitch) * .06;
    const y = (sway && !calm.matches ? Math.sin(clock / 4200) * .34 : -.3) + yaw, x = tiltFrom + (tiltTo - tiltFrom) * ease(m) + pitch;
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.size, W, H); gl.uniform2f(u.centre, cx, cy); gl.uniform2f(u.mouse, mx, my); gl.uniform4f(u.turn, Math.cos(y), Math.sin(y), Math.cos(x), Math.sin(x));
    gl.uniform1f(u.scale, scale); gl.uniform1f(u.m, m); gl.uniform1f(u.t, clock / 900); gl.uniform1f(u.px, ratio); gl.uniform1f(u.live, calm.matches ? 0 : 1);
    gl.drawArrays(gl.POINTS, 0, count);
    if (seen && !calm.matches && (sway && !api.paused || began || Math.abs(aimYaw - yaw) + Math.abs(aimPitch - pitch) > .002)) wake();
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(draw); };
  const api = {
    paused: false, wake,
    show(i) {
      const first = !to;
      if (m < 1 && !calm.matches) { // called away mid-move: set off from wherever each dot is now
        const v = new Float32Array(count * 4), z = new Float32Array(count);
        for (let k = 0; k < count; k++) {
          let p = Math.max(0, Math.min(1, m * 1.55 - seeds[k] * .55)); p = p * p * p * (p * (p * 6 - 15) + 10);
          for (let j = 0; j < 4; j++) v[k * 4 + j] = from.v[k * 4 + j] + (to.v[k * 4 + j] - from.v[k * 4 + j]) * p;
          z[k] = from.z[k] + (to.z[k] - from.z[k]) * p;
        }
        tiltFrom += (tiltTo - tiltFrom) * ease(m); from = { v, z };
      } else { from = to; tiltFrom = tiltTo; }
      to = typeof sets[i] === "function" ? (sets[i] = flat(fit(sets[i](), count))) : sets[i];
      if (first) from = haze(to);
      tiltTo = tilt[i]; load();
      if (calm.matches) { m = 1; began = 0; tiltFrom = tiltTo; } else { m = 0; began = performance.now(); last = 0; }
      wake();
    },
  };
  new ResizeObserver(() => { size(); wake(); }).observe(canvas); new ResizeObserver(() => { size(); wake(); }).observe(space);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; last = 0; if (seen) wake(); }).observe(canvas);
  calm.addEventListener("change", wake);
  canvas.addEventListener("webglcontextlost", () => { canvas.hidden = true; canvas.parentElement.classList.remove("has-dots"); plain(); });
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    pointerArea.addEventListener("pointermove", (e) => {
      if (calm.matches || e.pointerType !== "mouse") return;
      const c = canvas.getBoundingClientRect(); mx = e.clientX - c.left; my = e.clientY - c.top;
      aimYaw = Math.max(-1, Math.min(1, (mx - cx) / (W / 2))) * .3; aimPitch = Math.max(-1, Math.min(1, (my - cy) / (H / 2))) * .14; wake();
    });
    pointerArea.addEventListener("pointerleave", () => { mx = my = -1e4; aimYaw = aimPitch = 0; wake(); });
  }
  size(); return api;
};

const phone = matchMedia("(max-width: 760px)").matches;
const TILT = { book: .5, bell: .42, tree: .14, net: .1, bars: .24, queue: .2, region: .06, matrix: .1, scatter: .06, clock: .06 };

// The home page: three shapes that take turns, each with its tab
const hero = document.querySelector(".hero[data-dots]");
if (hero) {
  const names = hero.dataset.dots.split(" "), count = phone ? 9000 : 16000;
  const art = sculpture(hero.querySelector(".hero-dots"), hero.querySelector(".hero-space"), names.map((k) => () => shapes[k](count)), { tilt: names.map((k) => TILT[k]), count, sway: true, pointerArea: hero });
  const tabs = [...hero.querySelectorAll(".hero-tab")], play = hero.querySelector(".hero-play");
  if (art) {
    hero.classList.add("has-dots");
    let at = 0, timer = 0, left = 0, since = 0;
    const turn = 8000, moving = () => hero.classList.contains("playing");
    const plan = (ms) => { clearTimeout(timer); left = ms; since = performance.now(); if (moving()) timer = setTimeout(() => go((at + 1) % names.length), ms); };
    const go = (i) => { at = i; tabs.forEach((b, k) => b.setAttribute("aria-pressed", String(k === i))); art.show(i); plan(turn); };
    const set = (on) => {
      if (!on) { left = Math.max(600, left - (performance.now() - since)); clearTimeout(timer); }
      hero.classList.toggle("playing", on); art.paused = !on; play.setAttribute("aria-label", on ? "Pause the moving dots" : "Play the moving dots");
      if (on) { plan(left || turn); art.wake(); }
    };
    tabs.forEach((b, i) => b.addEventListener("click", () => { go(i); }));
    play.addEventListener("click", () => set(!moving()));
    document.addEventListener("visibilitychange", () => { if (document.hidden) clearTimeout(timer); else if (moving()) go(at); });
    if (calm.matches) set(false);
    play.hidden = calm.matches;
    go(0);
  } else plain();
}

// Every other page: one shape beside the title, which gathers once and then only turns with the pointer
const head = document.querySelector(".head-motif");
if (head) {
  const svg = head.querySelector("svg"), name = head.dataset.dots, count = phone ? 3200 : 7000;
  if (head.getClientRects().length && (svg || shapes[name])) {
    const canvas = Object.assign(document.createElement("canvas"), { className: "head-dots" }); canvas.setAttribute("aria-hidden", "true");
    head.append(canvas);
    const art = sculpture(canvas, head, [() => (shapes[name] ? shapes[name](count) : trace(svg, count))], { tilt: [TILT[name] ?? .08], count, sway: false, pointerArea: head.parentElement });
    if (art) { head.classList.add("has-dots"); art.show(0); } else { canvas.remove(); plain(); }
  }
}
