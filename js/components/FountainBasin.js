// FountainBasin — dry fountain basins for the Yuanmingyuan ruins.
//   createShellBasin()      a scalloped stone pool with a rain puddle in it (the Great Fountain's basin)
//   createZodiacFountain()  the Haiyantang water-clock: a shell basin, a carved back wall and two rows
//                           of six plinths — empty, because the twelve bronze animal heads are gone
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { ruinStoneMaterial } from './RuinStone.js';
import { makeRng } from '../core/rng.js';

const MARBLE = 0xffffff, SHADE = 0xcfc8ba, BREAK = 0xa39a8c, DARK = 0x8a8276;

// a low wall running round a scalloped outline (lobes bulge outward like a shell or a flower)
function basinGeometry({ radius = 6, lobes = 8, height = 0.9, thickness = 0.7, depth = 0.25, segments = 96 } = {}) {
  const profile = (k) => [[radius * k - thickness, 0], [radius * k - thickness, height], [radius * k, height], [radius * k + depth * 0.5, height * 0.4], [radius * k + depth, 0]];
  const pos = [], uv = [], idx = [], P = 5;
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2, k = 1 + 0.1 * Math.abs(Math.cos((lobes * a) / 2)) - 0.05;
    profile(k).forEach(([r, y], j) => { pos.push(Math.cos(a) * r, y, Math.sin(a) * r); uv.push((i / segments) * lobes, j / (P - 1)); });
    if (i < segments) for (let j = 0; j < P - 1; j++) { const p = i * P + j, q = p + P; idx.push(p, p + 1, q, p + 1, q + 1, q); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function puddle(radius, y) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(radius, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xb9c2c8, transparent: true, opacity: 0.5, depthWrite: false, fog: true }));
  m.position.y = y;
  m.scale.set(1, 1, 0.7);
  m.renderOrder = 2;
  return m;
}

export function createShellBasin({ radius = 7, lobes = 8, height = 0.9, water = true } = {}) {
  const group = new THREE.Group();
  group.name = 'ShellBasin';
  const pb = new PartBuilder();
  pb.add(basinGeometry({ radius, lobes, height }), { color: MARBLE });
  pb.cyl(radius * 0.99, radius * 0.99, 0.12, 40, { pos: [0, 0.06, 0], color: DARK, tile: 4 });            // floor
  pb.cyl(0.9, 1.2, 0.8, 10, { pos: [0, 0.4, 0], color: SHADE, tile: 2 });                                  // stump of the central jet
  pb.cyl(0.5, 0.7, 0.5, 8, { pos: [0.1, 0.95, 0], rot: [0.2, 0, 0.1], color: BREAK });
  group.add(pb.build(ruinStoneMaterial('plain')));
  if (water) group.add(puddle(radius * 0.62, 0.15));
  return group;
}

export function createZodiacFountain({ seed = 4 } = {}) {
  const group = new THREE.Group();
  group.name = 'ZodiacFountain';
  const rng = makeRng(seed);
  const plain = new PartBuilder(), carved = new PartBuilder();
  // terrace and central shell basin
  plain.box(22, 0.4, 15, { pos: [0, 0.2, 3.5], color: DARK, tile: 4 });
  plain.add(basinGeometry({ radius: 3.1, lobes: 9, height: 0.8, thickness: 0.5 }), { pos: [0, 0.4, 2.4], color: MARBLE });
  plain.cyl(3.05, 3.05, 0.1, 30, { pos: [0, 0.46, 2.4], color: DARK, tile: 3 });
  // back wall with a great carved shell, broken off above
  carved.box(8.5, 3.6, 1.0, { pos: [0, 2.2, -2.4], color: MARBLE, tile: 3.6 });
  plain.box(9.2, 0.4, 1.4, { pos: [0, 4.2, -2.4], rot: [0, 0, 0.012], color: SHADE, tile: 3 });
  plain.box(3.2, 1.4, 1.0, { pos: [-2.2, 5.1, -2.4], rot: [0, 0, 0.16], color: BREAK, tile: 3 });
  plain.sphere(1.6, { pos: [0, 2.3, -1.82], scale: [1.5, 1.05, 0.26], color: MARBLE }, 14, 10);
  for (const s of [-1, 1]) carved.box(1.3, 2.4 - (s > 0 ? 0.9 : 0), 1.0, { pos: [s * 5.2, 1.6 - (s > 0 ? 0.45 : 0), -2.2], color: SHADE, tile: 2.4 });
  // twelve plinths in two splayed rows, six a side — each with an empty socket where a bronze head sat
  const plinths = [];
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    const x = s * (3.7 + i * 1.25), z = 1.0 + i * 1.55, yaw = s * 0.42, h = 1.15 + rng.range(-0.04, 0.04);
    plain.box(1.0, h, 1.0, { pos: [x, 0.4 + h / 2, z], rot: [0, yaw, 0], color: MARBLE, tile: 2 });
    plain.box(1.22, 0.2, 1.22, { pos: [x, 0.4 + h + 0.1, z], rot: [0, yaw, 0], color: SHADE, tile: 2 });
    plain.add(new THREE.DodecahedronGeometry(0.42, 0), { pos: [x, 0.4 + h + 0.42, z], rot: [rng() * 3, rng() * 3, 0], scale: [1, 0.8, 1], color: SHADE });
    plain.cyl(0.13, 0.13, 0.1, 8, { pos: [x, 0.4 + h + 0.78, z], color: 0x2a2622 });
    plinths.push(new THREE.Vector3(x, 0.4 + h + 0.8, z));
  }
  group.add(plain.build(ruinStoneMaterial('plain')), carved.build(ruinStoneMaterial('carved')));
  group.add(puddle(1.9, 0.56).translateZ(2.4));
  group.userData.plinths = plinths;
  return group;
}
