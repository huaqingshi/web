// WarTableRoom — the dark study around the war table, and the furniture in it:
//   createWarTable()       the heavy table with a raised frame for the map
//   createWarRoom()        floor, panelled walls and a wall of books
//   createWarLamp()        the brass pendant lamp over the table
//   createWarCandle()      a candle on a brass stick (userData.flame = where to put a light)
//   createWarDice() / createWarCards() / createWarBooks() / createWarAbacus()   things on the table's edge
// Sizes are in units of 10 cm (the table is about 3 m long).
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial, woodMaterial, glowMaterial } from '../core/materials.js';
import { makeCanvas, canvasTexture, cached, textTexture } from '../core/textures.js';
import { makeRng } from '../core/rng.js';
import { createGlow } from '../core/atmosphere.js';

const SERIF = '"Yu Mincho","Songti SC","SimSun","PMingLiU",Georgia,serif';

// --- the table -------------------------------------------------------------------------------------------
// The map lies in a shallow tray in the middle; `margin` is the working edge around it.
// userData.top = height of the table surface.
export function createWarTable({ mapWidth = 24, mapDepth = 18, margin = [3.6, 3.2], height = 8, thickness = 0.9, color = 0x5a3a26 } = {}) {
  const W = mapWidth + margin[0] * 2, D = mapDepth + margin[1] * 2, top = height;
  const pb = new PartBuilder();
  pb.box(W, thickness, D, { pos: [0, top - thickness / 2, 0], color: 0xffffff, tile: 6 });
  pb.box(W + 0.5, 0.3, D + 0.5, { pos: [0, top - thickness - 0.15, 0], color: 0xb0b0b0, tile: 6 });        // apron moulding
  const f = 0.42, fh = 0.34;                                                                                 // frame round the map
  for (const [x, z, w, d] of [[0, -(mapDepth + f) / 2, mapWidth + f * 2, f], [0, (mapDepth + f) / 2, mapWidth + f * 2, f], [-(mapWidth + f) / 2, 0, f, mapDepth], [(mapWidth + f) / 2, 0, f, mapDepth]]) {
    pb.box(w, fh, d, { pos: [x, top + fh / 2, z], color: 0x8a8a8a, tile: 6 });
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {                                                       // legs with a carved foot
    const x = sx * (W / 2 - 1.6), z = sz * (D / 2 - 1.6);
    pb.box(1.5, top - thickness - 0.3, 1.5, { pos: [x, (top - thickness - 0.3) / 2, z], color: 0x9a9a9a, tile: 6 });
    pb.box(1.9, 0.5, 1.9, { pos: [x, 0.25, z], color: 0x808080, tile: 6 });
    pb.box(1.8, 0.4, 1.8, { pos: [x, top - thickness - 0.5, z], color: 0x808080, tile: 6 });
  }
  pb.box(W - 3.2, 0.6, 0.7, { pos: [0, 2.2, D / 2 - 1.6], color: 0x8a8a8a, tile: 6 });                       // stretchers
  pb.box(W - 3.2, 0.6, 0.7, { pos: [0, 2.2, -(D / 2 - 1.6)], color: 0x8a8a8a, tile: 6 });
  const mesh = pb.build(woodMaterial(color, { roughness: 0.55 }));
  mesh.name = 'WarTable';
  // brass corner plates on the map frame
  const brass = new PartBuilder();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) brass.box(0.62, 0.04, 0.62, { pos: [sx * (mapWidth / 2 + 0.2), top + fh + 0.015, sz * (mapDepth / 2 + 0.2)], color: 0x8a6a30 });
  const plates = brass.build(paintMaterial({ roughness: 0.35, metalness: 0.7 }), { shadows: false });
  const group = new THREE.Group();
  group.name = 'WarTable';
  group.add(mesh, plates);
  group.userData.top = top;
  group.userData.size = { width: W, depth: D, frame: fh };
  return group;
}

// --- the room ---------------------------------------------------------------------------------------------
function panelTexture() {
  return cached('war-panel', () => {
    const c = makeCanvas(256), g = c.getContext('2d');
    g.fillStyle = '#2a1c16'; g.fillRect(0, 0, 256, 256);
    const rng = makeRng(4);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rng() > 0.5 ? '70,48,34' : '14,9,7'},${0.05 + rng() * 0.08})`; g.fillRect(rng() * 256, rng() * 256, 1 + rng() * 2, 20 + rng() * 60); }
    g.strokeStyle = 'rgba(8,5,4,0.8)'; g.lineWidth = 5; g.strokeRect(14, 14, 228, 228);
    g.strokeStyle = 'rgba(90,62,42,0.5)'; g.lineWidth = 2; g.strokeRect(22, 22, 212, 212);
    return canvasTexture(c);
  });
}
function floorTexture() {
  return cached('war-floor', () => {
    const c = makeCanvas(256), g = c.getContext('2d'), rng = makeRng(8);
    for (let i = 0; i < 6; i++) {
      const v = 30 + rng() * 16;
      g.fillStyle = `rgb(${v + 14},${v},${v - 10})`; g.fillRect(0, i * 43, 256, 43);
      for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(0,0,0,${rng() * 0.12})`; g.fillRect(rng() * 256, i * 43 + rng() * 43, 30 + rng() * 80, 1); }
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, i * 43, 256, 2);
      g.fillRect(rng() * 256, i * 43, 2, 43);
    }
    return canvasTexture(c);
  });
}

// A wall of books: shelves filled with spines of varied height and colour. One mesh.
function bookWall(pb, { x0, x1, y0, y1, z, shelves = 5, seed = 2, fill = 0.9 }) {
  const rng = makeRng(seed), h = (y1 - y0) / shelves;
  pb.box(x1 - x0 + 0.8, y1 - y0 + 0.8, 0.3, { pos: [(x0 + x1) / 2, (y0 + y1) / 2, z - 1.2], color: 0x1a110d });         // back board
  for (let s = 0; s <= shelves; s++) pb.box(x1 - x0 + 0.8, 0.3, 2.6, { pos: [(x0 + x1) / 2, y0 + s * h, z], color: 0x3a261a });
  for (const x of [x0 - 0.25, x1 + 0.25, (x0 + x1) / 2]) pb.box(0.4, y1 - y0 + 0.6, 2.6, { pos: [x, (y0 + y1) / 2, z], color: 0x34221a });
  const palette = [0x5a1f1a, 0x1f3a4a, 0x3a4a2a, 0x6a5a2a, 0x2a2440, 0x4a2a1a, 0x263a3a, 0x70583a, 0x3a1a2a];
  for (let s = 0; s < shelves; s++) {
    let x = x0 + 0.2;
    while (x < x1 - 0.6) {
      if (rng() > fill) { x += rng.range(0.6, 2); continue; }
      const w = rng.range(0.28, 0.75), bh = h * rng.range(0.55, 0.86), lean = rng() > 0.93 ? rng.range(-0.18, 0.18) : 0;
      if (Math.abs(x + w / 2 - (x0 + x1) / 2) > 0.5) pb.box(w, bh, 1.7, { pos: [x + w / 2, y0 + s * h + 0.15 + bh / 2, z + 0.15], rot: [0, 0, lean], color: new THREE.Color(rng.pick(palette)).multiplyScalar(rng.range(0.7, 1.5)) });
      x += w + 0.03;
    }
  }
}

/**
 * @param {object} o
 * @param {number} o.size    floor size
 * @param {number} o.height  wall height
 * @param {number} o.back    z of the back wall (negative = behind the table)
 * @param {number} o.side    x of the side wall
 * @param {boolean} o.rich   false = fewer books (lighter on slow machines)
 */
export function createWarRoom({ size = 110, height = 34, back = -24, side = -30, rich = true } = {}) {
  const group = new THREE.Group();
  group.name = 'WarRoom';
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.5, metalness: 0.05, color: 0xb0a090 }));
  floor.material.map.repeat.set(size / 14, size / 14);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({ map: panelTexture(), roughness: 0.8, color: 0xc8b8a8 });
  wallMat.map.repeat.set(1, 1);
  const wall = (w, pos, rotY) => {
    const g = new THREE.PlaneGeometry(w, height);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (w / 9), uv.getY(i) * (height / 9));
    const m = new THREE.Mesh(g, wallMat);
    m.position.set(pos[0], height / 2, pos[1]); m.rotation.y = rotY; m.receiveShadow = true;
    group.add(m);
  };
  wall(size, [0, back], 0);
  wall(size, [side, 0], Math.PI / 2);

  const pb = new PartBuilder();
  bookWall(pb, { x0: -19, x1: 19, y0: 2, y1: 26, z: back + 1.6, shelves: rich ? 6 : 4, seed: 2, fill: rich ? 0.92 : 0.7 });
  // a side cabinet with a globe-like sphere and rolled maps, against the side wall
  pb.box(3.2, 9, 14, { pos: [side + 1.8, 4.5, -6], color: 0x33211a });
  pb.box(3.5, 0.4, 14.4, { pos: [side + 1.85, 9.1, -6], color: 0x40291e });
  for (let i = 0; i < (rich ? 7 : 4); i++) pb.cyl(0.32, 0.32, 5.5 + (i % 3), 8, { pos: [side + 2 + (i % 2) * 0.5, 9.7 + (i % 3) * 0.3, -11 + i * 1.2], rot: [Math.PI / 2 - 0.05 * i, 0.3 * (i % 2 ? 1 : -1), 0], color: i % 2 ? 0xd8c8a0 : 0xc4b088 });
  pb.sphere(1.5, { pos: [side + 2.1, 11.3, -1.6], color: 0x2c5a6a }, 16, 12);
  pb.cyl(0.9, 1.1, 0.4, 12, { pos: [side + 2.1, 9.5, -1.6], color: 0x8a6a2a });
  // a rug under the table
  pb.box(46, 0.08, 34, { pos: [0, 0.04, 0], color: 0x4a1c1c });
  pb.box(42, 0.09, 30, { pos: [0, 0.045, 0], color: 0x2c2238 });
  pb.box(38, 0.1, 26, { pos: [0, 0.05, 0], color: 0x5a2420 });
  const furniture = pb.build(paintMaterial({ roughness: 0.75 }));
  furniture.castShadow = false;
  group.add(furniture);
  return group;
}

// --- pendant lamp -----------------------------------------------------------------------------------------
// Hangs from `height` down to the shade; userData.bulb = local position of the light source.
export function createWarLamp({ height = 16, drop = 10, radius = 3.2, color = 0xffd29a } = {}) {
  const group = new THREE.Group();
  group.name = 'WarLamp';
  const pb = new PartBuilder();
  pb.cyl(0.05, 0.05, drop, 5, { pos: [0, height - drop / 2, 0], color: 0x1c1410 });
  pb.cyl(0.5, 0.5, 0.5, 10, { pos: [0, height - drop - 0.2, 0], color: 0x8a6a2a });
  const shade = new THREE.CylinderGeometry(0.7, radius, 1.9, 24, 1, true);
  pb.add(shade, { pos: [0, height - drop - 1.3, 0], color: 0x9a7630 });
  const metal = pb.build(paintMaterial({ roughness: 0.4, metalness: 0.75, side: THREE.DoubleSide }), { shadows: false });
  group.add(metal);
  const under = new THREE.Mesh(new THREE.CylinderGeometry(0.66, radius - 0.06, 1.86, 24, 1, true), glowMaterial(color, 0.9, { side: THREE.BackSide }));
  under.position.y = height - drop - 1.3;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 8), glowMaterial(color, 2.2));
  bulb.position.y = height - drop - 1.5;
  const halo = createGlow(color, 9, 0.28);
  halo.position.y = height - drop - 1.7;
  group.add(under, bulb, halo);
  group.userData.bulb = new THREE.Vector3(0, height - drop - 1.5, 0);
  return group;
}

// --- candle ---------------------------------------------------------------------------------------------------
export function createWarCandle({ height = 1.6, color = 0xe8dcc0, flame = 0xffb050, stick = true } = {}) {
  const group = new THREE.Group();
  group.name = 'WarCandle';
  const pb = new PartBuilder();
  let y = 0;
  if (stick) {
    pb.cyl(0.55, 0.65, 0.12, 14, { pos: [0, 0.06, 0], color: 0xb08a3a });
    pb.cyl(0.12, 0.2, 0.5, 8, { pos: [0, 0.37, 0], color: 0xb08a3a });
    pb.cyl(0.36, 0.14, 0.12, 12, { pos: [0, 0.68, 0], color: 0xc9a24a });
    y = 0.74;
  }
  pb.cyl(0.17, 0.19, height, 10, { pos: [0, y + height / 2, 0], color });
  pb.cyl(0.012, 0.012, 0.14, 4, { pos: [0, y + height + 0.07, 0], color: 0x1a1410 });
  group.add(pb.build(paintMaterial({ roughness: 0.5, metalness: 0.2 })));
  const f = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), glowMaterial(flame, 2.4));
  f.scale.set(0.8, 2, 0.8);
  f.position.y = y + height + 0.26;
  const halo = createGlow(flame, 2.6, 0.55);
  halo.position.y = y + height + 0.3;
  group.add(f, halo);
  group.userData.flame = new THREE.Vector3(0, y + height + 0.4, 0);
  group.userData.update = (t) => { // the flame leans and stretches
    const k = Math.sin(t * 9 + group.id) * 0.5 + Math.sin(t * 23.1 + group.id * 3) * 0.3;
    f.scale.set(0.8 + k * 0.06, 2 + k * 0.25, 0.8 + k * 0.06);
    f.position.x = k * 0.012;
    halo.material.opacity = 0.5 + k * 0.08;
  };
  return group;
}

// --- dice --------------------------------------------------------------------------------------------------------
function diceTexture(bg, pip) {
  return cached(`war-dice:${bg}:${pip}`, () => {
    const c = makeCanvas(384, 64), g = c.getContext('2d');   // six faces side by side
    const dots = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
    for (let f = 0; f < 6; f++) {
      g.fillStyle = bg; g.fillRect(f * 64, 0, 64, 64);
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 3; g.strokeRect(f * 64 + 2, 2, 60, 60);
      g.fillStyle = f === 0 ? '#c0392b' : pip;
      for (const [dx, dy] of dots[f + 1]) { g.beginPath(); g.arc(f * 64 + 32 + dx * 17, 32 + dy * 17, f === 0 ? 9 : 6, 0, Math.PI * 2); g.fill(); }
    }
    return canvasTexture(c, { wrap: false });
  });
}
export function createWarDice({ size = 0.55, color = '#ece4d0', pip = '#1a1410', turn = 0, tip = 0 } = {}) {
  const geo = new THREE.BoxGeometry(size, size, size);
  const uv = geo.attributes.uv, order = [2, 3, 0, 5, 1, 4];   // which number sits on each box face (opposites add to 7)
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setX(k, (order[f] + uv.getX(k)) / 6); }
  const die = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: diceTexture(color, pip), roughness: 0.35 }));
  die.castShadow = true;
  die.position.y = size / 2;
  die.rotation.set(tip * Math.PI / 2, turn, 0);
  die.name = 'WarDice';
  return die;
}

// --- cards --------------------------------------------------------------------------------------------------------
// A deck plus a few cards dealt face up. Faces are generic "event", "resource" and "leader" cards.
function cardTexture(kind) {
  return cached(`war-card:${kind}`, () => {
    const c = makeCanvas(128, 192), g = c.getContext('2d');
    if (kind === 'back') {
      g.fillStyle = '#5a1a1a'; g.fillRect(0, 0, 128, 192);
      g.strokeStyle = '#e3b450'; g.lineWidth = 4; g.strokeRect(8, 8, 112, 176);
      g.lineWidth = 1.5;
      for (let i = -6; i < 12; i++) { g.beginPath(); g.moveTo(i * 20, 14); g.lineTo(i * 20 + 100, 178); g.stroke(); g.beginPath(); g.moveTo(i * 20 + 100, 14); g.lineTo(i * 20, 178); g.stroke(); }
      g.fillStyle = '#5a1a1a'; g.fillRect(34, 66, 60, 60); g.strokeRect(34, 66, 60, 60);
      g.fillStyle = '#e3b450'; g.font = `700 44px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('史', 64, 98);
    } else {
      const [glyph, title, tone] = { grain: ['糧', 'GRAIN  +2', '#3a7a3a'], plague: ['疫', 'PLAGUE', '#5a3a6a'], leader: ['將', 'LEADER', '#a8321e'], trade: ['市', 'TRADE  +1', '#b8862a'], flood: ['洪', 'FLOOD', '#2a5a8a'] }[kind];
      g.fillStyle = '#efe6d2'; g.fillRect(0, 0, 128, 192);
      g.strokeStyle = tone; g.lineWidth = 5; g.strokeRect(7, 7, 114, 178);
      g.fillStyle = tone; g.fillRect(7, 7, 114, 30);
      g.fillStyle = '#efe6d2'; g.font = '700 15px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(title, 64, 23);
      g.fillStyle = tone; g.font = `700 78px ${SERIF}`; g.fillText(glyph, 64, 98);
      g.fillStyle = 'rgba(40,30,20,0.45)';
      for (let i = 0; i < 3; i++) g.fillRect(22, 148 + i * 10, 84 - i * 18, 3);
    }
    return canvasTexture(c, { wrap: false });
  });
}
export function createWarCards({ deck = 26, spread = ['grain', 'plague', 'leader', 'trade'], width = 0.9, height = 1.35 } = {}) {
  const group = new THREE.Group();
  group.name = 'WarCards';
  const side = new THREE.MeshStandardMaterial({ color: 0xe8dfca, roughness: 0.7 });
  const face = (kind) => new THREE.MeshStandardMaterial({ map: cardTexture(kind), roughness: 0.55 });
  const mats = (top) => [side, side, face(top), side, side, side];
  const stack = new THREE.Mesh(new THREE.BoxGeometry(width, deck * 0.012, height), mats('back'));
  stack.position.y = deck * 0.006;
  stack.rotation.y = 0.12;
  stack.castShadow = true;
  group.add(stack);
  spread.forEach((kind, i) => {
    const card = new THREE.Mesh(new THREE.BoxGeometry(width, 0.012, height), mats(kind));
    card.position.set(1.25 + i * 0.82, 0.008 + i * 0.013, 0.1 + Math.sin(i * 1.7) * 0.12);
    card.rotation.y = -0.18 + i * 0.13;
    card.receiveShadow = true;
    group.add(card);
  });
  return group;
}

// --- rulebooks -----------------------------------------------------------------------------------------------------
// titles: [{ text, color }] — bottom book first. Returns a stack with the titles on the covers' spines.
export function createWarBooks({ titles = [{ text: 'RULES OF PLAY', color: '#5a1f1a' }, { text: 'CAMPAIGN LEDGER', color: '#1f3a4a' }, { text: '兵法', color: '#3a4a2a' }], width = 3.2, depth = 2.3 } = {}) {
  const group = new THREE.Group();
  group.name = 'WarBooks';
  let y = 0;
  titles.forEach((t, i) => {
    const h = 0.42 + (i % 2) * 0.14, w = width - i * 0.25, d = depth - i * 0.18;
    const cover = new THREE.MeshStandardMaterial({ color: t.color, roughness: 0.7 });
    const pages = new THREE.MeshStandardMaterial({ color: 0xe6dcc2, roughness: 0.9 });
    const spine = new THREE.MeshStandardMaterial({ map: textTexture(t.text, { width: 256, height: 48, font: `700 26px ${SERIF}`, color: '#e8c46a', background: t.color, padding: 10 }), roughness: 0.7 });
    const top = new THREE.MeshStandardMaterial({ map: textTexture(t.text, { width: 256, height: 180, font: `700 30px ${SERIF}`, color: '#e8c46a', background: t.color, border: '#e8c46a', padding: 26 }), roughness: 0.7 });
    const book = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [pages, cover, top, cover, spine, pages]);
    book.position.set((i % 2 ? 0.12 : -0.08), y + h / 2, 0);
    book.rotation.y = (i - 1) * 0.11;
    book.castShadow = book.receiveShadow = true;
    group.add(book);
    y += h;
  });
  group.userData.top = y;
  return group;
}

// --- abacus ---------------------------------------------------------------------------------------------------------
// A suanpan: two beads above the bar and five below on every rod. `value` sets a few beads so it looks used.
export function createWarAbacus({ rods = 11, width = 4.6, depth = 2.1, color = 0x3a2418, bead = 0x7a2a1c } = {}) {
  const pb = new PartBuilder();
  const h = 0.36, t = 0.16;
  for (const [x, z, w, d] of [[0, -depth / 2, width, t], [0, depth / 2, width, t], [-width / 2, 0, t, depth], [width / 2, 0, t, depth], [0, -depth * 0.2, width, t * 0.8]]) pb.box(w, h, d, { pos: [x, h / 2, z], color });
  const rng = makeRng(rods);
  for (let i = 0; i < rods; i++) {
    const x = -width / 2 + t + ((i + 0.5) * (width - 2 * t)) / rods;
    pb.cyl(0.02, 0.02, depth - t, 5, { pos: [x, h * 0.55, 0], rot: [Math.PI / 2, 0, 0], color: 0xc8b070 });
    const up = rng.int(0, 2), low = rng.int(0, 5);                                                 // beads pushed to the bar
    for (let k = 0; k < 2; k++) pb.sphere(0.15, { pos: [x, h * 0.55, -depth / 2 + t + 0.12 + k * 0.2 + (k >= 2 - up ? 0.12 : 0)], scale: [1, 1, 0.62], color: bead }, 8, 6);
    for (let k = 0; k < 5; k++) pb.sphere(0.15, { pos: [x, h * 0.55, depth / 2 - t - 0.12 - k * 0.2 - (k >= 5 - low ? 0.18 : 0)], scale: [1, 1, 0.62], color: bead }, 8, 6);
  }
  const mesh = pb.build(paintMaterial({ roughness: 0.4 }));
  mesh.name = 'WarAbacus';
  return mesh;
}
