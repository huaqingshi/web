// BronzeDing — a monumental rectangular bronze cauldron (fangding 方鼎) modelled on the
// late-Shang Houmuwu ding: four column legs, a hollow box body with thick walls and a flat rim,
// two upright loop handles, and bands of taotie masks / kui dragons over squared spirals (leiwen).
// The relief is painted on a canvas and used both as colour map and bump map.
//
// Scale: 1 unit ≈ 0.5 m, so the default vessel is ≈ 2.7 units tall (the original is 1.33 m).
//   createBronzeDing({ patina: 0..1 })   0 = freshly cast gold-brown, 1 = heavily green
//   createBronzeEnvironment(renderer)     a tiny procedural reflection map so the metal glints
//   bronzeMaterial({ patina, envMap })    plain bronze for companion vessels
import * as THREE from 'three';
import { makeCanvas, canvasTexture, textTexture } from '../core/textures.js';
import { fbm2 } from '../core/rng.js';
import { PartBuilder } from '../core/geo.js';

// --- relief painting ----------------------------------------------------------
const grey = (v) => `rgb(${v},${v},${v})`;

function spiral(g, x, y, s, turns = 3) {
  const d = s / (turns * 2);
  let x1 = 0, y1 = 0, x2 = s, y2 = s;
  g.beginPath();
  g.moveTo(x + x1, y + y2);
  for (let i = 0; i < turns; i++) {
    g.lineTo(x + x1, y + y1); g.lineTo(x + x2, y + y1); g.lineTo(x + x2, y + y2);
    x1 += d; g.lineTo(x + x1, y + y2);
    y1 += d; x2 -= d; y2 -= d;
  }
  g.stroke();
}

// leiwen: a ground of squared spirals in low relief
function leiwen(g, x0, y0, w, h, cell = 16, v = 168) {
  g.save();
  g.beginPath(); g.rect(x0, y0, w, h); g.clip();
  g.strokeStyle = grey(v); g.lineWidth = Math.max(1.5, cell / 11);
  const nx = Math.max(1, Math.round(w / cell)), ny = Math.max(1, Math.round(h / cell));
  const cw = w / nx, ch = h / ny, s = Math.min(cw, ch) - 3;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) spiral(g, x0 + i * cw + (cw - s) / 2, y0 + j * ch + (ch - s) / 2, s, 2);
  g.restore();
}

// kui dragon in profile, head at the origin looking toward -x, body running toward +x.
// Two of them meeting nose to nose make a taotie mask.
function dragon(g, len, th) {
  const hi = grey(255), bar = (x, y, w, h) => g.fillRect(x, y, w, h);
  g.fillStyle = hi;
  // eye: raised boss with a sunken ring and a pupil
  const ex = th * 1.0, ey = 0;
  g.beginPath(); g.ellipse(ex, ey, th * 0.74, th * 0.56, 0, 0, 7); g.fill();
  g.fillStyle = grey(60); g.beginPath(); g.ellipse(ex, ey, th * 0.5, th * 0.36, 0, 0, 7); g.fill();
  g.fillStyle = hi; g.beginPath(); g.ellipse(ex, ey, th * 0.27, th * 0.2, 0, 0, 7); g.fill();
  // horn / brow: a bar above the eye hooked down at the far end
  bar(th * 0.25, -th * 1.45, th * 2.0, th * 0.42); bar(th * 1.85, -th * 1.45, th * 0.42, th * 0.85);
  bar(th * 0.25, -th * 1.45, th * 0.42, th * 0.7);
  // jaw: a bar below the eye, hooked up, with a fang
  bar(th * 0.2, th * 0.95, th * 1.7, th * 0.4); bar(th * 0.2, th * 0.6, th * 0.4, th * 0.5); bar(th * 0.95, th * 1.3, th * 0.3, th * 0.45);
  // body
  bar(th * 1.9, -th * 0.3, len - th * 3.2, th * 0.6);
  // dorsal + belly hooks (claws / fins)
  const n = Math.max(2, Math.floor((len - th * 4) / (th * 1.7)));
  for (let i = 0; i < n; i++) {
    const x = th * 2.9 + (i * (len - th * 5.2)) / Math.max(1, n - 1);
    bar(x, -th * 1.25, th * 0.34, th * 1.0); bar(x, -th * 1.25, th * 0.9, th * 0.34);
    bar(x + th * 0.2, th * 0.3, th * 0.34, th * 0.95); bar(x - th * 0.4, th * 0.95, th * 0.94, th * 0.32);
  }
  // curled tail
  g.strokeStyle = hi; g.lineWidth = th * 0.42;
  spiral(g, len - th * 1.9, -th * 1.3, th * 1.7, 2);
}

function band(g, x, y, w, h, { mask = true } = {}) { // horizontal band: mask in the middle or a single dragon
  leiwen(g, x, y, w, h, Math.max(10, h / 4));
  const th = h * 0.24, cx = x + w / 2, cy = y + h * 0.52;
  if (mask) {
    g.fillStyle = grey(255); g.fillRect(cx - th * 0.2, y + 2, th * 0.4, h - 4);   // nose ridge…
    g.fillRect(cx - th * 0.62, y + h - th * 0.62, th * 1.24, th * 0.5);             // …flaring into nostrils
    for (const s of [1, -1]) { g.save(); g.translate(cx + s * th * 0.2, cy); g.scale(s, 1); dragon(g, w / 2 - th * 0.6, th); g.restore(); }
  } else { g.save(); g.translate(x + th * 0.3, cy); dragon(g, w - th * 0.6, th); g.restore(); }
}

// One side of the vessel: a plain centre framed by decorated bands (as on the Houmuwu ding).
function paintFace(w, h) {
  const c = makeCanvas(w, h), g = c.getContext('2d');
  g.fillStyle = grey(84); g.fillRect(0, 0, w, h);
  const bt = Math.round(h * 0.27), bb = Math.round(h * 0.2), bs = Math.round(h * 0.2), m = 6;
  band(g, bs + m, m, w - 2 * bs - 2 * m, bt - m);                                 // top: taotie
  band(g, bs + m, h - bb, w - 2 * bs - 2 * m, bb - m);                            // bottom: taotie
  for (const s of [0, 1]) {                                                         // sides: kui dragons climbing
    g.save();
    g.translate(s ? w - m : m, s ? m : h - m);
    g.rotate(s ? Math.PI / 2 : -Math.PI / 2);
    band(g, 0, 0, h - 2 * m, bs - m, { mask: false });
    g.restore();
  }
  // raised frame lines and the smooth central panel
  g.strokeStyle = grey(230); g.lineWidth = 4;
  g.strokeRect(m / 2, m / 2, w - m, h - m);
  g.fillStyle = grey(96); g.fillRect(bs + m, bt + m, w - 2 * bs - 2 * m, h - bt - bb - 2 * m);
  g.strokeRect(bs + m, bt + m, w - 2 * bs - 2 * m, h - bt - bb - 2 * m);
  return c;
}

function paintLeg(w, h) { // unrolled leg: a mask at the top, three raised rings below
  const c = makeCanvas(w, h), g = c.getContext('2d');
  g.fillStyle = grey(90); g.fillRect(0, 0, w, h);
  const bh = h * 0.34;
  for (let i = 0; i < 2; i++) band(g, (i * w) / 2 + 4, 6, w / 2 - 8, bh);
  g.fillStyle = grey(235);
  for (const y of [0.42, 0.47, 0.52]) g.fillRect(0, h * y, w, h * 0.018);
  g.fillRect(0, 0, w, 5);
  return c;
}

function paintBand(w, h) { // for lathe-turned vessels: one decorated belt
  const c = makeCanvas(w, h), g = c.getContext('2d');
  g.fillStyle = grey(90); g.fillRect(0, 0, w, h);
  const y = h * 0.52, bh = h * 0.24;
  for (let i = 0; i < 3; i++) band(g, (i * w) / 3 + 3, y, w / 3 - 6, bh);
  g.fillStyle = grey(230); g.fillRect(0, y - 5, w, 4); g.fillRect(0, y + bh + 1, w, 4);
  return c;
}

// Turn a height canvas into { map, bump }: bronze on the high ground, patina in the hollows.
const _sets = new Map();
function bronzeTextures(key, paint, patina, seed = 3) {
  const id = `bronze:${key}:${patina}`;
  if (_sets.has(id)) return _sets.get(id);
  const heightCanvas = paint();
  const w = heightCanvas.width, h = heightCanvas.height;
  // soften the relief a little so the bump map has slopes, not cliffs
  const soft = makeCanvas(w, h), sg = soft.getContext('2d');
  sg.filter = 'blur(1.2px)';
  sg.drawImage(heightCanvas, 0, 0);
  const H = sg.getImageData(0, 0, w, h).data;
  const out = makeCanvas(w, h), og = out.getContext('2d'), img = og.createImageData(w, h), d = img.data;
  const deep = [22, 22, 18], base = [80, 72, 48], high = [190, 162, 100], verd = [50, 122, 102], pale = [124, 180, 152];
  const orm = makeCanvas(w, h), rg = orm.getContext('2d'), rimg = rg.createImageData(w, h), r = rimg.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, k = H[i] / 255;
    const n = fbm2(x / 46, y / 46, { octaves: 4, seed }), f = fbm2(x / 7, y / 7, { octaves: 2, seed: seed + 9 });
    const t = Math.min(1, k * 1.5), t2 = k * k * 0.7;
    // patina gathers in the recesses and in blotches; raised lines stay rubbed bright
    const p = Math.min(1, Math.max(0, (n - 0.52 + patina * 0.36) * 3.4)) * (1 - k * 0.7) * Math.min(1, patina * 1.6);
    for (let ch = 0; ch < 3; ch++) {
      let v = deep[ch] + (base[ch] - deep[ch]) * t;
      v += (high[ch] - v) * t2;
      const pv = verd[ch] + (pale[ch] - verd[ch]) * f * 0.7;
      v += (pv - v) * p;
      d[i + ch] = Math.max(0, Math.min(255, v * (0.86 + f * 0.28)));
    }
    d[i + 3] = 255;
    // patina is dull and chalky, rubbed metal is bright: G = roughness, B = metalness
    r[i] = 0; r[i + 1] = 255 * Math.min(1, 0.34 + p * 0.6 + (1 - k) * 0.12 + f * 0.1); r[i + 2] = 255 * (0.95 - p * 0.8); r[i + 3] = 255;
  }
  og.putImageData(img, 0, 0);
  rg.putImageData(rimg, 0, 0);
  const set = { map: canvasTexture(out), bump: canvasTexture(soft, { srgb: false }), orm: canvasTexture(orm, { srgb: false }) };
  for (const t of Object.values(set)) t.userData.cached = true; // shared: the stage must not dispose them
  _sets.set(id, set);
  return set;
}

function decorated(key, paint, { patina, envMap }) {
  const { map, bump, orm } = bronzeTextures(key, paint, patina);
  return new THREE.MeshStandardMaterial({
    map, bumpMap: bump, bumpScale: 2.4, roughnessMap: orm, metalnessMap: orm, metalness: 1, roughness: 1, envMap, envMapIntensity: 0.9,
  });
}

function plainCanvas() {
  const c = makeCanvas(256, 256), g = c.getContext('2d');
  g.fillStyle = grey(190); g.fillRect(0, 0, 256, 256);
  return c;
}

// Plain (or belted) bronze for the undecorated parts and for companion vessels.
export function bronzeMaterial({ patina = 0.55, envMap = null, band = false } = {}) {
  return decorated(band ? 'band' : 'plain', band ? () => paintBand(768, 256) : plainCanvas, { patina, envMap });
}

// --- reflections ----------------------------------------------------------------
// Metal with nothing to reflect looks dead. This renders a tiny "room" — dark blue walls, a cool
// opening overhead and a few fire-coloured patches — into a blurred environment map.
let _env = null;
export function createBronzeEnvironment(renderer, { warm = 0xff8a3a, cool = 0x5a78b8, dark = 0x080a12 } = {}) {
  if (_env) return _env;
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(30, 16, 8), new THREE.MeshBasicMaterial({ color: dark, side: THREE.BackSide })));
  const patch = (color, k, r, x, y, z) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) }));
    m.position.set(x, y, z); scene.add(m);
  };
  patch(warm, 6, 2.4, -11, 0, 8); patch(warm, 5, 2.0, 12, -1, -6); patch(warm, 2, 1.6, 4, -2, 14); patch(warm, 2, 1.4, -8, 1, -14);
  patch(cool, 2.2, 6, 3, 22, 2); patch(cool, 0.6, 9, -18, 12, -8);
  const pmrem = new THREE.PMREMGenerator(renderer);
  _env = pmrem.fromScene(scene, 0.06).texture;
  _env.userData.cached = true; // survives scene switches
  pmrem.dispose();
  scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return _env;
}

// --- the vessel -------------------------------------------------------------------
export function createBronzeDing({
  length = 2.24, width = 1.6, bodyHeight = 1.25, legHeight = 1.05, wall = 0.12,
  patina = 0.55, envMap = null, inscription = '后母戊',
} = {}) {
  const group = new THREE.Group();
  group.name = 'BronzeDing';
  const opts = { patina, envMap };
  const plain = bronzeMaterial(opts);
  const add = (mesh) => { mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); return mesh; };
  const y0 = legHeight - 0.04, by = y0 + bodyHeight / 2, topY = y0 + bodyHeight;

  // legs (one merged mesh): a mask at the top of each, three raised rings below
  const legs = new PartBuilder();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    legs.add(new THREE.CylinderGeometry(0.205, 0.172, legHeight, 22), {
      pos: [sx * (length / 2 - 0.27), legHeight / 2, sz * (width / 2 - 0.27)], rot: [0, sx * sz > 0 ? 0.75 : -0.75, 0],
    });
  }
  add(legs.build(decorated('leg', () => paintLeg(384, 384), opts)));

  // decorated outer faces: two long, two short
  const face = (w, rotY, x, z) => {
    const g = new THREE.PlaneGeometry(w, bodyHeight);
    g.rotateY(rotY); g.translate(x, by, z);
    return g;
  };
  const eps = 0.004;
  const long = new PartBuilder();
  long.add(face(length, 0, 0, width / 2 + eps)).add(face(length, Math.PI, 0, -width / 2 - eps));
  add(long.build(decorated('face-long', () => paintFace(704, 392), opts)));
  const short = new PartBuilder();
  short.add(face(width, Math.PI / 2, length / 2 + eps, 0)).add(face(width, -Math.PI / 2, -length / 2 - eps, 0));
  add(short.build(decorated('face-short', () => paintFace(504, 392), opts)));

  // everything plain, merged into one mesh: floor, walls, rim, flanges, handles
  const pb = new PartBuilder();
  pb.box(length, wall, width, { pos: [0, y0 + wall / 2, 0] });
  for (const s of [-1, 1]) {
    pb.box(length, bodyHeight, wall, { pos: [0, by, s * (width / 2 - wall / 2)] });
    pb.box(wall, bodyHeight, width - wall * 2, { pos: [s * (length / 2 - wall / 2), by, 0] });
  }
  // flat everted rim
  const rim = new THREE.Shape();
  const ro = [length / 2 + 0.07, width / 2 + 0.07], ri = [length / 2 - wall - 0.01, width / 2 - wall - 0.01];
  rim.moveTo(-ro[0], -ro[1]); rim.lineTo(ro[0], -ro[1]); rim.lineTo(ro[0], ro[1]); rim.lineTo(-ro[0], ro[1]); rim.closePath();
  const hole = new THREE.Path();
  hole.moveTo(-ri[0], -ri[1]); hole.lineTo(-ri[0], ri[1]); hole.lineTo(ri[0], ri[1]); hole.lineTo(ri[0], -ri[1]); hole.closePath();
  rim.holes.push(hole);
  const rimGeo = new THREE.ExtrudeGeometry(rim, { depth: 0.09, bevelEnabled: false });
  rimGeo.rotateX(-Math.PI / 2);
  pb.add(rimGeo, { pos: [0, topY - 0.03, 0] });
  // flanges: the raised ribs that hide the seams between mould sections
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    pb.box(0.075, bodyHeight * 0.95, 0.075, { pos: [sx * (length / 2 + 0.012), by - 0.02, sz * (width / 2 + 0.012)], rot: [0, Math.PI / 4, 0] });
  }
  for (const s of [-1, 1]) {
    pb.box(0.05, bodyHeight * 0.24, 0.07, { pos: [0, topY - bodyHeight * 0.15, s * (width / 2 + 0.02)] });
    pb.box(0.05, bodyHeight * 0.17, 0.07, { pos: [0, y0 + bodyHeight * 0.105, s * (width / 2 + 0.02)] });
    pb.box(0.07, bodyHeight * 0.24, 0.05, { pos: [s * (length / 2 + 0.02), topY - bodyHeight * 0.15, 0] });
    pb.box(0.07, bodyHeight * 0.17, 0.05, { pos: [s * (length / 2 + 0.02), y0 + bodyHeight * 0.105, 0] });
  }
  // upright loop handles standing on the rim of the two short sides
  const ear = new THREE.Shape();
  const ew = 0.33, eh = 0.62, er = 0.16;
  ear.moveTo(-ew, 0); ear.lineTo(-ew, eh - er); ear.quadraticCurveTo(-ew, eh, -ew + er, eh);
  ear.lineTo(ew - er, eh); ear.quadraticCurveTo(ew, eh, ew, eh - er); ear.lineTo(ew, 0); ear.closePath();
  const eye = new THREE.Path();
  const iw = 0.17, i0 = 0.12, i1 = 0.45;
  eye.moveTo(-iw, i0); eye.lineTo(-iw, i1 - 0.08); eye.quadraticCurveTo(-iw, i1, -iw + 0.08, i1);
  eye.lineTo(iw - 0.08, i1); eye.quadraticCurveTo(iw, i1, iw, i1 - 0.08); eye.lineTo(iw, i0); eye.closePath();
  ear.holes.push(eye);
  for (const s of [-1, 1]) {
    const g = new THREE.ExtrudeGeometry(ear, { depth: 0.17, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1, curveSegments: 6 });
    g.translate(0, 0, -0.085);
    g.rotateY(Math.PI / 2);
    pb.add(g, { pos: [s * (length / 2 - 0.03), topY + 0.05, 0], rot: [0, 0, -s * 0.07] });
  }
  add(pb.build(plain));

  // the dedication cast into the inside of one long wall
  if (inscription) {
    const tex = textTexture(inscription, { width: 96, height: 256, vertical: true, color: '#d6ecca', font: '700 70px "Noto Serif SC","Songti SC","SimSun","Yu Mincho",serif' });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.54), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.5, depthWrite: false }));
    plate.position.set(0, by + 0.05, -(width / 2 - wall) + 0.006);
    group.add(plate);
  }

  group.userData.top = topY + eh;   // height of the handle tops
  group.userData.rimY = topY;
  group.userData.bodyY = by;
  group.userData.size = [length, width];
  return group;
}
