// GinzaClockTurret — the clock tower of a Ginza clockmaker's shop: a square brick turret with
// white stone dressings, four lit clock faces, a louvred lantern and a small domed cap.
// Three draw calls (brick, painted trim, clock faces). The origin is the foot of the turret.
//   size   : width of the square shaft      height : height of the shaft to the cornice
//   time   : [hours, minutes] shown on the faces      lit : false leaves the faces dark
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial, masonryMaterial } from '../core/materials.js';
import { cached, makeCanvas, canvasTexture } from '../core/textures.js';

function faceTexture([h, m]) {
  return cached(`ginza-clock-${h}-${m}`, () => {
    const s = 256, c = makeCanvas(s), g = c.getContext('2d');
    g.fillStyle = '#1a1612'; g.fillRect(0, 0, s, s);
    const gr = g.createRadialGradient(s / 2, s / 2, 10, s / 2, s / 2, s * 0.47);
    gr.addColorStop(0, '#fff6dc'); gr.addColorStop(1, '#f0d9a0');
    g.fillStyle = gr; g.beginPath(); g.arc(s / 2, s / 2, s * 0.46, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#1a1612'; g.lineWidth = 7; g.beginPath(); g.arc(s / 2, s / 2, s * 0.44, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, r0 = s * (i % 3 ? 0.36 : 0.32), r1 = s * 0.41;
      g.lineWidth = i % 3 ? 5 : 9;
      g.beginPath(); g.moveTo(s / 2 + Math.sin(a) * r0, s / 2 - Math.cos(a) * r0); g.lineTo(s / 2 + Math.sin(a) * r1, s / 2 - Math.cos(a) * r1); g.stroke();
    }
    const hand = (a, len, w) => { g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(s / 2, s / 2); g.lineTo(s / 2 + Math.sin(a) * len, s / 2 - Math.cos(a) * len); g.stroke(); };
    hand((((h % 12) + m / 60) / 12) * Math.PI * 2, s * 0.24, 12);
    hand((m / 60) * Math.PI * 2, s * 0.36, 7);
    return canvasTexture(c, { wrap: false });
  });
}

export function createClockTurret({ size = 3.6, height = 8.5, brick = 0xa5523a, mortar = 0xcdbfa8, white = 0xe6dfcf, cap = 0x3d5a52, time = [5, 50], lit = true } = {}) {
  const group = new THREE.Group();
  group.name = 'ClockTurret';
  const b = new PartBuilder(), t = new PartBuilder(), f = new PartBuilder(), S = size, H = height;
  b.box(S, H, S, { pos: [0, H / 2, 0], tile: 1.7, color: 0xffffff });
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) t.box(0.44, H, 0.44, { pos: [sx * (S / 2 - 0.16), H / 2, sz * (S / 2 - 0.16)], color: white }); // quoins
  t.box(S + 0.5, 0.3, S + 0.5, { pos: [0, H * 0.42, 0], color: white });
  t.box(S + 0.7, 0.4, S + 0.7, { pos: [0, H + 0.2, 0], color: white });
  const fy = H * 0.72, fr = S * 0.74;
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2, dx = Math.sin(a), dz = Math.cos(a);
    t.box(fr + 0.3, fr + 0.3, 0.12, { pos: [dx * (S / 2 + 0.02), fy, dz * (S / 2 + 0.02)], rot: [0, a, 0], color: white });
    f.add(new THREE.PlaneGeometry(fr, fr), { pos: [dx * (S / 2 + 0.1), fy, dz * (S / 2 + 0.1)], rot: [0, a, 0] });
    t.box(0.8, 1.5, 0.1, { pos: [dx * (S / 2 + 0.02), H * 0.2, dz * (S / 2 + 0.02)], rot: [0, a, 0], color: 0x1d2430 });   // a dark window lower down
  }
  // lantern stage and cap
  t.box(S * 0.62, 1.5, S * 0.62, { pos: [0, H + 1.15, 0], color: 0xd2cab8 });
  for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2; t.box(S * 0.3, 1.0, 0.08, { pos: [Math.sin(a) * S * 0.315, H + 1.15, Math.cos(a) * S * 0.315], rot: [0, a, 0], color: 0x2a2f33 }); }
  t.box(S * 0.74, 0.2, S * 0.74, { pos: [0, H + 2.0, 0], color: white });
  t.sphere(S * 0.33, { pos: [0, H + 2.1, 0], scale: [1, 0.9, 1], color: cap }, 8, 5);
  t.cyl(0.03, 0.06, 1.6, 5, { pos: [0, H + 3.1, 0], color: 0xc9a84a });
  const brickMesh = b.build(masonryMaterial({ color: brick, mortar, rows: 8, cols: 4, side: THREE.FrontSide }));
  const faces = f.build(new THREE.MeshBasicMaterial({ map: faceTexture(time), color: lit ? new THREE.Color(1.5, 1.3, 0.95) : new THREE.Color(0.3, 0.32, 0.38) }), { shadows: false });
  group.add(brickMesh, t.build(paintMaterial({ roughness: 0.8 })), faces);
  group.userData.top = H + 3.9;
  return group;
}
