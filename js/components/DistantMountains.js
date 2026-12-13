// DistantMountains — layered silhouette ridges around the horizon, like an ink-wash painting.
// Each ring is a single flat-coloured strip; the scene fog fades the far ones.
import * as THREE from 'three';
import { fbm2, ridged2 } from '../core/rng.js';

export function createDistantMountains({
  rings = 4, radius = 260, spacing = 90, height = 70, base = -6,
  near = 0x3a4160, far = 0x7f86a6, seed = 8, segments = 220, center = [0, 0], gap = null,
} = {}) {
  const group = new THREE.Group();
  group.name = 'DistantMountains';
  const cNear = new THREE.Color(near), cFar = new THREE.Color(far);
  for (let r = 0; r < rings; r++) {
    const R = radius + r * spacing;
    const H = height * (0.75 + r * 0.45);
    const pos = [], idx = [];
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      const u = Math.cos(a) * 3 + r * 13, v = Math.sin(a) * 3 + r * 7;
      let h = ridged2(u, v, { octaves: 5, seed: seed + r }) * 0.75 + fbm2(u * 2, v * 2, { seed: seed + r + 50 }) * 0.25;
      h = Math.pow(h, 1.5) * H * 1.6 + H * 0.12;
      if (gap) { // open a low saddle in one direction (e.g. toward the sea)
        let d = Math.abs(((a - gap.angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
        h *= 0.12 + 0.88 * Math.min(1, Math.pow(d / gap.width, 2));
      }
      const x = center[0] + Math.cos(a) * R, z = center[1] + Math.sin(a) * R;
      pos.push(x, base, z, x, base + h, z);
      if (i < segments) { const p = i * 2; idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    const mat = new THREE.MeshBasicMaterial({ color: cNear.clone().lerp(cFar, rings > 1 ? r / (rings - 1) : 0), side: THREE.DoubleSide, fog: true });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = -5 + r * -1;
    group.add(mesh);
  }
  return group;
}
