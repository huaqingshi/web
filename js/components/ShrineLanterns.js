// ShrineLanterns — many stone lanterns (tōrō) drawn with three draw calls in total:
// instanced stone bodies, instanced glowing fireboxes, and one Points cloud of halos.
//   positions: [[x, y, z], ...] base positions (y = ground height)
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial, glowMaterial } from '../core/materials.js';
import { glowTexture } from '../core/textures.js';
import { makeRng } from '../core/rng.js';

function lanternGeometry(color) {
  const pb = new PartBuilder();
  pb.cyl(0.46, 0.55, 0.22, 6, { pos: [0, 0.11, 0], color });
  pb.cyl(0.17, 0.21, 1.15, 6, { pos: [0, 0.8, 0], color });
  pb.cyl(0.46, 0.3, 0.16, 6, { pos: [0, 1.45, 0], color });
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pb.box(0.08, 0.44, 0.08, { pos: [x * 0.2, 1.75, z * 0.2], color });
  pb.cone(0.66, 0.36, 6, { pos: [0, 2.15, 0], color: new THREE.Color(color).multiplyScalar(0.82) });
  pb.sphere(0.1, { pos: [0, 2.38, 0], color }, 6, 5);
  return pb.geometry();
}

export function createShrineLanterns({ positions = [], scale = 1.25, stone = 0x8d8c84, glow = 0xffb45a, haloSize = 5.5, seed = 2 } = {}) {
  const group = new THREE.Group();
  group.name = 'ShrineLanterns';
  const rng = makeRng(seed);
  const n = positions.length;
  const bodies = new THREE.InstancedMesh(lanternGeometry(stone), paintMaterial({ roughness: 1, flatShading: true }), n);
  const cores = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.4, 0.34), glowMaterial(glow, 2.2), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const halos = [];
  positions.forEach(([x, y, z], i) => {
    const s = scale * rng.range(0.92, 1.1);
    q.setFromAxisAngle(up, rng() * Math.PI);
    m.compose(new THREE.Vector3(x, y - 0.08, z), q, new THREE.Vector3(s, s, s));
    bodies.setMatrixAt(i, m);
    m.compose(new THREE.Vector3(x, y - 0.08 + 1.75 * s, z), q, new THREE.Vector3(s, s, s));
    cores.setMatrixAt(i, m);
    halos.push(x, y + 1.75 * s, z);
  });
  bodies.castShadow = true; bodies.receiveShadow = true;
  bodies.computeBoundingSphere(); cores.computeBoundingSphere();
  const mat = new THREE.PointsMaterial({
    map: glowTexture(), color: glow, size: haloSize, sizeAttenuation: true, transparent: true, opacity: 0.75,
    depthWrite: false, blending: THREE.AdditiveBlending, fog: true,
  });
  const pts = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(halos, 3)), mat);
  pts.renderOrder = 16;
  pts.userData.update = (t) => { mat.opacity = 0.68 + 0.08 * Math.sin(t * 3.1) + 0.05 * Math.sin(t * 8.3 + 1); };
  group.add(bodies, cores, pts);
  return group;
}
