// CampWorkers — simple low-poly figures of Chinese railroad workers: padded jackets, broad bamboo
// hats, a queue down the back. All figures are baked into one mesh (one draw call).
//
//   createWorkers({ people: [{ x, y, z, yaw, pose }], scale: 1.35 })
//   pose: 'stand' | 'carry' (shoulder pole with two baskets) | 'squat' | 'swing' (raising a hammer or pick)
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { makeRng } from '../core/rng.js';

const JACKETS = [0x3f5876, 0x4a6584, 0x35485e, 0x5a5f6a, 0x4f4a44, 0x2f4058];
const SKIN = 0xc9a27e, STRAW = 0xd9c48e, TROUSER = 0x2a2e3a;

export function createWorkers({ people = [], scale = 1.35, seed = 8 } = {}) {
  const pb = new PartBuilder();
  const rng = makeRng(seed);
  const m = new THREE.Matrix4(), e = new THREE.Euler(), v = new THREE.Vector3();

  for (const p of people) {
    const pose = p.pose || 'stand';
    const jacket = rng.pick(JACKETS);
    const k = scale * rng.range(0.93, 1.05);
    const squat = pose === 'squat';
    // each part is described in the figure's own frame (facing +X, feet at y = 0), then placed in the world
    const put = (kind, dims, pos, rot, color, extra) => {
      e.set(0, p.yaw || 0, 0);
      m.makeRotationFromEuler(e);
      v.set(pos[0] * k, pos[1] * k, pos[2] * k).applyMatrix4(m).add(new THREE.Vector3(p.x, p.y || 0, p.z));
      const o = { pos: [v.x, v.y, v.z], rot: [rot[0], (p.yaw || 0) + rot[1], rot[2]], color, scale: k };
      if (kind === 'box') pb.box(dims[0], dims[1], dims[2], o);
      else if (kind === 'cyl') pb.cyl(dims[0], dims[1], dims[2], dims[3] || 6, o);
      else if (kind === 'cone') pb.cone(dims[0], dims[1], dims[2] || 8, o);
      else pb.sphere(dims[0], { ...o, scale: extra ? extra.map((s) => s * k) : k }, 7, 5);
    };
    const hip = squat ? 0.42 : 0.86;      // height of the hips
    const lean = pose === 'swing' ? 0.25 : pose === 'carry' ? 0.08 : squat ? 0.3 : 0;
    if (squat) {
      put('box', [0.42, 0.2, 0.16], [0.16, 0.3, 0.11], [0, 0, 0], TROUSER); put('box', [0.42, 0.2, 0.16], [0.16, 0.3, -0.11], [0, 0, 0], TROUSER);
      put('box', [0.16, 0.34, 0.15], [0.32, 0.17, 0.11], [0, 0, 0], TROUSER); put('box', [0.16, 0.34, 0.15], [0.32, 0.17, -0.11], [0, 0, 0], TROUSER);
    } else {
      const stride = pose === 'carry' ? 0.22 : pose === 'swing' ? 0.14 : 0.03;
      put('box', [0.17, 0.88, 0.17], [stride, 0.44, 0.11], [0, 0, -stride * 0.9], TROUSER);
      put('box', [0.17, 0.88, 0.17], [-stride, 0.44, -0.11], [0, 0, stride * 0.9], TROUSER);
    }
    put('box', [0.3, 0.62, 0.44], [lean * 0.3, hip + 0.3, 0], [0, 0, -lean], jacket);     // jacket
    const sh = hip + 0.56, hx = lean * 0.6;                                                 // shoulder height / head offset
    put('sphere', [0.14], [hx + 0.02, sh + 0.2, 0], [0, 0, 0], SKIN);
    put('cone', [0.4, 0.2, 9], [hx + 0.02, sh + 0.38, 0], [0, 0, 0], STRAW);
    put('box', [0.04, 0.42, 0.05], [hx - 0.16, sh - 0.08, 0], [0, 0, 0.1], 0x15141a);       // queue
    if (pose === 'carry') {
      put('box', [0.11, 0.5, 0.11], [hx + 0.14, sh - 0.12, 0.26], [0, 0, 1.0], jacket); put('box', [0.11, 0.5, 0.11], [hx + 0.14, sh - 0.12, -0.26], [0, 0, 1.0], jacket);
      put('cyl', [0.025, 0.025, 2.3, 5], [hx + 0.02, sh + 0.02, 0], [0, Math.PI / 2, Math.PI / 2], 0x8a6c44);          // the pole, across the shoulders
      for (const s of [-1, 1]) {
        put('cyl', [0.012, 0.012, 0.75, 4], [hx + 0.02, sh - 0.35, s * 1.1], [0, 0, 0], 0x6a5a40);
        put('cyl', [0.3, 0.2, 0.36, 8], [hx + 0.02, sh - 0.86, s * 1.1], [0, 0, 0], 0xb89862);
        put('sphere', [0.24], [hx + 0.02, sh - 0.7, s * 1.1], [0, 0, 0], 0x7a7c86, [1, 0.5, 1]);            // broken rock
      }
    } else if (pose === 'swing') {
      put('box', [0.11, 0.56, 0.11], [hx + 0.2, sh + 0.2, 0.2], [0, 0, -0.5], jacket); put('box', [0.11, 0.56, 0.11], [hx + 0.2, sh + 0.2, -0.2], [0, 0, -0.5], jacket);
      put('cyl', [0.022, 0.022, 1.1, 5], [hx + 0.1, sh + 0.72, 0], [0, 0, 0.55], 0x6a4e38);
      put('box', [0.12, 0.12, 0.34], [hx - 0.2, sh + 1.18, 0], [0, 0, 0.55], 0x33353c);                     // hammer head
    } else if (squat) {
      put('box', [0.11, 0.5, 0.11], [hx + 0.26, sh - 0.14, 0.2], [0, 0, 1.2], jacket); put('box', [0.11, 0.5, 0.11], [hx + 0.26, sh - 0.14, -0.2], [0, 0, 1.2], jacket);
      put('cyl', [0.06, 0.045, 0.06, 6], [hx + 0.5, sh - 0.2, 0], [0, 0, 0], 0xe6e2d6);                     // a bowl of tea
    } else {
      put('box', [0.11, 0.58, 0.11], [hx, sh - 0.24, 0.28], [0, 0, 0.05], jacket); put('box', [0.11, 0.58, 0.11], [hx, sh - 0.24, -0.28], [0, 0, 0.05], jacket);
    }
  }
  const mesh = pb.build(paintMaterial({ roughness: 0.95, flatShading: true }));
  mesh.name = 'Workers';
  return mesh;
}
