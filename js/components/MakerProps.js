// MakerProps — the things on and around the maker's desk. Each is its own function:
//   createMakerKeyboard()     keyboard with softly lit keys
//   createMakerMouse()
//   createMakerSketchbook()   an open sketchbook: level map on one page, design notes on the other
//   createMakerStickyNotes()  any number of sticky notes, one draw call
//   createMakerBookStack()    a pile of books with titles on the spines
//   createMakerMug()          a mug (userData.steam = where to put a steam plume)
//   createMakerLamp()         a jointed desk lamp (userData.bulb = where to put a light)
//   createMakerGamepad()      a little controller for playtesting
//   createMakerSheet()        a printed sheet with a heading and ticked lines
//   createMakerPlant()        a pot plant
//   createMakerCat()          a cat asleep in a loaf, breathing
// Sizes are in units of 10 cm. Every object's origin is the middle of its underside.
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial, glowMaterial } from '../core/materials.js';
import { makeCanvas, canvasTexture } from '../core/textures.js';
import { makeRng } from '../core/rng.js';
import { createGlow } from '../core/atmosphere.js';

const HAND = '"Segoe Print","Bradley Hand","Comic Sans MS","Chalkboard SE",cursive';
const SANS = '"Segoe UI","Helvetica Neue",Arial,sans-serif';
const SERIF = 'Georgia,"Times New Roman","Songti SC","SimSun",serif';

// A flat rectangle lying on the desk (facing up) that shows part of a texture: u0..u1, v0..v1.
function decal(w, d, [u0, v0, u1, v1] = [0, 0, 1, 1]) {
  const g = new THREE.PlaneGeometry(w, d);
  g.attributes.uv.array.set([u0, v1, u1, v1, u0, v0, u1, v0]);
  g.rotateX(-Math.PI / 2);
  return g;
}

// --- keyboard and mouse ---------------------------------------------------------------------------------------------
function keyboardCanvas(accent) {
  const W = 384, H = 128, c = makeCanvas(W, H), g = c.getContext('2d');
  g.fillStyle = '#14161c'; g.fillRect(0, 0, W, H);
  const rows = [14, 14, 13, 12, 9], kh = 20;
  rows.forEach((n, r) => {
    let x = 8;
    const y = 8 + r * (kh + 3);
    for (let i = 0; i < n; i++) {
      let kw = (W - 16 - (n - 1) * 3) / n;
      if (r === 4) kw = i === 4 ? 130 : (W - 16 - 130 - 8 * 3) / 8;
      g.fillStyle = accent; g.globalAlpha = 0.55; g.fillRect(x - 1, y - 1, kw + 2, kh + 2); g.globalAlpha = 1;
      g.fillStyle = (r === 0 && i === 0) || (r === 2 && i === n - 1) ? '#c8405c' : '#2a2d38'; g.fillRect(x, y, kw, kh);
      g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(x, y, kw, 5);
      g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x + 4, y + 8, 4, 4);
      x += kw + 3;
    }
  });
  return c;
}
export function createMakerKeyboard({ width = 4.4, depth = 1.5, accent = '#ff7ab0' } = {}) {
  const group = new THREE.Group();
  group.name = 'MakerKeyboard';
  const pb = new PartBuilder();
  pb.box(width, 0.16, depth, { pos: [0, 0.1, 0], rot: [0.05, 0, 0], color: 0x1c1e26 });
  pb.box(width, 0.14, 0.2, { pos: [0, 0.1, -depth / 2 + 0.1], color: 0x15161c });
  group.add(pb.build(paintMaterial({ roughness: 0.5 })));
  const tex = canvasTexture(keyboardCanvas(accent), { wrap: false });
  const keys = new THREE.Mesh(decal(width - 0.16, depth - 0.14), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.6 }));
  keys.position.y = 0.2;
  keys.rotation.x = 0.05;
  group.add(keys);
  return group;
}
export function createMakerMouse({ color = 0x1c1e26, mat = 0x2b3350 } = {}) {
  const pb = new PartBuilder();
  pb.box(2.6, 0.04, 2.2, { pos: [0, 0.02, 0], color: mat });                                  // mouse mat
  pb.sphere(0.36, { pos: [0, 0.1, 0.05], scale: [0.85, 0.5, 1.4], color }, 10, 6);
  pb.box(0.03, 0.03, 0.3, { pos: [0, 0.28, -0.22], color: 0xff7ab0 });                         // wheel
  const mesh = pb.build(paintMaterial({ roughness: 0.5 }));
  mesh.name = 'MakerMouse';
  return mesh;
}

// --- sketchbook --------------------------------------------------------------------------------------------------------
function sketchCanvas() {
  const W = 768, H = 512, c = makeCanvas(W, H), g = c.getContext('2d'), rng = makeRng(17);
  g.fillStyle = '#f1ead8'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(120,100,70,${rng() * 0.05})`; g.fillRect(rng() * W, rng() * H, 2, 2); }
  const shade = g.createLinearGradient(W / 2 - 40, 0, W / 2 + 40, 0);
  shade.addColorStop(0, 'rgba(60,40,20,0)'); shade.addColorStop(0.5, 'rgba(60,40,20,0.3)'); shade.addColorStop(1, 'rgba(60,40,20,0)');
  g.fillStyle = shade; g.fillRect(W / 2 - 40, 0, 80, H);
  const ink = '#33303a';
  g.lineCap = 'round'; g.lineJoin = 'round'; g.textBaseline = 'middle';
  // LEFT PAGE: the level map, in pencil
  g.fillStyle = ink; g.font = `italic 700 24px ${HAND}`; g.textAlign = 'left'; g.fillText('Level 1: the river market', 26, 34);
  g.strokeStyle = '#5a84a8'; g.lineWidth = 3;                                                   // the canal: two wobbly banks
  for (const y0 of [92, 132]) { g.beginPath(); g.moveTo(18, y0); for (let x = 18; x <= 356; x += 26) g.lineTo(x, y0 + Math.sin(x * 0.05 + y0) * 4); g.stroke(); }
  g.strokeStyle = 'rgba(90,132,168,0.5)'; g.lineWidth = 1.5;
  for (let i = 0; i < 12; i++) { const x = 30 + i * 27; g.beginPath(); g.moveTo(x, 108 + (i % 2) * 8); g.lineTo(x + 12, 108 + (i % 2) * 8); g.stroke(); }
  g.strokeStyle = ink; g.lineWidth = 2.5;
  g.strokeRect(236, 82, 40, 62); for (let y = 90; y < 144; y += 9) { g.beginPath(); g.moveTo(236, y); g.lineTo(276, y); g.stroke(); }   // bridge
  const stall = (x, y, label) => { g.strokeRect(x, y, 58, 34); g.beginPath(); g.moveTo(x, y + 12); g.lineTo(x + 58, y + 12); g.stroke(); g.font = `italic 14px ${HAND}`; g.textAlign = 'center'; g.fillStyle = ink; g.fillText(label, x + 29, y + 24); };
  stall(40, 176, 'salt'); stall(126, 176, 'rice'); stall(48, 300, 'cloth');
  g.beginPath(); g.arc(316, 214, 22, 0, 7); g.stroke(); g.beginPath(); g.moveTo(316, 236); g.lineTo(316, 256); g.stroke();   // tree
  g.strokeRect(300, 330, 46, 60); g.font = `italic 14px ${HAND}`; g.fillText('gate', 323, 404);
  // the route through it: a dashed red line from START to the ferry
  g.strokeStyle = '#c0392b'; g.lineWidth = 3; g.setLineDash([9, 7]);
  g.beginPath(); g.moveTo(322, 328); g.lineTo(250, 270); g.lineTo(120, 262); g.lineTo(100, 222); g.moveTo(160, 252); g.lineTo(256, 152); g.lineTo(256, 70); g.stroke();
  g.setLineDash([]);
  g.fillStyle = '#c0392b'; g.font = `italic 700 16px ${HAND}`; g.textAlign = 'left';
  g.fillText('START', 262, 314); g.fillText('ferry?', 284, 62);
  g.beginPath(); g.moveTo(256, 56); g.lineTo(248, 72); g.lineTo(264, 72); g.closePath(); g.fill();
  g.fillStyle = ink; g.font = `italic 15px ${HAND}`;
  g.fillText('prices change', 150, 316); g.fillText('after the flood', 150, 336);
  g.fillText('tile = 16 px', 30, 440); g.fillText('12 x 9 tiles', 30, 462);
  g.strokeStyle = ink; g.lineWidth = 1.5; for (let i = 0; i < 4; i++) g.strokeRect(150 + i * 18, 432, 18, 18);
  // RIGHT PAGE: the design document
  const X = W / 2 + 34;
  g.fillStyle = ink; g.font = `700 25px ${SANS}`; g.fillText('DESIGN DOCUMENT', X, 36);
  g.fillStyle = '#c0392b'; g.fillRect(X, 54, 120, 4);
  const rows = [['Argument', 'markets ran on trust,', 'not just coins'], ['Player', 'a new apprentice'], ['Goal', 'fill one order before', 'the ferry leaves'], ['Evidence', 'reading notes wk 4-6', '+ two primary sources'], ['Left out', 'taxes, guilds, weather', '(say so in the notes!)']];
  let y = 90;
  for (const [head, ...lines] of rows) {
    g.fillStyle = '#2a5a8a'; g.font = `700 15px ${SANS}`; g.fillText(head.toUpperCase(), X, y);
    g.fillStyle = ink; g.font = `italic 16px ${HAND}`;
    lines.forEach((s, i) => g.fillText(s, X + 104, y + i * 21));
    y += lines.length * 21 + 22;
  }
  g.strokeStyle = '#c0392b'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(X + 190, y - 46, 118, 30, -0.03, 0, 7); g.stroke();
  g.fillStyle = ink; g.font = `italic 15px ${HAND}`; g.fillText('mechanic  <->  claim about the past', X, 470);
  return c;
}
/** An open spiral sketchbook with a pencil. width = both pages together. */
export function createMakerSketchbook({ width = 5.6, depth = 3.8 } = {}) {
  const group = new THREE.Group();
  group.name = 'MakerSketchbook';
  const pb = new PartBuilder();
  pb.box(width + 0.16, 0.08, depth + 0.16, { pos: [0, 0.04, 0], color: 0x2c3a5a });                          // cover
  pb.box(width / 2 - 0.03, 0.1, depth, { pos: [-width / 4 - 0.015, 0.11, 0], color: 0xe8e0cc });              // page blocks
  pb.box(width / 2 - 0.03, 0.1, depth, { pos: [width / 4 + 0.015, 0.11, 0], color: 0xe8e0cc });
  for (let i = 0; i < 16; i++) pb.cyl(0.1, 0.1, 0.03, 8, { pos: [0, 0.17, -depth / 2 + 0.22 + i * ((depth - 0.44) / 15)], rot: [Math.PI / 2, 0, 0], color: 0x9aa0ac });   // spiral
  pb.cyl(0.07, 0.07, 2.6, 6, { pos: [width / 2 + 0.5, 0.07, 0.3], rot: [Math.PI / 2, 0, 0.0], color: 0xe0b23a });   // pencil
  pb.cone(0.07, 0.24, 6, { pos: [width / 2 + 0.5, 0.07, -1.12], rot: [-Math.PI / 2, 0, 0], color: 0xd8b890 });
  pb.cyl(0.075, 0.075, 0.2, 6, { pos: [width / 2 + 0.5, 0.07, 1.6], rot: [Math.PI / 2, 0, 0], color: 0xd87a8a });
  group.add(pb.build(paintMaterial({ roughness: 0.8 })));
  const pages = new THREE.Mesh(decal(width - 0.06, depth), new THREE.MeshStandardMaterial({ map: canvasTexture(sketchCanvas(), { wrap: false }), roughness: 0.95 }));
  pages.position.y = 0.165;
  pages.receiveShadow = true;
  group.add(pages);
  return group;
}

// --- sticky notes -------------------------------------------------------------------------------------------------------
const NOTE_COLORS = ['#ffe270', '#ff9fc0', '#9fe6b4', '#9fd0ff'];
/**
 * notes: [{ text: 'two\nlines', color: 0-3, pos: [x, y, z], rot: [rx, ry, rz], size }]
 * A note lies flat by default; rotate it with `rot` to stick it on a wall or a screen edge.
 */
export function createMakerStickyNotes({ notes = [], size = 0.9 } = {}) {
  const n = Math.max(1, notes.length), cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols), cell = 128;
  const c = makeCanvas(cols * cell, rows * cell), g = c.getContext('2d');
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const pb = new PartBuilder();
  notes.forEach((note, i) => {
    const cx = i % cols, cy = Math.floor(i / cols), x = cx * cell, y = cy * cell;
    g.fillStyle = NOTE_COLORS[(note.color ?? i) % NOTE_COLORS.length]; g.fillRect(x, y, cell, cell);
    g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(x, y, cell, 16);
    const lines = String(note.text).split('\n');
    g.fillStyle = '#2a2430'; g.font = `italic 700 ${lines.some((l) => l.length > 9) ? 19 : 23}px ${HAND}`;
    lines.forEach((s, k) => g.fillText(s, x + cell / 2, y + cell / 2 + 6 + (k - (lines.length - 1) / 2) * 26, cell - 12));
    const s = note.size ?? size;
    const geo = decal(s, s, [cx / cols, 1 - (cy + 1) / rows, (cx + 1) / cols, 1 - cy / rows]);
    pb.add(geo, { pos: note.pos, rot: note.rot ?? [0, 0, 0] });
  });
  const mesh = pb.build(new THREE.MeshStandardMaterial({ map: canvasTexture(c, { wrap: false }), vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), { shadows: false });
  mesh.receiveShadow = true;
  mesh.name = 'MakerStickyNotes';
  return mesh;
}

// --- books --------------------------------------------------------------------------------------------------------------
const BOOKS = [
  { title: 'EAST ASIA · A SOURCE READER', color: 0x7a2d2d, w: 4.6, h: 0.75, d: 3.2 },
  { title: 'MAPS AND EMPIRES', color: 0x2d4a6a, w: 4.2, h: 0.6, d: 3.0 },
  { title: 'CITIES AND MARKETS, 900–1400', color: 0x3f6a4a, w: 4.4, h: 0.85, d: 3.1 },
  { title: 'GAMES AS HISTORY', color: 0xc89a2c, w: 3.9, h: 0.5, d: 2.8 },
  { title: '史料選讀', color: 0x4a3a6a, w: 3.6, h: 0.55, d: 2.6 },
];
/** A pile of books, spines towards +Z. books: [{ title, color, w (length), h (thickness), d (depth) }] */
export function createMakerBookStack({ books = BOOKS, seed = 5 } = {}) {
  const group = new THREE.Group();
  group.name = 'MakerBookStack';
  const rng = makeRng(seed), rowH = 64, W = 512;
  const c = makeCanvas(W, rowH * books.length), g = c.getContext('2d');
  const body = new PartBuilder(), spines = new PartBuilder();
  let y = 0;
  books.forEach((b, i) => {
    const css = '#' + new THREE.Color(b.color).getHexString();
    g.fillStyle = css; g.fillRect(0, i * rowH, W, rowH);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, i * rowH, W, 5); g.fillRect(0, (i + 1) * rowH - 5, W, 5);
    g.fillStyle = 'rgba(255,225,160,0.85)'; g.fillRect(26, i * rowH + 12, 5, rowH - 24); g.fillRect(W - 31, i * rowH + 12, 5, rowH - 24);
    g.fillStyle = '#f6e7c0'; g.font = `700 ${/[一-鿿]/.test(b.title) ? 34 : 27}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(b.title, W / 2, i * rowH + rowH / 2 + 1, W - 90);
    const turn = (rng() - 0.5) * 0.3, x = (rng() - 0.5) * 0.4, z = (rng() - 0.5) * 0.2;
    const at = (lz, ly) => [x + Math.sin(turn) * lz, y + ly, z + Math.cos(turn) * lz];
    body.box(b.w, 0.06, b.d, { pos: at(0, 0.03), rot: [0, turn, 0], color: b.color });                       // boards
    body.box(b.w, 0.06, b.d, { pos: at(0, b.h - 0.03), rot: [0, turn, 0], color: b.color });
    body.box(b.w, b.h, 0.08, { pos: at(b.d / 2 - 0.04, b.h / 2), rot: [0, turn, 0], color: b.color });       // spine
    body.box(b.w - 0.14, b.h - 0.12, b.d - 0.14, { pos: at(-0.02, b.h / 2), rot: [0, turn, 0], color: 0xe9e0c8 });   // pages
    const sp = new THREE.PlaneGeometry(b.w, b.h);
    sp.attributes.uv.array.set([0, 1 - i / books.length, 1, 1 - i / books.length, 0, 1 - (i + 1) / books.length, 1, 1 - (i + 1) / books.length]);
    spines.add(sp, { pos: [x + Math.sin(turn) * (b.d / 2 + 0.012), y + b.h / 2, z + Math.cos(turn) * (b.d / 2 + 0.012)], rot: [0, turn, 0] });
    y += b.h;
  });
  group.add(body.build(paintMaterial({ roughness: 0.75 })));
  const sm = spines.build(new THREE.MeshStandardMaterial({ map: canvasTexture(c, { wrap: false }), vertexColors: true, roughness: 0.7 }), { shadows: false });
  sm.receiveShadow = true;
  group.add(sm);
  group.userData.height = y;
  return group;
}

// --- mug, lamp ------------------------------------------------------------------------------------------------------------
export function createMakerMug({ radius = 0.42, height = 0.95, color = 0xe8e2d4, band = 0xff5aa0, drink = 0x4a2c1c } = {}) {
  const pb = new PartBuilder();
  pb.cyl(radius, radius * 0.92, height, 16, { pos: [0, height / 2, 0], color });
  pb.cyl(radius * 1.01, radius * 0.985, height * 0.22, 16, { pos: [0, height * 0.42, 0], color: band });
  pb.cyl(radius * 0.88, radius * 0.88, 0.02, 16, { pos: [0, height + 0.002, 0], color: drink });
  pb.add(new THREE.TorusGeometry(height * 0.27, 0.06, 6, 12, Math.PI), { pos: [radius * 0.95, height * 0.5, 0], rot: [0, 0, -Math.PI / 2], color });
  pb.cyl(radius * 1.5, radius * 1.5, 0.03, 16, { pos: [0, 0.015, 0], color: 0x8a5a3a });          // coaster
  const mesh = pb.build(paintMaterial({ roughness: 0.35 }));
  mesh.name = 'MakerMug';
  mesh.userData.steam = new THREE.Vector3(0, height + 0.05, 0);
  return mesh;
}

/**
 * A jointed desk lamp, leaning towards +X. userData.bulb = local position of the bulb;
 * userData.aim = unit vector the shade points along.
 */
export function createMakerLamp({ reach = 3.4, height = 4.6, color = 0xd8a030, light = 0xffd9a0 } = {}) {
  const group = new THREE.Group();
  group.name = 'MakerLamp';
  const pb = new PartBuilder();
  pb.cyl(0.95, 1.05, 0.2, 18, { pos: [0, 0.1, 0], color });
  const elbow = [-0.7, height * 0.62], head = [reach * 0.72, height];
  const arm = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1]; pb.cyl(0.07, 0.07, Math.hypot(dx, dy), 6, { pos: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0], rot: [0, 0, Math.atan2(dy, dx) - Math.PI / 2], color: 0x3a3a40 }); };
  arm([0, 0.2], elbow); arm(elbow, head);
  pb.sphere(0.16, { pos: [elbow[0], elbow[1], 0], color }, 8, 6);
  pb.sphere(0.16, { pos: [head[0], head[1], 0], color }, 8, 6);
  const tilt = 0.65;                                              // the shade looks down and outwards
  const dir = new THREE.Vector3(Math.sin(tilt), -Math.cos(tilt), 0).normalize();
  const sc = new THREE.Vector3(head[0], head[1], 0).addScaledVector(dir, 0.6);
  pb.add(new THREE.CylinderGeometry(0.3, 1.0, 1.2, 16, 1, true), { pos: sc.toArray(), rot: [0, 0, tilt], color });
  pb.add(new THREE.CylinderGeometry(0.28, 0.96, 1.16, 16, 1, true), { pos: sc.toArray(), rot: [0, 0, tilt], color: 0xfff0d0 });
  pb.cyl(0.3, 0.3, 0.06, 12, { pos: new THREE.Vector3(head[0], head[1], 0).addScaledVector(dir, 0.02).toArray(), rot: [0, 0, tilt], color });
  const body = pb.build(paintMaterial({ roughness: 0.4, metalness: 0.35, side: THREE.DoubleSide }));
  group.add(body);
  const bulbAt = new THREE.Vector3(head[0], head[1], 0).addScaledVector(dir, 0.85);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), glowMaterial(light, 2.4, { fog: false }));
  bulb.position.copy(bulbAt);
  group.add(bulb);
  const halo = createGlow(light, 4.2, 0.4);
  halo.position.copy(bulbAt).addScaledVector(dir, 0.3);
  group.add(halo);
  group.userData.bulb = bulbAt.clone().addScaledVector(dir, 0.6);
  group.userData.aim = dir;
  return group;
}

// --- playtesting kit ----------------------------------------------------------------------------------------------------------
export function createMakerGamepad({ color = 0x2f3550 } = {}) {
  const pb = new PartBuilder();
  pb.box(1.5, 0.26, 0.8, { pos: [0, 0.2, 0], color });
  for (const s of [-1, 1]) {
    pb.sphere(0.45, { pos: [s * 0.78, 0.2, 0.08], scale: [1, 0.42, 1.1], color }, 10, 6);
    pb.cyl(0.14, 0.17, 0.16, 8, { pos: [s * 0.42, 0.38, 0.14], color: 0x15161c });                // sticks
  }
  pb.box(0.34, 0.05, 0.1, { pos: [-0.8, 0.39, -0.05], color: 0x15161c }); pb.box(0.1, 0.05, 0.34, { pos: [-0.8, 0.39, -0.05], color: 0x15161c });   // d-pad
  [[0.92, -0.05, 0xff5a7a], [0.68, -0.05, 0x5ad0ff], [0.8, -0.17, 0xffd45a], [0.8, 0.07, 0x6be09a]].forEach(([x, z, c]) => pb.cyl(0.055, 0.055, 0.06, 8, { pos: [x, 0.4, z], color: c }));
  const mesh = pb.build(paintMaterial({ roughness: 0.5 }));
  mesh.name = 'MakerGamepad';
  return mesh;
}

/** A printed sheet lying on the desk. lines: [{ text, done }] */
export function createMakerSheet({ width = 2.4, depth = 3.2, title = 'PLAYTEST NOTES', lines = [] } = {}) {
  const W = 256, H = Math.round((256 * depth) / width), c = makeCanvas(W, H), g = c.getContext('2d');
  g.fillStyle = '#f6f2e6'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#2a2430'; g.font = `700 19px ${SANS}`; g.textBaseline = 'middle'; g.fillText(title, 18, 28);
  g.fillStyle = '#ff5aa0'; g.fillRect(18, 44, 70, 4);
  lines.forEach((l, i) => {
    const y = 76 + i * 34;
    g.strokeStyle = '#3a3440'; g.lineWidth = 2; g.strokeRect(18, y - 9, 16, 16);
    if (l.done) { g.strokeStyle = '#2e9d5c'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(20, y - 1); g.lineTo(26, y + 6); g.lineTo(38, y - 12); g.stroke(); }
    g.fillStyle = '#3a3440'; g.font = `italic 16px ${HAND}`; g.fillText(l.text, 44, y, W - 56);
  });
  const mesh = new THREE.Mesh(decal(width, depth), new THREE.MeshStandardMaterial({ map: canvasTexture(c, { wrap: false }), roughness: 0.95 }));
  mesh.position.y = 0.012;
  mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.name = 'MakerSheet';
  group.add(mesh);
  return group;
}

// --- living things ---------------------------------------------------------------------------------------------------------------
export function createMakerPlant({ height = 2.6, leaves = 11, pot = 0xb8644a, leaf = 0x3f7a4a, seed = 3 } = {}) {
  const rng = makeRng(seed), pb = new PartBuilder();
  pb.cyl(0.62, 0.46, 0.9, 12, { pos: [0, 0.45, 0], color: pot });
  pb.cyl(0.66, 0.66, 0.14, 12, { pos: [0, 0.88, 0], color: pot });
  pb.cyl(0.56, 0.56, 0.04, 12, { pos: [0, 0.94, 0], color: 0x2a1c14 });
  for (let i = 0; i < leaves; i++) {
    const a = (i / leaves) * Math.PI * 2 + rng() * 0.6, lean = 0.25 + rng() * 0.75, len = height * (0.55 + rng() * 0.45) * (1 - lean * 0.25);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, a, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -lean)));
    const e = new THREE.Euler().setFromQuaternion(q);
    const mid = new THREE.Vector3(0, len / 2, 0).applyQuaternion(q);
    const shade = new THREE.Color(leaf).multiplyScalar(0.75 + rng() * 0.6);
    pb.sphere(1, { pos: [mid.x, 0.95 + mid.y, mid.z], rot: [e.x, e.y, e.z], scale: [0.26, len / 2, 0.05], color: shade.getHex() }, 6, 6);
  }
  const mesh = pb.build(paintMaterial({ roughness: 0.7 }));
  mesh.name = 'MakerPlant';
  return mesh;
}

/** A cat asleep, facing +X, tail wrapped round. It breathes, and an ear twitches now and then. */
export function createMakerCat({ color = 0xd9903a, dark = 0x9a5a22, scale = 1 } = {}) {
  const group = new THREE.Group();
  group.name = 'MakerCat';
  const pb = new PartBuilder();
  pb.sphere(1, { pos: [0, 0.52, 0], scale: [1.35, 0.55, 0.85], color }, 18, 12);                     // body loaf
  pb.sphere(0.44, { pos: [1.2, 0.5, 0.22], scale: [1, 0.85, 1], color }, 12, 8);                     // head, tucked down
  pb.sphere(0.2, { pos: [1.56, 0.4, 0.26], scale: [1, 0.7, 1], color: 0xf2dcc0 }, 8, 6);             // muzzle
  pb.sphere(0.04, { pos: [1.74, 0.42, 0.27], color: 0x6a3030 }, 5, 4);
  for (const s of [-1, 1]) pb.box(0.03, 0.025, 0.16, { pos: [1.59, 0.6, 0.23 + s * 0.2], rot: [0, 0.35 * s, 0], color: 0x3a2414 });   // closed eyes
  for (let i = 0; i < 4; i++) {                                                                       // tabby stripes: bands just proud of the body
    const sx = -0.7 + i * 0.36, k = Math.sqrt(1 - (sx / 1.35) ** 2) * 1.02;
    pb.sphere(1, { pos: [sx, 0.52, 0], scale: [0.075, 0.55 * k, 0.85 * k], color: dark }, 12, 10);
  }
  // tail: one smooth tube from the rump, round the near side, to the front paws
  const curve = [];
  for (let i = 0; i <= 8; i++) { const a = Math.PI * 1.02 - i * 0.3; curve.push(new THREE.Vector3(Math.cos(a) * 1.36 - 0.02, 0.15 + (i === 0 ? 0.12 : 0), Math.sin(a) * 0.98 + 0.04)); }
  pb.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curve), 22, 0.14, 7, false), { color });
  pb.sphere(0.15, { pos: curve[8].toArray(), color: dark }, 7, 5);
  for (const s of [-1, 1]) pb.sphere(0.16, { pos: [1.5, 0.13, 0.22 + s * 0.2], scale: [1.5, 0.8, 1], color: 0xf2dcc0 }, 7, 5);   // front paws, just showing
  const body = pb.build(paintMaterial({ roughness: 0.95 }));
  group.add(body);
  const ears = new PartBuilder();
  for (const s of [-1, 1]) ears.cone(0.15, 0.3, 4, { pos: [1.12, 0.92, 0.22 + s * 0.24], rot: [0, 0.4, -0.25], color: dark });
  const earMesh = ears.build(paintMaterial({ roughness: 0.95 }), { shadows: false });
  group.add(earMesh);
  group.userData.update = (t) => {
    const b = Math.sin(t * 1.25);
    body.scale.set(1 + b * 0.008, 1 + b * 0.03, 1 + b * 0.015);
    const tw = Math.max(0, Math.sin(t * 0.37 + 1)) ** 40;
    earMesh.position.y = b * 0.014 + tw * 0.03 * Math.sin(t * 40);
  };
  group.scale.setScalar(scale);
  return group;
}
