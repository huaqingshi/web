// EdoGuardBoats — the swarm of Japanese guard boats (bansen) that surrounded Perry's squadron:
// long open boats under oars, each with a banner at the stern and a paper lantern at the bow;
// a few carry a square sail. All boats are 2 InstancedMeshes + one point cloud of lanterns.
//   boats: [[x, z, heading (radians), size?, sail?], ...]
import * as THREE from 'three';
import { PartBuilder, hullGeometry } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { glowTexture } from '../core/textures.js';
import { waveHeightAt } from './Water.js';

function boatGeometry(length, sail, banner) {
  const pb = new PartBuilder();
  const hull = hullGeometry({
    length, beam: length * 0.2, depth: 0.9, stations: 12, ring: 3, bowTaper: 0.5, sternTaper: 0.2, sternFull: 0.75, bowSheer: 1.5, sternSheer: 0.5,
    colorAt: (v) => (v > 0.7 ? 0x8a6a48 : 0x4a3626), deckColor: 0x6a5238,
  });
  pb.add(hull.geometry, { pos: [0, 0.55, 0] });
  pb.box(0.16, 1.5, 0.16, { pos: [length * 0.5, 1.6, 0], rot: [0, 0, -0.5], color: 0x3a2a1e }); // tall stem post
  const rowers = 4;
  for (let i = 0; i < rowers; i++) {
    const x = -length * 0.22 + i * length * 0.14;
    pb.box(0.34, 0.8, 0.34, { pos: [x, 1.0, 0], color: i % 2 ? 0x2c3550 : 0x3a3f58 });       // crew in indigo
    pb.sphere(0.17, { pos: [x, 1.55, 0], color: 0xc9a27e }, 6, 4);
    for (const s of [-1, 1]) pb.box(0.06, 0.06, 2.6, { pos: [x + 0.2, 0.62, s * (length * 0.1 + 0.95)], rot: [s * 0.28, 0.12, 0], color: 0x7a6248 }); // oars
  }
  pb.box(0.36, 0.95, 0.36, { pos: [-length * 0.36, 1.2, 0], color: 0x1c1c22 });              // officer at the stern
  pb.sphere(0.18, { pos: [-length * 0.36, 1.85, 0], color: 0xc9a27e }, 6, 4);
  pb.cyl(0.03, 0.03, 3.2, 4, { pos: [-length * 0.44, 2.0, 0], color: 0x2a2018 });            // banner pole
  pb.box(0.03, 1.7, 0.62, { pos: [-length * 0.44, 2.7, 0.33], color: banner });
  pb.box(0.035, 0.3, 0.64, { pos: [-length * 0.44, 3.2, 0.33], color: 0x1c1c22 });
  pb.cyl(0.025, 0.025, 1.2, 4, { pos: [length * 0.36, 1.2, 0], color: 0x2a2018 });           // lantern staff
  if (sail) {
    pb.cyl(0.06, 0.09, 5.4, 5, { pos: [length * 0.06, 3.2, 0], color: 0x3a2a1e });
    pb.box(0.05, 3.3, 3.0, { pos: [length * 0.06 + 0.12, 3.9, 0], color: 0xd9d0bc });
    pb.cyl(0.05, 0.05, 3.3, 4, { pos: [length * 0.06 + 0.12, 5.55, 0], rot: [Math.PI / 2, 0, 0], color: 0x3a2a1e });
    for (const dz of [-0.75, 0.75]) pb.box(0.06, 3.3, 0.05, { pos: [length * 0.06 + 0.13, 3.9, dz], color: 0xb8ae98 }); // seams of the sailcloth
  }
  return pb.geometry();
}

export function createEdoGuardBoats({
  boats = [], length = 9, banner = 0xe9e2d0, lantern = 0xffc880, lanternSize = 2.6, waveHeight = 0.5,
} = {}) {
  const group = new THREE.Group();
  group.name = 'EdoGuardBoats';
  if (!boats.length) return group;
  const mat = paintMaterial({ roughness: 0.9, side: THREE.DoubleSide, flatShading: true });
  const sets = [false, true].map((sail) => {
    const list = boats.map((b, i) => ({ b, i })).filter(({ b }) => Boolean(b[4]) === sail);
    if (!list.length) return null;
    const mesh = new THREE.InstancedMesh(boatGeometry(length, sail, banner), mat, list.length);
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    group.add(mesh);
    return { list, mesh };
  }).filter(Boolean);

  const lampPos = new Float32Array(boats.length * 3);
  const lampGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(lampPos, 3));
  const lamps = new THREE.Points(lampGeo, new THREE.PointsMaterial({
    map: glowTexture(), color: lantern, size: lanternSize, sizeAttenuation: true, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, fog: true,
  }));
  lamps.frustumCulled = false;
  lamps.renderOrder = 14;
  group.add(lamps);

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const place = (t) => {
    for (const { list, mesh } of sets) {
      list.forEach(({ b: [x, z, yaw = 0, size = 1], i }, k) => {
        const y = waveHeightAt(x, z, t, waveHeight) * 0.85;
        q.setFromEuler(e.set(Math.sin(t * 1.2 + i * 1.7) * 0.05, yaw, Math.sin(t * 0.9 + i * 0.6) * 0.04, 'YXZ'));
        mesh.setMatrixAt(k, m.compose(p.set(x, y, z), q, s.setScalar(size)));
        lampPos[i * 3] = x + Math.cos(yaw) * length * 0.36 * size; lampPos[i * 3 + 1] = y + 1.95 * size; lampPos[i * 3 + 2] = z - Math.sin(yaw) * length * 0.36 * size;
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
    lampGeo.attributes.position.needsUpdate = true;
  };
  place(0);
  group.userData.update = (t) => place(t);
  group.userData.count = boats.length;
  return group;
}
