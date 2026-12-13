// RailLocomotive — a wood-burning "American" type (4-4-0) steam locomotive of the 1860s with its
// tender, plus flat cars: balloon smokestack, cowcatcher, oil headlamp, brass domes, red wheels.
// Faces +X; the top of the rails is y = 0. Dimensions are in metres; use `scale` to enlarge.
//
//   createRailLocomotive({ cars: ['timber', 'rails'], smoke: true, lampLight: true })
//   group.userData.length → total length of the train (after scaling)
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { createGlow, createPlume } from '../core/atmosphere.js';

const HOT = (r, g, b) => new THREE.Color(r, g, b); // brighter-than-white colours for the glow mesh

function wheel(pb, x, y, z, r, color, thick = 0.13) {
  pb.cyl(r, r, thick, 14, { pos: [x, y, z], rot: [Math.PI / 2, 0, 0], color });
  pb.cyl(r * 0.28, r * 0.28, thick + 0.08, 8, { pos: [x, y, z], rot: [Math.PI / 2, 0, 0], color: 0x2a2624 });
}

// A flat car and its load, appended to `pb` with its front coupling at x = x0 (extends toward -X).
function flatCar(pb, x0, gauge, load, rng) {
  const L = 7.6, cx = x0 - L / 2 - 0.35;
  pb.box(L, 0.22, 2.3, { pos: [cx, 1.02, 0], color: 0x5a4232 });
  pb.box(L - 0.4, 0.26, 0.3, { pos: [cx, 0.8, 0.55], color: 0x2e2a28 });
  pb.box(L - 0.4, 0.26, 0.3, { pos: [cx, 0.8, -0.55], color: 0x2e2a28 });
  pb.box(0.7, 0.16, 0.16, { pos: [x0 - 0.1, 0.86, 0], color: 0x24211f }); // coupling
  for (const bx of [cx - L * 0.3, cx + L * 0.3]) for (const dx of [-0.55, 0.55]) for (const s of [-1, 1]) wheel(pb, bx + dx, 0.42, (s * gauge) / 2, 0.42, 0x3a3532);
  for (const sx of [-3.2, -1.1, 1.1, 3.2]) for (const s of [-1, 1]) pb.box(0.12, 1.0, 0.12, { pos: [cx + sx, 1.6, s * 1.1], color: 0x4a382c }); // stakes
  if (load === 'rails') {
    for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) pb.box(L - 0.9, 0.11, 0.09, { pos: [cx, 1.2 + j * 0.13, -0.72 + i * 0.24 + j * 0.05], color: j ? 0x5a5752 : 0x4c4a47 });
    pb.box(1.4, 0.5, 1.0, { pos: [cx + 2.4, 1.62, 0], color: 0x6b4f38 });               // keg of spikes crate
  } else if (load === 'timber') {
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5 - j; i++) pb.box(L - 0.8 - rng() * 0.6, 0.3, 0.3, { pos: [cx + (rng() - 0.5) * 0.3, 1.28 + j * 0.31, -0.72 + j * 0.17 + i * 0.36], color: [0x8a6a48, 0x7a5c40, 0x96744e][(i + j) % 3] });
    pb.box(L - 1.6, 0.08, 1.7, { pos: [cx, 2.2, 0], color: 0xe6edf6 });                 // snow on the load
  } else { // ties and barrels
    for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) pb.box(0.24, 0.2, 2.0, { pos: [cx - 2.9 + k * 0.3, 1.23 + j * 0.21, 0], color: 0x4a382c });
    for (let k = 0; k < 5; k++) pb.cyl(0.36, 0.36, 0.95, 9, { pos: [cx - 0.6 + (k % 3) * 0.85, 1.6, k < 3 ? -0.5 : 0.45], color: k % 2 ? 0x7a5a3c : 0x6a4c32 });
  }
  return L + 0.7;
}

export function createRailLocomotive({
  gauge = 2.0 / 1.35,       // in metres; matches RailTrack's default gauge at scale 1.35
  scale = 1.35,
  boiler = 0x1f3a34,        // Russia-iron green-black
  cab = 0x7c2f22,           // varnished red-brown
  brass = 0xc9a24a,
  wheels = 0xa0291f,
  cars = ['timber', 'rails'],
  smoke = true,
  steam = true,
  lampLight = true,         // a real light on the headlamp (set false on slow machines)
  seed = 5,
} = {}) {
  const group = new THREE.Group();
  group.name = 'RailLocomotive';
  const pb = new PartBuilder(), glow = new PartBuilder();
  let s = seed; const rng = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const black = 0x1d1c1e, hz = gauge / 2;

  // frame, boiler, smokebox
  pb.box(7.4, 0.16, 1.5, { pos: [0.5, 1.12, 0], color: black });
  pb.cyl(0.62, 0.62, 4.5, 16, { pos: [0.75, 1.98, 0], rot: [0, 0, Math.PI / 2], color: boiler });
  for (const bx of [-0.9, 0.3, 1.5, 2.6]) pb.cyl(0.64, 0.64, 0.07, 16, { pos: [bx, 1.98, 0], rot: [0, 0, Math.PI / 2], color: brass });
  pb.cyl(0.67, 0.67, 0.95, 16, { pos: [3.4, 1.98, 0], rot: [0, 0, Math.PI / 2], color: black });
  pb.cyl(0.5, 0.5, 0.06, 14, { pos: [3.9, 1.98, 0], rot: [0, 0, Math.PI / 2], color: 0x2c2a2c });
  pb.box(0.9, 0.86, 1.3, { pos: [3.4, 1.0, 0], color: black });                          // saddle
  // firebox under the cab
  pb.box(1.5, 1.2, 1.35, { pos: [-1.5, 1.7, 0], color: black });
  // balloon stack
  pb.cyl(0.2, 0.24, 0.6, 10, { pos: [3.4, 2.92, 0], color: black });
  pb.cyl(0.66, 0.2, 0.95, 12, { pos: [3.4, 3.68, 0], color: black });
  pb.cyl(0.5, 0.66, 0.3, 12, { pos: [3.4, 4.3, 0], color: black });
  pb.cyl(0.52, 0.52, 0.05, 12, { pos: [3.4, 4.46, 0], color: brass });
  // domes, bell, whistle
  pb.cyl(0.26, 0.3, 0.5, 10, { pos: [2.0, 2.8, 0], color: boiler });
  pb.sphere(0.27, { pos: [2.0, 3.05, 0], color: brass }, 10, 6);
  pb.cyl(0.33, 0.36, 0.6, 10, { pos: [0.1, 2.86, 0], color: brass });
  pb.sphere(0.34, { pos: [0.1, 3.16, 0], color: brass }, 10, 6);
  pb.box(0.06, 0.5, 0.5, { pos: [1.1, 2.86, 0], color: brass });
  pb.sphere(0.17, { pos: [1.1, 2.92, 0], scale: [1, 1.2, 1], color: brass }, 8, 6);
  // headlamp on its bracket
  pb.box(0.5, 0.1, 0.6, { pos: [3.95, 2.72, 0], color: black });
  pb.box(0.55, 0.62, 0.55, { pos: [4.0, 3.08, 0], color: cab });
  pb.box(0.6, 0.06, 0.6, { pos: [4.0, 3.42, 0], color: brass });
  glow.cyl(0.21, 0.21, 0.04, 12, { pos: [4.29, 3.08, 0], rot: [0, 0, Math.PI / 2], color: HOT(2.6, 2.1, 1.3) });
  // cab
  const cx = -1.95;
  pb.box(1.75, 0.5, 2.1, { pos: [cx, 1.45, 0], color: cab });
  for (const z of [-1, 1]) {
    pb.box(1.75, 1.5, 0.08, { pos: [cx, 2.45, z * 1.01], color: cab });
    pb.box(0.72, 0.62, 0.1, { pos: [cx + 0.25, 2.62, z * 1.02], color: 0x1a1512 });        // window
    glow.box(0.6, 0.5, 0.02, { pos: [cx + 0.25, 2.62, z * 1.075], color: HOT(1.5, 0.75, 0.3) }); // firelight inside
  }
  pb.box(0.08, 1.5, 2.1, { pos: [cx + 0.84, 2.45, 0], color: cab });
  pb.box(2.15, 0.1, 2.5, { pos: [cx - 0.1, 3.27, 0], color: 0x3a2c24 });
  pb.box(1.9, 0.09, 2.2, { pos: [cx - 0.1, 3.36, 0], color: 0xe6edf6 });                   // snow on the cab roof
  // cylinders, rods, cowcatcher
  for (const z of [-1, 1]) {
    pb.cyl(0.25, 0.25, 0.95, 10, { pos: [3.15, 0.78, z * (hz + 0.38)], rot: [0, 0, Math.PI / 2], color: boiler });
    pb.cyl(0.27, 0.27, 0.06, 10, { pos: [3.64, 0.78, z * (hz + 0.38)], rot: [0, 0, Math.PI / 2], color: brass });
    pb.box(3.3, 0.09, 0.06, { pos: [1.4, 0.74, z * (hz + 0.32)], color: 0x8a8a8c });       // main rod
    pb.box(1.9, 0.1, 0.06, { pos: [-0.55, 0.62, z * (hz + 0.24)], color: 0x8a8a8c });      // side rod
  }
  pb.box(0.2, 0.3, 2.0, { pos: [4.25, 0.95, 0], color: cab });                             // pilot beam
  for (let i = -3; i <= 3; i++) { // the cowcatcher: slats sweeping down and forward to a point
    const z0 = i * 0.3, a = new THREE.Vector3(4.3, 0.85, z0), b = new THREE.Vector3(5.35 - Math.abs(i) * 0.2, 0.16, z0 * 0.55);
    const d = new THREE.Vector3().subVectors(b, a), len = d.length();
    pb.box(len, 0.07, 0.09, { pos: [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2], rot: [0, Math.atan2(-d.z, d.x), Math.asin(d.y / len)], color: cab });
  }
  pb.box(0.12, 0.1, 1.9, { pos: [4.78, 0.16, 0], color: cab });
  // wheels: four small leading wheels, four tall drivers
  for (const z of [-1, 1]) {
    wheel(pb, 2.75, 0.4, z * hz, 0.4, wheels); wheel(pb, 3.7, 0.4, z * hz, 0.4, wheels);
    wheel(pb, 0.4, 0.8, z * hz, 0.8, wheels, 0.15); wheel(pb, -1.5, 0.8, z * hz, 0.8, wheels, 0.15);
    pb.box(2.6, 0.06, 0.5, { pos: [-0.55, 1.68, z * (hz + 0.1)], color: black });            // splasher / running board
  }

  // tender: water tank with a rick of cordwood
  const tx = -5.4;
  pb.box(3.6, 0.2, 2.1, { pos: [tx, 1.0, 0], color: black });
  pb.box(3.4, 1.15, 0.12, { pos: [tx, 1.68, 0.98], color: boiler });
  pb.box(3.4, 1.15, 0.12, { pos: [tx, 1.68, -0.98], color: boiler });
  pb.box(0.12, 1.15, 2.0, { pos: [tx - 1.66, 1.68, 0], color: boiler });
  pb.box(1.5, 1.0, 1.9, { pos: [tx - 0.9, 1.6, 0], color: 0x232a2a });                     // tank
  for (const z of [-0.98, 0.98]) pb.box(3.4, 0.07, 0.14, { pos: [tx, 2.28, z], color: brass });
  for (let i = 0; i < 26; i++) { // split logs
    const lx = tx + 0.2 + (rng() - 0.5) * 2.2, ly = 1.5 + Math.floor(i / 7) * 0.24 + rng() * 0.08, lz = (rng() - 0.5) * 1.3;
    pb.cyl(0.11, 0.12, 0.9 + rng() * 0.3, 5, { pos: [lx, ly, lz], rot: [Math.PI / 2, 0, (rng() - 0.5) * 0.25], color: [0x8a6a48, 0x9c7a54, 0x6f5238][i % 3] });
  }
  pb.box(0.7, 0.14, 0.14, { pos: [-3.35, 0.9, 0], color: 0x24211f });
  for (const bx of [tx - 1.0, tx + 1.0]) for (const dx of [-0.5, 0.5]) for (const z of [-1, 1]) wheel(pb, bx + dx, 0.42, z * hz, 0.42, 0x3a3532);

  // cars
  let end = tx - 1.85;
  for (const load of cars) end -= flatCar(pb, end, gauge, load, rng);

  group.add(pb.build(paintMaterial({ roughness: 0.6, metalness: 0.15 })));
  const glowMesh = glow.build(new THREE.MeshBasicMaterial({ vertexColors: true, fog: true }), { shadows: false });
  group.add(glowMesh);

  // light and vapour
  const halo = createGlow(0xffd9a0, 2.6, 0.75);
  halo.position.set(4.45, 3.08, 0);
  group.add(halo);
  if (lampLight) {
    const lamp = new THREE.PointLight(0xffd3a0, 40, 34, 2);
    lamp.position.set(5.6, 2.9, 0);
    group.add(lamp);
  }
  if (smoke) {
    const plume = createPlume({ count: 60, color: 0x8f93a0, size: 5.5, opacity: 0.34, rise: 22, spread: 2.2, rate: 0.085, wind: [-7, 0, 3], seed: 12 });
    plume.position.set(3.4, 4.5, 0);
    group.add(plume);
  }
  if (steam) {
    const wisp = createPlume({ count: 26, color: 0xe9eef6, size: 2.6, opacity: 0.3, rise: 4.5, spread: 1.6, rate: 0.28, wind: [-1.5, 0, 2.5], seed: 4 });
    wisp.position.set(3.4, 0.7, 1.2);
    group.add(wisp);
  }

  group.scale.setScalar(scale);
  group.userData.length = (4.9 - end) * scale;
  group.userData.rear = end * scale; // x of the last car's tail, in the group's own frame after scaling
  return group;
}
