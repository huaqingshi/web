// ClockTower — a treaty-port era stone building with a clock tower, in the manner of the
// 1927 Shanghai Custom House on the Bund. The clock shows the visitor's real local time.
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { makeCanvas, canvasTexture, cached } from '../core/textures.js';
import { makeRng } from '../core/rng.js';
import { createGlow } from '../core/atmosphere.js';

// Grid of windows, some lit. Shared by the Bund buildings.
export function windowGridTexture({ cols = 6, rows = 5, lit = 0.55, seed = 3, wall = '#6f6a64', warm = '#ffcf7a', cold = '#1b2230' } = {}) {
  return cached(`wingrid:${cols}:${rows}:${lit}:${seed}:${wall}`, () => {
    const cw = 20, ch = 28, c = makeCanvas(cols * cw, rows * ch), g = c.getContext('2d'), rng = makeRng(seed);
    g.fillStyle = wall; g.fillRect(0, 0, c.width, c.height);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const on = rng() < lit;
      g.fillStyle = on ? warm : cold;
      g.globalAlpha = on ? 0.75 + rng() * 0.25 : 1;
      g.fillRect(x * cw + 6, y * ch + 6, cw - 12, ch - 11);
      g.globalAlpha = 1;
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x * cw + 6, y * ch + 6 + (ch - 11) / 2, cw - 12, 1);
    }
    return canvasTexture(c);
  });
}

function drawClock(g, s, date = new Date()) {
  g.clearRect(0, 0, s, s);
  g.fillStyle = '#fff3d0'; g.beginPath(); g.arc(s / 2, s / 2, s * 0.48, 0, 7); g.fill();
  g.strokeStyle = '#2a2320'; g.lineWidth = s * 0.04; g.beginPath(); g.arc(s / 2, s / 2, s * 0.45, 0, 7); g.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.lineWidth = i % 3 ? s * 0.02 : s * 0.045;
    g.beginPath(); g.moveTo(s / 2 + Math.sin(a) * s * 0.34, s / 2 - Math.cos(a) * s * 0.34); g.lineTo(s / 2 + Math.sin(a) * s * 0.41, s / 2 - Math.cos(a) * s * 0.41); g.stroke();
  }
  const hand = (a, len, w) => { g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(s / 2, s / 2); g.lineTo(s / 2 + Math.sin(a) * len, s / 2 - Math.cos(a) * len); g.stroke(); };
  const m = date.getMinutes(), h = date.getHours() % 12;
  hand(((h + m / 60) / 12) * Math.PI * 2, s * 0.22, s * 0.06);
  hand((m / 60) * Math.PI * 2, s * 0.34, s * 0.04);
}

export function createClockTower({
  width = 15, depth = 9, height = 9, towerHeight = 13, stone = 0x8f8a82, lit = true,
} = {}) {
  const group = new THREE.Group();
  group.name = 'ClockTower';
  const pb = new PartBuilder();
  const dark = new THREE.Color(stone).multiplyScalar(0.72), light = new THREE.Color(stone).multiplyScalar(1.15);

  pb.box(width + 1, 0.8, depth + 1, { pos: [0, 0.4, 0], color: dark });
  pb.box(width, height, depth, { pos: [0, 0.8 + height / 2, 0], color: stone });
  pb.box(width + 0.6, 0.5, depth + 0.6, { pos: [0, 0.8 + height + 0.25, 0], color: light });      // cornice
  for (let i = 0; i < 6; i++) pb.cyl(0.32, 0.36, height * 0.62, 10, { pos: [-width * 0.26 + i * width * 0.104, 0.8 + height * 0.31, depth / 2 + 0.55], color: light }); // portico
  pb.box(width * 0.6, 0.6, 1.5, { pos: [0, 0.8 + height * 0.62 + 0.3, depth / 2 + 0.4], color: light });
  // tower
  const tw = width * 0.3, ty = 0.8 + height + 0.5;
  pb.box(tw, towerHeight, tw, { pos: [0, ty + towerHeight / 2, 0], color: stone });
  pb.box(tw + 0.7, 0.4, tw + 0.7, { pos: [0, ty + towerHeight * 0.55, 0], color: light });
  pb.box(tw + 0.7, 0.5, tw + 0.7, { pos: [0, ty + towerHeight, 0], color: light });
  pb.box(tw * 0.72, 1.8, tw * 0.72, { pos: [0, ty + towerHeight + 1.1, 0], color: stone });
  pb.box(tw * 0.46, 1.4, tw * 0.46, { pos: [0, ty + towerHeight + 2.6, 0], color: stone });
  pb.cone(tw * 0.3, 1.6, 4, { pos: [0, ty + towerHeight + 4.1, 0], rot: [0, Math.PI / 4, 0], color: 0x4a6b62 });
  pb.cyl(0.04, 0.04, 2.6, 5, { pos: [0, ty + towerHeight + 6, 0], color: 0x2a2320 });
  group.add(pb.build(paintMaterial({ roughness: 0.95 })));

  // lit window grids on the main block and tower shaft
  const wm = (cols, rows, seed) => new THREE.MeshBasicMaterial({ map: windowGridTexture({ cols, rows, seed, lit: lit ? 0.6 : 0.05 }), color: new THREE.Color(1.35, 1.3, 1.25), fog: true });
  const face = (w, h, x, y, z, ry, mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = ry; group.add(m); };
  const mMain = wm(9, 4, 3), mSide = wm(5, 4, 5), mTower = wm(2, 5, 7);
  face(width * 0.94, height * 0.82, 0, 0.8 + height * 0.52, depth / 2 + 0.03, 0, mMain);
  face(width * 0.94, height * 0.82, 0, 0.8 + height * 0.52, -depth / 2 - 0.03, Math.PI, mMain);
  for (const s of [-1, 1]) face(depth * 0.9, height * 0.82, s * (width / 2 + 0.03), 0.8 + height * 0.52, 0, s * Math.PI / 2, mSide);
  for (let k = 0; k < 4; k++) face(tw * 0.7, towerHeight * 0.5, Math.sin(k * Math.PI / 2) * (tw / 2 + 0.03), ty + towerHeight * 0.27, Math.cos(k * Math.PI / 2) * (tw / 2 + 0.03), k * Math.PI / 2, mTower);

  // clock faces
  const canvas = makeCanvas(128), g = canvas.getContext('2d');
  drawClock(g, 128);
  const ctex = canvasTexture(canvas, { wrap: false });
  const cmat = new THREE.MeshBasicMaterial({ map: ctex, transparent: true, color: new THREE.Color(1.5, 1.4, 1.2), fog: true });
  const cy = ty + towerHeight * 0.79;
  for (let k = 0; k < 4; k++) face(tw * 0.78, tw * 0.78, Math.sin(k * Math.PI / 2) * (tw / 2 + 0.05), cy, Math.cos(k * Math.PI / 2) * (tw / 2 + 0.05), k * Math.PI / 2, cmat);
  if (lit) { const halo = createGlow(0xffd28a, tw * 2.6, 0.45); halo.position.set(0, cy, 0); group.add(halo); }

  let last = 0;
  group.userData.update = (t) => { if (t - last > 15) { last = t; drawClock(g, 128); ctex.needsUpdate = true; } };
  group.userData.top = ty + towerHeight + 5;
  return group;
}
