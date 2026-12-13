// DmzFlagpole — a very tall lattice flag tower of the kind that stands in the two villages inside
// the Demilitarized Zone, with a small, simply drawn flag that stirs in the air.
//
//   createDmzFlagpole({ height: 60, flag: 'north' })
//
//   flag      'north' | 'south' | 'un' | a hex colour for a plain flag
//   flagSize  [width, height] of the flag          wave  0 = hanging still … 1 = lively
// The tower stands on y = 0; the flag flies toward +X.
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { cached, makeCanvas, canvasTexture } from '../core/textures.js';

// Deliberately simple flags: bands and a disc, no fine detail.
function flagTexture(flag) {
  return cached(`dmz-flag:${flag}`, () => {
    const w = 96, h = 64, c = makeCanvas(w, h), g = c.getContext('2d');
    if (flag === 'north') {
      g.fillStyle = '#2b4f9e'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#f4f2ec'; g.fillRect(0, h * 0.17, w, h * 0.66);
      g.fillStyle = '#c8322e'; g.fillRect(0, h * 0.21, w, h * 0.58);
      g.fillStyle = '#f4f2ec'; g.beginPath(); g.arc(w * 0.32, h * 0.5, h * 0.17, 0, Math.PI * 2); g.fill();
    } else if (flag === 'south') {
      g.fillStyle = '#f6f4ee'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#c8322e'; g.beginPath(); g.arc(w / 2, h / 2, h * 0.24, Math.PI, 0); g.fill();
      g.fillStyle = '#2b4f9e'; g.beginPath(); g.arc(w / 2, h / 2, h * 0.24, 0, Math.PI); g.fill();
    } else if (flag === 'un') {
      g.fillStyle = '#5b92d8'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#f4f2ec'; g.lineWidth = 4; g.beginPath(); g.arc(w / 2, h / 2, h * 0.22, 0, Math.PI * 2); g.stroke();
    } else {
      g.fillStyle = '#' + new THREE.Color(flag).getHexString(); g.fillRect(0, 0, w, h);
    }
    return canvasTexture(c, { wrap: false });
  });
}

export function createDmzFlagpole({ height = 60, base = 7, flag = 'north', flagSize = [10, 6.4], steel = 0xb9bdc0, wave = 0.5, seed = 0 } = {}) {
  const group = new THREE.Group();
  group.name = 'DmzFlagpole';
  const pb = new PartBuilder();
  // a four-legged lattice that tapers toward the top
  const half = (y) => (base / 2) * (1 - y / height) ** 1.5 + 0.35;
  const bays = Math.max(5, Math.round(height / 8));
  for (let b = 0; b < bays; b++) {
    const y0 = (b / bays) ** 0.85 * height * 0.94, y1 = ((b + 1) / bays) ** 0.85 * height * 0.94, w0 = half(y0), w1 = half(y1), ym = (y0 + y1) / 2, wm = (w0 + w1) / 2;
    const lean = Math.atan2(w0 - w1, y1 - y0), legLen = Math.hypot(y1 - y0, (w0 - w1) * Math.SQRT2), thick = 0.16 + 0.3 * (1 - ym / height);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pb.box(thick, legLen, thick, { pos: [sx * wm, ym, sz * wm], rot: [-sz * lean, 0, sx * lean], color: steel });
    const diag = Math.hypot(wm * 2, y1 - y0), a = Math.atan2(y1 - y0, wm * 2) * (b % 2 ? 1 : -1), t = thick * 0.55;
    for (const s of [-1, 1]) {
      pb.box(diag, t, t, { pos: [0, ym, s * wm], rot: [0, 0, a], color: steel });
      pb.box(t, t, diag, { pos: [s * wm, ym, 0], rot: [-a, 0, 0], color: steel });
      pb.box(w1 * 2, t, t, { pos: [0, y1, s * w1], color: steel });
      pb.box(t, t, w1 * 2, { pos: [s * w1, y1, 0], color: steel });
    }
  }
  pb.cyl(0.12, 0.2, height * 0.1, 6, { pos: [0, height * 0.95, 0], color: steel });
  pb.box(base + 2, 0.6, base + 2, { pos: [0, 0.3, 0], color: 0x9d9b93 });
  const tower = pb.build(paintMaterial({ roughness: 0.6, metalness: 0.2 }));
  tower.receiveShadow = false;
  group.add(tower);

  // the flag: a small plane whose vertices ripple
  const [fw, fh] = flagSize, segs = 10;
  const geo = new THREE.PlaneGeometry(fw, fh, segs, 2);
  const mat = new THREE.MeshLambertMaterial({ map: flagTexture(flag), side: THREE.DoubleSide });
  const cloth = new THREE.Mesh(geo, mat);
  cloth.position.set(fw / 2 + 0.15, height - fh / 2 - 0.3, 0);
  group.add(cloth);
  const pos = geo.attributes.position, rest = pos.array.slice();
  group.userData.update = (t) => {
    for (let i = 0; i < pos.count; i++) {
      const x = rest[i * 3] + fw / 2, k = x / fw;                 // 0 at the hoist … 1 at the fly
      pos.setZ(i, Math.sin(x * 1.1 - t * 2.6 + seed) * 0.55 * k * wave + Math.sin(x * 0.45 - t * 1.3 + seed * 2) * 0.5 * k * wave);
      pos.setY(i, rest[i * 3 + 1] - k * k * fh * 0.22 * (1 - wave * 0.6));   // the fly droops in light air
    }
    pos.needsUpdate = true;
  };
  group.userData.update(0);
  return group;
}
