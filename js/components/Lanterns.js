// Lanterns — a stone garden lantern (tōrō) and a hanging paper lantern.
// They glow without real lights by default (cheap); pass light: true for an actual PointLight.
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial, glowMaterial } from '../core/materials.js';
import { createGlow, flicker } from '../core/atmosphere.js';

export function createStoneLantern({ lit = true, color = 0x8f8c86, glow = 0xffb45a, light = false, scale = 1 } = {}) {
  const group = new THREE.Group();
  group.name = 'StoneLantern';
  const pb = new PartBuilder();
  pb.cyl(0.46, 0.55, 0.22, 6, { pos: [0, 0.11, 0], color });
  pb.cyl(0.17, 0.21, 1.15, 6, { pos: [0, 0.8, 0], color });
  pb.cyl(0.46, 0.3, 0.16, 6, { pos: [0, 1.45, 0], color });
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pb.box(0.08, 0.44, 0.08, { pos: [x * 0.2, 1.75, z * 0.2], color });
  pb.cone(0.66, 0.36, 6, { pos: [0, 2.15, 0], color: new THREE.Color(color).multiplyScalar(0.85) });
  pb.sphere(0.1, { pos: [0, 2.38, 0], color });
  group.add(pb.build(paintMaterial({ roughness: 1, flatShading: true })));
  if (lit) {
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.4, 0.34), glowMaterial(glow, 2));
    core.position.y = 1.75;
    const halo = createGlow(glow, 3.2, 0.55);
    halo.position.y = 1.75;
    group.add(core, halo);
    if (light) {
      const pl = new THREE.PointLight(glow, 14, 16, 2);
      pl.position.y = 1.8;
      group.add(pl);
      group.userData.update = flicker(pl, { amount: 0.18, speed: 6, glow: halo });
    }
  }
  group.scale.setScalar(scale);
  return group;
}

export function createPaperLantern({ color = 0xd8371f, glow = 0xff8a4a, size = 0.5, light = false, cord = 0.8 } = {}) {
  const group = new THREE.Group();
  group.name = 'PaperLantern';
  const body = new THREE.Mesh(new THREE.SphereGeometry(size, 14, 10), glowMaterial(color, 1.5));
  body.scale.y = 0.86;
  const pb = new PartBuilder();
  pb.cyl(size * 0.45, size * 0.45, size * 0.14, 10, { pos: [0, size * 0.82, 0], color: 0x1c1a1b });
  pb.cyl(size * 0.4, size * 0.4, size * 0.14, 10, { pos: [0, -size * 0.82, 0], color: 0x1c1a1b });
  pb.cyl(0.015, 0.015, cord, 4, { pos: [0, size * 0.85 + cord / 2, 0], color: 0x1c1a1b });
  pb.cyl(0.03, 0.01, size * 0.9, 5, { pos: [0, -size * 1.3, 0], color: 0xd9a441 });
  const halo = createGlow(glow, size * 6, 0.5);
  group.add(body, pb.build(paintMaterial(), { shadows: false }), halo);
  if (light) {
    const pl = new THREE.PointLight(glow, 10, 14, 2);
    group.add(pl);
    group.userData.update = flicker(pl, { amount: 0.12, speed: 5, glow: halo });
  }
  return group;
}
