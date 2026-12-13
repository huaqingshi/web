// FoodSteamer — a stacked bamboo steamer (蒸籠) with its woven lid pushed back to show the buns.
//   createFoodSteamer({ radius: 1.4, tiers: 2, kind: 'bao', lid: 'ajar' })
// kind: 'bao' (six big buns) or 'dumplings' (a ring of small soup dumplings). lid: 'ajar' | 'on' | 'off'.
// Stands on y = 0; units are 10 cm. userData.steam = where the scene should put the steam.
import * as THREE from 'three';
import { makeCanvas, canvasTexture, cached } from '../core/textures.js';
import { PartBuilder } from '../core/geo.js';
import { woodMaterial } from '../core/materials.js';
import { lathe, ceramic } from './TeaParts.js';

function weaveTexture() {
  return cached('food-steamer-weave', () => {
    const c = makeCanvas(128), g = c.getContext('2d');
    g.fillStyle = '#b08a4e'; g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const over = (x + y) % 2 === 0;
      g.fillStyle = over ? '#d8b878' : '#c29a58';
      if (over) g.fillRect(x * 16 + 1, y * 16 + 3, 14, 10); else g.fillRect(x * 16 + 3, y * 16 + 1, 10, 14);
      g.fillStyle = 'rgba(60,30,10,.35)';
      if (over) g.fillRect(x * 16 + 1, y * 16 + 12, 14, 1.5); else g.fillRect(x * 16 + 12, y * 16 + 1, 1.5, 14);
    }
    return canvasTexture(c);
  });
}

// One steamed bun: a squashed ball with pleats gathered into a twist on top.
function bunGeometry(r, pleats, squash) {
  const geo = new THREE.SphereGeometry(r, 20, 12), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), up = Math.max(0, y / r);
    const a = Math.atan2(z, x), k = 1 + Math.sin(a * pleats + up * 5) * 0.05 * up * up * (1.6 - up);
    const flat = y < -r * 0.55 ? -r * 0.55 : y;                      // sits flat on its paper
    p.setXYZ(i, x * k * (1 + 0.06 * (1 - up)), (flat + r * 0.55) * squash, z * k * (1 + 0.06 * (1 - up)));
  }
  geo.computeVertexNormals();
  return geo;
}

export function createFoodSteamer({
  radius = 1.4, tiers = 2, tierHeight = 0.62, kind = 'bao', lid = 'ajar',
  bamboo = 0xc9a868, dough = 0xf4ecda,
} = {}) {
  const group = new THREE.Group();
  group.name = 'FoodSteamer';
  const R = radius, h = tierHeight, H = tiers * h;
  const wood = new PartBuilder(), wall = 0xe6e6e6, band = 0xffffff;   // shades of the bamboo colour
  for (let t = 0; t < tiers; t++) {
    const y = t * h;
    wood.add(lathe([[R - 0.1, y + 0.02], [R, y + 0.02], [R, y + h], [R - 0.1, y + h], [R - 0.1, y + 0.02]], { segments: 40 }), { color: wall });
    for (const yy of [y + 0.09, y + h - 0.09]) wood.add(lathe([[R, yy - 0.07], [R + 0.025, yy - 0.07], [R + 0.025, yy + 0.07], [R, yy + 0.07]], { segments: 40 }), { color: band });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + t; wood.box(0.03, h * 0.9, 0.012, { pos: [Math.cos(a) * (R + 0.03), y + h / 2, Math.sin(a) * (R + 0.03)], rot: [0, -a + Math.PI / 2, 0], color: 0x5a4a3a }); } // lashings
  }
  // slatted floor of the top tier
  const fy = (tiers - 1) * h + 0.12;
  for (let i = -6; i <= 6; i++) { const x = (i / 6.5) * (R - 0.12), len = 2 * Math.sqrt(Math.max(0.01, (R - 0.11) ** 2 - x * x)); wood.box(0.17, 0.03, len, { pos: [x, fy, 0], color: i % 2 ? wall : band }); }
  group.add(wood.build(woodMaterial(bamboo, { roughness: 0.7 })));

  // the food
  const food = new PartBuilder();
  const spots = kind === 'dumplings'
    ? [...Array(8)].map((_, i) => [Math.cos(i * 0.785) * R * 0.62, Math.sin(i * 0.785) * R * 0.62, 0.27]).concat([[0, 0, 0.27]])
    : [...Array(5)].map((_, i) => [Math.cos(i * 1.2566 + 0.3) * R * 0.56, Math.sin(i * 1.2566 + 0.3) * R * 0.56, 0.38]).concat([[0, 0, 0.38]]);
  spots.forEach(([x, z, r], i) => {
    food.cyl(r * 0.95, r * 0.95, 0.012, 12, { pos: [x, fy + 0.022, z], color: 0xe9e2cc });     // paper square under each bun
    food.add(bunGeometry(r, kind === 'dumplings' ? 14 : 9, kind === 'dumplings' ? 0.78 : 0.8), { pos: [x, fy + 0.03, z], rot: [0, i * 1.7, 0], color: dough });
    food.sphere(r * 0.1, { pos: [x, fy + 0.03 + r * (kind === 'dumplings' ? 1.19 : 1.22), z], color: new THREE.Color(dough).multiplyScalar(0.93) }, 6, 4);
  });
  group.add(food.build(ceramic({ roughness: 0.72, env: 0.25 })));

  // the lid: a shallow woven dome with a bamboo rim
  if (lid !== 'off') {
    const weave = weaveTexture();
    const dome = lathe([[0, 0.34], [R * 0.35, 0.32], [R * 0.7, 0.25], [R - 0.02, 0.13], [R + 0.03, 0.13], [R + 0.03, 0], [R - 0.06, 0], [R - 0.06, 0.1], [0, 0.3]], { segments: 40 });
    const uv = dome.attributes.uv, pos = dome.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) * 1.6, pos.getZ(i) * 1.6);       // flat weave seen from above
    const lidPb = new PartBuilder();
    lidPb.add(dome, { color: 0xffffff });
    lidPb.add(new THREE.TorusGeometry(0.2, 0.035, 5, 14, Math.PI), { pos: [0, 0.33, 0], color: 0x9a7a44 }); // handle loop
    const lidMesh = lidPb.build(new THREE.MeshStandardMaterial({ map: weave, vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }));
    lidMesh.name = 'SteamerLid';
    // pushed back but still balanced on the rim
    if (lid === 'ajar') { lidMesh.position.set(-R * 0.6, H + 0.012, -R * 0.45); lidMesh.rotation.set(-0.035, 0.4, 0.04, 'YXZ'); } else lidMesh.position.y = H;
    group.add(lidMesh);
  }
  group.userData.steam = new THREE.Vector3(R * 0.15, H + 0.1, R * 0.15);
  group.userData.size = { radius: R, height: H };
  return group;
}
