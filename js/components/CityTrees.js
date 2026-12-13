// CityTrees — small round street / garden trees, all drawn in one call.
// Unlike the forests in Trees.js you say exactly where each one stands:
//   createCityTrees([[x, z, size], [x, z, size, y], ...], { colors: [...] })
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { makeRng } from '../core/rng.js';

export function createCityTrees(points, {
  colors = [0x5f7a3c, 0x6f8a42, 0x4f6c38, 0x82903f, 0x9a9440], shadows = true, seed = 4, name = 'CityTrees',
} = {}) {
  const pb = new PartBuilder();
  pb.add(new THREE.CylinderGeometry(0.05, 0.08, 0.6, 3, 1, true), { pos: [0, 0.3, 0], color: 0x4a3626 });
  pb.add(new THREE.IcosahedronGeometry(0.52, 0), { pos: [0, 0.92, 0], scale: [1, 0.86, 1], color: 0xffffff });
  const mesh = new THREE.InstancedMesh(pb.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), Math.max(1, points.length));
  mesh.name = name;
  const rng = makeRng(seed);
  const palette = colors.map((c) => new THREE.Color(c));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  points.forEach(([x, z, s = 1, y = 0], i) => {
    q.setFromAxisAngle(up, rng() * Math.PI * 2);
    m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s * rng.range(0.85, 1.2), s * rng.range(0.85, 1.25), s * rng.range(0.85, 1.2)));
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, c.copy(rng.pick(palette)).multiplyScalar(rng.range(0.8, 1.15)));
  });
  mesh.count = points.length;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = shadows;
  mesh.receiveShadow = false;
  mesh.computeBoundingSphere();
  return mesh;
}
