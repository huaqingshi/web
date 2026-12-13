// BundJunk — a Chinese river junk: high stern, flat bow, battened lug sails, stern lantern.
// One merged mesh plus a glow sprite; it rocks on the same waves as Water.js. Bow points +X.
import * as THREE from 'three';
import { PartBuilder, hullGeometry } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { createGlow } from '../core/atmosphere.js';
import { waveHeightAt } from './Water.js';

// One battened sail in the XY plane; the mast is at x = 0 and the sail reaches aft (−X).
function sailGeometry(h, w, color, battens = 6) {
  const pb = new PartBuilder();
  const pos = [], idx = [];
  const edge = (i) => {
    const k = i / battens;
    const fore = w * 0.24, aft = -w * (0.72 + 0.16 * Math.sin(k * Math.PI * 0.85));
    return [[fore, k * h + k * h * 0.04], [aft, k * h + k * k * h * 0.2]]; // the yard peaks up toward the stern
  };
  for (let i = 0; i <= battens; i++) {
    const [[fx, fy], [ax, ay]] = edge(i);
    pos.push(fx, fy, 0, ax, ay, 0);
    if (i < battens) { const p = i * 2; idx.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); }
    const len = Math.hypot(fx - ax, fy - ay);
    pb.cyl(0.05, 0.05, len, 4, { pos: [(fx + ax) / 2, (fy + ay) / 2, 0], rot: [0, 0, Math.atan2(fy - ay, fx - ax) - Math.PI / 2], color: 0x2a1c14 });
  }
  const cloth = new THREE.BufferGeometry();
  cloth.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  cloth.setIndex(idx);
  pb.add(cloth, { color });
  return pb.geometry();
}

export function createBundJunk({
  length = 18, beam = 4.8, masts = 3, sailColor = 0x8a4a32, hullColor = 0x3d2a1e,
  sailAngle = 0.3, lantern = 0xffb060, waveHeight = 0.2, seed = Math.random() * 10,
} = {}) {
  const group = new THREE.Group();
  group.name = 'BundJunk';
  const boat = new THREE.Group();
  group.add(boat);
  const FREEBOARD = 1.1, WOOD = 0x5a4130, DARK = 0x241a14;
  const pb = new PartBuilder();

  const tone = new THREE.Color(hullColor);
  const hull = hullGeometry({
    length, beam, depth: 2.3, stations: 16, ring: 5, bowTaper: 0.3, sternTaper: 0.2, sternFull: 0.78, bowSheer: 1.3, sternSheer: 2.6, fullness: 0.75,
    colorAt: (v) => (v > 0.8 ? tone.clone().multiplyScalar(1.5) : v < 0.35 ? tone.clone().multiplyScalar(0.6) : tone), deckColor: WOOD,
  });
  pb.add(hull.geometry, { pos: [0, FREEBOARD, 0] });
  const deckY = (t) => FREEBOARD + hull.deckAt(t);

  // stern castle, cabin and rudder
  pb.box(length * 0.2, 1.5, beam * 0.8, { pos: [hull.xAt(0.1), deckY(0.1) + 0.6, 0], color: WOOD });
  pb.box(length * 0.23, 0.16, beam * 0.9, { pos: [hull.xAt(0.1), deckY(0.1) + 1.4, 0], color: DARK });
  pb.box(length * 0.16, 1.0, beam * 0.6, { pos: [hull.xAt(0.34), deckY(0.34) + 0.5, 0], color: 0x4a3626 });
  pb.box(1.6, 2.6, 0.16, { pos: [hull.xAt(0) - 0.6, FREEBOARD - 0.4, 0], color: DARK });
  pb.box(0.5, 0.5, beam * 0.7, { pos: [hull.xAt(0.985), deckY(0.985) - 0.15, 0], color: DARK }); // blunt bow beam

  // masts and sails: fore, main, mizzen
  const plan = [[0.52, 0.86], [0.82, 0.6], [0.14, 0.42]].slice(0, Math.max(1, Math.min(3, masts)));
  plan.forEach(([t, k], i) => {
    const h = length * k, x = hull.xAt(t), y = deckY(t), rake = i === 1 ? -0.1 : i === 2 ? 0.05 : -0.02;
    pb.cyl(0.08, 0.17, h, 6, { pos: [x + Math.sin(-rake) * h / 2, y + h / 2 - 0.3, 0], rot: [0, 0, rake], color: 0x3a2a1e });
    const tint = new THREE.Color(sailColor).multiplyScalar(0.85 + ((i * 37 + Math.floor(seed * 10)) % 5) * 0.07);
    pb.add(sailGeometry(h * 0.8, h * 0.52, tint), { pos: [x + 0.1, y + h * 0.13, 0.22], rot: [0, sailAngle * (i === 2 ? 0.6 : 1), 0] });
  });

  const mesh = pb.build(paintMaterial({ roughness: 0.9, side: THREE.DoubleSide, flatShading: true }));
  boat.add(mesh);

  if (lantern !== null) {
    const g = createGlow(lantern, 4.2, 0.85);
    g.position.set(hull.xAt(0.06), deckY(0.06) + 2.5, 0);
    boat.add(g);
    const pole = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(lantern).multiplyScalar(1.6) }));
    pole.position.copy(g.position);
    boat.add(pole);
    group.userData.lantern = g.position; // local position of the light (for reflections)
  }

  group.userData.update = (t) => {
    const x = group.position.x, z = group.position.z;
    boat.position.y = waveHeightAt(x, z, t, waveHeight) * 0.6;
    boat.rotation.x = Math.sin(t * 0.9 + seed) * 0.035;
    boat.rotation.z = Math.sin(t * 0.65 + seed * 2.3) * 0.02;
  };
  return group;
}
