// BundSampans — the small working boats of the river: a low hull with an arched mat roof and
// a lantern. All of them are one InstancedMesh + one point cloud of lanterns, and they bob.
//   boats: [[x, z, heading (radians), size?], ...]
import * as THREE from 'three';
import { PartBuilder, hullGeometry } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { glowTexture } from '../core/textures.js';
import { waveHeightAt } from './Water.js';

export function createBundSampans({
  boats = [], length = 6.5, lantern = 0xffb868, lanternSize = 3.4, waveHeight = 0.2,
} = {}) {
  const group = new THREE.Group();
  group.name = 'BundSampans';
  const n = boats.length;
  if (!n) return group;

  const pb = new PartBuilder();
  const hull = hullGeometry({ length, beam: length * 0.27, depth: 0.8, stations: 10, ring: 3, bowTaper: 0.4, sternTaper: 0.25, sternFull: 0.7, bowSheer: 0.5, sternSheer: 0.35, colorAt: () => 0x33261c, deckColor: 0x574532 });
  pb.add(hull.geometry, { pos: [0, 0.45, 0] });
  pb.add(new THREE.CylinderGeometry(length * 0.13, length * 0.13, length * 0.36, 8, 1, true, 0, Math.PI), { pos: [-length * 0.06, 0.5, 0], rot: [0, 0, Math.PI / 2], color: 0x4f4534 }); // mat awning
  pb.cyl(0.035, 0.035, length * 0.6, 4, { pos: [-length * 0.5, 0.9, 0.2], rot: [0, 0, 1.0], color: 0x2a2018 });   // sculling oar
  pb.box(0.28, 1.15, 0.28, { pos: [-length * 0.36, 1.1, 0], color: 0x15161a });                                    // the boatman
  const mesh = new THREE.InstancedMesh(pb.geometry(), paintMaterial({ roughness: 0.9, side: THREE.DoubleSide, flatShading: true }), n);
  mesh.frustumCulled = false;

  const lampPos = new Float32Array(n * 3);
  const lampGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(lampPos, 3));
  const lamps = new THREE.Points(lampGeo, new THREE.PointsMaterial({
    map: glowTexture(), color: lantern, size: lanternSize, sizeAttenuation: true, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, fog: true,
  }));
  lamps.frustumCulled = false;
  lamps.renderOrder = 14;
  group.add(mesh, lamps);

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const place = (t) => {
    boats.forEach(([x, z, yaw = 0, size = 1], i) => {
      const y = waveHeightAt(x, z, t, waveHeight) * 0.8;
      q.setFromEuler(e.set(Math.sin(t * 1.1 + i * 1.7) * 0.05, yaw, Math.sin(t * 0.8 + i) * 0.03, 'YXZ'));
      mesh.setMatrixAt(i, m.compose(p.set(x, y, z), q, s.setScalar(size)));
      lampPos[i * 3] = x + Math.cos(yaw) * length * 0.2 * size; lampPos[i * 3 + 1] = y + 1.55 * size; lampPos[i * 3 + 2] = z - Math.sin(yaw) * length * 0.2 * size;
    });
    mesh.instanceMatrix.needsUpdate = true;
    lampGeo.attributes.position.needsUpdate = true;
  };
  place(0);
  group.userData.update = (t) => place(t);
  group.userData.lights = () => boats.map((b, i) => [lampPos[i * 3], lampPos[i * 3 + 1], lampPos[i * 3 + 2]]);
  return group;
}
