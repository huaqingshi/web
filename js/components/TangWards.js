// TangWards — the residential wards (坊) of Chang'an: each a walled block with four gates,
// quartered by a cross street and filled with low courtyard houses, a few mansions, monastery
// towers and garden trees. Thousands of buildings, but only a handful of draw calls (instancing).
//
//   createTangWards({ wards: layout.wards })   // wards: [{ x, z, w, d, row, col, clear? }]
//
// userData.houses / userData.trees report how many were placed.
import * as THREE from 'three';
import { PartBuilder, roofGeometry } from '../core/geo.js';
import { makeRng } from '../core/rng.js';
import { createCityTrees } from './CityTrees.js';

const PLASTER = 0xe9dcc0, TILE = 0x6e7074;

// A unit house: 1 long (X) × 1 deep (Z) × 1 high, gable roof. Scaled per instance.
export function houseGeometry() {
  const pb = new PartBuilder();
  // four walls (no floor or ceiling: nobody sees them) and the two gable triangles
  const tri = new THREE.BufferGeometry();
  const X = 0.5, Z = 0.4, H = 0.6;
  tri.setAttribute('position', new THREE.Float32BufferAttribute([
    -X, 0, Z, X, 0, Z, X, H, Z, -X, 0, Z, X, H, Z, -X, H, Z,
    X, 0, -Z, -X, 0, -Z, -X, H, -Z, X, 0, -Z, -X, H, -Z, X, H, -Z,
    X, 0, Z, X, 0, -Z, X, H, -Z, X, 0, Z, X, H, -Z, X, H, Z,
    -X, 0, -Z, -X, 0, Z, -X, H, Z, -X, 0, -Z, -X, H, Z, -X, H, -Z,
    0.5, 0.6, 0.4, 0.5, 0.6, -0.4, 0.5, 0.98, 0, -0.5, 0.6, -0.4, -0.5, 0.6, 0.4, -0.5, 0.98, 0,
  ], 3));
  pb.add(tri, { color: PLASTER });
  // two roof slopes: ridge at y = 1, eaves overhang to z = ±0.58
  const roof = new THREE.BufferGeometry();
  const a = 0.57, e = 0.58, ey = 0.56;
  roof.setAttribute('position', new THREE.Float32BufferAttribute([
    -a, 1, 0, -a, ey, e, a, ey, e, -a, 1, 0, a, ey, e, a, 1, 0,
    a, 1, 0, a, ey, -e, -a, ey, -e, a, 1, 0, -a, ey, -e, -a, 1, 0,
  ], 3));
  pb.add(roof, { color: TILE });
  return pb.geometry();
}

// A unit mansion / temple hall: platform, red-and-white body, hip roof.
function mansionGeometry() {
  const pb = new PartBuilder();
  pb.box(1.2, 0.12, 1.25, { pos: [0, 0.06, 0], color: 0xb8af9c });
  pb.box(1, 0.5, 0.9, { pos: [0, 0.37, 0], color: PLASTER });
  pb.box(1.03, 0.1, 0.94, { pos: [0, 0.58, 0], color: 0x9a3323 });
  pb.box(1.03, 0.1, 0.94, { pos: [0, 0.17, 0], color: 0x7a2a1e });
  pb.add(roofGeometry({ width: 1.36, depth: 1.5, height: 0.42, ridge: 0.6, lift: 0.07, sag: 1.4, segU: 2, segV: 2, tile: 1 }), { pos: [0, 0.63, 0], color: TILE });
  return pb.geometry();
}

// A unit monastery tower (timber pagoda): stacked storeys with flared eaves, 1 high.
function towerGeometry(tiers = 5) {
  const pb = new PartBuilder();
  let y = 0.04, w = 0.62;
  const step = 0.84 / tiers;
  pb.box(0.9, 0.04, 0.9, { pos: [0, 0.02, 0], color: 0xb8af9c });
  for (let i = 0; i < tiers; i++) {
    pb.box(w, step * 0.62, w, { pos: [0, y + step * 0.31, 0], color: 0x8a3526 });
    pb.box(w * 0.5, step * 0.34, w + 0.02, { pos: [0, y + step * 0.3, 0], color: 0xe2d6ba });
    pb.box(w + 0.02, step * 0.34, w * 0.5, { pos: [0, y + step * 0.3, 0], color: 0xe2d6ba });
    pb.add(roofGeometry({ width: w + 0.42, depth: w + 0.42, height: step * 0.5, ridge: 0, lift: 0.03, sag: 1.5, segU: 2, segV: 1, tile: 1 }), { pos: [0, y + step * 0.6, 0], color: TILE });
    y += step; w *= 0.86;
  }
  pb.cyl(0.01, 0.035, 0.16, 4, { pos: [0, y + 0.06, 0], color: 0xc9a13b });
  return pb.geometry();
}

// One ward-wall segment, 1 long: rammed earth with a tile cap.
function wallGeometry(height, thickness) {
  const pb = new PartBuilder();
  pb.box(1, height, thickness, { pos: [0, height / 2, 0], color: 0xd9c49c });
  pb.box(1, 0.1, thickness + 0.22, { pos: [0, height + 0.05, 0], color: 0x6f7378 });
  return pb.geometry();
}

export function instanced(geometry, items, name) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  mat.shadowSide = THREE.DoubleSide;
  const mesh = new THREE.InstancedMesh(geometry, mat, Math.max(1, items.length));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  items.forEach((it, i) => {
    q.setFromAxisAngle(up, it.rot || 0);
    m.compose(new THREE.Vector3(it.x, it.y || 0, it.z), q, new THREE.Vector3(it.sx, it.sy, it.sz));
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, c.set(it.color ?? 0xffffff));
  });
  mesh.count = items.length;
  mesh.name = name;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  return mesh;
}

export function createTangWards({
  wards = [], seed = 11, wallHeight = 0.8, wallThickness = 0.3, gate = 1.5,
  density = 1,          // 1 = normal; lower it on slow machines
  towers = 16,          // monastery towers scattered through the city
} = {}) {
  const group = new THREE.Group();
  group.name = 'TangWards';
  const rng = makeRng(seed);
  const walls = [], houses = [], mansions = [], towerList = [], trees = [];
  const tint = () => new THREE.Color().setHSL(rng.range(0.07, 0.12), rng.range(0.05, 0.3), rng.range(0.6, 0.78)).multiplyScalar(1.3);
  const towerWards = new Set();
  while (towerWards.size < Math.min(towers, wards.length)) towerWards.add(rng.int(0, wards.length - 1));

  wards.forEach((w, wi) => {
    const x0 = w.x - w.w / 2, x1 = w.x + w.w / 2, z0 = w.z - w.d / 2, z1 = w.z + w.d / 2;
    const in_ = 0.2;
    // walls: each side in two runs, leaving a gate in the middle
    for (const [ax, az, bx, bz] of [[x0, z0, x1, z0], [x0, z1, x1, z1], [x0, z0, x0, z1], [x1, z0, x1, z1]]) {
      const horizontal = az === bz;
      const len = (horizontal ? bx - ax : bz - az) - in_ * 2;
      const run = (len - gate) / 2;
      for (const s of [-1, 1]) {
        const off = s * (gate / 2 + run / 2);
        walls.push({
          x: horizontal ? w.x + off : ax + Math.sign(w.x - ax) * in_, z: horizontal ? az + Math.sign(w.z - az) * in_ : w.z + off,
          rot: horizontal ? 0 : Math.PI / 2, sx: run, sy: 1, sz: 1, color: new THREE.Color().setHSL(0.1, 0.25, rng.range(0.74, 0.86)).multiplyScalar(1.2),
        });
      }
      // gatehouse
      houses.push({
        x: horizontal ? w.x : ax + Math.sign(w.x - ax) * in_, z: horizontal ? az + Math.sign(w.z - az) * in_ : w.z,
        rot: horizontal ? 0 : Math.PI / 2, sx: gate + 0.3, sy: 1.3, sz: 0.9, color: new THREE.Color(1.15, 0.62, 0.5),
      });
    }

    // how built-up is this ward? busy in the north and centre, thin in the far south
    const south = w.row >= 10 ? 0.3 : w.row >= 8 ? 0.62 : 0.9;
    const fill = Math.min(0.97, (south + rng.range(-0.1, 0.08)) * density);
    const blocked = (x, z, pad = 0) => w.clear && Math.abs(x - w.clear.x) < w.clear.r + pad && Math.abs(z - w.clear.z) < w.clear.r * 0.85 + pad;
    const edge = 0.95, lane = 0.75;

    for (const qx of [-1, 1]) for (const qz of [-1, 1]) {
      const ax = qx < 0 ? x0 + edge : w.x + lane, bx = qx < 0 ? w.x - lane : x1 - edge;
      const az = qz < 0 ? z0 + edge : w.z + lane, bz = qz < 0 ? w.z - lane : z1 - edge;
      const rows = Math.max(1, Math.floor((bz - az) / 2.7));
      const pitch = (bz - az) / rows;
      let mansionHere = rng() < 0.3 * fill;
      for (let r = 0; r < rows; r++) {
        const zc = az + pitch * r + 0.7;
        let x = ax;
        while (x < bx - 1.6) {
          const len = Math.min(rng.range(1.9, 3.3), bx - x);
          const cx = x + len / 2;
          x += len;
          if (blocked(cx, zc, 1.5)) continue;
          if (rng() > fill) { // an empty plot: garden trees
            if (rng() < 0.6) trees.push([cx + rng.range(-0.6, 0.6), zc + rng.range(-0.3, 1), rng.range(0.8, 1.5)]);
            if (rng() < 0.2) trees.push([cx + rng.range(-1, 1), zc + rng.range(0.4, 1.4), rng.range(0.7, 1.2)]);
            continue;
          }
          if (mansionHere && len > 3 && pitch > 2.6) {
            mansionHere = false;
            mansions.push({ x: cx, z: zc + 0.25, sx: len * 0.72, sy: rng.range(1.9, 2.5), sz: 1.5, color: tint() });
            trees.push([cx - len * 0.42, zc + 1.2, 1.1], [cx + len * 0.42, zc + 1.2, 1.1]);
            continue;
          }
          const color = tint();
          houses.push({ x: cx, z: zc + rng.range(-0.18, 0.18), sx: len - rng.range(0.4, 0.75), sy: rng.range(0.85, 1.3), sz: rng.range(1.1, 1.5), color });
          if (pitch > 2.5 && rng() < 0.5) { // a side wing closes the courtyard
            const side = rng() < 0.5 ? -1 : 1;
            houses.push({ x: cx + side * (len / 2 - 0.62), z: zc + 1.2, rot: Math.PI / 2, sx: 1.15, sy: rng.range(0.75, 0.95), sz: 0.85, color });
          } else if (rng() < 0.14) {
            trees.push([cx + rng.range(-0.8, 0.8), zc + 1.25, rng.range(0.7, 1.1)]);
          }
        }
      }
    }
    // a monastery tower in some wards, set in the north-east quarter
    if (towerWards.has(wi) && !w.clear && w.row < 10) {
      const s = rng.range(3.6, 5.6);
      towerList.push({ x: w.x + w.w * 0.25 + rng.range(-1, 1), z: w.z - w.d * 0.2, sx: s * 0.42, sy: s, sz: s * 0.42 });
    }
    // trees along the inside of the walls
    const n = Math.round((w.row >= 10 ? 8 : 2) + rng() * 3);
    for (let i = 0; i < n; i++) {
      const tx = rng.range(x0 + 0.8, x1 - 0.8), tz = rng.range(z0 + 0.8, z1 - 0.8);
      if (!blocked(tx, tz, 0.5) && (w.row >= 10 || Math.abs(tx - w.x) > w.w * 0.3 || Math.abs(tz - w.z) > w.d * 0.3)) trees.push([tx, tz, rng.range(0.8, 1.5)]);
    }
  });

  group.add(instanced(wallGeometry(wallHeight, wallThickness), walls, 'WardWalls'));
  group.add(instanced(houseGeometry(), houses, 'WardHouses'));
  if (mansions.length) group.add(instanced(mansionGeometry(), mansions, 'WardMansions'));
  if (towerList.length) group.add(instanced(towerGeometry(), towerList, 'MonasteryTowers'));
  group.add(createCityTrees(trees, { seed: seed + 1, name: 'WardTrees' }));
  group.userData.houses = houses.length + mansions.length;
  group.userData.trees = trees.length;
  return group;
}
