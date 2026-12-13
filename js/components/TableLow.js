// TableLow — the low wooden table everything sits on, and the floor cushions around it.
//   createTableLow({ width: 10, depth: 6.6, height: 3.3 })   userData.top = height of the table top
//   createTableCushion({ size: 5.4, color: 0x27365c })       a square zabuton
// Units are 10 cm (the table is 1 m long and 33 cm high).
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { woodMaterial, paintMaterial } from '../core/materials.js';

export function createTableLow({ width = 10, depth = 6.6, height = 3.3, thickness = 0.42, color = 0xb07a48, legShade = 0.75 } = {}) {
  const pb = new PartBuilder();
  const W = width, D = depth, T = thickness, y = height - T;
  const tint = (k) => new THREE.Color(k, k, k), legs = tint(legShade); // the wood colour comes from the material; parts only shade it
  // top: three boards with a slightly darker breadboard end on each side
  const bw = (D - 0.02) / 3;
  for (let i = 0; i < 3; i++) pb.box(W - 0.9, T, bw - 0.012, { pos: [0, y + T / 2, -D / 2 + (i + 0.5) * bw + 0.01], color: tint(i === 1 ? 1 : 0.93), tile: 3.2 });
  for (const s of [-1, 1]) pb.box(0.45, T, D, { pos: [s * (W / 2 - 0.225), y + T / 2, 0], color: tint(0.84), tile: 3.2 });
  // legs and stretchers, set in from the edge
  const lx = W / 2 - 0.9, lz = D / 2 - 0.7;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) pb.box(0.62, y, 0.62, { pos: [sx * lx, y / 2, sz * lz], color: legs, tile: 2.4 });
  for (const sz of [-1, 1]) pb.box(lx * 2, 0.5, 0.26, { pos: [0, y - 0.25, sz * lz], color: legs, tile: 2.4 });
  for (const sx of [-1, 1]) pb.box(0.26, 0.5, lz * 2, { pos: [sx * lx, y - 0.25, 0], color: legs, tile: 2.4 });
  for (const sx of [-1, 1]) pb.box(0.4, 0.26, lz * 2, { pos: [sx * lx, 0.5, 0], color: legs, tile: 2.4 });
  const table = pb.build(woodMaterial(color, { roughness: 0.42 }));
  table.name = 'TableLow';
  table.userData.top = height;
  table.userData.size = { width: W, depth: D, height };
  return table;
}

export function createTableCushion({ size = 5.4, height = 0.75, color = 0x3a4f86, tuft = 0xd9c9a0 } = {}) {
  const geo = new THREE.BoxGeometry(size, height, size, 12, 3, 12), p = geo.attributes.position, h = size / 2;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / h, z = p.getZ(i) / h;
    const edge = Math.max(Math.abs(x), Math.abs(z)), corner = Math.abs(x * z);
    const puff = (1 - edge ** 4) * (1 - 0.35 * Math.exp(-(x * x + z * z) * 14));      // plump, dimpled at the centre tuft
    const pull = 1 - 0.05 * corner;
    p.setXYZ(i, p.getX(i) * pull, p.getY(i) * (0.3 + 0.9 * puff) + height * 0.5, p.getZ(i) * pull);
  }
  geo.computeVertexNormals();
  const pb = new PartBuilder();
  pb.add(geo, { color });
  pb.sphere(0.12, { pos: [0, height * 0.82, 0], scale: [1, 0.5, 1], color: tuft }, 8, 5);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) pb.sphere(0.1, { pos: [sx * h * 0.93, height * 0.5, sz * h * 0.93], color: tuft }, 6, 4);
  const cushion = pb.build(paintMaterial({ roughness: 0.95 }));
  cushion.name = 'TableCushion';
  return cushion;
}
