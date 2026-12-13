// BundBuildings — treaty-port waterfront architecture, c. 1930: stone neoclassical banks and
// art-deco towers with lit window grids. One function builds every building from options, so
// a new façade is just a new row of numbers in the scene file.
//
//   createBundBuilding({ width, depth, height, floors, bays, stone, lit, seed,
//     cornice, pilasters, bands, portico, attic, dome, tower, turrets })
//
// The building stands on y = 0, centred on x/z, and its front faces +Z.
// Each building is 2 draw calls: the stone body and one merged sheet of windows.
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { createGlow } from '../core/atmosphere.js';
import { makeRng } from '../core/rng.js';
import { windowGridTexture } from './ClockTower.js';

const TEX_COLS = 8, TEX_ROWS = 8; // size of the shared window texture, in windows

// Wall texture (unlit windows) + matching glow texture (only the lit windows).
function windowMaterial(stone, lit, seed) {
  const wall = '#' + new THREE.Color(stone).getHexString();
  const map = windowGridTexture({ cols: TEX_COLS, rows: TEX_ROWS, lit: 0, seed, wall });
  const glow = windowGridTexture({ cols: TEX_COLS, rows: TEX_ROWS, lit, seed, wall: '#000000', cold: '#000000' });
  return new THREE.MeshStandardMaterial({ map, emissiveMap: glow, emissive: 0xffffff, emissiveIntensity: 1.3, roughness: 0.92 });
}

// Collects flat window panels (quads) and bakes them into one geometry.
class WindowSheet {
  constructor(seed) { this.pos = []; this.uv = []; this.nrm = []; this.idx = []; this.rng = makeRng(seed); }
  // a w × h panel centred on (x, y, z), facing the direction `ry` (0 = +Z), showing cols × rows windows
  face(x, y, z, w, h, ry, cols, rows) {
    const rx = Math.cos(ry), rz = -Math.sin(ry), nx = Math.sin(ry), nz = Math.cos(ry);
    const u0 = Math.floor(this.rng() * TEX_COLS) / TEX_COLS, v0 = Math.floor(this.rng() * TEX_ROWS) / TEX_ROWS;
    const u1 = u0 + cols / TEX_COLS, v1 = v0 + rows / TEX_ROWS, b = this.pos.length / 3;
    for (const [sx, sy, u, v] of [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, 1, u0, v1]]) {
      this.pos.push(x + rx * sx * w / 2, y + sy * h / 2, z + rz * sx * w / 2);
      this.uv.push(u, v); this.nrm.push(nx, 0, nz);
    }
    this.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    return g;
  }
}

export function createBundBuilding({
  width = 24, depth = 18, height = 24, floors = 6, bays = 8,
  stone = 0x8c867c, lit = 0.5, seed = 1,
  cornice = true,     // projecting cornice at the roof line
  pilasters = 0,      // flat columns on the front, one every N bays (0 = none)
  bands = null,       // colour of horizontal bands at every floor (e.g. white stone on red brick)
  portico = null,     // { columns: 6, width: 0.4, height: 0.6 }  — fractions of the façade
  attic = null,       // { width: 0.5, height: 5, floors: 1 }     — a set-back top storey
  dome = null,        // { radius: 7, drum: 3, color }            — sits on the attic / roof
  tower = null,       // { x, z, width, height, floors, steps, roof: 'pyramid' | 'cupola' | 'flat', roofHeight, roofColor, glow }
  turrets = null,     // { count: 2, width: 4, height: 5, roofColor } — little roof pavilions at the front corners
} = {}) {
  const group = new THREE.Group();
  group.name = 'BundBuilding';
  const pb = new PartBuilder(), win = new WindowSheet(seed * 7 + 3);
  const base = new THREE.Color(stone);
  const dark = base.clone().multiplyScalar(0.7), light = base.clone().multiplyScalar(1.18), roofTone = base.clone().multiplyScalar(0.45);
  const PLINTH = 1;

  // a windowed box; its bottom sits at y
  const block = (x, y, z, w, h, d, cols, rows, color = stone) => {
    pb.box(w, h, d, { pos: [x, y + h / 2, z], color });
    const sideCols = Math.max(1, Math.round((cols * d) / w)), cy = y + h * 0.49, fh = h * 0.94, e = 0.05;
    win.face(x, cy, z + d / 2 + e, w * 0.95, fh, 0, cols, rows);
    win.face(x, cy, z - d / 2 - e, w * 0.95, fh, Math.PI, cols, rows);
    win.face(x + w / 2 + e, cy, z, d * 0.95, fh, Math.PI / 2, sideCols, rows);
    win.face(x - w / 2 - e, cy, z, d * 0.95, fh, -Math.PI / 2, sideCols, rows);
    pb.box(w + 0.1, 0.12, d + 0.1, { pos: [x, y + h + 0.06, z], color: roofTone }); // flat roof
  };
  const cupola = (x, y, z, r, color = 0x4a6b62) => {
    pb.cyl(r, r * 1.05, r * 1.1, 10, { pos: [x, y + r * 0.55, z], color: light });
    pb.add(new THREE.SphereGeometry(r * 1.02, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), { pos: [x, y + r * 1.1, z], color });
    pb.cyl(0.05, 0.08, r * 1.4, 5, { pos: [x, y + r * 2.7, z], color: 0x2a2a2a });
  };

  // --- main block ----------------------------------------------------------
  pb.box(width + 0.9, PLINTH, depth + 0.9, { pos: [0, PLINTH / 2, 0], color: dark });
  block(0, PLINTH, 0, width, height, depth, bays, floors);
  const floorH = height / floors, top = PLINTH + height;
  pb.box(width + 0.5, 0.35, depth + 0.5, { pos: [0, PLINTH + floorH, 0], color: light }); // string course above the ground floor
  if (cornice) {
    pb.box(width + 1.3, 0.55, depth + 1.3, { pos: [0, top - 0.1, 0], color: light });
    pb.box(width + 0.5, 0.9, depth + 0.5, { pos: [0, top + 0.55, 0], color: stone }); // parapet
  }
  if (bands !== null) for (let f = 2; f < floors; f++) pb.box(width + 0.24, 0.32, depth + 0.24, { pos: [0, PLINTH + f * floorH, 0], color: bands });
  if (pilasters > 0) {
    for (let b = 0; b <= bays; b += pilasters) {
      const x = -width * 0.475 + (b / bays) * width * 0.95;
      pb.box(0.55, height - floorH, 0.4, { pos: [x, PLINTH + floorH + (height - floorH) / 2, depth / 2 + 0.2], color: light });
    }
  }
  if (portico) {
    const { columns = 6, width: pw = 0.4, height: ph = 0.6 } = portico;
    const w = width * pw, y0 = PLINTH + floorH, h = height * ph, r = Math.max(0.35, h * 0.045), z = depth / 2 + r + 0.6;
    pb.box(w + 2, floorH, r * 2 + 1.6, { pos: [0, PLINTH + floorH / 2, z - 0.2], color: dark });           // podium
    for (let i = 0; i < columns; i++) pb.cyl(r * 0.86, r, h, 10, { pos: [-w / 2 + (i / (columns - 1)) * w, y0 + h / 2, z], color: light });
    pb.box(w + 1.6, h * 0.12, r * 2 + 1.2, { pos: [0, y0 + h + h * 0.06, z - 0.2], color: light });         // entablature
  }

  let roofY = top + (cornice ? 1 : 0.1);
  if (attic) {
    const { width: aw = 0.5, height: ah = 5, floors: af = 1 } = attic;
    block(0, roofY, 0, width * aw, ah, depth * 0.72, Math.max(2, Math.round(bays * aw)), af);
    pb.box(width * aw + 0.8, 0.4, depth * 0.72 + 0.8, { pos: [0, roofY + ah, 0], color: light });
    roofY += ah + 0.2;
  }
  let highest = roofY;
  if (dome) {
    const { radius = 7, drum = 3, color = 0x6f7f84 } = dome;
    pb.cyl(radius * 1.12, radius * 1.18, 0.8, 8, { pos: [0, roofY + 0.4, 0], rot: [0, Math.PI / 8, 0], color: light });
    pb.cyl(radius, radius, drum, 20, { pos: [0, roofY + 0.8 + drum / 2, 0], color: stone });
    pb.cyl(radius * 1.04, radius * 1.04, 0.3, 20, { pos: [0, roofY + 0.8 + drum, 0], color: light });
    pb.add(new THREE.SphereGeometry(radius * 0.97, 22, 9, 0, Math.PI * 2, 0, Math.PI / 2), { pos: [0, roofY + 0.9 + drum, 0], scale: [1, 0.88, 1], color });
    pb.cyl(radius * 0.16, radius * 0.2, radius * 0.3, 8, { pos: [0, roofY + 0.9 + drum + radius * 0.95, 0], color: light });
    pb.cyl(0.06, 0.1, radius * 0.6, 5, { pos: [0, roofY + 0.9 + drum + radius * 1.35, 0], color: 0x2a2a2a });
    highest = roofY + 0.9 + drum + radius * 1.6;
  }
  if (turrets) {
    const { count = 2, width: tw = 4, height: th = 4.5, roofColor = 0x4a6b62 } = turrets;
    const xs = count === 1 ? [0] : [-1, 1].map((s) => s * (width / 2 - tw / 2 - 0.3));
    for (const x of xs) {
      const z = depth / 2 - tw / 2 - 0.3;
      block(x, roofY, z, tw, th, tw, 2, 1);
      cupola(x, roofY + th, z, tw * 0.42, roofColor);
      highest = Math.max(highest, roofY + th + tw * 1.5);
    }
  }
  if (tower) {
    const { x = 0, z = 0, width: tw = 10, height: th = 16, floors: tf = 4, steps = 2, roof = 'pyramid', roofHeight = 9, roofColor = 0x3f7f66, glow = true } = tower;
    let y = roofY, w = tw;
    for (let s = 0; s < steps; s++) {
      const h = steps === 1 ? th : (s === 0 ? th * 0.62 : (th * 0.38) / (steps - 1)), f = Math.max(1, Math.round((tf * h) / th));
      block(x, y, z, w, h, w, Math.max(2, Math.round(w / 2.6)), f);
      pb.box(w + 0.6, 0.35, w + 0.6, { pos: [x, y + h, z], color: light });
      y += h + 0.15; w *= 0.8;
    }
    w /= 0.8;
    if (roof === 'pyramid') {
      pb.add(new THREE.ConeGeometry(w * 0.72, roofHeight, 4), { pos: [x, y + roofHeight / 2, z], rot: [0, Math.PI / 4, 0], color: roofColor });
      pb.cyl(0.05, 0.1, roofHeight * 0.35, 5, { pos: [x, y + roofHeight * 1.15, z], color: 0x2a2a2a });
      y += roofHeight * 1.3;
      if (glow) { // a hint of floodlighting on the copper roof
        const g = createGlow(new THREE.Color(roofColor).lerp(new THREE.Color(0xd8ffe8), 0.35), w * 3.2, 0.3);
        g.position.set(x, y - roofHeight * 0.85, z + w * 0.4);
        group.add(g);
      }
    } else if (roof === 'cupola') {
      cupola(x, y, z, w * 0.36, roofColor);
      y += w * 1.3;
    }
    highest = Math.max(highest, y);
  }

  const body = pb.build(paintMaterial({ roughness: 0.95 }));
  group.add(body);
  const windows = new THREE.Mesh(win.geometry(), windowMaterial(stone, lit, seed));
  windows.receiveShadow = true;
  group.add(windows);

  group.userData.top = highest;
  group.userData.size = { width, depth, height: top };
  return group;
}
