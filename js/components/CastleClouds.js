// CastleClouds — a ring of soft fair-weather clouds far out on the horizon, drifting slowly.
// One draw call: a handful of big quads that share a canvas-painted puff texture.
//   count   : number of clouds            radius : distance of the ring from the centre
//   height  : [min, max] altitude         size   : [min, max] width of a cloud
//   color / shade : sunlit top and shaded underside
//   opacity : overall strength            drift  : turn of the whole ring, radians per second
import * as THREE from 'three';
import { makeRng } from '../core/rng.js';
import { cached, makeCanvas, canvasTexture } from '../core/textures.js';

function cloudTexture(color, shade) {
  return cached(`castle-cloud-${color}-${shade}`, () => {
    const W = 512, H = 256;
    const canvas = makeCanvas(W, H), ctx = canvas.getContext('2d');
    const rng = makeRng(77);
    const puff = (x, y, r, a) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255,255,255,${a})`);
      g.addColorStop(0.55, `rgba(255,255,255,${a * 0.75})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    };
    // two clouds side by side (left and right half of the sheet), each a heap of puffs on a flat base
    for (let half = 0; half < 2; half++) {
      const cx = W * (0.25 + half * 0.5);
      for (let i = 0; i < 26; i++) {
        const u = rng.range(-1, 1);
        const r = rng.range(20, 46) * (1 - Math.abs(u) * 0.45);
        puff(cx + u * 78, H * 0.66 - rng.range(0, 1) * (1 - u * u) * 70 - r * 0.2, r, 0.5);
      }
    }
    // tint: white above, cool shade underneath
    const tint = ctx.createLinearGradient(0, H * 0.2, 0, H * 0.86);
    tint.addColorStop(0, new THREE.Color(color).getStyle());
    tint.addColorStop(1, new THREE.Color(shade).getStyle());
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = tint; ctx.fillRect(0, 0, W, H);
    return canvasTexture(canvas, { srgb: true, wrap: false });
  });
}

export function createClouds({
  count = 12, radius = 430, height = [70, 190], size = [110, 210], color = 0xffffff, shade = 0xb9c9de,
  opacity = 0.92, drift = 0.0035, seed = 5,
} = {}) {
  const rng = makeRng(seed);
  const pos = [], uv = [], idx = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + rng.range(-0.18, 0.18);
    const r = radius * rng.range(0.9, 1.12);
    const y = rng.range(height[0], height[1]);
    const w = rng.range(size[0], size[1]) / 2, h = w * rng.range(0.42, 0.56);
    const cx = Math.sin(a) * r, cz = Math.cos(a) * r;
    const tx = Math.cos(a), tz = -Math.sin(a);                 // tangent of the ring: the quad faces the centre
    const u0 = rng() < 0.5 ? 0 : 0.5, flip = rng() < 0.5;
    const ua = flip ? u0 + 0.5 : u0, ub = flip ? u0 : u0 + 0.5;
    const b = pos.length / 3;
    pos.push(cx - tx * w, y - h, cz - tz * w, cx + tx * w, y - h, cz + tz * w, cx + tx * w, y + h, cz + tz * w, cx - tx * w, y + h, cz - tz * w);
    uv.push(ua, 0, ub, 0, ub, 1, ua, 1);
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    map: cloudTexture(color, shade), transparent: true, opacity, depthWrite: false, fog: false, side: THREE.DoubleSide,
  }));
  mesh.name = 'Clouds';
  mesh.renderOrder = -5;          // behind everything else that is transparent
  mesh.frustumCulled = false;
  mesh.userData.update = (t) => { mesh.rotation.y = t * drift; };
  return mesh;
}
