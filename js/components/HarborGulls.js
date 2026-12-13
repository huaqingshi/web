// HarborGulls — a loose flock of seabirds wheeling over the water. Each bird is two triangles
// that flap; the whole flock is one draw call.
//   createHarborGulls({ count: 14, center: [0, 30, 0], radius: 40 })
import * as THREE from 'three';
import { makeRng } from '../core/rng.js';

export function createHarborGulls({ count = 14, center = [0, 30, 0], radius = 40, size = 1.5, color = 0xf2ebe0, speed = 1, seed = 6 } = {}) {
  const rng = makeRng(seed);
  const birds = [];
  for (let i = 0; i < count; i++) {
    birds.push({ r: radius * rng.range(0.35, 1), a: rng() * Math.PI * 2, w: rng.range(0.1, 0.2) * rng.sign() * speed, y: rng.range(-0.3, 0.3) * radius * 0.5, f: rng.range(5, 8), p: rng() * 6, s: size * rng.range(0.8, 1.2), ox: rng.range(-0.4, 0.4) * radius, oz: rng.range(-0.4, 0.4) * radius });
  }
  const pos = new Float32Array(count * 18);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const flock = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, fog: true }));
  flock.name = 'HarborGulls';
  flock.frustumCulled = false;
  const set = (i, x, y, z) => { pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; };
  flock.userData.update = (t) => {
    birds.forEach((b, i) => {
      const a = b.a + t * b.w, dir = Math.sign(b.w);
      const x = center[0] + b.ox + Math.cos(a) * b.r, z = center[2] + b.oz + Math.sin(a) * b.r;
      const y = center[1] + b.y + Math.sin(t * 0.3 + b.p) * 2;
      // heading (tangent to the circle) and the wing axis across it
      const hx = -Math.sin(a) * dir, hz = Math.cos(a) * dir, wx = hz, wz = -hx;
      const glide = Math.sin(t * 0.5 + b.p) > 0.3 ? 0.25 : 1;          // birds glide part of the time
      const flap = Math.sin(t * b.f + b.p) * 0.55 * glide + 0.15, s = b.s;
      const k = i * 6;
      // left wing: body-front, wing tip, body-back; right wing mirrored
      set(k, x + hx * s * 0.35, y, z + hz * s * 0.35); set(k + 1, x + wx * s, y + flap * s, z + wz * s); set(k + 2, x - hx * s * 0.3, y, z - hz * s * 0.3);
      set(k + 3, x + hx * s * 0.35, y, z + hz * s * 0.35); set(k + 4, x - hx * s * 0.3, y, z - hz * s * 0.3); set(k + 5, x - wx * s, y + flap * s, z - wz * s);
    });
    geo.attributes.position.needsUpdate = true;
  };
  flock.userData.update(0);
  return flock;
}
