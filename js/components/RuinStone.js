// RuinStone — weathered white marble for the Yuanmingyuan ruins, in three finishes:
//   'plain'   mottled, rain-streaked blocks
//   'fluted'  the same with vertical flutes (column shafts)
//   'carved'  baroque relief: scrolls, shells and rosettes in framed panels
// All three are painted on a canvas; the same picture is used as colour and as bump map.
//   ruinStoneMaterial('carved', { color: 0xe9e3d7 })   → MeshStandardMaterial (vertex colours tint parts)
import * as THREE from 'three';
import { cached, makeCanvas, canvasTexture } from '../core/textures.js';
import { makeRng } from '../core/rng.js';

function weather(g, s, rng, base) {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  // soft mottling
  for (let i = 0; i < 260; i++) {
    const x = rng() * s, y = rng() * s, r = 6 + rng() * 34, k = rng();
    g.fillStyle = k < 0.5 ? `rgba(60,52,40,${0.02 + rng() * 0.05})` : `rgba(255,250,240,${0.02 + rng() * 0.05})`;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  // rain streaks and soot
  for (let i = 0; i < 70; i++) {
    const x = rng() * s, y = rng() * s * 0.6, len = 20 + rng() * 120;
    const grad = g.createLinearGradient(0, y, 0, y + len);
    grad.addColorStop(0, `rgba(40,36,30,${0.05 + rng() * 0.12})`); grad.addColorStop(1, 'rgba(40,36,30,0)');
    g.fillStyle = grad; g.fillRect(x, y, 1 + rng() * 4, len);
  }
  // lichen
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(${150 + rng() * 40},${140 + rng() * 30},${70 + rng() * 30},${0.05 + rng() * 0.08})`;
    g.beginPath(); g.arc(rng() * s, rng() * s, 3 + rng() * 12, 0, 7); g.fill();
  }
  // hairline cracks
  g.strokeStyle = 'rgba(30,26,22,0.35)'; g.lineWidth = 1;
  for (let i = 0; i < 9; i++) {
    let x = rng() * s, y = rng() * s;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 6; k++) { x += (rng() - 0.5) * 40; y += rng() * 34; g.lineTo(x, y); }
    g.stroke();
  }
}

// draw a path three times (highlight, shadow, body) so it reads as raised relief
function emboss(g, draw, width = 5) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.save(); g.translate(-1.6, -1.6); g.strokeStyle = 'rgba(255,252,244,0.75)'; g.lineWidth = width; draw(); g.restore();
  g.save(); g.translate(1.8, 1.8); g.strokeStyle = 'rgba(40,34,28,0.6)'; g.lineWidth = width; draw(); g.restore();
  g.strokeStyle = 'rgba(214,206,190,0.9)'; g.lineWidth = width * 0.7; draw();
}
function spiral(g, cx, cy, r, turns, dir = 1, start = 0) {
  g.beginPath();
  for (let i = 0; i <= 60; i++) {
    const t = i / 60, a = start + dir * t * turns * Math.PI * 2, rr = r * (1 - t * 0.85);
    const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
    if (i) g.lineTo(x, y); else g.moveTo(x, y);
  }
  g.stroke();
}

function stoneTexture(kind, base) {
  return cached(`ruinstone:${kind}:${base}`, () => {
    const s = 512, c = makeCanvas(s), g = c.getContext('2d'), rng = makeRng(kind.length * 31 + 5);
    weather(g, s, rng, base);
    if (kind === 'fluted') {
      const n = 8, w = s / n;
      for (let i = 0; i < n; i++) {
        const grad = g.createLinearGradient(i * w, 0, (i + 1) * w, 0);
        grad.addColorStop(0, 'rgba(255,252,244,0.34)'); grad.addColorStop(0.22, 'rgba(255,252,244,0)');
        grad.addColorStop(0.55, 'rgba(30,26,22,0.3)'); grad.addColorStop(0.8, 'rgba(30,26,22,0.05)'); grad.addColorStop(1, 'rgba(255,252,244,0.3)');
        g.fillStyle = grad; g.fillRect(i * w, 0, w, s);
      }
      // drum joints
      g.fillStyle = 'rgba(30,26,22,0.4)';
      for (const y of [s * 0.33, s * 0.71]) g.fillRect(0, y, s, 2);
    } else if (kind === 'carved') {
      // frame
      emboss(g, () => { g.strokeRect(22, 22, s - 44, s - 44); }, 7);
      emboss(g, () => { g.strokeRect(46, 46, s - 92, s - 92); }, 3);
      // a shell at the top
      emboss(g, () => {
        g.beginPath();
        for (let i = 0; i <= 8; i++) { const a = Math.PI + (i / 8) * Math.PI; g.moveTo(s / 2, 170); g.lineTo(s / 2 + Math.cos(a) * 92, 170 + Math.sin(a) * 92); }
        g.stroke();
        g.beginPath(); g.arc(s / 2, 170, 92, Math.PI, Math.PI * 2); g.stroke();
      }, 5);
      // paired scrolls and a rosette
      emboss(g, () => { spiral(g, 150, 250, 58, 1.6, 1, 0); spiral(g, s - 150, 250, 58, 1.6, -1, Math.PI); }, 6);
      emboss(g, () => { spiral(g, 140, 400, 44, 1.4, -1, 0.5); spiral(g, s - 140, 400, 44, 1.4, 1, Math.PI - 0.5); }, 5);
      emboss(g, () => {
        g.beginPath();
        for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.moveTo(s / 2, 350); g.quadraticCurveTo(s / 2 + Math.cos(a + 0.5) * 40, 350 + Math.sin(a + 0.5) * 40, s / 2 + Math.cos(a) * 56, 350 + Math.sin(a) * 56); }
        g.stroke();
        g.beginPath(); g.arc(s / 2, 350, 12, 0, 7); g.stroke();
      }, 4);
      // leafy swags between
      emboss(g, () => {
        g.beginPath(); g.moveTo(96, 300); g.bezierCurveTo(170, 360, 200, 330, s / 2 - 64, 350); g.stroke();
        g.beginPath(); g.moveTo(s - 96, 300); g.bezierCurveTo(s - 170, 360, s - 200, 330, s / 2 + 64, 350); g.stroke();
      }, 4);
    } else {
      // plain ashlar: a few block joints
      g.strokeStyle = 'rgba(30,26,22,0.45)'; g.lineWidth = 2;
      for (let r = 0; r < 4; r++) {
        const y = (r / 4) * s; g.beginPath(); g.moveTo(0, y); g.lineTo(s, y); g.stroke();
        for (let k = 0; k < 2; k++) { const x = ((k + (r % 2) * 0.5) / 2) * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + s / 4); g.stroke(); }
      }
    }
    return canvasTexture(c);
  });
}

const materials = new Map();
/** kind: 'plain' | 'fluted' | 'carved'. Materials are shared, so the same stone looks the same everywhere. */
export function ruinStoneMaterial(kind = 'plain', { color = 0xe9e3d7 } = {}) {
  const key = `${kind}:${color}`;
  if (!materials.has(key)) {
    const map = stoneTexture(kind, '#' + new THREE.Color(color).getHexString());
    materials.set(key, new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: kind === 'plain' ? 0.6 : 1.4, vertexColors: true, roughness: 0.92, metalness: 0 }));
  }
  return materials.get(key);
}
