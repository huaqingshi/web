// DmzSouthHall — the modern glass-and-steel hall that faces the conference huts from the southern
// side (modelled loosely on Freedom House): two glazed wings joined by a round glass drum, under a
// thin curved roof that floats above them on slender columns.
//
//   createDmzSouthHall({ width: 48, depth: 13, height: 12 })
//
// The front faces +Z (turn it round with rotation.y); the ground is y = 0, centred on the origin.
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';

export function createDmzSouthHall({
  width = 48, depth = 13, height = 12, floors = 4, glass = 0x8fb1c4, steel = 0xeef0f0, roof = 0xdfe3e6, paving = 0xbdbbb2, lit = 4,
} = {}) {
  const group = new THREE.Group();
  group.name = 'DmzSouthHall';
  const pb = new PartBuilder(), glow = new PartBuilder();
  const drum = 5.4, wingW = (width - drum * 2 - 3) / 2, wingX = drum + 1.5 + wingW / 2, floor = height / floors, base = 0.5;
  const LIT = new THREE.Color(1.0, 0.66, 0.3);

  // paved forecourt with two low steps
  pb.box(width + 8, base, depth + 12, { pos: [0, base / 2, 3], color: paving });
  pb.box(width + 9, base * 0.5, 1.2, { pos: [0, base * 0.25, depth / 2 + 9.4], color: 0xaeaca3 });

  for (const s of [-1, 1]) {
    const x = s * wingX;
    pb.box(wingW, height, depth, { pos: [x, base + height / 2, 0], color: glass });
    // floor bands
    for (let f = 0; f <= floors; f++) pb.box(wingW + 0.3, 0.32, depth + 0.3, { pos: [x, base + f * floor + (f === 0 ? 0.16 : f === floors ? -0.16 : 0), 0], color: steel });
    // mullions front and back, and on the outer end
    const n = Math.round(wingW / 2.2);
    for (let i = 0; i <= n; i++) for (const z of [-1, 1]) pb.box(0.16, height, 0.16, { pos: [x + (i / n - 0.5) * wingW, base + height / 2, z * (depth / 2 + 0.06)], color: steel });
    for (let i = 1; i < 5; i++) pb.box(0.16, height, 0.16, { pos: [x + s * (wingW / 2 + 0.06), base + height / 2, (i / 5 - 0.5) * depth], color: steel });
    // a few lit bays
    for (let i = 0; i < lit; i++) {
      const bay = (i * 3 + (s > 0 ? 1 : 2)) % n, f = (i * 2 + (s > 0 ? 0 : 1)) % floors;
      glow.box(wingW / n - 0.3, floor - 0.5, 0.06, { pos: [x + ((bay + 0.5) / n - 0.5) * wingW, base + (f + 0.5) * floor, depth / 2 + 0.03], color: LIT });
    }
  }
  // the glass drum between the wings, with steel rings at each floor
  pb.cyl(drum, drum, height + 1.2, 20, { pos: [0, base + (height + 1.2) / 2, 0.6], color: 0x9dbdcd });
  for (let f = 0; f <= floors; f++) pb.cyl(drum + 0.14, drum + 0.14, 0.3, 20, { pos: [0, base + f * floor + (f === 0 ? 0.15 : 0), 0.6], color: steel });
  pb.cyl(drum + 0.3, drum + 0.3, 0.35, 20, { pos: [0, base + height + 1.25, 0.6], color: steel });
  // entrance: a canopy and dark doors
  pb.box(5.2, 0.25, 2.6, { pos: [0, base + 3.1, drum + 1.6], color: steel });
  pb.box(3.6, 2.8, 0.2, { pos: [0, base + 1.4, drum + 0.62], color: 0x26333c });

  // the floating roof: a thin slab that arcs across the whole building
  const segs = 16, span = width + 7, rise = 2.3, roofY = base + height + 1.9, roofD = depth + 6.5;
  const arc = (x) => roofY + rise * (1 - (x / (span / 2)) ** 2);
  for (let i = 0; i < segs; i++) {
    const xa = (i / segs - 0.5) * span, xb = ((i + 1) / segs - 0.5) * span, ya = arc(xa), yb = arc(xb);
    pb.box(Math.hypot(xb - xa, yb - ya) + 0.06, 0.3, roofD, { pos: [(xa + xb) / 2, (ya + yb) / 2, 0.8], rot: [0, 0, Math.atan2(yb - ya, xb - xa)], color: roof });
  }
  // slender columns carrying it
  for (const z of [depth / 2 + 3.2, -depth / 2 - 1.6]) for (let i = 0; i < 8; i++) {
    const x = ((i + 0.5) / 8 - 0.5) * (span - 4), h = arc(x) - base;
    pb.cyl(0.14, 0.14, h, 6, { pos: [x, base + h / 2, z], color: steel });
  }

  const mesh = pb.build(paintMaterial({ roughness: 0.42, metalness: 0.08 }));
  group.add(mesh);
  if (!glow.empty) group.add(new THREE.Mesh(glow.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: true })));
  group.userData.height = roofY + rise;
  return group;
}
