// BundSteamer — a coastal steamer of the 1920s–30s: black hull, white midship house with lit
// portholes, buff funnel, two masts with cargo derricks. Bow points +X.
// Set `speed` to let it steam slowly along its heading and wrap round within `range`.
import * as THREE from 'three';
import { PartBuilder, hullGeometry } from '../core/geo.js';
import { paintMaterial, glowMaterial } from '../core/materials.js';
import { createPlume, createGlow } from '../core/atmosphere.js';
import { waveHeightAt } from './Water.js';

export function createBundSteamer({
  length = 64, beam = 9.5, funnel = 0xb89255, smoke = true, lights = true, waveHeight = 0.2,
  speed = 0, range = [-300, 300],
} = {}) {
  const group = new THREE.Group();
  group.name = 'BundSteamer';
  const ship = new THREE.Group();
  group.add(ship);
  const FREEBOARD = 3.2, BLACK = 0x121317, WHITE = 0xb8b4a8, WOOD = 0x6a5238, BUFF = funnel;

  const hull = hullGeometry({
    length, beam, depth: 5.5, bowTaper: 0.3, sternTaper: 0.22, sternFull: 0.5, bowSheer: 1.7, sternSheer: 0.9,
    colorAt: (v) => (v < 0.45 ? 0x4a1c16 : BLACK), deckColor: WOOD,
  });
  const hullMesh = new THREE.Mesh(hull.geometry, paintMaterial({ roughness: 0.7, side: THREE.DoubleSide }));
  hullMesh.position.y = FREEBOARD;
  hullMesh.castShadow = true;
  ship.add(hullMesh);
  const deckY = (t) => FREEBOARD + hull.deckAt(t);

  const pb = new PartBuilder(), ports = new PartBuilder();
  const lampDots = [];
  // forecastle, poop, hatches
  pb.box(length * 0.14, 1.3, beam * 0.62, { pos: [hull.xAt(0.9), deckY(0.9) + 0.4, 0], color: BLACK });
  pb.box(length * 0.12, 1.5, beam * 0.72, { pos: [hull.xAt(0.07), deckY(0.07) + 0.6, 0], color: BLACK });
  for (const t of [0.24, 0.72]) pb.box(length * 0.1, 0.7, beam * 0.5, { pos: [hull.xAt(t), deckY(t) + 0.35, 0], color: 0x3a342c });
  // midship house: two decks + bridge
  const hx = hull.xAt(0.48), hy = deckY(0.48), hw = length * 0.27;
  pb.box(hw, 2.5, beam * 0.86, { pos: [hx, hy + 1.25, 0], color: WHITE });
  pb.box(hw * 0.82, 2.3, beam * 0.7, { pos: [hx + hw * 0.03, hy + 3.65, 0], color: WHITE });
  pb.box(hw * 0.26, 2.1, beam * 0.9, { pos: [hx + hw * 0.36, hy + 5.85, 0], color: WHITE });           // bridge wings
  pb.box(hw + 0.8, 0.14, beam * 0.96, { pos: [hx, hy + 2.55, 0], color: 0x3a342c });                     // boat deck
  for (const s of [-1, 1]) for (const dx of [-0.25, 0.05]) pb.box(4.2, 0.8, 1.3, { pos: [hx + hw * dx, hy + 5.3, s * beam * 0.36], color: 0x8a8578 }); // lifeboats
  // lit portholes and saloon windows (a separate unlit mesh, so they glow)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 11; i++) if (i % 4 !== 3) ports.box(0.55, 0.55, 0.08, { pos: [hx - hw * 0.44 + i * hw * 0.088, hy + 1.45, s * (beam * 0.43 + 0.02)], color: 0xffd690 });
    for (let i = 0; i < 7; i++) if (i !== 4) ports.box(0.8, 0.7, 0.08, { pos: [hx - hw * 0.3 + i * hw * 0.1, hy + 3.9, s * (beam * 0.35 + 0.02)], color: 0xffd690 });
  }
  ports.box(0.08, 0.7, beam * 0.6, { pos: [hx + hw * 0.49 + 0.02, hy + 6.1, 0], color: 0xffe2a8 }); // wheelhouse windows
  // funnel
  const fx = hx - hw * 0.08, fy = hy + 4.8;
  pb.cyl(1.55, 1.7, 7.5, 14, { pos: [fx, fy + 3.75, 0], rot: [0, 0, 0.06], color: BUFF });
  pb.cyl(1.6, 1.58, 1.7, 14, { pos: [fx - 0.38, fy + 8.2, 0], rot: [0, 0, 0.06], color: BLACK });
  // masts and derricks
  for (const [t, h] of [[0.8, 17], [0.2, 15]]) {
    const x = hull.xAt(t), y = deckY(t);
    pb.cyl(0.12, 0.26, h, 6, { pos: [x, y + h / 2, 0], color: 0x8a7350 });
    for (const dir of [-1, 1]) pb.cyl(0.07, 0.1, h * 0.62, 5, { pos: [x + dir * h * 0.22, y + 1.6 + h * 0.2, 0], rot: [0, 0, -dir * 0.84], color: 0x8a7350 });
    lampDots.push([x, y + h * 0.92, 0, 0xfff0d0, 3]);
  }
  pb.cyl(0.05, 0.05, 3, 4, { pos: [hull.xAt(0) + 0.3, deckY(0) + 2.6, 0], color: 0x8a7350 });

  ship.add(pb.build(paintMaterial({ roughness: 0.8 })));
  ship.add(new THREE.Mesh(ports.geometry(), glowMaterial(0xffffff, 1.5, { vertexColors: true })));

  if (lights) {
    lampDots.push([hx + hw * 0.36, hy + 7.4, 0, 0xffd28a, 4.5], [hull.xAt(0) + 0.3, deckY(0) + 4.2, 0, 0xfff0d0, 2.6]);
    for (const [x, y, z, color, size] of lampDots) { const g = createGlow(color, size, 0.8); g.position.set(x, y, z); ship.add(g); }
    const wash = createGlow(0xffc070, hw * 1.1, 0.28); wash.position.set(hx, hy + 3, 0); ship.add(wash);
  }
  if (smoke) {
    const plume = createPlume({ count: 70, color: 0x4a4c58, size: 10, opacity: 0.3, rise: 16, spread: 2.6, rate: 0.05, wind: [-20, 1.5, 4] });
    plume.position.set(fx - 0.6, fy + 9.4, 0);
    ship.add(plume);
  }

  const seed = Math.random() * 10;
  group.userData.update = (t, dt = 0) => {
    if (speed) {
      const h = group.rotation.y, span = range[1] - range[0];
      group.position.x += Math.cos(h) * speed * dt; group.position.z -= Math.sin(h) * speed * dt;
      if (group.position.x > range[1]) group.position.x -= span;
      if (group.position.x < range[0]) group.position.x += span;
    }
    ship.position.y = waveHeightAt(group.position.x, group.position.z, t, waveHeight) * 0.3;
    ship.rotation.x = Math.sin(t * 0.55 + seed) * 0.012;
    ship.rotation.z = Math.sin(t * 0.4 + seed * 2) * 0.006;
  };
  group.userData.length = length;
  return group;
}
