// MarketStall — the canvas-roofed stalls that line the night market, and the stools and tables in front.
//
//   createMarketStalls({ stalls })      every stall's frame, counter, striped awning and back cloth: ONE mesh
//   createMarketSeating({ sets })       folding tables with plastic stools: ONE mesh
//
// A stall is described by a plain object (the scene keeps the list, so stalls are easy to move or re-theme):
//   { side: -1 | 1,   left or right of the lane (the lane runs along Z; the camera looks toward -Z)
//     z,              position along the lane
//     kind,           what it sells (used by MarketFoods.js)
//     awning: [colourA, colourB],   canvas stripes
//     width: 3.4, body: counter colour, cart: true for a wheeled cart }
//
// Helpers for anything that has to line up with a stall (food, signs, people):
//   stallFrame(stall)                → { x, z, yaw }      where it stands and which way it faces
//   stallPoint(stall, lx, ly, lz)    → [x, y, z]          a point given in the stall's own coordinates
//   placeInStall(builder, stall, fn) → run fn(localBuilder) in stall coordinates and bake the result into `builder`
// Stall coordinates: origin on the ground at the stall's centre, +z toward the lane, +x to the vendor's left.
// The counter top is at y = COUNTER, between z = 0.35 and z = 1.15.
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { makeRng } from '../core/rng.js';

export const COUNTER = 0.9;
export const ROW_X = 5.3;              // distance of the stall rows from the middle of the lane

export function stallFrame(s) {
  return { x: s.side * (s.x ?? ROW_X), z: s.z, yaw: s.side < 0 ? Math.PI / 2 : -Math.PI / 2 };
}
export function stallPoint(s, lx, ly, lz) {
  const f = stallFrame(s), c = Math.cos(f.yaw), sn = Math.sin(f.yaw);
  return [f.x + lx * c + lz * sn, ly, f.z - lx * sn + lz * c];
}
export function placeInStall(master, s, build) {
  const pb = new PartBuilder();
  build(pb);
  if (pb.empty) return;
  const g = pb.geometry(), f = stallFrame(s);
  g.rotateY(f.yaw);
  g.translate(f.x, 0, f.z);
  master.add(g);
}

export function createMarketStalls({ stalls = [], seed = 4 } = {}) {
  const rng = makeRng(seed), master = new PartBuilder();
  for (const s of stalls) {
    const W = s.width ?? 3.4, [cA, cB] = s.awning ?? [0xb3262a, 0xe9e2d0], body = s.body ?? 0x8d979c, steel = 0x4a4d55;
    placeInStall(master, s, (pb) => {
      // frame
      for (const sx of [-1, 1]) {
        pb.box(0.06, 2.72, 0.06, { pos: [sx * W / 2, 1.36, -1.25], color: steel });
        pb.box(0.06, 2.34, 0.06, { pos: [sx * W / 2, 1.17, 1.3], color: steel });
        pb.box(0.04, 0.04, 2.6, { pos: [sx * W / 2, 2.5, 0.02], rot: [0.14, 0, 0], color: steel });
      }
      pb.box(W, 0.04, 0.04, { pos: [0, 2.3, 1.3], color: steel });
      // canvas roof in stripes, sagging a touch between the poles, and a hanging valance
      const n = 8, slope = 0.14, len = 3.3;
      for (let i = 0; i < n; i++) {
        const x = -W / 2 - 0.1 + ((i + 0.5) / n) * (W + 0.2), sag = Math.sin(((i + 0.5) / n) * Math.PI) * 0.07, col = i % 2 ? cB : cA;
        pb.box((W + 0.2) / n, 0.03, len, { pos: [x, 2.56 - sag, 0.32], rot: [slope, 0, 0], color: col });
        pb.box((W + 0.2) / n, 0.26 + (i % 2) * 0.05, 0.02, { pos: [x, 2.2 - sag - (i % 2) * 0.025, 1.95], color: col });
      }
      // back cloth and side flap
      pb.box(W, 2.1, 0.03, { pos: [0, 1.3, -1.27], color: new THREE.Color(cA).multiplyScalar(0.55) });
      if (rng() > 0.4) pb.box(0.03, 1.5, 1.4, { pos: [(rng() > 0.5 ? 1 : -1) * W / 2, 1.7, -0.55], color: new THREE.Color(cB).multiplyScalar(0.6) });
      // counter (or cart) with a painted front
      pb.box(W - 0.3, 0.82, 0.78, { pos: [0, 0.44, 0.75], color: body });
      pb.box(W - 0.2, 0.05, 0.86, { pos: [0, COUNTER - 0.025, 0.75], color: 0xc9ced2 });
      pb.box(W - 0.34, 0.6, 0.02, { pos: [0, 0.46, 1.15], color: cA });
      pb.box(W - 0.34, 0.06, 0.025, { pos: [0, 0.2, 1.152], color: cB });
      if (s.cart) for (const sx of [-1, 1]) pb.cyl(0.3, 0.3, 0.07, 12, { pos: [sx * (W / 2 - 0.1), 0.3, 0.75], rot: [0, 0, Math.PI / 2], color: 0x1d1d20 });
      else for (const sx of [-1, 1]) pb.box(0.08, 0.06, 0.8, { pos: [sx * (W / 2 - 0.3), 0.03, 0.75], color: steel });
      // back shelf with jars and boxes, a gas bottle, a bucket
      pb.box(W - 0.5, 0.04, 0.36, { pos: [0, 1.15, -1.02], color: 0x6b5a48 });
      for (let i = 0; i < 6; i++) {
        const x = -W / 2 + 0.55 + i * ((W - 1.1) / 5);
        if (rng() > 0.5) pb.cyl(0.07, 0.07, 0.2 + rng() * 0.1, 7, { pos: [x, 1.28, -1.02], color: rng.pick([0xa33b2c, 0xd9c79a, 0x5d7a4a, 0xc98a2b]) });
        else pb.box(0.2, 0.16 + rng() * 0.1, 0.2, { pos: [x, 1.26, -1.02], color: rng.pick([0xb9a27c, 0x7a8aa0, 0xd8d2c4]) });
      }
      pb.cyl(0.16, 0.16, 0.55, 9, { pos: [W / 2 - 0.35, 0.28, -0.55], color: rng() > 0.5 ? 0x9aa3a8 : 0xb9902e });
      pb.cyl(0.05, 0.08, 0.12, 6, { pos: [W / 2 - 0.35, 0.61, -0.55], color: 0x3a3a3e });
      pb.cyl(0.19, 0.15, 0.3, 9, { pos: [-W / 2 + 0.4, 0.15, -0.5], color: rng.pick([0x3f6fae, 0xb3262a, 0x4f8a5a]) });
    });
  }
  const mesh = master.build(paintMaterial({ roughness: 0.82, side: THREE.DoubleSide }), { shadows: false });
  mesh.name = 'MarketStalls';
  return mesh;
}

// --- seating ---------------------------------------------------------------------------------------
// A set = one folding table with `stools` plastic stools round it. stoolSpot() tells you where a stool is,
// so a seated figure can be put on it.
export function stoolSpot(set, i) {
  const n = set.stools ?? 4, a = (set.yaw ?? 0) + (i / n) * Math.PI * 2 + Math.PI / n;
  return { x: set.x + Math.sin(a) * 0.72, z: set.z + Math.cos(a) * 0.72, yaw: a + Math.PI };
}

export function createMarketSeating({ sets = [], seed = 6 } = {}) {
  const rng = makeRng(seed), pb = new PartBuilder();
  const STOOL = [0xc4342c, 0x2f62b0, 0xc4342c, 0xe0e0dc, 0x2f8a56];
  for (const set of sets) {
    const top = 0.72, c = Math.cos(set.yaw ?? 0), s = Math.sin(set.yaw ?? 0);
    pb.box(0.86, 0.035, 0.86, { pos: [set.x, top, set.z], rot: [0, set.yaw ?? 0, 0], color: set.color ?? 0xcfd3d6 });
    for (const [ax, az] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const lx = ax * 0.36, lz = az * 0.36;
      pb.cyl(0.018, 0.018, top, 5, { pos: [set.x + lx * c + lz * s, top / 2, set.z - lx * s + lz * c], color: 0x8a8f96 });
    }
    // what is on the table: bowls, a plate of skewers, chopstick tin, sauce bottles
    for (let i = 0; i < (set.stools ?? 4); i++) {
      const p = stoolSpot(set, i), bx = set.x + (p.x - set.x) * 0.38, bz = set.z + (p.z - set.z) * 0.38;
      pb.cyl(0.11, 0.065, 0.075, 10, { pos: [bx, top + 0.055, bz], color: i % 2 ? 0xf1ece0 : 0xd9e4ee });
      pb.cyl(0.095, 0.095, 0.012, 10, { pos: [bx, top + 0.088, bz], color: rng.pick([0xb5722e, 0xd9b45a, 0x8a3a22, 0xe6d9b0]) });
      pb.cyl(0.17, 0.13, 0.42, 9, { pos: [p.x, 0.21, p.z], color: set.stoolColor ?? rng.pick(STOOL) });
      pb.cyl(0.18, 0.18, 0.025, 9, { pos: [p.x, 0.43, p.z], color: 0x2a2a2e });
    }
    pb.cyl(0.04, 0.04, 0.13, 7, { pos: [set.x + 0.05, top + 0.08, set.z - 0.04], color: 0x8a8f96 });
    pb.cyl(0.025, 0.03, 0.16, 6, { pos: [set.x - 0.08, top + 0.1, set.z + 0.06], color: 0x7a1f16 });
    pb.cyl(0.025, 0.03, 0.15, 6, { pos: [set.x - 0.02, top + 0.095, set.z + 0.12], color: 0x2a1c12 });
  }
  const mesh = pb.build(paintMaterial({ roughness: 0.6 }), { shadows: false });
  mesh.name = 'MarketSeating';
  return mesh;
}
