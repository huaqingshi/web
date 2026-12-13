// DmzGuards — the soldiers who stand watch on either side of the line: simple low-poly figures,
// all merged into one mesh (one draw call).
//
//   createDmzGuards({ people: [{ x, y, z, yaw, side: 'south' | 'north', pose: 'ready' | 'attention' }] })
//
//   side   'south' = dark uniform and helmet · 'north' = olive uniform and wide peaked cap
//   pose   'ready' = feet apart, fists clenched at the sides · 'attention' = heels together
// yaw 0 faces +Z. Figures stand on their own y.
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';

function buildGuard(pb, { side = 'south', pose = 'ready' } = {}) {
  const south = side === 'south';
  const coat = south ? 0x2a3430 : 0x6f6a44, trousers = south ? 0x252d2a : 0x66613f, boots = 0x17181a, skin = 0xd9b08c, belt = south ? 0x141516 : 0x4a3524;
  const stance = pose === 'ready' ? 0.2 : 0.09, arm = pose === 'ready' ? 0.2 : 0.06;
  for (const s of [-1, 1]) {
    pb.box(0.17, 0.16, 0.3, { pos: [s * stance, 0.08, 0.04], color: boots });
    pb.box(0.17, 0.78, 0.18, { pos: [s * stance, 0.5, 0], rot: [0, 0, s * (stance - 0.09) * 0.25], color: trousers });
    // arms held a little away from the body, fists closed
    pb.box(0.13, 0.62, 0.14, { pos: [s * (0.3 + arm * 0.5), 1.17, 0], rot: [0, 0, s * arm], color: coat });
    pb.box(0.11, 0.11, 0.12, { pos: [s * (0.31 + arm * 1.05), 0.83, 0], color: south ? 0x1a1b1c : skin });
  }
  pb.box(0.46, 0.62, 0.25, { pos: [0, 1.2, 0], color: coat });
  pb.box(0.48, 0.07, 0.27, { pos: [0, 0.93, 0], color: belt });
  pb.box(0.13, 0.1, 0.13, { pos: [0, 1.55, 0], color: skin });
  pb.box(0.2, 0.23, 0.21, { pos: [0, 1.7, 0], color: skin });
  if (south) {
    pb.sphere(0.16, { pos: [0, 1.78, 0], scale: [1, 0.72, 1.06], color: 0x15181a }, 8, 5);
    pb.box(0.2, 0.05, 0.03, { pos: [0, 1.71, 0.11], color: 0x0c0d0e });          // dark glasses
  } else {
    pb.cyl(0.11, 0.11, 0.09, 8, { pos: [0, 1.85, 0], color: 0x6f6a44 });
    pb.cyl(0.2, 0.17, 0.05, 10, { pos: [0, 1.91, 0], rot: [0.1, 0, 0], color: 0x6f6a44 });
    pb.box(0.2, 0.03, 0.1, { pos: [0, 1.82, 0.13], color: 0x1c1c1e });           // peak
    pb.box(0.23, 0.035, 0.23, { pos: [0, 1.845, 0], color: 0xa8302a });          // red cap band
  }
}

export function createDmzGuards({ people = [], scale = 1.25 } = {}) {
  const all = new PartBuilder();
  for (const p of people) {
    const pb = new PartBuilder();
    buildGuard(pb, p);
    all.add(pb.geometry(), { pos: [p.x, p.y ?? 0, p.z], rot: [0, p.yaw ?? 0, 0], scale });
  }
  const mesh = all.build(paintMaterial({ roughness: 0.9, flatShading: true }));
  mesh.name = 'DmzGuards';
  return mesh;
}
