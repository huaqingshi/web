// DmzCranes — red-crowned cranes standing and feeding in the wetland: white bodies, black necks
// and tail plumes, a red cap. All birds are merged into one mesh (one draw call).
//
//   createDmzCranes({ birds: [{ x, y, z, yaw, pose: 'stand' | 'feed' }], scale: 1 })
//
// A bird stands about 1.5 units tall at scale 1 and faces +X at yaw 0.
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';

function buildCrane(pb, pose = 'stand') {
  const white = 0xf5f3ee, black = 0x1b1c20, leg = 0x34353a;
  for (const s of [-1, 1]) pb.cyl(0.018, 0.022, 0.75, 4, { pos: [0.02 + s * 0.03, 0.37, s * 0.06], rot: [0, 0, s * 0.05], color: leg });
  pb.sphere(0.26, { pos: [0, 0.9, 0], scale: [1.45, 0.82, 0.8], rot: [0, 0, 0.15], color: white }, 7, 5);
  pb.cone(0.2, 0.5, 5, { pos: [-0.42, 0.85, 0], rot: [0, 0, 1.95], scale: [1, 1, 0.6], color: black });       // drooping tail plumes
  if (pose === 'feed') { // neck curved down to the water
    pb.cyl(0.04, 0.06, 0.5, 5, { pos: [0.42, 0.85, 0], rot: [0, 0, -1.9], color: black });
    pb.cyl(0.035, 0.04, 0.45, 5, { pos: [0.66, 0.58, 0], rot: [0, 0, -2.75], color: black });
    pb.sphere(0.06, { pos: [0.74, 0.36, 0], color: white }, 6, 4);
    pb.box(0.07, 0.03, 0.07, { pos: [0.72, 0.42, 0], color: 0xc22d28 });
    pb.cone(0.022, 0.22, 4, { pos: [0.8, 0.24, 0], rot: [0, 0, -2.6], color: 0x9a9070 });
  } else {
    pb.cyl(0.04, 0.06, 0.45, 5, { pos: [0.36, 1.12, 0], rot: [0, 0, -0.6], color: black });
    pb.cyl(0.034, 0.04, 0.42, 5, { pos: [0.5, 1.47, 0], rot: [0, 0, -0.08], color: black });
    pb.sphere(0.062, { pos: [0.52, 1.7, 0], color: white }, 6, 4);
    pb.box(0.07, 0.03, 0.07, { pos: [0.51, 1.76, 0], color: 0xc22d28 });
    pb.cone(0.022, 0.22, 4, { pos: [0.66, 1.68, 0], rot: [0, 0, -1.65], color: 0x9a9070 });
  }
}

export function createDmzCranes({ birds = [], scale = 1 } = {}) {
  const all = new PartBuilder();
  for (const b of birds) {
    const pb = new PartBuilder();
    buildCrane(pb, b.pose);
    all.add(pb.geometry(), { pos: [b.x, b.y ?? 0, b.z], rot: [0, b.yaw ?? 0, 0], scale: scale * (b.scale ?? 1) });
  }
  const mesh = all.build(paintMaterial({ roughness: 0.9, flatShading: true }));
  mesh.name = 'DmzCranes';
  return mesh;
}
