// GinzaWillows — the street willows of Ginza: a leaning trunk, a few arching boughs, and a
// curtain of fine hanging shoots that sways in the evening air. Every tree is an instance of one
// model, so the whole avenue costs one draw call.
//   trees   : [[x, z, scale, yaw], ...]
//   y       : ground (pavement) level        leaf / bark : colours
//   strands : hanging shoots per tree (the main cost: 6 triangles each)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PartBuilder } from '../core/geo.js';
import { makeRng } from '../core/rng.js';
import { addSway } from './RuinField.js';

const _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
function limb(pb, a, b, r0, r1, color, seg = 5) { // a tapering branch from point a to point b
  _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = _d.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, true);
  g.applyQuaternion(_q.setFromUnitVectors(_up, _d.normalize()));
  pb.add(g, { pos: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], color });
}

function willowGeometry(strands, leaf, bark, rng) {
  const pb = new PartBuilder(), dark = new THREE.Color(bark).multiplyScalar(0.8);
  const fork = [0.22, 2.7, 0.05];
  limb(pb, [0, 0, 0], fork, 0.27, 0.17, bark, 6);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + 0.5, c = Math.cos(a), s = Math.sin(a);
    const p1 = [fork[0] + c * 0.75, fork[1] + 1.3 + (k % 2) * 0.3, fork[2] + s * 0.75], p2 = [p1[0] + c * 0.95, p1[1] + 0.75, p1[2] + s * 0.95];
    limb(pb, fork, p1, 0.12, 0.08, dark);
    limb(pb, p1, p2, 0.08, 0.035, dark);
  }
  const wood = pb.geometry();
  wood.setAttribute('aSway', new THREE.BufferAttribute(new Float32Array(wood.attributes.position.count), 1));

  const pos = [], nrm = [], col = [], uv = [], sway = [];
  const top = new THREE.Color(leaf).multiplyScalar(0.7), tip = new THREE.Color(leaf).lerp(new THREE.Color(0xa9b56a), 0.4), c = new THREE.Color();
  const R = 2.35;
  for (let k = 0; k < strands; k++) {
    const a = rng() * Math.PI * 2, r = R * Math.sqrt(rng()), u = r / R, ca = Math.cos(a), sa = Math.sin(a);
    const len = (2.0 + rng() * 1.9) * (0.8 + 0.2 * u), w = 0.024 + rng() * 0.02, b = rng() * Math.PI, tx = Math.cos(b), tz = Math.sin(b);
    const out = 0.35 * (0.4 + u);
    const pts = [
      [0.22 + ca * r * 0.35, 4.75 + (1 - u * u) * 1.25, sa * r * 0.35, 0.7, 0],     // each shoot springs from near the crown, arches out, then hangs
      [0.22 + ca * r, 4.55 + (1 - u * u) * 1.1, sa * r, 1, 0],
      [0.22 + ca * (r + out), 4.55 + (1 - u * u) * 1.1 - len * 0.4, sa * (r + out), 0.85, 0.4],
      [0.22 + ca * (r + out + 0.15), 4.55 + (1 - u * u) * 1.1 - len, sa * (r + out + 0.15), 0.5, 1],
    ];
    const tone = 0.8 + rng() * 0.4;
    const vert = (p) => (side) => {
      pos.push(p[0] + side * tx * w * p[3], p[1], p[2] + side * tz * w * p[3]);
      nrm.push(ca * 0.45, 0.89, sa * 0.45);
      c.copy(top).lerp(tip, p[4]).multiplyScalar(tone); col.push(c.r, c.g, c.b);
      uv.push(0, 0); sway.push(Math.pow(p[4], 1.3));
    };
    for (let j = 0; j < 3; j++) {
      const A = vert(pts[j]), B = vert(pts[j + 1]);
      A(-1); A(1); B(-1); A(1); B(1); B(-1);
    }
  }
  const leaves = new THREE.BufferGeometry();
  leaves.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  leaves.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  leaves.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  leaves.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  leaves.setAttribute('aSway', new THREE.Float32BufferAttribute(sway, 1));
  return mergeGeometries([wood, leaves], false);
}

export function createGinzaWillows({ trees = [], y = 0.18, leaf = 0x5c7446, bark = 0x33291f, strands = 130, seed = 12 } = {}) {
  const n = trees.length;
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const uTime = addSway(mat, 0.3, 0.8);
  const mesh = new THREE.InstancedMesh(willowGeometry(strands, leaf, bark, makeRng(seed)), mat, n);
  mesh.name = 'GinzaWillows';
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  trees.forEach(([x, z, s = 1, yaw = 0], i) => {
    mesh.setMatrixAt(i, m.compose(new THREE.Vector3(x, y - 0.05, z), q.setFromAxisAngle(up, yaw), new THREE.Vector3(s, s, s)));
  });
  mesh.castShadow = true;
  mesh.computeBoundingSphere();
  mesh.userData.update = (t) => { uTime.value = t; };
  return mesh;
}
