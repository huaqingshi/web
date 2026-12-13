// FoodDishes — the smaller dishes on the table, each its own function:
//   createFoodRiceBowl()     a porcelain bowl heaped with steamed rice
//   createFoodKimchiDish()   a celadon dish of red cabbage kimchi
//   createFoodSoyDish()      a little saucer of soy sauce
//   createFoodChopsticks()   a pair of chopsticks on a ceramic rest
//   createFoodSakeSet()      a flask and two cups for rice wine
// All stand on y = 0; units are 10 cm.
import * as THREE from 'three';
import { makeRng } from '../core/rng.js';
import { PartBuilder } from '../core/geo.js';
import { lathe, rod, ceramic, liquid, liquidDisc } from './TeaParts.js';

// Round, soft shading for lumpy blobs: point each normal away from the centre.
function smoothNormals(geo, lift = 1) {
  const p = geo.attributes.position, n = new Float32Array(p.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i) * lift, p.getZ(i)).normalize(); n[i * 3] = v.x; n[i * 3 + 1] = v.y; n[i * 3 + 2] = v.z; }
  geo.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  return geo;
}

const ring = (pb, r, y, color, tube = 0.008, seg = 36) => pb.add(new THREE.TorusGeometry(r, tube, 4, seg), { pos: [0, y, 0], rot: [Math.PI / 2, 0, 0], color });

export function createFoodRiceBowl({ radius = 0.6, height = 0.52, color = 0xeef0f2, trim = 0x2c4f9e, rice = 0xf8f5ec, seed = 3 } = {}) {
  const R = radius, H = height, group = new THREE.Group();
  group.name = 'FoodRiceBowl';
  const pb = new PartBuilder();
  pb.add(lathe([[0, 0.06], [R * 0.36, 0.06], [R * 0.36, 0], [R * 0.48, 0], [R * 0.5, 0.09], [R * 0.82, H * 0.5], [R, H], [R - 0.03, H], [R * 0.8 - 0.03, H * 0.5], [R * 0.45, 0.14], [0, 0.12]]), { color });
  ring(pb, R - 0.004, H - 0.025, trim, 0.01); ring(pb, R * 0.9, H * 0.72, trim, 0.006); ring(pb, R * 0.5, 0.085, trim, 0.008);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; pb.sphere(0.03, { pos: [Math.cos(a) * R * 0.955, H * 0.86, Math.sin(a) * R * 0.955], scale: [1, 1.3, 0.4], rot: [0, -a + Math.PI / 2, 0], color: trim }, 6, 4); }
  group.add(pb.build(ceramic({ roughness: 0.18 })));
  // rice: a lumpy white mound
  const geo = new THREE.IcosahedronGeometry(R * 0.86, 3), p = geo.attributes.position, rng = makeRng(seed);
  const bump = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!bump.has(key)) bump.set(key, 1 + rng.range(-0.035, 0.035));
    const k = bump.get(key);
    p.setXYZ(i, p.getX(i) * k, Math.max(-0.02, p.getY(i)) * 0.5 * k, p.getZ(i) * k);
  }
  smoothNormals(geo, 1.6);
  const mound = new PartBuilder();
  mound.add(geo, { pos: [0, H * 0.74, 0], color: rice });
  group.add(mound.build(ceramic({ roughness: 0.85, env: 0.15 })));
  group.userData.steam = new THREE.Vector3(0, H + 0.2, 0);
  return group;
}

export function createFoodKimchiDish({ radius = 0.62, color = 0xa9c6b4, chili = 0xc23a1c, cabbage = 0xecd9a4, seed = 7 } = {}) {
  const R = radius, group = new THREE.Group(), rng = makeRng(seed);
  group.name = 'FoodKimchiDish';
  const pb = new PartBuilder();
  pb.add(lathe([[0, 0.03], [R * 0.4, 0.03], [R * 0.4, 0], [R * 0.52, 0], [R * 0.56, 0.05], [R * 0.9, 0.16], [R, 0.22], [R - 0.02, 0.235], [R * 0.86, 0.18], [R * 0.5, 0.09], [0, 0.08]]), { color });
  group.add(pb.build(ceramic({ roughness: 0.2 })));
  const food = new PartBuilder();
  for (let i = 0; i < 16; i++) {                       // folded leaves, stacked into a small heap
    const a = rng() * 6.28, d = rng() * R * 0.42, lvl = 1 - d / (R * 0.5);
    const geo = smoothNormals(new THREE.IcosahedronGeometry(1, 1)), stem = rng() < 0.3;
    food.add(geo, {
      pos: [Math.cos(a) * d, 0.12 + lvl * 0.16 + rng() * 0.05, Math.sin(a) * d],
      rot: [rng.range(-0.6, 0.6), rng() * 6.28, rng.range(-0.6, 0.6)], scale: [rng.range(0.16, 0.24), rng.range(0.03, 0.05), rng.range(0.1, 0.16)],
      color: stem ? new THREE.Color(cabbage).lerp(new THREE.Color(chili), 0.25) : new THREE.Color(chili).multiplyScalar(rng.range(0.8, 1.25)),
    });
  }
  for (let i = 0; i < 8; i++) { const a = rng() * 6.28, d = rng() * R * 0.35; food.cyl(0.02, 0.02, 0.07, 5, { pos: [Math.cos(a) * d, 0.3 + rng() * 0.05, Math.sin(a) * d], rot: [rng() * 3, rng() * 3, 1.3], color: 0x4c9a3a }); }
  for (let i = 0; i < 14; i++) { const a = rng() * 6.28, d = rng() * R * 0.36; food.sphere(0.012, { pos: [Math.cos(a) * d, 0.31 + rng() * 0.04, Math.sin(a) * d], color: 0xf2e6c4 }, 4, 3); }
  group.add(food.build(ceramic({ roughness: 0.3, env: 0.5 })));
  return group;
}

export function createFoodSoyDish({ radius = 0.42, color = 0xf0eee8, soy = 0x1d0d07 } = {}) {
  const R = radius, group = new THREE.Group();
  group.name = 'FoodSoyDish';
  const pb = new PartBuilder();
  pb.add(lathe([[0, 0.02], [R * 0.42, 0.02], [R * 0.42, 0], [R * 0.54, 0], [R * 0.58, 0.04], [R * 0.92, 0.12], [R, 0.16], [R - 0.02, 0.172], [R * 0.86, 0.13], [R * 0.5, 0.07], [0, 0.06]], { segments: 30 }), { color });
  ring(pb, R - 0.012, 0.165, 0x7a2a1a, 0.006, 30);
  group.add(pb.build(ceramic({ roughness: 0.18 })));
  group.add(liquidDisc(R * 0.74, 0.108, liquid(soy, { glow: 0.02, roughness: 0.03, env: 1.6 }), 24));
  return group;
}

export function createFoodChopsticks({ length = 2.3, color = 0x2a1712, tip = 0x8a2a1a, rest = 0xa9c6b4 } = {}) {
  const pb = new PartBuilder(), L = length;
  // the rest: a small ceramic bar with a dip
  pb.box(0.42, 0.06, 0.16, { pos: [L * 0.28, 0.03, 0], color: rest });
  for (const s of [-1, 1]) pb.sphere(0.05, { pos: [L * 0.28 + s * 0.17, 0.065, 0], scale: [1, 0.8, 1.6], color: rest });
  for (const s of [-1, 1]) {
    const z = s * 0.055;
    rod(pb, [-L / 2, 0.022, z * 1.6], [L * 0.2, 0.075, z * 1.1], 0.018, 0.03, color, 6);
    rod(pb, [L * 0.2, 0.075, z * 1.1], [L / 2, 0.102, z], 0.03, 0.036, color, 6);
    rod(pb, [-L / 2 - 0.001, 0.022, z * 1.6], [-L / 2 + 0.3, 0.033, z * 1.5], 0.019, 0.022, tip, 6);
  }
  const m = pb.build(ceramic({ roughness: 0.22, env: 0.8 }));
  m.name = 'FoodChopsticks';
  return m;
}

export function createFoodSakeSet({ color = 0xd9d4c6, glaze = 0x35506a, cups = 2 } = {}) {
  const group = new THREE.Group();
  group.name = 'FoodSakeSet';
  const pb = new PartBuilder();
  const flask = [[0, 0.02], [0.14, 0.02], [0.14, 0], [0.22, 0], [0.3, 0.1], [0.33, 0.32], [0.3, 0.55], [0.17, 0.74], [0.105, 0.84], [0.1, 0.93], [0.15, 1.0], [0.135, 1.005], [0.085, 0.94], [0.085, 0.84], [0, 0.8]];
  pb.add(lathe(flask, { segments: 30, colorAt: (j, [, y]) => (y > 0.5 ? glaze : color) }));
  const cupProfile = [[0, 0.02], [0.08, 0.02], [0.08, 0], [0.12, 0], [0.13, 0.03], [0.2, 0.17], [0.21, 0.2], [0.195, 0.2], [0.17, 0.15], [0.1, 0.06], [0, 0.05]];
  const spots = [[0.55, 0.25], [0.42, -0.4], [-0.5, 0.35]].slice(0, cups);
  for (const [x, z] of spots) pb.add(lathe(cupProfile, { segments: 20, colorAt: (j) => (j >= 5 && j <= 7 ? glaze : color) }), { pos: [x, 0, z] });
  group.add(pb.build(ceramic({ roughness: 0.3 })));
  const wine = liquid(0xe8e6da, { glow: 0.05, roughness: 0.04, env: 1.0, transparent: true, opacity: 0.75 });
  for (const [x, z] of spots) { const d = liquidDisc(0.165, 0.15, wine, 16); d.position.x = x; d.position.z = z; group.add(d); }
  return group;
}
