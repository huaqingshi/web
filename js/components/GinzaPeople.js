// GinzaPeople — the evening crowd: men and women in kimono and in Western dress, strolling the
// pavements or standing about. Four instanced meshes (one per kind of dress), moved on the CPU.
//   lanes    : [{ x, z0, z1 }] straight walking lines (pavements run along Z); walkers wrap round at the ends
//   walkers  : how many people stroll the lanes
//   standing : [[x, z, yaw, kind?]] people who stay put (kind: 0 kimono man, 1 kimono woman, 2 Western man, 3 Western woman)
//   y        : pavement level
import * as THREE from 'three';
import { makeRng } from '../core/rng.js';
import { figureGeometry, addGait, gaitTime } from './GinzaFigures.js';

const KINDS = [
  { kind: 'kimono', colors: { robe: 0xb9b3a6, coat: 0x8f8c88, obi: 0xa08a5a, hat: 0x2a2624 }, share: 0.36,
    tints: [0x56617e, 0x6b6257, 0x3f4f4a, 0x7a6a58, 0x4a4660, 0x8a8478] },
  { kind: 'kimono-woman', colors: { robe: 0xd9d2cc, obi: 0xe6c070 }, share: 0.3,
    tints: [0xc56a7e, 0x7f8fc2, 0xb7a06a, 0x8f6aa5, 0x6fa39a, 0xd08a6a, 0xa64a50] },
  { kind: 'western', colors: {}, share: 0.22, tints: [0xffffff, 0xd8d0c8, 0xc0c8e0, 0xe6dccb] },
  { kind: 'western-woman', colors: { robe: 0xc9c2cc, coat: 0x9a8fa0 }, share: 0.12, tints: [0x8f5a82, 0x5f7fa8, 0xa8785a, 0x6a8f6f] },
];

export function createStreetPeople({ lanes = [], walkers = 30, standing = [], y = 0.18, speed = [0.9, 1.45], seed = 21 } = {}) {
  const group = new THREE.Group();
  group.name = 'StreetPeople';
  const rng = makeRng(seed);
  const people = [];
  const pickKind = () => { let u = rng(); for (let k = 0; k < KINDS.length; k++) { if (u < KINDS[k].share) return k; u -= KINDS[k].share; } return 0; };
  for (let i = 0; i < walkers && lanes.length; i++) {
    const lane = lanes[i % lanes.length], dir = rng() < 0.5 ? 1 : -1;
    people.push({ kind: pickKind(), lane, x: lane.x + rng.range(-0.35, 0.35), z: rng.range(lane.z1, lane.z0), dir, v: rng.range(speed[0], speed[1]), walk: 1, s: rng.range(0.93, 1.05) });
  }
  for (const [x, z, yaw = 0, kind] of standing) people.push({ kind: kind ?? pickKind(), x, z, yaw, walk: 0, s: rng.range(0.93, 1.05) });

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color();
  const sets = KINDS.map((K, k) => {
    const mine = people.filter((o) => o.kind === k);
    if (!mine.length) return null;
    const geo = figureGeometry(K.kind, K.colors);
    const walk = new Float32Array(mine.length * 2);
    mine.forEach((o, i) => { walk[i * 2] = o.walk; walk[i * 2 + 1] = rng() * 6.28; o.phase = walk[i * 2 + 1]; });
    geo.setAttribute('aWalk', new THREE.InstancedBufferAttribute(walk, 2));
    const mesh = new THREE.InstancedMesh(geo, addGait(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), { speed: 7, instanced: true }), mine.length);
    mine.forEach((o, i) => { c.set(rng.pick(K.tints)); c.multiplyScalar(rng.range(0.85, 1.1)); mesh.setColorAt(i, c); });
    mesh.frustumCulled = false;
    group.add(mesh);
    return { mesh, mine };
  }).filter(Boolean);

  const place = (t) => {
    for (const { mesh, mine } of sets) {
      mine.forEach((o, i) => {
        const yaw = o.walk ? (o.dir > 0 ? 0 : Math.PI) : o.yaw;
        q.setFromAxisAngle(up, yaw);
        p.set(o.x, y + (o.walk ? Math.abs(Math.sin(t * 7 + o.phase)) * 0.025 : 0), o.z);
        mesh.setMatrixAt(i, m.compose(p, q, sc.setScalar(o.s)));
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
  place(0);
  group.userData.update = (t, dt) => {
    gaitTime.value = t;
    for (const o of people) {
      if (!o.walk) continue;
      o.z += o.dir * o.v * dt;
      if (o.z > o.lane.z0) o.z = o.lane.z1; else if (o.z < o.lane.z1) o.z = o.lane.z0;
    }
    place(t);
  };
  return group;
}
