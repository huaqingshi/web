// FoodNoodleBowl — a bowl of ramen: broth, a tangle of noodles, pork, half an egg, nori, scallions,
// a slice of fish cake, and a pair of chopsticks resting across the rim.
//   createFoodNoodleBowl({ radius: 1.05, outer: 0x9a1f1a, broth: 0xc48a3c, chopsticks: true })
// Stands on y = 0; units are 10 cm. userData.steam = where the scene should put the steam.
import * as THREE from 'three';
import { makeRng } from '../core/rng.js';
import { makeCanvas, canvasTexture, cached } from '../core/textures.js';
import { PartBuilder } from '../core/geo.js';
import { lathe, rod, ceramic, liquid, liquidDisc } from './TeaParts.js';

function brothTexture(color) {
  return cached(`food-broth:${color}`, () => {
    const c = makeCanvas(128), g = c.getContext('2d'), rng = makeRng(17);
    const base = new THREE.Color(color);
    const grad = g.createRadialGradient(64, 64, 8, 64, 64, 66);
    grad.addColorStop(0, '#' + base.clone().multiplyScalar(1.25).getHexString()); grad.addColorStop(1, '#' + base.clone().multiplyScalar(0.8).getHexString());
    g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 90; i++) {                 // beads of oil
      const x = rng() * 128, y = rng() * 128, r = rng.range(1, 5);
      g.strokeStyle = `rgba(255,225,150,${rng.range(0.25, 0.6)})`; g.lineWidth = 1; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
      g.fillStyle = 'rgba(255,235,170,.14)'; g.fill();
    }
    return canvasTexture(c);
  });
}

export function createFoodNoodleBowl({
  radius = 1.05, height = 0.78, outer = 0x9a1f1a, inner = 0xf1ead9, rim = 0x1c1614,
  broth = 0xc48a3c, noodle = 0xf2d98c, chopsticks = true, seed = 5,
} = {}) {
  const group = new THREE.Group();
  group.name = 'FoodNoodleBowl';
  const R = radius, H = height, rng = makeRng(seed);

  // the bowl: coloured outside, pale inside, dark lip
  const profile = [[0, 0.05], [R * 0.36, 0.05], [R * 0.36, 0], [R * 0.46, 0], [R * 0.48, 0.07], [R * 0.74, H * 0.42], [R * 0.95, H * 0.86], [R, H], [R - 0.04, H + 0.005], [R * 0.92, H * 0.86], [R * 0.7, H * 0.44], [R * 0.4, 0.13], [0, 0.11]];
  const pb = new PartBuilder();
  pb.add(lathe(profile, { segments: 44, colorAt: (j) => (j === 7 || j === 8 ? rim : j < 7 ? outer : inner) }));
  pb.add(new THREE.TorusGeometry(R * 0.86, 0.012, 4, 44), { pos: [0, H * 0.7, 0], rot: [Math.PI / 2, 0, 0], color: 0xe8d9a8 }); // gold line outside
  group.add(pb.build(ceramic({ roughness: 0.2 })));

  const by = H * 0.74, br = R * 0.875;
  const tex = brothTexture(broth);
  group.add(liquidDisc(br, by, liquid(0xffffff, { map: tex, emissiveMap: tex, glow: 0.1, roughness: 0.1 }), 36));

  // noodles: wandering loops that break the surface in a mound toward one side
  const food = new PartBuilder();
  for (let i = 0; i < 9; i++) {
    const a0 = rng() * 6.28, fx = rng.range(1.6, 3.2), fz = rng.range(1.6, 3.2), ph = rng() * 6.28, pts = [];
    for (let k = 0; k <= 40; k++) {
      const t = (k / 40) * Math.PI * 2;
      const x = -R * 0.22 + Math.cos(t * fx * 0.5 + a0) * R * 0.42 + Math.sin(t * 3 + ph) * 0.04;
      const z = R * 0.12 + Math.sin(t * fz * 0.5 + ph) * R * 0.36;
      const mound = Math.max(0, 1 - Math.hypot(x + R * 0.22, z - R * 0.12) / (R * 0.55));
      pts.push(new THREE.Vector3(x, by - 0.02 + mound * 0.13 + Math.sin(t * 5 + i) * 0.018 + i * 0.004, z));
    }
    food.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 70, 0.03, 5, false), { color: new THREE.Color(noodle).multiplyScalar(rng.range(0.88, 1.08)) });
  }
  // two slices of braised pork
  for (const [x, z, ry, rz] of [[R * 0.4, -R * 0.3, 0.4, 0.16], [R * 0.2, -R * 0.5, -0.3, 0.1]]) {
    food.cyl(0.3, 0.3, 0.05, 14, { pos: [x, by + 0.06, z], rot: [0.12, ry, rz], color: 0xb9826a });
    food.add(new THREE.TorusGeometry(0.29, 0.03, 4, 14), { pos: [x, by + 0.06, z], rot: [Math.PI / 2 + 0.12, 0, 0], color: 0x6a3a22 });
    food.cyl(0.11, 0.11, 0.056, 8, { pos: [x + 0.05, by + 0.062, z], rot: [0.12, ry, rz], color: 0xe8d2b8 });
  }
  // half a soft-boiled egg
  const ex = R * 0.5, ez = R * 0.3;
  food.add(new THREE.SphereGeometry(0.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), { pos: [ex, by + 0.02, ez], scale: [1.25, 0.55, 1], rot: [0, 0.6, 0], color: 0xf7f2e4 });
  food.cyl(0.115, 0.115, 0.01, 12, { pos: [ex, by + 0.134, ez], scale: [1.25, 1, 1], rot: [0, 0.6, 0], color: 0xf0a030 });
  // a sheet of nori tucked against the rim (its own matte mesh, so lamplight does not shine on it)
  const nori = new PartBuilder();
  nori.box(0.62, 0.72, 0.015, { pos: [-R * 0.42, by + 0.3, -R * 0.62], rot: [-0.42, 0.6, 0], color: 0x0c1710 });
  group.add(nori.build(ceramic({ roughness: 1, env: 0 })));
  // fish cake, bamboo shoots, scallions
  food.cyl(0.17, 0.17, 0.035, 12, { pos: [-R * 0.05, by + 0.1, -R * 0.42], rot: [0.5, 0, 0.1], color: 0xf7f2ec });
  food.add(new THREE.TorusGeometry(0.075, 0.022, 4, 12, Math.PI * 1.6), { pos: [-R * 0.05, by + 0.11, -R * 0.405], rot: [Math.PI / 2 + 0.5, 0, 0.3], color: 0xe86a8a });
  for (let i = 0; i < 4; i++) food.box(0.4, 0.03, 0.09, { pos: [-R * 0.55 + i * 0.03, by + 0.07 + i * 0.012, R * 0.05 + i * 0.09], rot: [0, 0.9 + i * 0.12, 0.05], color: 0xb08a4a });
  for (let i = 0; i < 16; i++) {
    const a = rng() * 6.28, d = rng() * R * 0.5;
    food.cyl(0.035, 0.035, 0.03, 6, { pos: [-R * 0.1 + Math.cos(a) * d, by + 0.1 + rng() * 0.07, R * 0.15 + Math.sin(a) * d * 0.8], rot: [rng() * 3, 0, rng() * 3], color: rng() < 0.7 ? 0x4c9a3a : 0xcfe6a0 });
  }
  group.add(food.build(ceramic({ roughness: 0.55, env: 0.06 })));

  if (chopsticks) {
    const sticks = new PartBuilder(), y = H + 0.035;
    rod(sticks, [-R * 1.08, y, R * 0.52], [R * 1.1, y + 0.01, R * 0.2], 0.036, 0.02, 0x2a1712, 6);
    rod(sticks, [-R * 1.1, y, R * 0.66], [R * 1.08, y + 0.01, R * 0.42], 0.036, 0.02, 0x2a1712, 6);
    group.add(sticks.build(ceramic({ roughness: 0.25, env: 0.8 })));
  }
  group.userData.steam = new THREE.Vector3(0, by + 0.1, 0);
  group.userData.size = { radius: R, height: H };
  return group;
}
