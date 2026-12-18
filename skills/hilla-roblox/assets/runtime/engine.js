
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";


// ##################################################################################################
// #  STYLE KIT   keep this part as it is and write your own SCENE below.                           #
// #  Units: 1 = one "stud". A kid is 5.2 tall and faces +z (towards the camera). Angles in degrees.#
// #  Everything must be a function of time t only, so frames can be rendered in any order.         #
// ##################################################################################################
const W=+(new URLSearchParams(location.search).get("w")||720), H=W*16/9, DUR = Number(document.getElementById('root').dataset.duration);

// ------------------------------------------------------------ maths
const D = Math.PI / 180, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeOut = (x) => 1 - (1 - clamp(x)) ** 3;
const easeIn = (x) => clamp(x) ** 2.4;
const back = (x) => { x = clamp(x) - 1; return 1 + 2.9 * x ** 3 + 1.9 * x ** 2; };                    // overshoots, then settles
const wobble = (a, f = 22, d = 6) => a > 0 ? Math.exp(-d * a) * Math.sin(f * a) : 0;                  // damped spring after an impact at a = 0
const rng = (seed) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// a smooth curve through [time, value] keys; a value is a number or an array of numbers
function track(t, keys) {
  const n = keys.length, arr = Array.isArray(keys[0][1]);
  const V = (i) => arr ? keys[i][1] : [keys[i][1]];
  let out;
  if (t <= keys[0][0]) out = V(0); else if (t >= keys[n - 1][0]) out = V(n - 1);
  else {
    let i = 0; while (t > keys[i + 1][0]) i++;
    const h = keys[i + 1][0] - keys[i][0], s = (t - keys[i][0]) / h, s2 = s * s, s3 = s2 * s;
    const slope = (j, c) => j <= 0 || j >= n - 1 ? 0 : (V(j + 1)[c] - V(j - 1)[c]) / (keys[j + 1][0] - keys[j - 1][0]);
    out = V(i).map((a, c) => (2 * s3 - 3 * s2 + 1) * a + (s3 - 2 * s2 + s) * h * slope(i, c) + (3 * s2 - 2 * s3) * V(i + 1)[c] + (s3 - s2) * h * slope(i + 1, c));
  }
  return arr ? out : out[0];
}

const _made = new Map();
const once = (key, fn) => { if (!_made.has(key)) _made.set(key, fn()); return _made.get(key); };
// every shape gets a soft baked gradient (darker towards the bottom) as vertex colours
function shaded(geo, k = .15) {
  geo.computeBoundingBox(); const { min, max } = geo.boundingBox, p = geo.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const v = (p.getY(i) - min.y) / Math.max(1e-6, max.y - min.y), s = 1 - k * (1 - v) ** 1.5; c.set([s, s, s], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); return geo;
}
// a block with soft rounded edges. prof: [[v 0..1 from the bottom, extra width]], for cuffs, hems and flares. seg: extra rings, so it can bend
function block(w, h, d, o = {}) {
  return once('b' + [w, h, d] + JSON.stringify(o), () => {
    const { r = .13, n = 2, prof = [[0, 0], [1, 0]], shade = .15, seg = 1, y0 = 0 } = o;
    const R = Math.min(r, w / 2 - .002, h / 2 - .002, d / 2 - .002), lv = [];
    const grow = (v) => { let i = 0; while (i < prof.length - 2 && v > prof[i + 1][0]) i++; const [a, x] = prof[i], [b, y] = prof[i + 1]; return lerp(x, y, clamp((v - a) / (b - a))); };
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; lv.push([-h / 2 + R * (1 - Math.cos(a)), R * (1 - Math.sin(a)), grow(0)]); }
    const vs = new Set(prof.map((p) => p[0])); for (let i = 1; i < seg; i++) vs.add(i / seg);
    for (const v of [...vs].sort((a, b) => a - b)) if (v > .001 && v < .999) lv.push([lerp(-h / 2 + R, h / 2 - R, v), 0, grow(v)]);
    for (let i = n; i >= 0; i--) { const a = i / n * Math.PI / 2; lv.push([h / 2 - R * (1 - Math.cos(a)), R * (1 - Math.sin(a)), grow(1)]); }
    const m = 4 * (n + 1), pos = [], uv = [], idx = [];
    for (const [y, ins, g] of lv) {
      const X = (w + g) / 2 - ins, Z = (d + g) / 2 - ins, cr = Math.max(R - ins, .01);
      for (let q = 0; q < 4; q++) for (let j = 0; j <= n; j++) {
        const a = (q + j / n) * Math.PI / 2, sx = q === 0 || q === 3 ? 1 : -1, sz = q < 2 ? 1 : -1;
        pos.push(sx * (X - cr) + cr * Math.cos(a), y + y0, sz * (Z - cr) + cr * Math.sin(a)); uv.push((q * (n + 1) + j) / m, (y + h / 2) / h);
      }
    }
    for (let i = 0; i < lv.length - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; idx.push(a, a + m, b, b, a + m, b + m); }
    const c0 = pos.length / 3; pos.push(0, -h / 2 + y0, 0, 0, h / 2 + y0, 0); uv.push(.5, 0, .5, 1);
    const top = (lv.length - 1) * m;
    for (let j = 0; j < m; j++) { const k = (j + 1) % m; idx.push(c0, j, k, c0 + 1, top + k, top + j); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals(); return shaded(geo, shade);
  });
}
const ball = (r, o = {}) => once('s' + r + JSON.stringify(o), () => shaded(new THREE.SphereGeometry(r, 16, 12), o.shade ?? .15));
const tube = (r, h, o = {}) => once('t' + r + ',' + h + JSON.stringify(o), () => shaded(new THREE.CylinderGeometry(o.top ?? r, r, h, o.seg ?? 16), o.shade ?? .12));
const lathe = (key, pts, seg = 44, shade = .15) => once('l' + key, () => shaded(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg), shade));
const plastic = (color, o = {}) => once('m' + color + (o.map ? o.map.uuid : '') + (o.rough ?? ''), () => new THREE.MeshLambertMaterial({ color, vertexColors: true, map: o.map || null }));
const glowing = (color, k = 1) => once('g' + color + k, () => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) }));
function add(parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, typeof mat === 'string' ? plastic(mat) : mat);
  m.position.set(x, y, z); m.rotation.set(rx * D, ry * D, rz * D); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); if (parent) parent.add(g); return g; };
// a texture drawn with canvas 2D
function paint(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; return t;
}

// ------------------------------------------------------------ faces: drawn in ink on a curved patch at the front of the head
const INK = '#221b1d';
const FACES = {
  sly: {eyes:'dot',brow:13,lift:-2,mouth:'side',look:[26,2]},
  hold: {eyes:'shut',brow:7,lift:-4,mouth:'line'},
  glance: {eyes:'wide',brow:-16,lift:19,mouth:'wavy',look:[26,11]},
  relief: {eyes:'closed',brow:-3,lift:2,mouth:'smile'},
  gasp: {eyes:'wide',brow:-14,lift:20,mouth:'line',look:[-14,9]},
  smug: {eyes:'happy',brow:4,lift:3,mouth:'side'},   // eyes, brow tilt (+ is angry), brow lift, mouth, look [x, y]
  smile: { eyes: 'dot', brow: 0, lift: 0, mouth: 'smile' },
  happy: { eyes: 'happy', brow: -6, lift: 10, mouth: 'laugh' },
  grin: { eyes: 'dot', brow: -8, lift: 10, mouth: 'grin' },
  focus: { eyes: 'dot', brow: 20, lift: -14, mouth: 'line' },
  go: { eyes: 'dot', brow: 18, lift: -8, mouth: 'yell' },
  yell: { eyes: 'dot', brow: -16, lift: 14, mouth: 'yell' },
  yell2: { eyes: 'dot', brow: -20, lift: 22, mouth: 'YELL' },
  shock: { eyes: 'wide', brow: -14, lift: 24, mouth: 'o' },
  scared: { eyes: 'wide', brow: -24, lift: 22, mouth: 'YELL' },
  wince: { eyes: 'shut', brow: 16, lift: 0, mouth: 'teeth' },
  worry: { eyes: 'dot', brow: -20, lift: 10, mouth: 'wavy' },
  sideeye: { eyes: 'dot', brow: -14, lift: 14, mouth: 'side', look: [-30, 10] },
  awkward: { eyes: 'dot', brow: -18, lift: 20, mouth: 'teeth', look: [-30, 12] },
  blink: { eyes: 'closed', brow: 0, lift: 0, mouth: 'smile' },
  dizzy: { eyes: 'x', brow: -8, lift: 18, mouth: 'tongue' },
};
function faceTexture(name, o = {}) {
  return once('f' + name + JSON.stringify(o), () => paint(640, 360, (g) => {
    const f = FACES[name], L = f.look || [0, 0], brow = o.brow || '#4a2f22';
    g.lineCap = g.lineJoin = 'round'; g.translate(320, 176); g.scale(1.1, 1.1); g.translate(-320, -176);
    const line = (pts, w, c = INK) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => i ? (p.length > 2 ? g.quadraticCurveTo(...p) : g.lineTo(...p)) : g.moveTo(...p)); g.stroke(); };
    const oval = (x, y, rx, ry, c, sw) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); if (c) { g.fillStyle = c; g.fill(); } if (sw) { g.strokeStyle = INK; g.lineWidth = sw; g.stroke(); } };
    if (o.freckles) for (const [x, y] of [[-170, 48], [-145, 58], [-122, 46], [170, 48], [145, 58], [122, 46]]) oval(320 + x, 150 + y, 5, 5, 'rgba(160,82,40,.6)');
    if (o.blush) for (const s of [-1, 1]) oval(320 + s * 178, 206, 40, 24, 'rgba(255,90,90,.28)');
    for (const s of [-1, 1]) {
      const x = 320 + s * 104 + L[0], y = 148 + L[1];
      if (f.eyes === 'dot') { oval(x, y, 27, 42, INK); oval(x + 9, y - 16, 9, 13, '#fff'); oval(x - 8, y + 18, 5, 6, 'rgba(255,255,255,.6)'); }
      if (f.eyes === 'wide') { oval(x, y, 47, 55, '#fff', 9); oval(x + 2, y + 4, 17, 21, INK); oval(x + 8, y - 4, 6, 8, '#fff'); }
      if (f.eyes === 'happy') line([[x - 34, y + 18], [x, y - 42, x + 34, y + 18]], 14);
      if (f.eyes === 'closed') line([[x - 32, y], [x, y + 18, x + 32, y]], 12);
      if (f.eyes === 'shut') line([[x + s * 30, y - 28], [x - s * 26, y], [x + s * 30, y + 28]], 14);
      if (f.eyes === 'x') { line([[x - 28, y - 30], [x + 28, y + 30]], 15); line([[x + 28, y - 30], [x - 28, y + 30]], 15); }
      const by = 78 - f.lift, a = Math.tan(f.brow * D) * 38;                              // brows
      line([[x - 40, by + s * a], [x, by - 10, x + 40, by - s * a]], 15, brow);
    }
    const mx = 320 + L[0] * .5, my = 258;
    const hole = (w, h, y) => {                                                              // an open shouting mouth
      const m = new Path2D(); m.moveTo(mx - w, y - h * .55); m.quadraticCurveTo(mx, y - h * .95, mx + w, y - h * .55); m.bezierCurveTo(mx + w * 1.1, y + h * .6, mx + w * .55, y + h, mx, y + h); m.bezierCurveTo(mx - w * .55, y + h, mx - w * 1.1, y + h * .6, mx - w, y - h * .55); m.closePath();
      g.save(); g.fillStyle = '#8c1522'; g.fill(m); g.clip(m);
      g.fillStyle = '#ff6b74'; g.beginPath(); g.ellipse(mx, y + h * .95, w * .7, h * .62, 0, 0, TAU); g.fill();
      g.fillStyle = '#fff'; g.fillRect(mx - w, y - h, w * 2, h * .56); g.restore();
      g.strokeStyle = INK; g.lineWidth = 10; g.stroke(m);
    };
    if (f.mouth === 'smile') line([[mx - 54, my - 12], [mx, my + 34, mx + 54, my - 12]], 12);
    if (f.mouth === 'side') line([[mx - 50, my + 6], [mx - 10, my + 18, mx + 40, my - 8]], 12);
    if (f.mouth === 'line') line([[mx - 34, my + 4], [mx + 34, my + 4]], 12);
    if (f.mouth === 'wavy') line([[mx - 60, my + 8], [mx - 40, my - 20, mx - 20, my + 6], [mx, my + 30, mx + 20, my + 6], [mx + 40, my - 18, mx + 60, my + 8]], 12);
    if (f.mouth === 'o') { oval(mx, my + 6, 30, 42, '#8c1522', 10); }
    if (f.mouth === 'laugh') hole(84, 62, my - 2);
    if (f.mouth === 'yell') hole(66, 60, my - 2);
    if (f.mouth === 'YELL') hole(82, 84, my - 4);
    if (f.mouth === 'grin' || f.mouth === 'teeth') {
      const h = f.mouth === 'grin' ? 46 : 32;
      g.beginPath(); g.roundRect(mx - 78, my - 22, 156, h, f.mouth === 'grin' ? [10, 10, 40, 40] : 15); g.fillStyle = '#fff'; g.fill(); g.save(); g.clip();
      for (let i = -2; i <= 2; i++) line([[mx + i * 30, my - 30], [mx + i * 30, my + 40]], 4, 'rgba(34,27,29,.35)'); g.restore();
      g.beginPath(); g.roundRect(mx - 78, my - 22, 156, h, f.mouth === 'grin' ? [10, 10, 40, 40] : 15); g.strokeStyle = INK; g.lineWidth = 10; g.stroke();
    }
    if (f.mouth === 'tongue') { g.beginPath(); g.roundRect(mx + 2, my - 2, 46, 56, [4, 4, 23, 23]); g.fillStyle = '#ff6b74'; g.fill(); g.strokeStyle = INK; g.lineWidth = 9; g.stroke(); line([[mx - 60, my - 4], [mx - 20, my + 14, mx + 60, my - 4]], 12); }
    if (o.plaster) { g.save(); g.translate(478, 222); g.rotate(-.5); g.beginPath(); g.roundRect(-40, -15, 80, 30, 14); g.fillStyle = '#f6b98a'; g.fill(); g.strokeStyle = 'rgba(120,60,30,.55)'; g.lineWidth = 4; g.stroke(); g.fillStyle = 'rgba(150,80,40,.35)'; g.fillRect(-14, -15, 28, 30); g.restore(); }
  }));
}

// ------------------------------------------------------------ hair and hats
const HEAD = { r: .76, h: 1.26 };
// a hair cap that follows the head. line(a): how far down it reaches at angle a (0 = front, 180 = back)
function hairCap(key, line, { out = .08, dome = .34, lump = () => 0, pw = .7 } = {}) {
  return once('h' + key, () => {
    const TH = 80, A = 10, B = 10, pos = [], idx = [], R = HEAD.r + out, ys = HEAD.h / 2 - .26, m = A + B + 2;
    for (let i = 0; i <= TH; i++) {
      const th = i / TH * TAU - Math.PI, L = line(Math.abs(th / D), th / D), put = (r, y) => pos.push(r * Math.sin(th), y, r * Math.cos(th));
      for (let j = 0; j <= A; j++) { const p = j / A * Math.PI / 2; put((R + lump(th, j / A * .5)) * Math.sin(p) ** pw, ys + dome * Math.max(0, Math.cos(p)) ** .85); }
      for (let j = 1; j <= B; j++) put(R + lump(th, .5 + j / B * .5), lerp(ys, L, j / B));
      put(HEAD.r - .03, L + .05);
    }
    for (let i = 0; i < TH; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, c = a + m; idx.push(a, a + 1, c, c, a + 1, c + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return shaded(g, .2);
  });
}
const HAIR = {
  short: (g, m) => add(g, hairCap('short', (a) => a < 62 ? .34 + .05 * Math.sin(a * .12) : lerp(.3, -.28, smooth(62, 130, a)), { lump: (th) => .012 * Math.sin(th * 9) }), m),
  swoop: (g, m) => add(g, hairCap('swoop', (a, s) => a < 66 ? .30 + .12 * Math.sin(s * D * 1.5 + .4) : lerp(.16, -.36, smooth(66, 120, a)), { out: .1, dome: .42, lump: (th, s) => .05 * Math.sin(th * 1.5 + 1) * (1 - s) }), m),
  bob: (g, m) => add(g, hairCap('bob', (a) => a < 52 ? .33 : lerp(.33, -.62, smooth(52, 66, a)), { out: .12, dome: .36, lump: (th, s) => s > .7 ? .05 * (s - .7) / .3 : 0 }), m),
  long: (g, m) => { add(g, hairCap('long', (a) => a < 52 ? .33 : a < 110 ? lerp(.33, -.5, smooth(52, 66, a)) : lerp(-.5, -1.45, smooth(110, 140, a)), { out: .1, lump: (th, s) => .014 * Math.sin(th * 10) * s }), m); },
  pony: (g, m) => { HAIR.short(g, m); add(g, block(.46, 1.25, .42, { r: .2, prof: [[0, -.22], [.6, .12], [1, 0]] }), m, 0, -.1, -1.02, -14); add(g, ball(.2), '#ff4f8b', 0, .46, -.86); },
  buns: (g, m) => { HAIR.short(g, m); for (const s of [-1, 1]) add(g, ball(.36), m, s * .62, .78, -.1); },
  curly: (g, m) => { const r = rng(7); add(g, hairCap('curlybase', (a) => a < 60 ? .36 : lerp(.3, -.2, smooth(60, 120, a)), { out: .06 }), m); for (let i = 0; i < 34; i++) { const a = r() * TAU, e = r(), q = .34 + .52 * Math.sqrt(1 - e * e * .8); if (Math.cos(a) > .45 && e < .45) continue; add(g, ball(.25), m, Math.sin(a) * q, .34 + e * .5, Math.cos(a) * q); } },
  spiky: (g, m) => { HAIR.short(g, m); for (let i = 0; i < 9; i++) { const a = (i - 4) * 24, row = i % 2; add(g, once('spike', () => shaded(new THREE.ConeGeometry(.2, .55, 5), .1)), m, Math.sin(a * D) * .52, .82, (row ? .28 : -.18), row ? 34 : -10, 0, -a * .55); } },
};
const HATS = {
  beanie: (g, c, pom) => {
    add(g, hairCap('beanie', () => .32, { out: .1, dome: .62, pw: .78, lump: (th) => .012 * Math.cos(th * 26) }), c);
    add(g, once('cuff', () => {
      const pts = [], n = 10; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI; pts.push(new THREE.Vector2(HEAD.r + .1 + .13 * Math.cos(a) ** .6, .46 + .19 * Math.sin(a))); }
      const geo = new THREE.LatheGeometry(pts, 130), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const th = Math.atan2(p.getX(i), p.getZ(i)), k = 1 + .016 * Math.cos(th * 32); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
      geo.computeVertexNormals(); return shaded(geo, .2);
    }), c);
    if (pom) add(g, once('pom', () => { const geo = new THREE.SphereGeometry(.31, 30, 22), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .09 * Math.sin(x * 31 + 1) * Math.sin(y * 29) * Math.sin(z * 33 + 2) + .03 * Math.sin(y * 60 + x * 40); p.setXYZ(i, x * k, y * k, z * k); } geo.computeVertexNormals(); return shaded(geo, .22); }), pom, 0, 1.2, 0);
  },
  cap: (g, c) => { add(g, hairCap('capdome', () => .28, { out: .1, dome: .44 }), c); add(g, block(1.2, .1, .8, { r: .05 }), c, 0, .33, 1.02, 8); add(g, ball(.08), c, 0, .83, 0); },
  band: (g, c) => add(g, lathe('band', [[HEAD.r + .1, .22], [HEAD.r + .13, .26], [HEAD.r + .13, .44], [HEAD.r + .1, .48]]), c),
};

// ------------------------------------------------------------ the people
const legGeo = (w) => once('leg' + w, () => {             // one soft block that can bend at the knee (two bones)
  const g = block(w, 2, .94, { r: .12, seg: 14, y0: -1, shade: .2 }).clone(), p = g.attributes.position, si = [], sw = [];
  for (let i = 0; i < p.count; i++) { const k = 1 - smooth(-1.32, -.68, p.getY(i)); si.push(0, 1, 0, 0); sw.push(1 - k, k, 0, 0); }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); return g;
});
const BADGE = {
  bolt: [[.12, .5], [-.3, -.06], [-.04, -.06], [-.14, -.5], [.3, .1], [.04, .1]],
  star: [...Array(10)].map((_, i) => { const a = i / 10 * TAU + Math.PI / 2, r = i % 2 ? .19 : .44; return [Math.cos(a) * r, Math.sin(a) * r]; }),
  heart: [...Array(26)].map((_, i) => { const a = i / 26 * TAU; return [.026 * 16 * Math.sin(a) ** 3, .026 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]; }),
};
const badge = (name) => once('badge' + name, () => shaded(new THREE.ExtrudeGeometry(new THREE.Shape(BADGE[name].map((p) => new THREE.Vector2(...p))), { depth: .04, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }), .1));
const stripes = (a, b, n = 5) => once('stripes' + a + b + n, () => paint(16, 256, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (let i = 0; i < n; i++) g.fillRect(0, (i + .3) * h / n, w, h / n * .42); }));
// makeKid({ skin, shirt, stripe, pants, shoes, hair: ['short', '#333'], hat: ['beanie', colour, pompom], hoodie, badge: ['bolt', colour], pack, sleeveBand, skirt, glasses, face: { plaster, freckles, blush } })
function makeKid(s) {
  const K = { spec: s, root: group(null) };
  const skin = s.skin || '#f5c79f', shirt = s.stripe ? plastic('#ffffff', { map: stripes(s.shirt, s.stripe) }) : plastic(s.shirt), sleeve = s.stripe ? plastic('#ffffff', { map: stripes(s.shirt, s.stripe, 3) }) : shirt;
  K.squash = group(K.root); K.tilt = group(K.squash, 0, 2, 0); K.trunk = group(K.tilt);
  // torso
  add(K.trunk, block(2, 2, 1, { r: .13, y0: 1, seg: 4, prof: s.hoodie ? [[0, .1], [.1, .13], [.15, .01], [1, 0]] : [[0, .05], [.05, .05], [.08, 0], [1, 0]] }), shirt);
  if (s.hoodie) {
    add(K.trunk, block(1.28, .58, .12, { r: .06, prof: [[0, .1], [1, -.14]] }), shirt, 0, .6, .53);
    add(K.trunk, once('hood', () => { const g = new THREE.TorusGeometry(.66, .2, 12, 40); g.rotateX(Math.PI / 2); g.scale(1, .8, .86); return shaded(g, .2); }), shirt, 0, 2.0, -.04, -7);
    add(K.trunk, ball(.5), shirt, 0, 1.92, -.6).scale.set(1.35, .85, .7);
    for (const x of [-1, 1]) { add(K.trunk, tube(.045, .62), s.string || '#ffffff', x * .3, 1.5, .53); add(K.trunk, ball(.075), s.string || '#ffffff', x * .3, 1.17, .55); }
  } else add(K.trunk, once('collar', () => { const g = new THREE.TorusGeometry(.6, .075, 10, 36); g.rotateX(Math.PI / 2); g.scale(1, .8, .72); return shaded(g, .1); }), s.collar || s.shirt, 0, 2, .02);
  if (s.badge) add(K.trunk, badge(s.badge[0]), s.badge[1], 0, s.hoodie ? 1.16 : 1.12, .5).scale.setScalar(s.hoodie ? .62 : .9);
  if (s.dungarees) { add(K.trunk, block(1.3, 1.0, .1, { r: .05 }), s.dungarees, 0, .62, .5); for (const x of [-1, 1]) { add(K.trunk, block(.24, 1.1, .08, { r: .04 }), s.dungarees, x * .56, 1.5, .5); add(K.trunk, ball(.08), '#ffe08a', x * .56, 1.02, .58); } }
  if (s.pack) {
    add(K.trunk, block(1.6, 1.7, .62, { r: .2 }), s.pack, 0, 1.05, -.86); add(K.trunk, block(1.2, .7, .2, { r: .09 }), s.pack, 0, .7, -1.2);
    for (const x of [-1, 1]) add(K.trunk, block(.24, 1.62, 1.2, { r: .08 }), s.pack, x * .74, 1.27, 0);
  }
  // head
  K.neck = group(K.trunk, 0, 1.98, 0); K.head = group(K.neck, 0, .63, 0);
  const b = .2, hh = HEAD.h / 2, pr = [[0, -hh]]; for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; pr.push([HEAD.r - b + b * Math.sin(a), -hh + b - b * Math.cos(a)]); } for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; pr.push([HEAD.r - b + b * Math.cos(a), hh - b + b * Math.sin(a)]); } pr.push([0, hh]);
  add(K.head, lathe('head', pr, 48, .12), skin);
  K.faceMat = new THREE.MeshStandardMaterial({ map: faceTexture('smile', s.face), transparent: true, depthWrite: false, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const fm = new THREE.Mesh(once('facegeo', () => new THREE.CylinderGeometry(HEAD.r + .004, HEAD.r + .004, .92, 30, 1, true, -62 * D, 124 * D)), K.faceMat); fm.position.y = -.03; fm.receiveShadow = true; K.head.add(fm);
  if (s.hair) HAIR[s.hair[0]](K.head, plastic(s.hair[1], { rough: .62 }));
  if (s.hat) HATS[s.hat[0]](K.head, plastic(s.hat[1], { rough: .7 }), s.hat[2] ? plastic(s.hat[2], { rough: .85 }) : null);
  if (s.glasses) for (const x of [-1, 1]) { add(K.head, once('rim', () => shaded(new THREE.TorusGeometry(.2, .035, 10, 30), .1)), s.glasses, x * .26, .1, .76, 0, x * 18); add(K.head, block(.05, .05, .6, { r: .02 }), s.glasses, x * .68, .12, .45, 0, x * -14); }
  // arms: sleeve block + hand block, with an elbow
  for (const [side, x] of [['L', -1], ['R', 1]]) {
    const sh = group(K.trunk, x * 1.475, 1.7, 0); K['arm' + side] = sh;
    add(sh, block(.93, 1.14, .98, { r: .13, y0: -.27, prof: s.hoodie ? [[0, .12], [.14, .15], [.22, .02], [1, 0]] : [[0, .07], [.1, .07], [.14, 0], [1, 0]] }), sleeve);
    if (s.sleeveBand) add(sh, block(.945, .2, .995, { r: .05 }), s.sleeveBand, 0, -.2, 0);
    const el = group(sh, 0, -.68, 0); K['elbow' + side] = el; add(el, block(.82, 1.02, .84, { r: .14, y0: -.38 }), skin);
    // legs: one bending block + shoe
    const leg = group(K.tilt, x * .505, 0, 0); K['leg' + side] = leg;
    const hip = new THREE.Bone(), knee = new THREE.Bone(); knee.position.y = -1; hip.add(knee);
    const mesh = new THREE.SkinnedMesh(legGeo(.97), plastic(s.skirt ? skin : s.pants)); mesh.add(hip); mesh.bind(new THREE.Skeleton([hip, knee])); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; leg.add(mesh);
    K['knee' + side] = knee;
    add(knee, block(1.02, .36, 1.12, { r: .12 }), s.shoes || '#f4f4f4', 0, -.83, .05); add(knee, block(1.06, .13, 1.17, { r: .06 }), s.sole || '#ffffff', 0, -.95, .05);
  }
  if (s.skirt) add(K.tilt, block(2.08, .95, 1.06, { r: .1, prof: [[0, .7], [1, 0]] }), s.skirt, 0, -.28, 0);
  K.root.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh) o.frustumCulled = true; });
  return K;
}
const setFace = (K, name) => { K.faceMat.map = faceTexture(name, K.spec.face); };

// ------------------------------------------------------------ poses. Limbs are [swing forwards, out to the side, bend]. "L" is the left side of the picture when the kid faces the camera
const REST = { x: 0, y: 0, z: 0, yaw: 0, tilt: 0, side: 0, lean: 0, twist: 0, roll: 0, sq: 1, air: false, armL: [0, 5, 6], armR: [0, 5, 6], legL: [0, 0, 0], legR: [0, 0, 0], head: [0, 0, 0], face: 'smile' };
// pose(kid, {...}): y is the surface under the feet (air: false keeps the lowest foot on it). sq < 1 squashes, > 1 stretches. head is [nod, turn, tip]
function pose(K, p) {
  p = { ...REST, ...p };
  K.root.position.set(p.x, p.y, p.z); K.root.rotation.y = p.yaw * D;
  const foot = (l) => -(Math.cos(l[0] * D) + Math.cos((l[0] - l[2]) * D) + .5 * Math.abs(Math.sin((l[0] - l[2]) * D))) * Math.cos(l[1] * D);
  K.tilt.position.y = p.air ? 2 : -Math.min(foot(p.legL), foot(p.legR));
  K.tilt.rotation.set(p.tilt * D, 0, p.side * D);
  K.squash.scale.set(1 / Math.sqrt(p.sq), p.sq, 1 / Math.sqrt(p.sq));
  K.trunk.rotation.set(p.lean * D, p.twist * D, p.roll * D);
  for (const [S, x] of [['L', -1], ['R', 1]]) {
    const a = p['arm' + S], l = p['leg' + S];
    K['arm' + S].rotation.set(-a[0] * D, 0, x * a[1] * D); K['elbow' + S].rotation.x = -a[2] * D;
    K['leg' + S].rotation.set(-l[0] * D, 0, x * l[1] * D); K['knee' + S].rotation.x = l[2] * D;
  }
  K.neck.rotation.set(p.head[0] * D, p.head[1] * D, p.head[2] * D, 'YXZ'); setFace(K, p.face);
}
// blend two poses; k 0..1
function mix(a, b, k) {
  a = { ...REST, ...a }; b = { ...REST, ...b }; if (k <= 0) return a; if (k >= 1) return b;
  const o = {}; for (const q in a) o[q] = typeof a[q] === 'number' ? lerp(a[q], b[q], k) : Array.isArray(a[q]) ? a[q].map((v, i) => lerp(v, b[q][i], k)) : k < .5 ? a[q] : b[q]; return o;
}
const POSES = {
  stand: (t, s = 0) => ({ armL: [2 * Math.sin(t * 3 + s), 6, 8], armR: [-2 * Math.sin(t * 3 + s), 6, 8], lean: Math.sin(t * 3 + s), head: [0, 4 * Math.sin(t * 1.3 + s), 0] }),
  sit: (t, s = 0) => ({ air: true, legL: [88, 2, 80], legR: [88, 2, 80], armL: [42, 2, 34], armR: [42, 2, 34], lean: 4, head: [5, 5 * Math.sin(t * 2 + s), 0] }),
  run: (ph) => { const s = Math.sin(ph), c = Math.cos(ph); return { legL: [12 + 60 * s, 2, 16 + 78 * Math.max(0, c)], legR: [12 - 60 * s, 2, 16 + 78 * Math.max(0, -c)], armL: [10 - 80 * s, 12, 66], armR: [10 + 80 * s, 12, 66], lean: 13, twist: 15 * s, roll: 5 * c, head: [-10, -10 * s, -4 * c], face: 'focus' }; },
  hop: (k, m = 1) => { const b = Math.sin(Math.PI * clamp(k)), A = [26 + 52 * b, 4, 10 + 34 * b], B = [-8 - 56 * b, 5, 14 + 46 * b], u = [64 + 92 * b, 14, 16], d = [-30 - 36 * b, 22 + 20 * b, 26]; return { air: true, legL: m > 0 ? A : B, legR: m > 0 ? B : A, armL: m > 0 ? d : u, armR: m > 0 ? u : d, lean: 8 + 8 * b, roll: -5 * m * b, twist: -10 * m * b, head: [-10, 0, 0], face: 'focus' }; },
  leap: (k) => {                                                                            // the big heroic one: reach, hang, brace
    const A = { armL: [150, 16, 8], armR: [168, 14, 6], legL: [58, 6, 20], legR: [-56, 4, 26], lean: 12, head: [-16, 0, 0], face: 'go' };
    const B = { armL: [176, 40, 14], armR: [182, 42, 14], legL: [78, 16, 58], legR: [-34, 12, 74], lean: -4, head: [-4, 0, 4], face: 'happy' };
    const C = { armL: [104, 62, 12], armR: [96, 66, 12], legL: [36, 8, 12], legR: [22, 8, 18], lean: 8, head: [8, 0, 0], face: 'go' };
    return { ...(k < .5 ? mix(A, B, smooth(.08, .45, k)) : mix(B, C, smooth(.55, .95, k))), air: true }; },
  crouch: () => ({ legL: [52, 8, 92], legR: [46, 8, 88], armL: [-58, 14, 20], armR: [-58, 14, 20], lean: 30, head: [-26, 0, 0], sq: .95, face: 'focus' }),
  land: () => ({ legL: [56, 14, 96], legR: [40, 14, 84], armL: [58, 46, 10], armR: [50, 48, 10], lean: 24, head: [-14, 0, 0], sq: .86, face: 'wince' }),
  cheer: (t, s = 0) => { const b = Math.sin(t * 13 + s); return { armL: [174 + 8 * b, 22 + 12 * b, 10], armR: [174 - 8 * b, 22 + 12 * b, 10], lean: -4, roll: 4 * Math.sin(t * 6.5 + s), head: [-8, 0, 5 * Math.sin(t * 6.5 + s)], legL: [4, 5, 6 + 6 * b], legR: [4, 5, 6 + 6 * b], face: 'happy' }; },
  yell: (t, s = 0) => { const b = Math.sin(t * 17 + s), c = Math.sin(t * 17 + s + 1.4); return { armL: [160 + 20 * b, 26 + 14 * c, 16], armR: [160 - 20 * b, 26 + 14 * b, 16], lean: -2 + 4 * c, roll: 5 * b, head: [-6 + 5 * b, 0, -4 * b], legL: [5 + 5 * b, 4, 10 + 6 * b], legR: [5 - 5 * b, 4, 10 - 6 * b], face: b > 0 ? 'yell2' : 'yell' }; },
  panic: (t, s = 0) => { const b = Math.sin(t * 21 + s); return { armL: [134, -12, 118 + 5 * b], armR: [134, -12, 118 - 5 * b], lean: 5, twist: 10 * b, head: [-4, 10 * b, 0], legL: [12, 2, 22 + 8 * b], legR: [12, 2, 22 - 8 * b], face: 'scared' }; },
  point: (t, s = 0) => { const b = Math.sin(t * 14 + s); return { armL: [30, 26, 30], armR: [88 + 7 * b, 2, 2], lean: 6 + 2 * b, twist: -12, head: [0, 8, 4 * b], face: b > -.2 ? 'yell2' : 'yell' }; },
  balance: (t, s = 0) => { const b = Math.sin(t * 9 + s), c = Math.cos(t * 12 + s); return { armL: [8 * c, 84 + 16 * b, 8], armR: [-8 * c, 84 - 16 * b, 8], roll: 9 * b, lean: 5 * c, legL: [0, 0, 4], legR: [52 + 9 * c, 12, 74], head: [0, 0, -10 * b], face: b > 0 ? 'scared' : 'worry' }; },
  flail: (t, s = 0) => { const b = t * 24 + s; return { air: true, armL: [(b / D) % 360, 34, 8], armR: [(b / D + 150) % 360, 34, 8], legL: [44 * Math.sin(b * .9), 12, 40], legR: [-44 * Math.sin(b * .9), 12, 40], lean: -10, head: [-12, 0, 8 * Math.sin(b * .5)], face: 'scared' }; },
  shrug: () => ({ armL: [40, 46, 62], armR: [40, 46, 62], lean: -3, roll: 4, head: [4, -30, -8], legL: [0, 5, 4], legR: [0, 5, 4], face: 'awkward' }),
};
// hopPath(t, stops, heights): stops are ground contacts { t0, t1, a: [x, z], b: [x, z], y(t) }; between two stops the kid flies in an arc
function hopPath(t, stops, heights) {
  let i = 0; while (i < stops.length - 1 && t >= stops[i + 1].t0) i++;
  const S = stops[i], N = stops[i + 1];
  if (!N || t <= S.t1) { const k = clamp((t - S.t0) / Math.max(1e-6, S.t1 - S.t0)); return { air: false, i, k, a: t - S.t0, left: S.t1 - t, x: lerp(S.a[0], S.b[0], k), z: lerp(S.a[1], S.b[1], k), y: S.y(t) }; }
  const k = (t - S.t1) / (N.t0 - S.t1), h = heights[i];
  return { air: true, i, k, a: t - S.t1, x: lerp(S.b[0], N.a[0], k), z: lerp(S.b[1], N.a[1], k), y: lerp(S.y(S.t1), N.y(N.t0), k) + h * 4 * k * (1 - k) };
}
// makePieces(spec): the same kid as six loose blocks. popPieces(P, a, from, floor): a = seconds since the pop, floor = height they float at
function makePieces(s) {
  const K = makeKid(s), root = group(null), out = [];
  for (const [g, c, at, v, rest] of [[K.neck, [0, .63, 0], [0, 4.6, 0], [-.75, 13.8, -.9], [-34, 14, 8]], [K.trunk, [0, 1, 0], [0, 3, 0], [.5, 9.6, -2.2], [-78, 8, 14]],
    [K.armL, [0, -.5, 0], [-1.5, 3.2, 0], [-1.2, 12.2, -.2], [20, 30, 84]], [K.armR, [0, -.5, 0], [1.5, 3.2, 0], [2.5, 11.8, -.8], [-30, -24, -72]],
    [K.legL, [0, -1, 0], [-.5, 1, 0], [-1.5, 9.8, 3.2], [-68, 40, 10]], [K.legR, [0, -1, 0], [.5, 1, 0], [-.1, 9.2, 4.6], [-74, -52, 0]]]) {
    const w = group(root), off = group(w, -c[0], -c[1], -c[2]); g.position.set(0, 0, 0); off.add(g); out.push({ w, at, v, rest });
  }
  return { root, parts: out, kid: K };
}
function popPieces(P, a, from, floor, G = 34) {
  P.root.visible = a >= 0; if (a < 0) return;
  P.parts.forEach((q, i) => {
    const y0 = from[1] + q.at[1], vy = q.v[1], f = floor + (i === 0 ? .55 : .12), hit = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * G * (y0 - f)))) / G, b = a - hit, k = clamp(a / hit);
    const go = b < 0 ? a : hit + (1 - Math.exp(-3.2 * b)) / 3.2 * .45;
    const y = b < 0 ? y0 + vy * a - G * a * a / 2 : f - .75 * wobble(b, 9, 3.4) + .07 * Math.sin(b * 3.1 + i * 2);
    q.w.position.set(from[0] + q.at[0] * .8 + q.v[0] * go, y, from[2] + q.at[2] + q.v[2] * go);
    const s = 1 - clamp(k * (i === 0 ? 1.5 : 1.15)), r = q.rest, rock = b > 0 ? 10 * Math.exp(-1.2 * b) * Math.sin(b * 7 + i) + 4 * Math.sin(b * 2.6 + i) : 0, spin = i % 2 ? 1 : -1;
    if (i === 0) q.w.rotation.set((r[0] * smooth(.75, 1.1, a / hit) + 9 * Math.sin(a * 9) * s + rock * .6) * D, (r[1] + 26 * Math.sin(a * 7) * s) * D, (r[2] * k - 30 * Math.sin(a * 8) * (1 - k) + rock) * D);   // the head stays upright and faces us
    else q.w.rotation.set((r[0] * k + 400 * spin * s * k * 1.6 + rock) * D, (r[1] * k + 200 * spin * s * k) * D, (r[2] * k + 240 * spin * s * k + rock) * D);
    q.w.scale.setScalar(1 + .22 * Math.exp(-11 * a) * Math.sin(Math.min(a * 30, Math.PI)));
  });
}

// ------------------------------------------------------------ props (all stand on y = 0 at the origin of their group)
const PROPS = {
  desk: (parent, x, z, yaw = 0, { paper = true, pencil = '#ffc928' } = {}) => {           // top at y 2.36
    const g = group(parent, x, 0, z); g.rotation.y = yaw * D;
    add(g, block(3.3, .24, 2.3, { r: .09 }), '#f0c27a', 0, 2.24, 0); add(g, block(3.0, .34, 2.0, { r: .06 }), '#8f9bab', 0, 1.98, 0);
    for (const a of [-1, 1]) for (const b of [-1, 1]) add(g, tube(.1, 2, { shade: .2 }), '#8f9bab', a * 1.38, 1, b * .88);
    if (paper) add(g, block(.95, .025, 1.25, { r: .01, shade: 0 }), '#ffffff', -.25, 2.375, .1, 0, 14);
    if (pencil) add(g, tube(.05, .95, { seg: 6 }), pencil, .72, 2.41, .1, 90, 0, 24);
    return g; },
  chair: (parent, x, z, yaw = 0, color = '#2f7be0') => {                                  // seat at y 1.5
    const g = group(parent, x, 0, z); g.rotation.y = yaw * D;
    add(g, block(1.9, .18, 1.7, { r: .08 }), color, 0, 1.41, 0); add(g, block(1.9, 1.05, .18, { r: .08 }), color, 0, 2.5, -.86, -7);
    for (const a of [-1, 1]) { add(g, tube(.075, 1.4), '#8f9bab', a * .78, .68, .65); add(g, tube(.075, 2.6), '#8f9bab', a * .78, 1.28, -.78); }
    return g; },
  bigDesk: (parent, x, z) => {                                                              // the teacher's desk, top at y 2.9
    const g = group(parent, x, 0, z), wood = '#a8673a', dark = '#8a4f2a';
    add(g, block(5.6, .32, 2.9, { r: .12 }), '#c98850', 0, 2.74, 0);
    for (const s of [-1, 1]) { add(g, block(1.5, 2.55, 2.5, { r: .1 }), wood, s * 1.9, 1.3, 0); for (const f of [-1, 1]) for (let i = 0; i < 2; i++) { add(g, block(1.2, .95, .1, { r: .05 }), dark, s * 1.9, .8 + i * 1.15, f * 1.27); add(g, ball(.1), '#ffd667', s * 1.9, .8 + i * 1.15, f * 1.36); } }
    add(g, block(2.4, 1.5, .16, { r: .05 }), dark, 0, 1.85, 0); return g; },
  globe: (parent, x, y, z) => {
    const g = group(parent, x, y, z), map = once('globemap', () => paint(512, 256, (c) => { c.fillStyle = '#2f93e6'; c.fillRect(0, 0, 512, 256); c.fillStyle = '#62c454'; const r = rng(5); for (let i = 0; i < 9; i++) { const a = r() * 512, b = 50 + r() * 150; for (let j = 0; j < 7; j++) { c.beginPath(); c.ellipse(a + (r() - .5) * 80, b + (r() - .5) * 60, 14 + r() * 24, 10 + r() * 18, r() * 3, 0, TAU); c.fill(); } } }));
    add(g, tube(.42, .12), '#8a4f2a', 0, .06, 0); add(g, tube(.06, .4), '#ffd667', 0, .3, 0); add(g, once('gring', () => shaded(new THREE.TorusGeometry(.66, .045, 8, 40, Math.PI), .1)), '#ffd667', 0, 1.08, 0, 0, 0, -68);
    g.userData.ball = add(g, ball(.58), plastic('#ffffff', { map }), 0, 1.08, 0); return g; },
  apple: (parent, x, y, z) => { const g = group(parent, x, y, z); add(g, lathe('apple', [[0, .06], [.12, 0], [.25, .06], [.33, .26], [.28, .46], [.12, .54], [0, .47]], 24), '#f0382f'); add(g, tube(.025, .2), '#6b4226', .02, .6, 0, 0, 0, -12); add(g, block(.2, .04, .12, { r: .02 }), '#59b84a', .13, .64, 0, 0, 0, 24); return g; },
  books: (parent, x, y, z, yaw = 0, colors = ['#e84a5f', '#2aa7a0', '#f6b73c']) => { const g = group(parent, x, y, z); g.rotation.y = yaw * D; colors.forEach((c, i) => { const b = group(g, (i % 2) * .08, .14 + i * .27, 0); b.rotation.y = (i * 13 - 10) * D; add(b, block(1.25, .25, .9, { r: .05 }), c); add(b, block(1.2, .17, .86, { r: .02 }), '#fff6e0', .05, 0, .03); }); return g; },
  cup: (parent, x, y, z) => { const g = group(parent, x, y, z); add(g, tube(.24, .55, { top: .27 }), '#2aa7a0', 0, .28, 0); ['#ffc928', '#f0382f', '#59b84a'].forEach((c, i) => add(g, tube(.045, .8, { seg: 6 }), c, (i - 1) * .1, .7, i % 2 * .08, i * 7 - 6, 0, (1 - i) * 13)); return g; },
  backpack: (parent, x, z, color) => { const g = group(parent, x, 0, z); add(g, block(1.2, 1.4, .7, { r: .22, y0: .7 }), color); add(g, block(.9, .6, .2, { r: .09 }), color, 0, .45, .4); add(g, block(.5, .1, .1, { r: .04 }), '#ffffff', 0, .68, .5); return g; },
  clock: (parent, x, y, z, hh = 9, mm = 0) => { const g = group(parent, x, y, z), map = once('clock' + hh + mm, () => paint(256, 256, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 256); c.translate(128, 128); c.strokeStyle = INK; c.lineCap = 'round'; for (let i = 0; i < 12; i++) { c.save(); c.rotate(i * TAU / 12); c.lineWidth = i % 3 ? 5 : 10; c.beginPath(); c.moveTo(0, -104); c.lineTo(0, -90); c.stroke(); c.restore(); } for (const [a, l, w] of [[(hh + mm / 60) / 12, 54, 13], [mm / 60, 80, 9]]) { c.save(); c.rotate(a * TAU); c.lineWidth = w; c.beginPath(); c.moveTo(0, 8); c.lineTo(0, -l); c.stroke(); c.restore(); } }));
    add(g, tube(.95, .2, { seg: 40 }), INK, 0, 0, 0, 90); const f = add(g, once('disc', () => shaded(new THREE.CircleGeometry(.84, 40), 0)), plastic('#ffffff', { map }), 0, 0, .11); f.castShadow = false; return g; },
  window: (parent, x, y, z, yaw = 0) => { const g = group(parent, x, y, z); g.rotation.y = yaw * D;
    const map = once('view', () => paint(256, 320, (c) => { const s = c.createLinearGradient(0, 0, 0, 320); s.addColorStop(0, '#58b4ff'); s.addColorStop(1, '#c4ecff'); c.fillStyle = s; c.fillRect(0, 0, 256, 320); c.fillStyle = '#fff'; for (const [a, b, r] of [[70, 110, 26], [100, 96, 34], [136, 112, 26], [200, 190, 18], [222, 182, 24]]) { c.beginPath(); c.arc(a, b, r, 0, TAU); c.fill(); } c.fillStyle = '#6fcb5c'; c.beginPath(); c.ellipse(80, 340, 170, 80, 0, 0, TAU); c.fill(); c.fillStyle = '#57b548'; c.beginPath(); c.ellipse(230, 345, 150, 74, 0, 0, TAU); c.fill(); }));
    const v = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 4.6), new THREE.MeshBasicMaterial({ map, color: new THREE.Color(1.12, 1.12, 1.12) })); g.add(v);
    for (const [w, h, a, b] of [[4.3, .36, 0, 2.4], [4.6, .4, 0, -2.4], [.36, 4.9, -1.95, 0], [.36, 4.9, 1.95, 0], [.16, 4.6, 0, 0], [3.8, .16, 0, .3]]) add(g, block(w, h, .3, { r: .05 }), '#ffffff', a, b, .08); return g; },
  door: (parent, x, z) => { const g = group(parent, x, 0, z); add(g, block(3.9, 7.6, .24, { r: .06 }), '#ffffff', 0, 3.8, 0); add(g, block(3.2, 7.1, .3, { r: .05 }), '#b8713f', 0, 3.6, .04); for (const b of [1.9, 5.3]) add(g, block(2.2, 2.3, .1, { r: .05 }), '#a5612f', 0, b, .2); add(g, ball(.17), '#ffd667', 1.2, 3.5, .32); return g; },
  poster: (parent, x, y, z, yaw, draw, w = 2.6, h = 3.4) => { const g = group(parent, x, y, z); g.rotation.y = yaw * D; add(g, block(w, h, .06, { r: .02, shade: .05 }), '#ffffff'); const m = new THREE.Mesh(new THREE.PlaneGeometry(w - .24, h - .24), new THREE.MeshStandardMaterial({ map: paint(256, Math.round(256 * (h - .24) / (w - .24)), draw), roughness: .7 })); m.position.z = .04; m.receiveShadow = true; g.add(m); return g; },
  bunting: (parent, x0, x1, y, z, n = 12) => { const c = ['#ff5040', '#ffc928', '#22c08b', '#2f7be0', '#ff6f91']; for (let i = 0; i < n; i++) { const k = (i + .5) / n, s = new THREE.Mesh(once('flag', () => shaded(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-.5, 0), new THREE.Vector2(.5, 0), new THREE.Vector2(0, -.95)]), { depth: .04, bevelEnabled: false }), .1)), plastic(c[i % 5])); s.position.set(lerp(x0, x1, k), y - .9 * (1 - (2 * ((k * 2) % 1) - 1) ** 2), z); s.castShadow = true; parent.add(s); } },
  shelf: (parent, x, z, yaw = 0, w = 6) => { const g = group(parent, x, 0, z); g.rotation.y = yaw * D; const r = rng(Math.round(x * 7 + z * 13) | 1), cs = ['#e84a5f', '#2aa7a0', '#f6b73c', '#4a7fe0', '#8d55ff', '#59b84a', '#ff8fb0'];
    add(g, block(w, .2, 1.4, { r: .05 }), '#e0aa63', 0, 3.5, 0); add(g, block(w, .2, 1.4, { r: .05 }), '#e0aa63', 0, 1.8, 0); add(g, block(w, 3.5, .16, { r: .04 }), '#c98d4c', 0, 1.75, -.6); for (const s of [-1, 0, 1]) add(g, block(.2, 3.5, 1.4, { r: .05 }), '#e0aa63', s * (w / 2 - .1), 1.75, 0);
    for (const y of [.1, 1.9]) for (let q = -w / 2 + .5; q < w / 2 - .4;) { const b = .2 + r() * .2, h = .9 + r() * .5; if (Math.abs(q) > .25 && r() > .12) add(g, block(b, h, .9, { r: .04 }), cs[Math.floor(r() * cs.length)], q, y + h / 2, 0, 0, 0, r() > .85 ? 9 : 0); q += b + .03; } return g; },
};
// outdoors: grass, a road with pavements along z, houses, trees, clouds. Use makeStage({ sky: '#7cc6ff', shadow: [-24, 24, 24, -30] })
function makeStreet(scene, { road = 9, length = 140 } = {}) {
  const g = group(scene); add(g, block(160, 1, length, { r: .02, shade: 0 }), '#5fbf4f', 0, -.62, 0).castShadow = false; add(g, block(road, 1, length, { r: .02, shade: 0 }), '#4a4d57', 0, -.5, 0).castShadow = false;
  for (const s of [-1, 1]) { add(g, block(3, 1, length, { r: .1, shade: 0 }), '#d9d6ce', s * (road / 2 + 1.5), -.32, 0); for (let z = -length / 2; z < length / 2; z += 3) add(g, block(2.9, .02, .07, { r: .005, shade: 0 }), '#b9b6ae', s * (road / 2 + 1.5), .19, z).castShadow = false; }
  for (let z = -length / 2; z < length / 2; z += 5) add(g, block(.3, .04, 2.4, { r: .01, shade: 0 }), '#ffffff', 0, .02, z).castShadow = false; return g;
}
Object.assign(PROPS, {
  tree: (parent, x, z, s = 1, color = '#58b947') => { const g = group(parent, x, 0, z); g.scale.setScalar(s); add(g, tube(.34, 3.4, { top: .24 }), '#8a5a35', 0, 1.6, 0); for (const [a, b, c, r] of [[0, 4.6, 0, 1.9], [-.9, 3.9, .5, 1.3], [1.0, 4.0, .3, 1.35], [.2, 6.0, -.1, 1.25]]) add(g, once('leaf' + r, () => shaded(new THREE.IcosahedronGeometry(r, 2), .35)), color, a, b, c); return g; },
  bush: (parent, x, z, s = 1, color = '#4aa83e') => { const g = group(parent, x, 0, z); g.scale.setScalar(s); for (const [a, r] of [[-.7, .62], [0, .85], [.75, .66]]) add(g, once('leaf' + r, () => shaded(new THREE.IcosahedronGeometry(r, 2), .35)), color, a, r * .7, 0); return g; },
  cloud: (parent, x, y, z, s = 1) => { const g = group(parent, x, y, z); g.scale.set(s, s * .72, s); for (const [a, b, r] of [[0, .3, 2], [-2.1, -.2, 1.4], [2.2, -.1, 1.6], [3.8, -.5, 1]]) add(g, ball(r, { shade: .12 }), glowing('#ffffff', 1), a, b, 0).castShadow = false; return g; },
  house: (parent, x, z, yaw = 0, color = '#f4c95d', roof = '#8c3b3b') => {                  // front towards +z, 9 wide, 13 tall
    const g = group(parent, x, 0, z), white = '#fffaf0'; g.rotation.y = yaw * D;
    const side = once('siding' + color, () => { const t = paint(8, 64, (c) => { c.fillStyle = color; c.fillRect(0, 0, 8, 64); c.fillStyle = 'rgba(90,50,20,.22)'; c.fillRect(0, 58, 8, 6); c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(0, 0, 8, 5); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 14); return t; });
    add(g, block(9, 9, 8, { r: .06 }), plastic('#ffffff', { map: side }), 0, 4.5, 0); add(g, block(9.4, .7, 8.4, { r: .06 }), '#b9b1a4', 0, .3, 0);
    add(g, once('gable', () => { const q = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-4.5, 0), new THREE.Vector2(4.5, 0), new THREE.Vector2(0, 3.9)]), { depth: 8, bevelEnabled: false }); q.translate(0, 0, -4); return shaded(q, .05); }), color, 0, 9, 0);
    for (const s of [-1, 1]) { add(g, block(6.7, .34, 9.6, { r: .08 }), roof, s * 2.55, 10.95, 0, 0, 0, s * -41); add(g, block(6.7, .3, .3, { r: .05 }), white, s * 2.5, 10.8, 4.75, 0, 0, s * -41); }
    for (const [a, b] of [[-2.5, 6.8], [2.5, 6.8], [2.5, 2.9]]) { add(g, block(2.1, 2.6, .2, { r: .05 }), white, a, b, 4.05); add(g, block(1.7, 2.2, .1, { r: .02 }), '#a9dcf7', a, b, 4.14); add(g, block(1.7, .12, .12, { r: .03 }), white, a, b, 4.2); add(g, block(.12, 2.2, .12, { r: .03 }), white, a, b, 4.2); for (const s of [-1, 1]) add(g, block(.62, 2.6, .12, { r: .04 }), roof, a + s * 1.42, b, 4.08); }
    add(g, block(2.5, 4.5, .2, { r: .05 }), white, -2.4, 2.4, 4.05); add(g, block(1.9, 4, .16, { r: .05 }), roof, -2.4, 2.2, 4.14); add(g, ball(.14), '#ffd667', -1.75, 2.1, 4.3); add(g, block(3.4, .5, 1.8, { r: .08 }), '#d9d6ce', -2.4, .1, 4.9); add(g, block(3.6, .26, 2.2, { r: .08 }), roof, -2.4, 5.0, 4.9, 10); return g; },
});
// chalk handwriting, drawn as strokes (no font needed). Each glyph lives on a 4 x 6 grid
const CHALK = { A: [[0, 6, 2, 0, 4, 6], [.7, 4, 3.3, 4]], B: [[0, 0, 0, 6, 2.6, 6, 3.8, 4.6, 2.6, 3, 0, 3], [0, 0, 2.4, 0, 3.4, 1.4, 2.4, 3]], C: [[4, .8, 2.4, 0, .6, .8, 0, 3, .6, 5.2, 2.4, 6, 4, 5.2]], D: [[0, 0, 0, 6, 2.2, 6, 4, 4, 4, 2, 2.2, 0, 0, 0]], E: [[3.8, 0, 0, 0, 0, 6, 3.8, 6], [0, 3, 3, 3]], F: [[3.8, 0, 0, 0, 0, 6], [0, 3, 3, 3]], G: [[4, .8, 2.4, 0, .6, .8, 0, 3, .6, 5.2, 2.4, 6, 4, 5.2, 4, 3.3, 2.4, 3.3]], H: [[0, 0, 0, 6], [4, 0, 4, 6], [0, 3, 4, 3]], I: [[1, 0, 3, 0], [2, 0, 2, 6], [1, 6, 3, 6]], J: [[3.4, 0, 3.4, 4.6, 2, 6, .5, 5]], K: [[0, 0, 0, 6], [4, 0, 0, 3.4], [1.2, 2.6, 4, 6]], L: [[0, 0, 0, 6, 3.8, 6]], M: [[0, 6, 0, 0, 2, 3.4, 4, 0, 4, 6]], N: [[0, 6, 0, 0, 4, 6, 4, 0]], O: [[2, 0, .5, .9, 0, 3, .5, 5.1, 2, 6, 3.5, 5.1, 4, 3, 3.5, .9, 2, 0]], P: [[0, 6, 0, 0, 2.6, 0, 3.8, 1.6, 2.6, 3.3, 0, 3.3]], Q: [[2, 0, .5, .9, 0, 3, .5, 5.1, 2, 6, 3.5, 5.1, 4, 3, 3.5, .9, 2, 0], [2.6, 4.4, 4.2, 6.3]], R: [[0, 6, 0, 0, 2.6, 0, 3.8, 1.6, 2.6, 3.2, 0, 3.2], [2, 3.2, 4, 6]], S: [[3.8, .8, 2, 0, .3, 1.3, 2, 2.9, 3.8, 4.4, 2, 6, .1, 5.2]], T: [[0, 0, 4, 0], [2, 0, 2, 6]], U: [[0, 0, 0, 4.4, 2, 6, 4, 4.4, 4, 0]], V: [[0, 0, 2, 6, 4, 0]], W: [[0, 0, 1, 6, 2, 2.4, 3, 6, 4, 0]], X: [[0, 0, 4, 6], [4, 0, 0, 6]], Y: [[0, 0, 2, 3, 4, 0], [2, 3, 2, 6]], Z: [[0, 0, 4, 0, 0, 6, 4, 6]],
  0: [[2, 0, .5, .9, .2, 3, .5, 5.1, 2, 6, 3.5, 5.1, 3.8, 3, 3.5, .9, 2, 0]], 1: [[.8, 1.2, 2.2, 0, 2.2, 6]], 2: [[.2, 1.3, 2, 0, 3.7, 1.6, 2.4, 3.6, .1, 6, 3.9, 6]], 3: [[.2, .7, 2, 0, 3.6, 1.5, 1.8, 2.9, 3.8, 4.4, 2, 6, .1, 5.2]], 4: [[3, 6, 3, 0, 0, 4.2, 4, 4.2]], 5: [[3.6, 0, .6, 0, .3, 2.8, 2.2, 2.4, 3.8, 4.1, 2.2, 6, .2, 5.3]], 6: [[3.4, .3, 1, 2, .2, 4.4, 2, 6, 3.7, 4.4, 2, 2.9, .4, 4]], 7: [[.1, 0, 3.9, 0, 1.6, 6]], 8: [[2, 2.9, .5, 1.4, 2, 0, 3.5, 1.4, 2, 2.9, .2, 4.5, 2, 6, 3.8, 4.5, 2, 2.9]], 9: [[3.6, 2, 2, 3.1, .4, 1.6, 2, 0, 3.6, 1.6, 3.2, 4.2, 1.6, 6]], '!': [[2, 0, 2, 4], [2, 5.7, 2, 6]], '?': [[.4, 1.2, 2, 0, 3.6, 1.4, 2, 3, 2, 4], [2, 5.7, 2, 6]], '+': [[2, 1.4, 2, 4.8], [.3, 3.1, 3.7, 3.1]], '-': [[.5, 3.1, 3.5, 3.1]], '=': [[.4, 2.2, 3.6, 2.2], [.4, 4, 3.6, 4]] };
function chalk(g, text, cx, y, size, color = '#ffffff', seed = 3) {                       // size = letter height in px
  const u = size / 6, adv = 5.5 * u, r = rng(seed); let x = cx - (text.length * adv - 1.5 * u) / 2;
  g.lineCap = g.lineJoin = 'round';
  for (const ch of text.toUpperCase()) { const dy = (r() - .5) * u * .5, sk = (r() - .5) * .08;
    for (const s of CHALK[ch] || []) for (const [w, a] of [[u * .95, .95], [u * 1.25, .16]]) { g.globalAlpha = a; g.strokeStyle = color; g.lineWidth = w; g.beginPath();
      const P = []; for (let i = 0; i < s.length; i += 2) P.push([x + s[i] * u - s[i + 1] * u * sk, y + s[i + 1] * u + dy]);
      const curvy = P.length > 5; P.forEach((p, i) => { if (!i) g.moveTo(...p); else if (curvy && i < P.length - 1) g.quadraticCurveTo(...p, (p[0] + P[i + 1][0]) / 2, (p[1] + P[i + 1][1]) / 2); else g.lineTo(...p); }); g.stroke(); }
    x += adv; }
  g.globalAlpha = 1;
}
function chalkboard(parent, x, y, z, w, h, draw) {
  const g = group(parent, x, y, z); add(g, block(w + .7, h + .7, .24, { r: .08 }), '#9a5f34'); const map = paint(Math.round(120 * w), Math.round(120 * h), (c, W2, H2) => { const s = c.createLinearGradient(0, 0, W2, H2); s.addColorStop(0, '#2f6b4b'); s.addColorStop(1, '#265a40'); c.fillStyle = s; c.fillRect(0, 0, W2, H2); const r = rng(2); for (let i = 0; i < 14; i++) { c.fillStyle = `rgba(255,255,255,${.015 + r() * .03})`; c.beginPath(); c.ellipse(r() * W2, r() * H2, 60 + r() * 220, 20 + r() * 60, r() * .6 - .3, 0, TAU); c.fill(); } draw(c, W2, H2); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: .85 })); m.position.z = .13; m.receiveShadow = true; g.add(m);
  add(g, block(w * .9, .12, .4, { r: .04 }), '#9a5f34', 0, -h / 2 - .3, .25); add(g, block(.7, .18, .26, { r: .04 }), '#ffc928', w * .3, -h / 2 - .14, .25); for (const a of [-.28, -.22]) add(g, tube(.05, .36), '#ffffff', w * a, -h / 2 - .19, .28, 0, 0, 90); return g;
}
// a bright room, open towards the camera, with a plank floor (floor: null leaves it out). Walls get soft dark corners; returns { heat(k) } to light the walls from below (lava, fire)
function makeRoom(scene, { w = 20, d = 40, h = 12.5, back = -20, wall = '#f6e7cb', ceiling = '#efe6d4', skirting = '#ffffff', lamps = 3, floor = '#dca873' } = {}) {
  const wallTex = (c, side) => paint(256, 256, (g) => { g.fillStyle = c; g.fillRect(0, 0, 256, 256); const sh = (x0, y0, x1, y1, a) => { const s = g.createLinearGradient(x0, y0, x1, y1); s.addColorStop(0, `rgba(112,80,52,${a})`); s.addColorStop(1, 'rgba(112,80,52,0)'); g.fillStyle = s; g.fillRect(0, 0, 256, 256); }; sh(0, 0, 0, 60, .26); sh(0, 256, 0, 206, .2); if (side !== 'r') sh(0, 0, 46, 0, .2); if (side !== 'l') sh(256, 0, 210, 0, .2); });
  const g = group(scene), plane = (pw, ph, tex, x, y, z, rx, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshStandardMaterial({ map: tex, roughness: .9, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: rx > 0 ? .42 : rx < 0 ? 0 : .06 })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.receiveShadow = true; g.add(m); return m; };
  plane(w, h, wallTex(wall), 0, h / 2, back, 0, 0); plane(d, h, wallTex(wall, 'r'), -w / 2, h / 2, back + d / 2, 0, Math.PI / 2); plane(d, h, wallTex(wall, 'l'), w / 2, h / 2, back + d / 2, 0, -Math.PI / 2); plane(w, d, wallTex(ceiling), 0, h, back + d / 2, Math.PI / 2, 0);
  if (floor) { const tex = paint(512, 1024, (c) => { c.fillStyle = floor; c.fillRect(0, 0, 512, 1024); const r = rng(8); for (let i = 0; i < 16; i++) { c.fillStyle = `rgba(${r() > .5 ? '255,235,200' : '110,60,20'},${.04 + r() * .09})`; c.fillRect(i * 32, 0, 32, 1024); c.fillStyle = 'rgba(90,48,18,.28)'; c.fillRect(i * 32, 0, 2, 1024); c.fillRect(i * 32, Math.floor(r() * 1024), 32, 3); } }); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(w / 14, d / 28); plane(w, d, tex, 0, 0, back + d / 2, -Math.PI / 2, 0); }
  add(g, block(w, .7, .2, { r: .05 }), skirting, 0, .3, back + .1); for (const s of [-1, 1]) add(g, block(.2, .7, d, { r: .05 }), skirting, s * (w / 2 - .1), .3, back + d / 2);
  for (let i = 0; i < lamps * 2; i++) { const x = (i % 2 ? 1 : -1) * w * .24, z = back + d * .12 + Math.floor(i / 2) * d * .2; const m = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2), glowing('#fffdf4', 1.35)); m.position.set(x, h - .1, z); m.rotation.x = Math.PI / 2; g.add(m); add(g, block(4, .14, 2.4, { r: .04 }), '#ffffff', x, h, z).castShadow = false; }
  const hot = paint(8, 256, (c) => { const s = c.createLinearGradient(0, 0, 0, 256); s.addColorStop(0, 'rgba(0,0,0,1)'); s.addColorStop(.55, 'rgba(60,14,0,1)'); s.addColorStop(1, 'rgba(255,120,24,1)'); c.fillStyle = s; c.fillRect(0, 0, 8, 256); });
  const hm = new THREE.MeshBasicMaterial({ map: hot, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 });
  for (const [pw, x, z, ry] of [[w, 0, back + .25, 0], [d, -w / 2 + .25, back + d / 2, Math.PI / 2], [d, w / 2 - .25, back + d / 2, -Math.PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, 7), hm); m.position.set(x, 3.5, z); m.rotation.y = ry; m.renderOrder = 2; g.add(m); }
  return { group: g, heat: (k) => { hm.opacity = k * .8; } };
}

// ------------------------------------------------------------ lava, breaking floor, splashes, paper
// rings: [[x, z, t0, size]] ripples that run over the surface. calm: [[x, z, radius]] spots without bubbles
// ====================== BASE ======================
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const cv=document.querySelector('#c'),args=new URLSearchParams(location.search);
const gl=new THREE.WebGLRenderer({canvas:cv,alpha:false,preserveDrawingBuffer:true,antialias:!!+args.get('aa'),powerPreference:'high-performance'});
gl.setSize(W,H,false);gl.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(50,9/16,.06,210);
const shadow=+args.get('shadow');
gl.shadowMap.enabled=!!shadow;gl.shadowMap.type=THREE.PCFShadowMap;
const arabic=await new FontFace('Kufi','url(./NotoKufiArabic-Bold.ttf)').load();document.fonts.add(arabic);
const {sin,cos,abs,exp,pow,sqrt,PI,min,max}=Math, v3=(...a)=>new THREE.Vector3(...a);
const hemi=new THREE.HemisphereLight(0xe6f6ff,0xffd7ac,1.85),sun=new THREE.DirectionalLight(0xffedcb,2.38),rim=new THREE.DirectionalLight(0xffe0cc,1.68);
sun.position.set(-24,36,32);rim.position.set(12,8,-21);
sun.castShadow=true; sun.shadow.mapSize.set(shadow||1024,shadow||1024);
Object.assign(sun.shadow.camera,{left:-22,right:22,top:24,bottom:-24,near:1,far:100});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00034;sun.shadow.normalBias=.023;
scene.add(hemi,sun,rim,sun.target);scene.fog=new THREE.FogExp2('#dcefff',.0095);
const skies={day:['#bce6ff','#448cf4','#fff3d6','#eef6ff','#ffd9c0','#fff3d6',2.01,2.4,1.49],dusk:['#ffc08a','#8076cc','#ffcba1','#ffe1df','#ffc1a7','#ffb27b',1.75,2.68,2.58],night:['#485795','#101048','#dae7ff','#a4bdff','#bb90bc','#6d9eff',1.48,1.76,2.84],room:['#454890','#131756','#ffdeb8','#f0eaff','#efad95','#8ab6ff',1.48,1.97,1.85],warm:['#fbd996','#7fa8ef','#ffe0b5','#fff4e0','#ffcca9','#ffbe76',1.94,2.23,1.46],store:['#c3e9ff','#5f95fd','#fff5e0','#f7ffff','#ffe2cd','#cbeaff',2.23,1.96,1.67]};
const sky=new THREE.Mesh(new THREE.SphereGeometry(159,36,20),new THREE.ShaderMaterial({
 side:THREE.BackSide,depthWrite:false,uniforms:{lo:{value:new THREE.Color()},hi:{value:new THREE.Color()},sunamt:{value:0}},
 vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 p;uniform vec3 lo,hi;uniform float sunamt;void main(){
 vec3 d=normalize(p);float k=smoothstep(-.10,.57,d.y);float dt=distance(d,normalize(vec3(.10,.115,-1.)));
 vec3 cc=mix(lo,hi,k);cc=cc+sunamt*(smoothstep(.066,.063,dt)*vec3(.95,.94,.39)+exp(-dt*6.)*vec3(.65,.28,.06));
 gl_FragColor=vec4(cc,1.);
 #include <colorspace_fragment>
 }`}));
sky.renderOrder=100;scene.add(sky);
let mood='';
function light(mode){
 if(mood===mode)return;
 mood=mode;const [lo,hi,a,b,c,d,l,m,n]=skies[mode];const u=sky.material.uniforms;u.lo.value.set(lo);u.hi.value.set(hi);u.sunamt.value=mode=='dusk'?1:0;
 hemi.color.set(b);hemi.groundColor.set(c);hemi.intensity=l;sun.color.set(a);sun.intensity=m;rim.color.set(d);rim.intensity=n;
 scene.fog.color.set(lo);scene.fog.density=mode=='room'||mode=='store'||mode=='warm'?.003:mode=='night'?.013:.0083;
}
const B=(g,w,h,d,c,x=0,y=0,z=0,r=.04,rx=0,ry=0,rz=0)=>add(g,block(w,h,d,{r,n:r>.105?3:1}),c,x,y,z,rx,ry,rz);
const cub=(g,w,h,d,c,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>add(g,once('cub'+[w,h,d],()=>shaded(new THREE.BoxGeometry(w,h,d),.22)),c,x,y,z,rx,ry,rz);
const cyl=(g,r,h,c,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>add(g,tube(r,h,{seg:24}),c,x,y,z,rx,ry,rz);
const orb=(g,r,c,x=0,y=0,z=0)=>add(g,ball(r),c,x,y,z);
const layer=()=>{const q=group(scene);layers.push(q);return q},layers=[],actors=[];
function flat(g,w,h,map,x,y,z,glow=false,trans=true){
 const mat=glow?new THREE.MeshBasicMaterial({map}):new THREE.MeshLambertMaterial({map});
 mat.transparent=trans;mat.depthWrite=!trans;
 const q=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);q.position.set(x,y,z);g.add(q);return q;
}
function label(g,w,h,txt,bg,fg,x,y,z,sz=.6){
 const map=paint(1024,Math.max(128,Math.round(1024*h/w)),(c,m,n)=>{
 if(bg){c.fillStyle=bg;c.fillRect(0,0,m,n)}
 c.font=~~(sz*n)+'px Kufi';c.textAlign='center';c.direction='rtl';c.textBaseline='middle';c.fillStyle=fg;c.fillText(txt,m*.5,n*.46,m*.92);
 });
 return flat(g,w,h,map,x,y,z,false,!bg);
}
const shadowTex=paint(192,192,c=>{let a=c.createRadialGradient(96,96,0,96,96,96);for(let [v,k] of [[0,.94],[.33,.79],[.63,.38],[1,0]])a.addColorStop(v,'rgba(18,8,29,'+k+')');c.fillStyle=a;c.fillRect(0,0,192,192)});
function blob(g,x,y,z,w,h,o=.59){const q=flat(g,w,h,shadowTex,x,y,z,true);q.material.opacity=o;q.rotation.x=-PI/2;return q}
function bake(g){
 g.updateWorldMatrix(true,true);const inv=g.matrixWorld.clone().invert(),list=[],child=[];
 g.traverse(m=>{if(!m.isMesh||!m.material.vertexColors||m.material.map||m.isSkinnedMesh)return;
 const geo=m.geometry.clone();geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld));geo.deleteAttribute('uv');
 let c=geo.attributes.color,k=m.material.color;for(let i=0;i<c.count;i++)c.setXYZ(i,c.getX(i)*k.r,c.getY(i)*k.g,c.getZ(i)*k.b);
 list.push(geo.index?geo:geo.toNonIndexed());child.push(m)});
 if(!list.length)return;
 const merged=mergeGeometries(list); if(merged)child.forEach(m=>m.removeFromParent());
 if(merged)add(g,merged,plastic('#ffffff'));list.forEach(a=>a.dispose());
}
function person(s,a=1){let k=makeKid({skin:'#ae6544',hair:['short','#2c1d23'],shoes:'#fdf5df',pants:'#263d66',...s});k.wrap=layer();k.wrap.add(k.root);k.sh=blob(k.wrap,0,.018,0,4.85,2.85,.59);k.size=a;actors.push(k);return k}
function on(k,x,y,z,yaw,p={},size=k.size){
 k.wrap.visible=true;k.wrap.position.set(x,y,z); k.wrap.rotation.set(0,yaw*D,0); k.wrap.scale.setScalar(size);k.sh.visible=!p.air;
 pose(k,p);return k;
}
const hero=person({shirt:'#ff9d14',hoodie:true,sole:'#e1372b',badge:['bolt','#fff1cc'],hair:['curly','#301b25'],skin:'#b66845'},.89);
const dad=person({shirt:'#2775a5',stripe:'#235889',glasses:'#301e29',skin:'#945331'},1.05);
const mom=person({shirt:'#e94778',hair:['long','#982e57'],skirt:'#a03061',pants:'#a32b5b',skin:'#bc7356'},1.0);
const bro=person({shirt:'#41c192',hair:['spiky','#281d26'],badge:['star','#fff18a'],skin:'#bc7145',pants:'#245068'},.65);
const osman=person({shirt:'#fff8e2',skin:'#a95d36',pants:'#f6e1c7',hair:['short','#6b5a52'],glasses:'#422639',sleeveBand:'#c9af97'},1.025);
for(let p of [dad,osman])for(let s of [-1,1]){let m=orb(p.head,.083,p===dad?'#402223':'#e2d7c1',s*.114,-.118,.79);m.scale.set(1.72,.66,.58);m.rotation.z=-s*.19}
const cap=group(osman.head);cyl(cap,.876,.47,'#fff7df',0,.601,0);cyl(cap,.883,.046,'#d2aa68',0,.419,0);cyl(cap,.883,.039,'#d2aa68',0,.707,0);
for(let j=0;j<18;j++)B(cap,.112,.119,.042,'#e4cfa8',.872*sin(j*TAU/18),.566,.872*cos(j*TAU/18),.017,0,j*20,45);
cyl(osman.trunk,.055,.75,'#cbaf89',0,1.44,.51);
for(let s of [-1,1]){
 const q=orb(mom.head,.27,'#e43771',s*.766,-.13,.047);q.scale.set(1,3.8,2.22);
 B(mom.trunk,.5,2.03,1.27,'#f5507f',s*.705,1.18,.04,.23,0,0,-s*13);
}
orb(mom.head,.9,'#e63771',0,.337,-.093).scale.set(1.09,.673,1.08);orb(mom.trunk,.14,'#ffce56',-.59,.528,.702);
let T,F,white=0;
function cam(pos,to,fov=49,roll=0,shake=0){
 camera.position.set(...pos);camera.fov=fov;camera.updateProjectionMatrix();camera.lookAt(...to);
 if(shake){camera.rotateX(shake*.015*sin(T*71));camera.rotateY(shake*.013*cos(T*53));}
 camera.rotateZ(D*(roll+shake*.68*sin(T*43)));sky.position.copy(camera.position);
}
function wipe(u,w=.17){return 1-smooth(0,w,abs(u))}
function point(o,x=0,y=0,z=0){return o.localToWorld(v3(x,y,z))}
function lookAtPoint(o,p,offset,fov=42,roll=0,shake=0){const a=point(o,...p);cam(a.toArray().map((e,i)=>e+offset[i]),a.toArray(),fov,roll,shake)}
const fogTint=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{strength:{value:0}},vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform float strength;void main(){gl_FragColor=vec4(1.,.975,.90,strength);}'}));scene.add(fogTint);fogTint.frustumCulled=false;fogTint.renderOrder=1000;
const neighbor=person({shirt:'#a252ca',hair:['short','#21141c'],hat:['cap','#31355e'],badge:['star','#ffd24a'],skin:'#a85a36',pants:'#354666'});


// ====================== STREET ======================
const road=layer(),blocks=group(road),sand=rng(217),ink='#342842',ivory='#fff0d2',aqua='#12877e',pole='#64402e';
const sandmap=paint(1024,1024,(c,w,h)=>{
 c.fillStyle='#edb375';c.fillRect(0,0,w,h);
 for(let i=0;i<550;i++){c.fillStyle=i%2?'#b4502214':'#ffe78526';let x=sand()*w,y=sand()*w,r=26+sand()*86;
 for(let dx of [-1,0,1])for(let dy of [-1,0,1]){c.beginPath();c.ellipse(x+dx*w,y+dy*h,r,r*.45,0,0,TAU);c.fill()}}
 for(let i=0;i<3200;i++){c.fillStyle=['#69352a45','#fff8dd84','#a0703a6b','#cc532133'][i%4];c.beginPath();c.ellipse(w*sand(),h*sand(),.6+4*sand(),.9+2.3*sand(),0,0,TAU);c.fill()}
});sandmap.wrapS=sandmap.wrapT=THREE.RepeatWrapping;sandmap.repeat.set(6,10);
const dirt=flat(road,112,194,sandmap,0,0,-15,false,false);dirt.rotation.x=-PI/2;dirt.receiveShadow=true;
const leaf=['#518441','#64933a','#81a53a','#588e38','#3c783b'],mud=['#d98e5b','#dfa768','#d77d59','#ebb572','#bf7750','#ee9d6b','#dfa46f'];
const lampglass=glowing('#ffebb3',1.27);
const backwall=group(road);
const paneColor=plastic('#4e8d9d'),litColor=glowing('#ffe7a2',1.0);
const townWindows=[];
function town(g,floors,c,index){
 const h=floors*8.35;
 cub(g,15.54,h,12.6,c,0,h*.5,-6.3);
 for(let l=0;l<floors;l++){
 const q=8.35*l;
 cub(g,15.94,.44,13,ivory,0,q+8.27,-6.3);
 cub(g,15.65,.15,12.91,'#ac5f40',0,q+7.91,-6.3);
 for(let a of [-4.85,4.85,0]){
 if(!l&&a===0){
 cub(g,4.34,6.8,.44,ivory,0,3.4,.11);cub(g,3.89,6.38,.46,index%3===1?'#15619b':aqua,0,3.19,.19);
 for(let j=-4;j<=4;j++)cub(g,.068,6.34,.11,'#164b57',j*.44,3.17,.441);
 for(let j of [1.13,5.44])cub(g,3.87,.18,.15,'#10494b',0,j,.5);
 cub(g,5.08,.34,1.43,ivory,0,6.9,.45);
 for(let a of [-1,1])orb(g,.135,'#ffbc58',a*.36,3.22,.572);continue
 }
 cub(g,3.55,3.85,.27,ivory,a,q+4.62,.065);const w=cub(g,3.08,3.35,.21,paneColor,a,q+4.62,.169);
 townWindows.push(w);cub(g,3.88,.21,.78,ivory,a,q+2.66,.193);
 for(let j of [-1,0,1])cub(g,.098,3.42,.105,'#3d5146',a+j*.77,q+4.63,.3);
 cub(g,3.17,.098,.11,'#3d5146',a,q+5.28,.31);
 }
 }
 let x=index%2===1?-4.75:4.7;
 cyl(g,1.23,2.7,'#21518c',x,h+1.45,-1.76);for(let y of [.29,2.56,2.79])cyl(g,1.29,.12,'#162c50',x,h+y,-1.76);
 cyl(g,.68,.915,'#716255',-x,h+.46,-2);
 const dish=cyl(g,.94,.21,'#e3d4c2',-x,h+1.08,-1.9,51,0,37);dish.scale.set(1,.87,1.25);
}
function tree(g,x,z,q){
 const a=group(g,x,0,z);a.scale.setScalar(q);
 cyl(a,.29,5.25,pole,0,2.62);
 for(let s of [-1,1])cyl(a,.205,3.6,pole,s*.79,4.41,0,0,0,-s*33);
 for(let i=0;i<6;i++){
 const u=i*1.25;let b=add(a,once('canopy',()=>shaded(new THREE.DodecahedronGeometry(1,1),.46)),leaf[i%5],i===5?0:1.46*sin(u),i===5?7.22:5.78+.3*sin(u),1.2*cos(u));b.scale.set(2.43,1.81,2.3)}
 blob(road,x+.91,.029,z,8*q,5.22*q,.38);
}
function lines(g,s,z,d){
 let x=s*9.8;cyl(g,.168,12,pole,x,6,z);
 for(let y of [10.6,11.4]){cub(g,2.38,.19,.18,pole,x,y,z);for(let a of [-1,1])cyl(g,.114,.36,'#e7d2bc',x+a*.94,y+.16,z)}
 for(let a of [-.94,.94])for(let i=0;i<9;i++){
 const curve=u=>11.66-.995*sin(PI*u/9),y0=curve(i),y1=curve(i+1);cub(g,.042,.05,Math.hypot(d/9,y1-y0)+.01,'#473836',x+a,(y0+y1)/2,z-d*(i+.5)/9,(y1-y0)*9/d/D);
 }
 cub(g,1.38,.14,.26,'#5e6475',x-s*.69,9.5,z);
 cub(g,.82,.31,.56,lampglass,x-s*1.36,9.33,z);
}
for(let s of [-1,1]){
 for(let i=0;i<7;i++){
 let z=-61+15.6*i;const g=group(road,s*12.5,0,z);g.rotation.y=-s*PI/2;
 town(g,(s>0&&i==4)?3:(i===1||i===5&&s===-1?2:1),mud[(i+2+s)%7],i);bake(g);
 blob(road,s*12.3,.015,z,5.3,28,.61);
 if((i+s+5)%2===1||i===3&&s===-1)tree(road,s*10.25,z-6.12,.84+sand()*.42);
 if(!(i%2)&&i>0)lines(blocks,s,z+6.39,31.2);
 }
}
for(let i=0;i<110;i++){
 const g=add(blocks,once('stone',()=>shaded(new THREE.DodecahedronGeometry(.15,0))),i%2?'#bc8450':'#d2995e',(i%2?1:-1)*(6+sand()*5),.029,sand()*77-49);g.scale.set(sand()+.41,sand()*.45+.22,.77);
}
const distant=group(road,0,0,-60);
for(let x of [-15,0,15])town(group(distant,x,0,0),1,mud[3],2);
cyl(distant,1.83,16,ivory,-5,8,-3);for(let i of [12,15.6])cyl(distant,2.44,.59,'#31a58d',-5,i,-3);
orb(distant,1.9,'#26a388',-5,16,-3).scale.y=1.29;cyl(distant,.078,2.32,'#ffc752',-5,18.52,-3);
for(let j=0;j<9;j++){
 const g=group(road,(j%2?1:-1)*(10+j*4),26+(j*11)%16,-40-j*5);
 for(let i=-2;i<=2;i++)orb(g,2.68,glowing('#fffaf2'),i*2.65,1.65-abs(i)*.79,0).scale.set(1.52,.68,1);
 bake(g);
}

function street(mode='day'){road.visible=true;light(mode);paneColor.color.set(mode==='night'?'#273764':'#54869b');lampglass.color.set(mode==='night'?'#ffcd63':'#fff4de');
}

