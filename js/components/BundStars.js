// BundStars — a dome of small, sharp stars for a hazy city night (one draw call).
// Stars thin out toward the horizon, where the city's glow drowns them.
import * as THREE from 'three';
import { glowTexture } from '../core/textures.js';
import { makeRng } from '../core/rng.js';

export function createBundStars({ count = 500, radius = 1200, size = 2.6, color = 0xdfe6ff, opacity = 0.9, seed = 2 } = {}) {
  const rng = makeRng(seed), pos = [], col = [];
  while (pos.length < count * 3) {
    const y = rng(), a = rng() * Math.PI * 2, r = Math.sqrt(1 - y * y);
    if (y < 0.1 + rng() * 0.25) continue; // fewer near the horizon
    pos.push(Math.cos(a) * r * radius, y * radius, Math.sin(a) * r * radius);
    const k = 0.25 + Math.pow(rng(), 3) * 0.75;
    col.push(k, k, k * (0.9 + rng() * 0.2));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({
    map: glowTexture(), color, size, sizeAttenuation: false, vertexColors: true, transparent: true, opacity,
    depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const stars = new THREE.Points(geo, mat);
  stars.name = 'BundStars';
  stars.renderOrder = -9;
  stars.frustumCulled = false;
  stars.userData.update = (t, dt, ctx) => { if (ctx?.camera) stars.position.copy(ctx.camera.position); }; // always centred on the viewer
  return stars;
}
