// JunkWake — the foam a moving ship leaves on the sea: a line of white along the hull,
// two bow waves spreading astern and a churned trail behind the rudder.
// It is a flat sheet that rides the same waves as Water.js. Add it to the ship's outer group
// (the one that is positioned, not the inner one that rocks). Bow toward +X.
import * as THREE from 'three';
import { cached, makeCanvas, canvasTexture } from '../core/textures.js';
import { makeRng } from '../core/rng.js';
import { waveHeightAt } from './Water.js';

function wakeTexture() {
  return cached('junkwake', () => {
    const W = 512, H = 192, c = makeCanvas(W, H), g = c.getContext('2d');
    const rng = makeRng(8);
    // layout of the sheet: it spans 2.6 hull-lengths; the hull lies between u = 0.538 and 0.923
    const stern = W * 0.538, bow = W * 0.923, mid = H / 2, half = H * 0.208;
    g.lineCap = 'round';
    // churned trail astern
    for (let i = 0; i < 520; i++) {
      const u = Math.pow(rng(), 0.7), x = stern + 20 - u * (stern + 10);
      const spread = half * (0.55 + u * 1.1), y = mid + (rng() + rng() - 1) * spread;
      g.strokeStyle = `rgba(255,255,255,${(0.34 * (1 - u) * rng()).toFixed(3)})`;
      g.lineWidth = rng.range(1, 3.5);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x - rng.range(6, 30), y + rng.range(-2, 2)); g.stroke();
    }
    // bow waves: two arms sweeping back and outward
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
      const grad = g.createLinearGradient(bow, 0, W * 0.2, 0);
      grad.addColorStop(0, `rgba(255,255,255,${0.75 - k * 0.2})`); grad.addColorStop(0.5, `rgba(255,255,255,${0.3 - k * 0.08})`); grad.addColorStop(1, 'rgba(255,255,255,0)');
      g.strokeStyle = grad; g.lineWidth = 5 - k * 1.3;
      g.beginPath(); g.moveTo(bow + 4, mid + s * 3);
      g.quadraticCurveTo(W * 0.72, mid + s * (half * (1.15 + k * 0.16)), W * 0.2, mid + s * (half * (2.0 + k * 0.22)));
      g.stroke();
    }
    // foam hugging the waterline
    g.shadowColor = 'rgba(255,255,255,0.9)'; g.shadowBlur = 8;
    g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 5;
    g.beginPath(); g.ellipse((stern + bow) / 2, mid, (bow - stern) / 2 + 3, half + 3, 0, 0, Math.PI * 2); g.stroke();
    g.shadowBlur = 0;
    for (let i = 0; i < 240; i++) { // speckle
      const a = rng() * Math.PI * 2, r = 1 + rng() * 0.22;
      g.fillStyle = `rgba(255,255,255,${(rng() * 0.5).toFixed(2)})`;
      g.fillRect((stern + bow) / 2 + Math.cos(a) * ((bow - stern) / 2) * r, mid + Math.sin(a) * half * r, rng.range(1, 4), rng.range(1, 3));
    }
    return canvasTexture(c, { wrap: false });
  });
}

export function createJunkWake({ length = 64, beam = 18, waveHeight = 0.9, opacity = 0.6, color = 0xffe9d6 } = {}) {
  const w = length * 2.6, d = beam * 2.4, nx = 36, nz = 8;
  const geo = new THREE.PlaneGeometry(w, d, nx, nz);
  geo.rotateX(-Math.PI / 2);
  geo.translate(-length * 0.6, 0, 0);
  const mat = new THREE.MeshBasicMaterial({ map: wakeTexture(), color, transparent: true, opacity, depthWrite: false, fog: true });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'JunkWake';
  mesh.renderOrder = 3;
  mesh.frustumCulled = false;
  const p = geo.attributes.position;
  mesh.userData.update = (t) => {
    const g = mesh.parent;
    const px = g ? g.position.x : 0, pz = g ? g.position.z : 0, ry = g ? g.rotation.y : 0;
    const cos = Math.cos(ry), sin = Math.sin(ry);
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i), lz = p.getZ(i);
      p.setY(i, waveHeightAt(px + lx * cos + lz * sin, pz - lx * sin + lz * cos, t, waveHeight) + 0.12);
    }
    p.needsUpdate = true;
  };
  return mesh;
}
