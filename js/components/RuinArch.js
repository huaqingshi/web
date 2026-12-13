// RuinArch — the two best-known stone remains of the Great Fountain (Dashuifa) at Yuanmingyuan:
//   createRuinArch()      the arched fountain screen with its scrolls and broken wings (faces +Z)
//   createStoneScreens()  the row of carved screens behind the emperor's viewing seat (Guanshuifa)
// Each is three draw calls (plain, fluted and carved stone).
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { ruinStoneMaterial } from './RuinStone.js';
import { makeRng } from '../core/rng.js';

const MARBLE = 0xffffff, SHADE = 0xcfc8ba, BREAK = 0xa39a8c, DARK = 0x8a8276;
const finish = (group, plain, fluted, carved) => {
  if (!plain.empty) group.add(plain.build(ruinStoneMaterial('plain')));
  if (!fluted.empty) group.add(fluted.build(ruinStoneMaterial('fluted')));
  if (!carved.empty) group.add(carved.build(ruinStoneMaterial('carved')));
  return group;
};

export function createRuinArch({ width = 19, seed = 5 } = {}) {
  const group = new THREE.Group();
  group.name = 'RuinArch';
  const rng = makeRng(seed);
  const plain = new PartBuilder(), fluted = new PartBuilder(), carved = new PartBuilder();
  const W = width, Y0 = 1.2, PIER = 5.4, RO = 4.3, RI = 2.3, YC = Y0 + PIER + 0.5;

  // stepped base
  plain.box(W, 0.5, 5.4, { pos: [0, 0.25, 0], color: DARK, tile: 4 });
  plain.box(W - 1, 0.7, 4.4, { pos: [0, 0.85, 0], color: SHADE, tile: 4 });

  // piers with engaged half-columns, and their imposts
  for (const s of [-1, 1]) {
    carved.box(2.0, PIER, 2.4, { pos: [s * 3.3, Y0 + PIER / 2, 0], color: MARBLE, tile: 2.6 });
    fluted.cyl(0.42, 0.48, PIER, 12, { pos: [s * 3.3, Y0 + PIER / 2, 1.25], color: MARBLE, tile: 2.4 });
    plain.box(2.6, 0.5, 3.1, { pos: [s * 3.3, Y0 + PIER + 0.25, 0], color: MARBLE, tile: 3 });
  }
  // the arch ring
  const shape = new THREE.Shape();
  shape.moveTo(RO, 0); shape.absarc(0, 0, RO, 0, Math.PI, false); shape.lineTo(-RI, 0); shape.absarc(0, 0, RI, Math.PI, 0, true); shape.closePath();
  const ring = new THREE.ExtrudeGeometry(shape, { depth: 2.2, bevelEnabled: false, curveSegments: 18 });
  ring.translate(0, 0, -1.1);
  const uv = ring.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 3);
  plain.add(ring, { pos: [0, YC, 0], color: MARBLE });
  plain.box(0.95, 2.4, 2.6, { pos: [0, YC + (RI + RO) / 2, 0], color: SHADE, tile: 2 });                 // keystone
  // the niche: a recessed carved wall and a shell above it
  carved.box(4.7, PIER + RI + 0.4, 0.6, { pos: [0, Y0 + (PIER + RI + 0.4) / 2, -0.7], color: SHADE, tile: 4.6 });
  plain.sphere(2.15, { pos: [0, YC + 0.1, -0.42], scale: [1, 1, 0.24], color: MARBLE }, 16, 10);
  for (let i = 0; i < 9; i++) {                                                                          // shell ribs
    const a = (i / 8) * Math.PI;
    plain.box(0.09, 2.0, 0.1, { pos: [Math.cos(a) * 1.0, YC + 0.1 + Math.sin(a) * 1.0, 0.1], rot: [0, 0, a - Math.PI / 2], color: SHADE });
  }
  // attic over the arch, then what is left of the broken pediment
  carved.box(9.8, 1.3, 2.4, { pos: [0, YC + RO + 0.65, 0], color: MARBLE, tile: 2.4 });
  plain.box(10.4, 0.4, 3.0, { pos: [0, YC + RO + 1.5, 0], color: SHADE, tile: 3 });
  plain.box(3.4, 1.5, 2.0, { pos: [-2.9, YC + RO + 2.5, 0], rot: [0, 0, 0.22], color: MARBLE, tile: 3 });
  plain.box(1.3, 0.8, 2.0, { pos: [-0.5, YC + RO + 2.9, 0], rot: [0, 0, 0.5], color: BREAK, tile: 3 });
  plain.box(1.4, 0.7, 2.0, { pos: [3.6, YC + RO + 2.0, 0], rot: [0, 0, -0.12], color: BREAK, tile: 3 });
  plain.cyl(0.26, 0.42, 0.5, 8, { pos: [-4.5, YC + RO + 1.95, 0], color: SHADE });                        // urn finial (one survives)
  plain.sphere(0.52, { pos: [-4.5, YC + RO + 2.6, 0], scale: [1, 1.15, 1], color: MARBLE }, 10, 8);
  plain.cone(0.2, 0.6, 6, { pos: [-4.5, YC + RO + 3.4, 0], color: SHADE });

  // great scrolls leaning on the piers
  for (const s of [-1, 1]) {
    const big = new THREE.TorusGeometry(1.45, 0.4, 8, 22, Math.PI * 1.55);
    plain.add(big, { pos: [s * 5.75, Y0 + 1.5, 0.1], rot: [0, s > 0 ? Math.PI : 0, s > 0 ? 0.3 : 0.3], scale: [1, 1, 1.5], color: MARBLE });
    const small = new THREE.TorusGeometry(0.85, 0.3, 8, 18, Math.PI * 1.5);
    plain.add(small, { pos: [s * 5.1, Y0 + 3.9, 0.1], rot: [0, s > 0 ? Math.PI : 0, 2.4], scale: [1, 1, 1.5], color: SHADE });
  }

  // side wings: walls of uneven height with attached columns
  for (const s of [-1, 1]) {
    const heights = s < 0 ? [4.9, 4.1, 4.4, 2.8, 1.5] : [4.3, 2.7, 3.3, 1.2];
    heights.forEach((h, k) => {
      const x = s * (7.4 + k * 1.15);
      if (Math.abs(x) > W / 2 - 0.3) return;
      (k % 2 ? plain : carved).box(1.15, h, 1.6, { pos: [x, Y0 + h / 2, -0.1], rot: [0, 0, rng.range(-0.012, 0.012)], color: k % 2 ? SHADE : MARBLE, tile: 2.3 });
      plain.box(1.2, 0.22, 1.7, { pos: [x, Y0 + h + 0.05, -0.1], rot: [0, 0, rng.range(-0.1, 0.1)], color: BREAK, tile: 2 });
    });
    const colH = s < 0 ? 6.4 : 3.6;
    fluted.cyl(0.44, 0.52, colH, 14, { pos: [s * 6.8, Y0 + colH / 2, 0.9], color: MARBLE, tile: 2.4 });
    plain.box(1.5, 0.5, 1.5, { pos: [s * 6.8, Y0 + 0.25, 0.9], color: SHADE, tile: 2 });
    if (s < 0) {
      carved.cyl(0.82, 0.5, 0.9, 10, { pos: [s * 6.8, Y0 + colH + 0.45, 0.9], color: MARBLE, tile: 2 });
      plain.box(1.7, 0.3, 1.7, { pos: [s * 6.8, Y0 + colH + 1.05, 0.9], color: MARBLE, tile: 2 });
    } else plain.cyl(0.36, 0.44, 0.4, 10, { pos: [s * 6.8, Y0 + colH + 0.1, 0.9], rot: [0.35, 1, 0], color: BREAK });
  }
  // pieces that came down
  carved.box(3.0, 1.2, 1.8, { pos: [5.2, 0.5, 5.0], rot: [0.12, 0.5, 0.06], color: SHADE, tile: 2.4 });
  fluted.cyl(0.46, 0.46, 2.6, 12, { pos: [-6.5, 0.42, 5.6], rot: [0, 0.4, Math.PI / 2], color: SHADE, tile: 2.4 });

  group.userData.top = new THREE.Vector3(0, YC + RO + 2, 0);
  return finish(group, plain, fluted, carved);
}

export function createStoneScreens({ count = 5, width = 2.7, height = 3.9, spread = 3.3, seed = 9 } = {}) {
  const group = new THREE.Group();
  group.name = 'StoneScreens';
  const rng = makeRng(seed);
  const plain = new PartBuilder(), fluted = new PartBuilder(), carved = new PartBuilder();
  const span = (count - 1) * spread;
  plain.box(span + 9, 0.6, 7, { pos: [0, 0.3, 0.6], color: DARK, tile: 4 });
  plain.box(span + 6, 0.3, 5, { pos: [0, 0.75, 0.2], color: SHADE, tile: 4 });
  for (let i = 0; i < count; i++) {
    const u = i - (count - 1) / 2, x = u * spread, z = -Math.abs(u) * 0.5, yaw = -u * 0.1, h = height - Math.abs(u) * 0.35;
    plain.box(width + 0.3, 0.6, 0.95, { pos: [x, 1.2, z], rot: [0, yaw, 0], color: SHADE, tile: 3 });
    carved.box(width, h, 0.55, { pos: [x, 1.5 + h / 2, z], rot: [0, yaw, rng.range(-0.01, 0.01)], color: MARBLE, tile: width });
    plain.box(width + 0.35, 0.3, 0.85, { pos: [x, 1.5 + h + 0.15, z], rot: [0, yaw, 0], color: MARBLE, tile: 3 });
    if (i !== 1) plain.cyl(0.02, width * 0.56, 0.9, 4, { pos: [x, 1.5 + h + 0.75, z], rot: [0, yaw + Math.PI / 4, 0], scale: [1, 1, 0.42], color: SHADE }); // one cresting is missing
  }
  for (const s of [-1, 1]) { // the two small stone pyramids at the ends
    const x = s * (span / 2 + 3.2);
    plain.box(1.6, 1.3, 1.6, { pos: [x, 1.55, -0.6], color: SHADE, tile: 3 });
    plain.cyl(0.08, 0.95, s < 0 ? 3.4 : 2.1, 4, { pos: [x, 2.2 + (s < 0 ? 1.7 : 1.05), -0.6], rot: [0, Math.PI / 4, 0], color: s < 0 ? MARBLE : BREAK });
  }
  return finish(group, plain, fluted, carved);
}
