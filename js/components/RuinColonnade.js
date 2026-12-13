// RuinColonnade — a stone terrace with standing and broken marble columns, in the manner of the
// Yuanyingguan ("Immense Ocean Observatory") ruin at Yuanmingyuan. Three draw calls in all.
//
//   createRuinColonnade({
//     platform: { width, depth, height },                 // the terrace; its centre is the object's origin
//     columns:  [{ x, z, height, radius, state }],          // state: 'whole' | 'broken' | 'stump'
//     beams:    [[i, j], [i, j, 'half']],                    // entablature fragments resting on columns i and j
//     crows:    [i, ...],                                   // columns with a crow perched on top
//   })
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { ruinStoneMaterial } from './RuinStone.js';
import { makeRng } from '../core/rng.js';

const MARBLE = 0xffffff, SHADE = 0xcfc8ba, BREAK = 0xa39a8c, DARK = 0x8a8276;

export function createRuinColonnade({
  platform = { width: 44, depth: 20, height: 2.2 },
  columns = [], beams = [], crows = [], seed = 3,
} = {}) {
  const group = new THREE.Group();
  group.name = 'RuinColonnade';
  const rng = makeRng(seed);
  const plain = new PartBuilder(), fluted = new PartBuilder(), carved = new PartBuilder();
  const { width: W, depth: D, height: PH } = platform;

  // terrace: a core block, a moulded edge, worn steps on the south (+Z) side, broken balustrade posts
  plain.box(W, PH, D, { pos: [0, PH / 2, 0], color: SHADE, tile: 4 });
  plain.box(W + 0.8, 0.35, D + 0.8, { pos: [0, PH - 0.18, 0], color: MARBLE, tile: 4 });
  plain.box(W + 0.5, 0.4, D + 0.5, { pos: [0, 0.2, 0], color: DARK, tile: 4 });
  for (let i = 0; i < 6; i++) plain.box(13 - i * 0.2, PH / 6, 1.0, { pos: [rng.range(-0.1, 0.1), PH - (i + 0.5) * (PH / 6), D / 2 + 0.5 + i * 0.95], rot: [0, rng.range(-0.012, 0.012), 0], color: i % 2 ? SHADE : MARBLE, tile: 4 });
  for (let i = 0; i < 12; i++) {
    const x = -W / 2 + 1 + (i / 11) * (W - 2);
    if (Math.abs(x) < 7.5 || rng() < 0.35) continue;                    // gaps: the stair, and missing posts
    const h = rng.range(0.5, 1.5);
    plain.box(0.55, h, 0.55, { pos: [x, PH + h / 2, D / 2 - 0.5], rot: [0, 0, rng.range(-0.05, 0.05)], color: SHADE, tile: 2 });
  }

  const tops = [];
  columns.forEach((c, i) => {
    const r = c.radius ?? 0.62, H = c.height ?? 9.5, state = c.state ?? 'whole';
    const x = c.x, z = c.z, y0 = PH;
    plain.box(r * 2.9, r * 0.7, r * 2.9, { pos: [x, y0 + r * 0.35, z], color: MARBLE, tile: 3 });
    plain.cyl(r * 1.22, r * 1.36, r * 0.36, 14, { pos: [x, y0 + r * 0.88, z], color: SHADE });
    plain.cyl(r * 1.06, r * 1.22, r * 0.3, 14, { pos: [x, y0 + r * 1.21, z], color: MARBLE });
    const baseTop = y0 + r * 1.36;
    const frac = state === 'whole' ? 1 : state === 'broken' ? rng.range(0.45, 0.8) : rng.range(0.12, 0.22);
    const sh = (H - r * 1.36 - (state === 'whole' ? r * 2 : 0)) * frac;
    fluted.cyl(r * (1 - 0.14 * frac), r, sh, 16, { pos: [x, baseTop + sh / 2, z], rot: [0, rng() * 3, 0], color: MARBLE, tile: r * 4.2 });
    let top = baseTop + sh;
    if (state === 'whole') {
      plain.cyl(r * 0.98, r * 0.9, r * 0.22, 14, { pos: [x, top + r * 0.11, z], color: SHADE });               // necking
      carved.cyl(r * 1.5, r * 0.92, r * 1.35, 12, { pos: [x, top + r * 0.9, z], color: MARBLE, tile: r * 3 });   // bell of the capital
      for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {                                           // corner volutes
        plain.cyl(r * 0.36, r * 0.36, r * 0.5, 8, { pos: [x + sx * r * 1.18, top + r * 1.3, z + sz * r * 1.18], rot: [Math.PI / 2, sx * sz * Math.PI / 4, 0], color: MARBLE });
      }
      plain.box(r * 3.1, r * 0.42, r * 3.1, { pos: [x, top + r * 1.79, z], color: MARBLE, tile: 3 });           // abacus
      top += r * 2;
    } else {
      // the break: a slanted, darker cap
      plain.cyl(r * 0.8, r * (1 - 0.14 * frac), r * 0.5, 12, { pos: [x, top + r * 0.12, z], rot: [rng.range(0.2, 0.42), rng() * 6, 0], color: BREAK });
      top += r * 0.3;
    }
    tops[i] = new THREE.Vector3(x, top, z);
  });

  // entablature fragments: architrave, carved frieze, cornice
  for (const [i, j, kind] of beams) {
    const a = tops[i], b = tops[j];
    if (!a || !b) continue;
    const r = columns[i].radius ?? 0.62;
    const end = kind === 'half' ? a.clone().lerp(b, 0.52) : b;
    const mid = a.clone().add(end).multiplyScalar(0.5), len = a.distanceTo(end) + r * (kind === 'half' ? 1.6 : 3.2);
    const yaw = -Math.atan2(end.z - a.z, end.x - a.x), y = Math.max(a.y, b.y);
    const off = kind === 'half' ? r * 0.8 : 0, cx = mid.x - Math.cos(yaw) * off, cz = mid.z + Math.sin(yaw) * off;
    plain.box(len, r * 0.95, r * 2.5, { pos: [cx, y + r * 0.48, cz], rot: [0, yaw, 0], color: MARBLE, tile: 3 });
    carved.box(len, r * 1.0, r * 2.3, { pos: [cx, y + r * 1.45, cz], rot: [0, yaw, 0], color: MARBLE, tile: r * 2.2 });
    plain.box(len + r * 0.6, r * 0.5, r * 3.2, { pos: [cx, y + r * 2.2, cz], rot: [0, yaw, 0], color: SHADE, tile: 3 });
    plain.box(len * 0.7, r * 0.3, r * 3.5, { pos: [cx - Math.cos(yaw) * len * 0.1, y + r * 2.6, cz + Math.sin(yaw) * len * 0.1], rot: [0, yaw, 0.01], color: BREAK, tile: 3 });
    tops[i] = tops[i].clone().setY(y + r * 2.75); tops[j] = kind === 'half' ? tops[j] : tops[j].clone().setY(y + r * 2.75);
  }

  // crows: small dark birds perched on the stone
  for (const i of crows) {
    const p = tops[i];
    if (!p) continue;
    const a = rng() * 6.28, K = 0x0e0e12, dx = Math.cos(a), dz = Math.sin(a);
    plain.sphere(0.24, { pos: [p.x, p.y + 0.3, p.z], scale: [1.5, 1, 1], rot: [0, -a, 0.35], color: K }, 7, 5);
    plain.sphere(0.14, { pos: [p.x + dx * 0.3, p.y + 0.52, p.z + dz * 0.3], color: K }, 6, 5);
    plain.cone(0.05, 0.22, 4, { pos: [p.x + dx * 0.5, p.y + 0.5, p.z + dz * 0.5], rot: [0, -a, -Math.PI / 2], color: 0x1c1c20 });
    plain.box(0.4, 0.05, 0.16, { pos: [p.x - dx * 0.42, p.y + 0.18, p.z - dz * 0.42], rot: [0, -a, 0.5], color: K });
  }

  const add = (pb, kind) => { if (!pb.empty) group.add(pb.build(ruinStoneMaterial(kind))); };
  add(plain, 'plain'); add(fluted, 'fluted'); add(carved, 'carved');
  group.userData.tops = tops; // top of each column (local coordinates), e.g. for hotspots
  return group;
}
