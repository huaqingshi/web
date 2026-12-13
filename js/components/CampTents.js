// CampTents — a railroad work camp: canvas A-frame tents (some lit from inside), a cooking fire with
// a pot on a tripod and a tea kettle, baskets on carrying poles, black-powder kegs, crates and cordwood.
// Stands on flat ground at y = 0, centred on the origin.
//
//   createWorkCamp({ tents: 9, radius: 12, light: true })
//   group.userData.fire  → position of the cooking fire (local), handy for a hotspot marker
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { makeRng } from '../core/rng.js';
import { createFire } from './Fire.js';

// An A-frame tent as one geometry: ridge along X, door at the +X end.
function tentGeometry(L, W, H) {
  const a = L / 2, b = W / 2;
  const P = [[-a, 0, -b], [a, 0, -b], [a, 0, b], [-a, 0, b], [-a, H, 0], [a, H, 0]];
  const tris = [[0, 4, 5], [0, 5, 1], [3, 2, 5], [3, 5, 4], [0, 3, 4], [1, 5, 2]];
  const pos = [];
  for (const t of tris) for (const i of t) pos.push(...P[i]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

export function createWorkCamp({
  tents = 9,
  radius = 12,
  canvas = 0xd8cfba,
  litFraction = 0.45,     // share of tents with a lamp burning inside
  light = true,           // real light from the cooking fire
  secondFire = true,
  snow = true,
  seed = 31,
} = {}) {
  const group = new THREE.Group();
  group.name = 'WorkCamp';
  const rng = makeRng(seed);
  const dim = new PartBuilder(), lit = new PartBuilder(), props = new PartBuilder();

  // tents in two loose rows around the fire, doors turned toward it
  const spots = [];
  for (let i = 0; i < tents; i++) {
    const a = (i / tents) * Math.PI * 1.5 + 0.6 + rng.range(-0.12, 0.12);
    const r = radius * (i % 2 ? 0.95 : 0.62) + rng.range(-0.8, 0.8);
    spots.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, yaw: Math.atan2(Math.sin(a), -Math.cos(a)) + rng.range(-0.3, 0.3) });
  }
  spots.forEach((s, i) => {
    const L = rng.range(3.6, 4.4), W = rng.range(2.8, 3.2), H = rng.range(2.1, 2.5);
    const isLit = rng() < litFraction;
    const tone = new THREE.Color(canvas).multiplyScalar(rng.range(0.82, 1.05));
    (isLit ? lit : dim).add(tentGeometry(L, W, H), { pos: [s.x, 0, s.z], rot: [0, s.yaw, 0], color: tone });
    // door flap (dark slit) and ridge pole
    const dx = Math.cos(s.yaw), dz = -Math.sin(s.yaw);
    props.box(0.05, H * 0.72, 0.5, { pos: [s.x + dx * (L / 2 + 0.03), H * 0.36, s.z + dz * (L / 2 + 0.03)], rot: [0, s.yaw, 0], color: isLit ? 0x4a2a12 : 0x1c1814 });
    props.cyl(0.05, 0.05, L + 0.5, 5, { pos: [s.x, H + 0.02, s.z], rot: [0, s.yaw, Math.PI / 2], color: 0x4a3a2c });
    if (snow && i % 3 !== 1) props.box(L * 0.8, 0.1, 0.5, { pos: [s.x, H - 0.06, s.z], rot: [0, s.yaw, 0], color: 0xeef3fa });
  });

  // cooking fire: stones, logs, tripod with an iron pot, and a kettle keeping warm on a stone
  const F = new THREE.Vector3(0.5, 0, 0.5);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; props.add(new THREE.DodecahedronGeometry(0.26, 0), { pos: [F.x + Math.cos(a) * 0.85, 0.12, F.z + Math.sin(a) * 0.85], rot: [a, a * 2, 0], color: 0x5c5d66 }); }
  for (let i = 0; i < 4; i++) props.cyl(0.09, 0.1, 1.3, 5, { pos: [F.x, 0.18, F.z], rot: [0, (i / 4) * Math.PI, Math.PI / 2 - 0.15], color: 0x3a2a1e });
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.4; props.cyl(0.035, 0.035, 2.5, 5, { pos: [F.x + Math.cos(a) * 0.55, 1.1, F.z + Math.sin(a) * 0.55], rot: [Math.sin(a) * 0.48, 0, -Math.cos(a) * 0.48], color: 0x2c2a2c }); }
  props.cyl(0.36, 0.3, 0.42, 10, { pos: [F.x, 1.0, F.z], color: 0x1b1b1e });             // pot
  props.cyl(0.015, 0.015, 1.0, 4, { pos: [F.x, 1.7, F.z], color: 0x2c2a2c });            // its chain
  props.add(new THREE.DodecahedronGeometry(0.35, 0), { pos: [F.x + 1.35, 0.14, F.z - 0.5], scale: [1.3, 0.5, 1.1], color: 0x66676f });
  props.sphere(0.2, { pos: [F.x + 1.35, 0.46, F.z - 0.5], scale: [1, 0.85, 1], color: 0x3c3a3a }, 8, 6); // kettle
  props.cyl(0.03, 0.05, 0.3, 5, { pos: [F.x + 1.58, 0.52, F.z - 0.5], rot: [0, 0, -0.9], color: 0x3c3a3a });
  props.box(0.9, 0.06, 0.5, { pos: [F.x - 1.5, 0.34, F.z + 1.0], rot: [0, 0.4, 0], color: 0x7a5c40 }); // low bench with bowls
  for (let i = 0; i < 4; i++) props.cyl(0.1, 0.06, 0.08, 7, { pos: [F.x - 1.75 + i * 0.17, 0.41, F.z + 0.9 + i * 0.07], color: 0xe6e2d6 });

  // baskets on carrying poles
  const basket = (x, z, yaw) => {
    const dx = Math.cos(yaw) * 0.85, dz = -Math.sin(yaw) * 0.85;
    props.cyl(0.03, 0.03, 2.0, 5, { pos: [x, 0.62, z], rot: [0, yaw, Math.PI / 2], color: 0x8a6c44 });
    for (const k of [-1, 1]) props.cyl(0.34, 0.24, 0.46, 9, { pos: [x + dx * k, 0.23, z + dz * k], color: k > 0 ? 0xb89862 : 0xa88852 });
  };
  basket(-3.2, 2.6, 0.5); basket(3.6, 3.4, -0.7); basket(-1.2, -3.6, 1.3);

  // black-powder kegs, stacked well away from the fire
  const K = new THREE.Vector3(radius * 0.55, 0, -radius * 0.5);
  for (let i = 0; i < 7; i++) {
    const row = i < 4 ? 0 : 1, col = i < 4 ? i : i - 4;
    const x = K.x + col * 0.62 + row * 0.31, y = 0.33 + row * 0.56, z = K.z + (i % 2) * 0.05;
    props.cyl(0.26, 0.26, 0.64, 9, { pos: [x, y, z], rot: [Math.PI / 2, 0, 0], color: 0x4a3a2c });
    props.cyl(0.275, 0.275, 0.07, 9, { pos: [x, y, z - 0.2], rot: [Math.PI / 2, 0, 0], color: 0x18181a });
    props.cyl(0.275, 0.275, 0.07, 9, { pos: [x, y, z + 0.2], rot: [Math.PI / 2, 0, 0], color: 0x18181a });
  }
  props.box(3.0, 0.08, 1.4, { pos: [K.x + 0.95, 1.3, K.z], rot: [0.12, 0, 0], color: 0x8d8674 }); // tarpaulin
  // crates, sacks of rice, cordwood
  for (let i = 0; i < 5; i++) props.box(0.9, 0.6, 0.7, { pos: [-radius * 0.5 + (i % 3) * 0.95, 0.3 + Math.floor(i / 3) * 0.6, -radius * 0.55 + (i % 2) * 0.1], rot: [0, 0.2, 0], color: [0x7a5c40, 0x6a4e36, 0x8a6a48][i % 3] });
  for (let i = 0; i < 6; i++) props.sphere(0.36, { pos: [-radius * 0.5 + 3.2 + (i % 3) * 0.6, 0.22 + Math.floor(i / 3) * 0.3, -radius * 0.55 + 0.2], scale: [1.2, 0.6, 0.8], color: 0xcfc4a6 }, 7, 5);
  for (let i = 0; i < 30; i++) props.cyl(0.09, 0.1, 1.1, 5, { pos: [-4.2 + (i % 10) * 0.21, 0.1 + Math.floor(i / 10) * 0.19, 5.2 + (rng() - 0.5) * 0.1], rot: [Math.PI / 2, 0, 0], color: [0x8a6a48, 0x74583c, 0x9a7850][i % 3] });

  const cloth = paintMaterial({ roughness: 1, side: THREE.DoubleSide, flatShading: true });
  if (!dim.empty) group.add(dim.build(cloth));
  if (!lit.empty) { // canvas glowing with lamplight
    const m = lit.build(paintMaterial({ roughness: 1, side: THREE.DoubleSide, flatShading: true, emissive: 0xff9a3c, emissiveIntensity: 0.75 }));
    group.add(m);
  }
  group.add(props.build(paintMaterial({ roughness: 0.9 })));

  const fire = createFire({ size: 0.75, light, intensity: 90, distance: 46, smokeColor: 0x8a8c98, wind: [-2.5, 0, 1.2] });
  fire.position.copy(F).setY(0.1);
  group.add(fire);
  if (secondFire) {
    const f2 = createFire({ size: 0.5, light: false, smoke: false });
    f2.position.set(-radius * 0.7, 0.05, radius * 0.45);
    group.add(f2);
  }
  group.userData.fire = F.clone().setY(1.2);
  group.userData.kegs = K.clone().setY(1);
  return group;
}
