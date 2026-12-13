// VendingMachine — a lit drinks machine, the night-light of many East Asian side streets.
//   createVendingMachine({ color: 0xe6e9ee, accent: '#1f6fd0', label: '飲料 DRINKS', rows: 3, cols: 6 })
// Stands on the ground facing +Z, about 1.0 x 1.85 x 0.72 m. The front is one painted, glowing panel.
import * as THREE from 'three';
import { makeRng } from '../core/rng.js';
import { makeCanvas, canvasTexture } from '../core/textures.js';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { createGlow } from '../core/atmosphere.js';
import { NEON_FONT } from './NeonSign.js';

function paintFront({ accent, label, rows, cols, seed }) {
  const W = 256, H = 472, c = makeCanvas(W, H), g = c.getContext('2d');
  const rng = makeRng(seed);
  g.fillStyle = '#dfe6ee'; g.fillRect(0, 0, W, H);
  // header
  g.fillStyle = accent; g.fillRect(0, 0, W, 46);
  g.fillStyle = '#fff'; g.font = `700 26px ${NEON_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(label, W / 2, 25, W - 20);
  // display window with rows of cans and bottles
  const top = 56, rowH = 78, x0 = 12, x1 = W - 12;
  const lit = g.createLinearGradient(0, top, 0, top + rows * rowH);
  lit.addColorStop(0, '#ffffff'); lit.addColorStop(1, '#cfe6ff');
  g.fillStyle = lit; g.fillRect(x0, top, x1 - x0, rows * rowH);
  const drinks = ['#d8232c', '#1f6fd0', '#2f9a4a', '#f2c230', '#7a3a1a', '#e9e2d0', '#ff7a2a', '#101820', '#8a2a9a'];
  for (let r = 0; r < rows; r++) {
    const cw = (x1 - x0) / cols, base = top + (r + 1) * rowH - 22;
    for (let i = 0; i < cols; i++) {
      const col = drinks[Math.floor(rng() * drinks.length)], bottle = rng() < 0.35, h = bottle ? 44 : 34, w = cw * 0.56, x = x0 + i * cw + (cw - w) / 2;
      g.fillStyle = col; g.fillRect(x, base - h, w, h);
      if (bottle) { g.fillRect(x + w * 0.3, base - h - 8, w * 0.4, 9); g.fillStyle = '#f4f4f4'; g.fillRect(x + w * 0.3, base - h - 10, w * 0.4, 3); }
      g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(x, base - h * 0.62, w, h * 0.26);
      g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 2, base - h, 3, h);
      // price tag + button (blue = cold, red = hot)
      g.fillStyle = '#f6f6f6'; g.fillRect(x - 2, base + 3, w + 4, 8);
      g.fillStyle = (r === rows - 1 && i >= cols / 2) ? '#ff4a3a' : '#3a8aff'; g.fillRect(x + w * 0.2, base + 13, w * 0.6, 5);
    }
    g.fillStyle = '#9aa6b4'; g.fillRect(x0, base + 20, x1 - x0, 2);
  }
  // coin panel and pick-up flap
  const py = top + rows * rowH + 10;
  g.fillStyle = '#b9c2cc'; g.fillRect(x0, py, x1 - x0, 62);
  g.fillStyle = '#20242a'; g.fillRect(W - 78, py + 10, 54, 14); g.fillRect(W - 60, py + 34, 8, 20);
  g.fillStyle = '#4aff8a'; g.fillRect(W - 74, py + 13, 20, 8);
  g.fillStyle = accent; g.fillRect(x0 + 10, py + 12, 96, 38);
  g.fillStyle = '#fff'; g.font = `700 20px ${NEON_FONT}`; g.fillText('つめたい', x0 + 58, py + 32, 88);
  g.fillStyle = '#1a1d22'; g.fillRect(x0 + 18, H - 84, W - 60, 46);
  g.fillStyle = '#2c3138'; g.fillRect(x0 + 24, H - 78, W - 72, 34);
  g.fillStyle = accent; g.fillRect(0, H - 22, W, 22);
  return canvasTexture(c, { wrap: false });
}

export function createVendingMachine({
  color = 0xe6e9ee, accent = '#1f6fd0', label = '飲料 DRINKS', rows = 3, cols = 6,
  glow = true, glowColor = 0xbfe4ff, brightness = 1.25, seed = 8,
} = {}) {
  const group = new THREE.Group();
  group.name = 'VendingMachine';
  const W = 1.0, H = 1.85, D = 0.72;
  const pb = new PartBuilder();
  pb.box(W, H - 0.08, D, { pos: [0, 0.08 + (H - 0.08) / 2, 0], color });
  pb.box(W - 0.06, 0.08, D - 0.06, { pos: [0, 0.04, 0], color: 0x22252b });
  pb.box(W + 0.02, 0.04, D + 0.02, { pos: [0, H + 0.02, 0], color: 0x9aa2ad });
  for (const s of [-1, 1]) pb.box(0.03, H - 0.12, 0.03, { pos: [s * (W / 2 - 0.015), 0.1 + (H - 0.12) / 2, D / 2 + 0.012], color: 0x8a929c });
  group.add(pb.build(paintMaterial({ roughness: 0.45, metalness: 0.35 }), { shadows: false }));

  const front = new THREE.Mesh(
    new THREE.PlaneGeometry(W - 0.07, H - 0.14),
    new THREE.MeshBasicMaterial({ map: paintFront({ accent, label, rows, cols, seed }), color: new THREE.Color(brightness, brightness, brightness), fog: true }),
  );
  front.position.set(0, 0.1 + (H - 0.14) / 2, D / 2 + 0.006);
  group.add(front);

  if (glow) {
    const halo = createGlow(glowColor, 3.4, 0.42);
    halo.position.set(0, 1.15, D / 2 + 0.35);
    group.add(halo);
  }
  group.userData.size = { width: W, height: H, depth: D };
  return group;
}
