// TangPalace — the three great enclosures in the north of Chang'an:
//   createTaijiPalace(rect)     the Palace City (宮城): Taiji Hall on the central axis
//   createImperialCity(rect)    the Imperial City (皇城): rows of government offices
//   createDamingPalace(rect)    Daming Palace (大明宮), built outside the north-east wall
// rect = { x, z, w, d } (centre and size). Each returns one group of a few merged meshes.
// userData.spots holds named positions (for labels and camera targets);
// userData.lights is a list of lantern positions.
import * as THREE from 'three';
import { makeRng } from '../core/rng.js';
import { CityHallBatch } from './CityHalls.js';
import { createCityTrees } from './CityTrees.js';
import { createTangWaterways } from './TangWaterways.js';

const WALL = 0xb25a41;        // red-washed palace wall
const PAVE = 0xcfc3aa;

// A gate: a masonry block with dark doorways and a timber tower on top.
function gateTower(batch, { x, z, w = 9, d = 3.4, h = 2.4, doors = 3, rot = 0, tiers = 1, hallH = 1.5, color = WALL, lights = null }) {
  const cos = Math.cos(rot), sin = Math.sin(rot);
  batch.slab(x, z, w, d, { h, color, rot });
  for (let i = 0; i < doors; i++) {
    const u = (i - (doors - 1) / 2) * (w / (doors + 1.2));
    for (const s of [-1, 1]) {
      const lz = s * (d / 2 + 0.02);
      batch.body.box(w / (doors + 1.2) * 0.5, h * 0.62, 0.08, { pos: [x + u * cos + lz * sin, h * 0.31, z - u * sin + lz * cos], rot: [0, rot, 0], color: 0x1a1412 });
    }
  }
  batch.hall({ x, z, y: h, w: w * 0.84, d: d * 0.66, h: hallH, base: 0.12, eave: 0.9, roofH: 1.25, rot, tiers, detail: true, lit: true });
  if (lights) lights.push([x, h + hallH * 0.6, z + (rot ? 0 : d * 0.4)]);
}

// ---------------------------------------------------------------------------------------------
export function createTaijiPalace(rect, { seed = 3 } = {}) {
  const { x, z, w, d } = rect;
  const group = new THREE.Group();
  group.name = 'TaijiPalace';
  const rng = makeRng(seed);
  const batch = new CityHallBatch({ name: 'TaijiPalaceHalls' });
  const lights = [], trees = [];
  const N = z - d / 2, S = z + d / 2;

  batch.enclosure({ x, z, w, d, h: 2.1, t: 0.8, color: WALL, gaps: [{ side: 'S', at: 0, width: 9 }, { side: 'S', at: -w * 0.3, width: 5 }, { side: 'S', at: w * 0.3, width: 5 }] });
  gateTower(batch, { x, z: S, w: 11, d: 3.6, h: 2.7, doors: 5, tiers: 2, lights });   // Chengtian Gate 承天門
  gateTower(batch, { x: x - w * 0.3, z: S, w: 6.4, d: 3, h: 2.3, lights });
  gateTower(batch, { x: x + w * 0.3, z: S, w: 6.4, d: 3, h: 2.3, lights });

  // inner walls split off the side palaces (East Palace, Yeting)
  const side = w * 0.27;
  for (const s of [-1, 1]) batch.wall(x + s * side, N, x + s * side, S, { h: 1.5, t: 0.5, color: WALL });

  // the central axis, south → north
  const court = S - 9.5;
  batch.slab(x, court - 1.2, side * 1.55, 13, { h: 0.08, color: PAVE });
  gateTower(batch, { x, z: court + 5, w: 7.5, d: 2.6, h: 1.2, hallH: 1.4, lights });                       // Taiji Gate
  for (const s of [-1, 1]) {                                                                              // galleries round the great court
    batch.hall({ x: x + s * side * 0.72, z: court - 2, w: 14, d: 1.3, h: 1.0, base: 0.2, eave: 0.5, roofH: 0.6, rot: Math.PI / 2 });
    batch.hall({ x: x + s * side * 0.42, z: court + 5, w: side * 0.5, d: 1.3, h: 1.0, base: 0.2, eave: 0.5, roofH: 0.6 });
  }
  const taiji = { x, z: court - 6 };
  batch.slab(taiji.x, taiji.z, 19, 9.5, { h: 0.7, color: 0xc4bba6 });
  batch.slab(taiji.x, taiji.z + 5.4, 5, 2.4, { h: 0.35, color: 0xc4bba6 });
  batch.hall({ x: taiji.x, z: taiji.z, y: 0.7, w: 14, d: 6, h: 2.3, base: 0.5, eave: 1.5, roofH: 2.2, tiers: 2, detail: true, lit: true }); // Taiji Hall 太極殿
  for (const s of [-1, 1]) batch.hall({ x: taiji.x + s * 12.5, z: taiji.z + 0.5, w: 5, d: 3, h: 1.5, base: 0.4, eave: 0.8, roofH: 1.1, detail: true });
  lights.push([taiji.x - 4, 2.2, taiji.z + 3.6], [taiji.x + 4, 2.2, taiji.z + 3.6], [taiji.x, 2.2, taiji.z + 3.6]);

  let zz = taiji.z - 10.5;
  batch.hall({ x, z: zz, w: 11, d: 4.6, h: 1.9, base: 0.6, eave: 1.2, roofH: 1.7, detail: true, lit: true });  // Liangyi Hall 兩儀殿
  for (const s of [-1, 1]) batch.hall({ x: x + s * 10, z: zz, w: 5, d: 2.8, h: 1.3, eave: 0.7, roofH: 1 });
  zz -= 8;
  batch.hall({ x, z: zz, w: 9, d: 4, h: 1.6, base: 0.5, eave: 1, roofH: 1.5, detail: true });                  // Ganlu Hall 甘露殿
  for (const s of [-1, 1]) batch.hall({ x: x + s * 9, z: zz + 0.5, w: 2.6, d: 5, h: 1.2, eave: 0.6, roofH: 0.9 });
  batch.wall(x - side, zz + 4, x - 5, zz + 4, { h: 1.2, t: 0.4, color: WALL });
  batch.wall(x + 5, zz + 4, x + side, zz + 4, { h: 1.2, t: 0.4, color: WALL });

  // rear garden with a pond and a pavilion
  const garden = { x: x + 3, z: (N + zz) / 2 - 1.5 };
  batch.hall({ x: garden.x - 9, z: garden.z, w: 3, d: 3, h: 1.3, base: 0.3, eave: 0.8, roofH: 1.3 });
  for (let i = 0; i < 46; i++) {
    const tx = x + rng.range(-side + 1.5, side - 1.5), tz = rng.range(N + 1.5, zz - 3.5);
    if (Math.hypot(tx - garden.x, (tz - garden.z) * 1.6) > 5.5 && Math.hypot(tx - garden.x + 9, tz - garden.z) > 3) trees.push([tx, tz, rng.range(0.9, 1.7)]);
  }

  // side palaces: courtyards of lesser halls
  for (const s of [-1, 1]) {
    const x0 = x + s * (side + 2), x1 = x + s * (w / 2 - 2), cols = 2, rows = 5;
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      const hx = x0 + ((x1 - x0) * (c + 0.5)) / cols, hz = N + 4 + ((d - 9) * (r + 0.5)) / rows;
      const big = rng() < 0.35;
      batch.hall({ x: hx, z: hz - 1, w: big ? 7 : 5.2, d: big ? 3.4 : 2.6, h: big ? 1.6 : 1.25, base: 0.3, eave: 0.8, roofH: big ? 1.3 : 1 });
      if (rng() < 0.7) batch.hall({ x: hx + (rng() < 0.5 ? -1 : 1) * 3.2, z: hz + 2, w: 3.2, d: 1.8, h: 1, base: 0.15, eave: 0.5, roofH: 0.7, rot: Math.PI / 2 });
      if (rng() < 0.8) trees.push([hx + rng.range(-3.5, 3.5), hz + 2.2, rng.range(0.9, 1.4)]);
    }
  }

  group.add(batch.build());
  group.add(createTangWaterways({ ponds: [{ x: garden.x, z: garden.z, w: 9, d: 5.5, seed: 4, bend: 0.05 }], y: 0.09 }));
  group.add(createCityTrees(trees, { seed, name: 'PalaceTrees' }));
  group.userData.lights = lights;
  group.userData.spots = { taijiHall: new THREE.Vector3(taiji.x, 7.5, taiji.z), chengtianGate: new THREE.Vector3(x, 6, S) };
  return group;
}

// ---------------------------------------------------------------------------------------------
export function createImperialCity(rect, { seed = 5 } = {}) {
  const { x, z, w, d } = rect;
  const group = new THREE.Group();
  group.name = 'ImperialCity';
  const rng = makeRng(seed);
  const batch = new CityHallBatch({ name: 'ImperialCityHalls' });
  const lights = [], trees = [];
  const N = z - d / 2, S = z + d / 2;
  const sideGates = [-d * 0.22, d * 0.22];

  batch.enclosure({
    x, z, w, d, h: 1.9, t: 0.8, color: WALL,
    gaps: [{ side: 'S', at: 0, width: 9 }, { side: 'S', at: -w * 0.3, width: 5 }, { side: 'S', at: w * 0.3, width: 5 },
      ...sideGates.flatMap((at) => [{ side: 'E', at, width: 5 }, { side: 'W', at, width: 5 }]),
      { side: 'N', at: 0, width: w }],   // no north wall: a broad street separated it from the Palace City
  });
  gateTower(batch, { x, z: S, w: 11, d: 3.6, h: 2.6, doors: 5, tiers: 1, hallH: 1.7, lights });     // Zhuque Gate 朱雀門
  for (const s of [-1, 1]) {
    gateTower(batch, { x: x + s * w * 0.3, z: S, w: 6.4, d: 3, h: 2.2, lights });
    for (const at of sideGates) gateTower(batch, { x: x + s * w / 2, z: z + at, w: 6.4, d: 3, h: 2.2, rot: Math.PI / 2 });
  }

  // office compounds in a grid, leaving the central street and two cross streets open
  const colsX = [-0.41, -0.3, -0.19, -0.08, 0.08, 0.19, 0.3, 0.41].map((k) => x + k * w);
  const rowsZ = [-0.36, -0.12, 0.12, 0.36].map((k) => z + k * d);
  for (const cx of colsX) for (const cz of rowsZ) {
    // the ancestral temple (SE) and the altar of soil and grain (SW) stand apart in the south corners
    const corner = cz === rowsZ[3] && Math.abs(cx - x) > w * 0.25;
    if (corner) continue;
    const big = rng() < 0.4;
    batch.hall({ x: cx, z: cz - 1.4, w: big ? 6.6 : 5.6, d: big ? 3.2 : 2.7, h: big ? 1.5 : 1.25, base: 0.3, eave: 0.75, roofH: big ? 1.25 : 1 });
    const side = rng() < 0.5 ? -1 : 1;
    batch.hall({ x: cx + side * 2.6, z: cz + 2, w: 3.4, d: 1.8, h: 1, base: 0.15, eave: 0.5, roofH: 0.7, rot: Math.PI / 2 });
    if (rng() < 0.55) batch.hall({ x: cx - side * 2.4, z: cz + 2.2, w: 2.8, d: 1.7, h: 0.95, base: 0.15, eave: 0.5, roofH: 0.7, rot: Math.PI / 2 });
    if (rng() < 0.75) trees.push([cx + rng.range(-0.6, 0.6), cz + 2 + rng.range(-0.8, 0.8), rng.range(0.9, 1.4)]);
  }
  // Ancestral Temple 太廟 (south-east)
  const tm = { x: x + w * 0.355, z: z + d * 0.33 };
  batch.enclosure({ x: tm.x, z: tm.z, w: 17, d: 11, h: 1.1, t: 0.4, color: WALL, gaps: [{ side: 'S', at: 0, width: 3 }] });
  batch.hall({ x: tm.x, z: tm.z - 1.5, w: 10, d: 4.2, h: 1.9, base: 0.6, eave: 1.1, roofH: 1.6, detail: true, lit: true });
  for (const s of [-1, 1]) trees.push([tm.x + s * 6.5, tm.z + 3, 1.5], [tm.x + s * 6.5, tm.z - 3, 1.5], [tm.x + s * 3.5, tm.z + 3.6, 1.3]);
  // Altar of Soil and Grain 社稷 (south-west): a square earthen terrace
  const sj = { x: x - w * 0.355, z: z + d * 0.33 };
  batch.enclosure({ x: sj.x, z: sj.z, w: 17, d: 11, h: 1.0, t: 0.4, color: WALL, gaps: [{ side: 'N', at: 0, width: 3 }] });
  batch.slab(sj.x, sj.z, 6.5, 6.5, { h: 0.5, color: 0xb9a37a });
  batch.slab(sj.x, sj.z, 4.6, 4.6, { h: 0.85, color: 0xc7a45c });
  for (let i = 0; i < 10; i++) trees.push([sj.x + rng.range(-7.5, 7.5), sj.z + (rng() < 0.5 ? -1 : 1) * rng.range(4, 4.8), 1.3]);

  group.add(batch.build());
  group.add(createCityTrees(trees, { seed, name: 'ImperialCityTrees' }));
  group.userData.lights = lights;
  group.userData.spots = { zhuqueGate: new THREE.Vector3(x, 6, S) };
  return group;
}

// ---------------------------------------------------------------------------------------------
export function createDamingPalace(rect, { seed = 8, ground = -0.3 } = {}) {
  const { x, z, w, d } = rect;
  const group = new THREE.Group();
  group.name = 'DamingPalace';
  const rng = makeRng(seed);
  const batch = new CityHallBatch({ name: 'DamingPalaceHalls' });
  const lights = [], trees = [];
  const N = z - d / 2, S = z + d / 2;

  // the palace stands on slightly higher ground (Longshou Plain): floor slab over the terrain
  batch.slab(x, z, w + 1, d + 1, { h: 0.34 - ground, y: ground, color: 0xbda982 });
  const Y = 0.34;
  const hall = (o) => batch.hall({ y: Y, ...o });
  batch.enclosure({ x, z, w, d, h: 2.3, t: 0.9, color: WALL, y: Y, gaps: [{ side: 'S', at: 0, width: 11 }, { side: 'S', at: -w * 0.3, width: 5 }, { side: 'S', at: w * 0.3, width: 5 }] });
  // Danfeng Gate 丹鳳門 — the main south gate, with five doorways
  batch.slab(x, S, 13, 5.8, { h: 2.9, y: Y, color: WALL });
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) batch.body.box(1.1, 1.9, 0.08, { pos: [x + (i - 2) * 2.1, Y + 0.95, S + s * 2.93], color: 0x1a1412 });
  hall({ x, z: S, y: Y + 2.9, w: 11, d: 2.8, h: 1.7, base: 0.12, eave: 1, roofH: 1.5, detail: true, lit: true });
  for (const s of [-1, 1]) { batch.slab(x + s * w * 0.3, S, 6, 3, { h: 2.3, y: Y, color: WALL }); hall({ x: x + s * w * 0.3, z: S, y: Y + 2.3, w: 5, d: 2, h: 1.3, base: 0.1, eave: 0.7, roofH: 1 }); }
  lights.push([x - 3, Y + 3.9, S + 1.6], [x + 3, Y + 3.9, S + 1.6]);

  // the great forecourt and Hanyuan Hall 含元殿 on its three-stepped terrace
  const hy = { x, z: S - 21 };
  batch.slab(x, (S + hy.z) / 2 + 2, 16, S - hy.z - 6, { h: 0.06, y: Y, color: PAVE });
  batch.slab(hy.x, hy.z + 1, 34, 13, { h: 0.9, y: Y, color: 0xc4bba6 });
  batch.slab(hy.x, hy.z + 0.5, 30, 10.5, { h: 1.7, y: Y, color: 0xcbc2ad });
  batch.slab(hy.x, hy.z, 26, 8.5, { h: 2.5, y: Y, color: 0xd2c9b4 });
  for (const s of [-1, 1]) { // the "dragon tail" ramps
    for (let i = 0; i < 5; i++) batch.slab(hy.x + s * 6, hy.z + 5 + i * 1.5, 2.6, 1.5, { h: 2.5 - i * 0.5, y: Y, color: 0xc9c0ab });
  }
  hall({ x: hy.x, z: hy.z, y: Y + 2.5, w: 17, d: 6, h: 2.5, base: 0.4, eave: 1.7, roofH: 2.5, tiers: 2, detail: true, lit: true });
  for (const s of [-1, 1]) { // Xiangluan and Qifeng pavilions, joined to the hall by raised galleries
    batch.slab(hy.x + s * 19, hy.z + 6.5, 6, 6, { h: 3.2, y: Y, color: 0xcbc2ad });
    hall({ x: hy.x + s * 19, z: hy.z + 6.5, y: Y + 3.2, w: 4.6, d: 3.6, h: 1.6, base: 0.2, eave: 1, roofH: 1.4, tiers: 2, detail: true, lit: true });
    hall({ x: hy.x + s * 13.5, z: hy.z, y: Y + 2.5, w: 9.5, d: 1.4, h: 1.1, base: 0.1, eave: 0.5, roofH: 0.7 });
    hall({ x: hy.x + s * 19, z: hy.z + 2.2, y: Y + 2.5, w: 5, d: 1.4, h: 1.1, base: 0.1, eave: 0.5, roofH: 0.7, rot: Math.PI / 2 });
    batch.slab(hy.x + s * 16, hy.z + 0.8, 8, 4.2, { h: 2.5, y: Y, color: 0xcbc2ad });
    lights.push([hy.x + s * 5, Y + 4.4, hy.z + 3.4]);
  }
  lights.push([hy.x, Y + 4.4, hy.z + 3.4]);
  batch.wall(x - w / 2, hy.z - 6.5, x - 8, hy.z - 6.5, { h: 1.6, t: 0.5, color: WALL, y: Y });
  batch.wall(x + 8, hy.z - 6.5, x + w / 2, hy.z - 6.5, { h: 1.6, t: 0.5, color: WALL, y: Y });

  // Xuanzheng Hall 宣政殿 (daily audiences) and Zichen Hall 紫宸殿 (inner court)
  const xz = { x, z: hy.z - 12 };
  hall({ x: xz.x, z: xz.z, w: 12, d: 4.8, h: 2, base: 0.7, eave: 1.3, roofH: 1.8, detail: true, lit: true });
  for (const s of [-1, 1]) {
    hall({ x: xz.x + s * 11, z: xz.z + 1, w: 5.5, d: 2.8, h: 1.3, eave: 0.7, roofH: 1 });
    hall({ x: xz.x + s * 20, z: xz.z + 1.5, w: 6.5, d: 3, h: 1.4, eave: 0.8, roofH: 1.1 });   // chancellery / secretariat
    hall({ x: xz.x + s * 20, z: xz.z - 5, w: 5, d: 2.6, h: 1.2, eave: 0.7, roofH: 0.9 });
  }
  const zc = { x, z: xz.z - 8.5 };
  hall({ x: zc.x, z: zc.z, w: 10, d: 4.2, h: 1.8, base: 0.6, eave: 1.1, roofH: 1.6, detail: true, lit: true });
  for (const s of [-1, 1]) hall({ x: zc.x + s * 9, z: zc.z, w: 4.5, d: 2.6, h: 1.2, eave: 0.7, roofH: 0.9 });
  batch.wall(x - w / 2, zc.z - 4.5, x - 6, zc.z - 4.5, { h: 1.4, t: 0.45, color: WALL, y: Y });
  batch.wall(x + 6, zc.z - 4.5, x + w / 2, zc.z - 4.5, { h: 1.4, t: 0.45, color: WALL, y: Y });

  // Taiye Pond 太液池 with Penglai island, in the garden to the north
  const pond = { x: x + 3, z: zc.z - 13.5 };
  batch.slab(pond.x - 1.5, pond.z, 3.4, 3.4, { h: 0.5, y: Y, color: 0x8a8a55 });
  hall({ x: pond.x - 1.5, z: pond.z, y: Y + 0.3, w: 2, d: 2, h: 1.1, base: 0.2, eave: 0.7, roofH: 1.1 });
  hall({ x: pond.x + 12, z: pond.z - 4.5, w: 4.5, d: 2.4, h: 1.2, eave: 0.7, roofH: 0.9 });
  // Linde Hall 麟德殿 (banquets) on the western rise: three halls in a row with flanking towers
  const ld = { x: x - w * 0.33, z: pond.z + 1 };
  batch.slab(ld.x, ld.z, 11, 15, { h: 0.9, y: Y, color: 0xc4bba6 });
  hall({ x: ld.x, z: ld.z + 4.2, y: Y + 0.9, w: 9, d: 3.4, h: 1.8, base: 0.2, eave: 1, roofH: 1.5, detail: true, lit: true });
  hall({ x: ld.x, z: ld.z, y: Y + 0.9, w: 9, d: 4.4, h: 2.2, base: 0.2, eave: 1, roofH: 1.7, tiers: 2, detail: true });
  hall({ x: ld.x, z: ld.z - 4.4, y: Y + 0.9, w: 9, d: 3.4, h: 1.7, base: 0.2, eave: 1, roofH: 1.4, detail: true });
  for (const s of [-1, 1]) hall({ x: ld.x + s * 7.2, z: ld.z, y: Y, w: 2.4, d: 2.4, h: 2.2, base: 0.9, eave: 0.8, roofH: 1.2, tiers: 2 });
  // Sanqing Hall 三清殿 (Daoist) on a tall platform in the north-east
  const sq = { x: x + w * 0.33, z: N + 9 };
  batch.slab(sq.x, sq.z, 8, 9, { h: 1.8, y: Y, color: 0xc4bba6 });
  hall({ x: sq.x, z: sq.z, y: Y + 1.8, w: 6, d: 4, h: 1.7, base: 0.2, eave: 1, roofH: 1.5, detail: true });
  // lesser halls and trees
  for (let i = 0; i < 8; i++) {
    const hx = x + rng.sign() * rng.range(9, w / 2 - 5), hz = rng.range(N + 5, zc.z - 9);
    if (Math.hypot(hx - pond.x, (hz - pond.z) * 1.4) < 13 || Math.hypot(hx - ld.x, hz - ld.z) < 11 || Math.hypot(hx - sq.x, hz - sq.z) < 8) continue;
    hall({ x: hx, z: hz, w: 4.6, d: 2.5, h: 1.2, eave: 0.7, roofH: 0.9, rot: rng() < 0.3 ? Math.PI / 2 : 0 });
  }
  for (let i = 0; i < 110; i++) {
    const tx = x + rng.range(-w / 2 + 2, w / 2 - 2), tz = rng.range(N + 2, zc.z - 6);
    const dp = Math.hypot((tx - pond.x) / 1.25, (tz - pond.z) * 1.5);
    if (dp < 10.5 || Math.hypot(tx - ld.x, tz - ld.z) < 9.5 || Math.hypot(tx - sq.x, tz - sq.z) < 6.5) continue;
    trees.push([tx, tz, rng.range(1, 1.9), Y]);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) trees.push([x + s * 9.5, S - 4.5 - i * 2.1, 1.25, Y]);   // forecourt avenue

  group.add(batch.build());
  group.add(createTangWaterways({ ponds: [{ x: pond.x, z: pond.z, w: 23, d: 12, seed: 9, bend: 0.03, island: true }], y: Y + 0.1 }));
  group.add(createCityTrees(trees, { seed, name: 'DamingTrees' }));
  group.userData.lights = lights;
  group.userData.spots = {
    hanyuanHall: new THREE.Vector3(hy.x, Y + 10, hy.z), danfengGate: new THREE.Vector3(x, Y + 7, S),
    taiyePond: new THREE.Vector3(pond.x, Y + 2, pond.z), lindeHall: new THREE.Vector3(ld.x, Y + 6, ld.z),
  };
  return group;
}
