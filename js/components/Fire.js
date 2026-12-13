// Fire — a stylised flame with embers, smoke and a flickering light.
// Used for beacon towers, braziers, torches and hearths.
import * as THREE from 'three';
import { createGlow, createPlume, flicker } from '../core/atmosphere.js';

export function createFire({ size = 1, light = true, intensity = 60, distance = 40, smoke = true, smokeColor = 0x6c6a72, wind = [4, 0, 1.5] } = {}) {
  const group = new THREE.Group();
  group.name = 'Fire';
  const flames = [];
  const tones = [[0xff5a1e, 1.0, 1.0], [0xff9a2e, 0.72, 0.86], [0xffe08a, 0.42, 0.62]];
  for (const [color, w, h] of tones) {
    const m = new THREE.Mesh(
      new THREE.ConeGeometry(0.5 * w * size, 1.7 * h * size, 6),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.8), transparent: true, opacity: 0.92, fog: false }),
    );
    m.position.y = 0.85 * h * size;
    flames.push(m);
    group.add(m);
  }
  const halo = createGlow(0xff7a2a, 7 * size, 0.75);
  halo.position.y = 0.9 * size;
  halo.material.fog = false;
  group.add(halo);

  const embers = createPlume({ count: 26, color: 0xffb060, size: 0.5 * size, opacity: 0.95, rise: 7 * size, spread: 1.1 * size, rate: 0.35, wind: wind.map((v) => v * 0.4), additive: true, seed: 9 });
  embers.position.y = size;
  group.add(embers);
  if (smoke) {
    const plume = createPlume({ count: 70, color: smokeColor, size: 7 * size, opacity: 0.3, rise: 26 * size, spread: 2.2 * size, rate: 0.07, wind: wind.map((v) => v * size) });
    plume.position.y = 1.4 * size;
    group.add(plume);
  }

  let lightFlicker = null;
  if (light) {
    const pl = new THREE.PointLight(0xff8a3a, intensity, distance, 2);
    pl.position.y = 1.2 * size;
    group.add(pl);
    lightFlicker = flicker(pl, { amount: 0.3, speed: 10, glow: halo });
  }
  const seed = Math.random() * 10;
  group.userData.update = (t) => {
    flames.forEach((f, i) => {
      const k = 1 + 0.16 * Math.sin(t * (9 + i * 3.1) + seed + i) + 0.1 * Math.sin(t * (17 + i * 5.3) + seed);
      f.scale.set(1 + 0.1 * Math.sin(t * 7 + i + seed), k, 1 + 0.1 * Math.cos(t * 6 + i));
      f.rotation.y = t * (1.2 + i * 0.5);
      f.rotation.z = 0.08 * Math.sin(t * 5 + i * 2 + seed);
    });
    lightFlicker?.(t);
  };
  return group;
}
