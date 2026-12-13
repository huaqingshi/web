// Willow — weeping willows whose hanging strands sway in the wind. All trees together are
// two draw calls (trunks, strands).
//   createWillows({ trees: [[x, z, scale, yaw], ...], heightAt, leaf: 0x9aa043 })
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { makeRng } from '../core/rng.js';
import { addSway } from './RuinField.js';

function trunkGeometry() {
  const pb = new PartBuilder(), BARK = 0x3a3026, BARK2 = 0x4a3e30;
  pb.cyl(0.3, 0.5, 3.2, 7, { pos: [0, 1.6, 0], rot: [0, 0, 0.1], color: BARK });
  pb.cyl(0.2, 0.3, 2.6, 6, { pos: [0.02, 4.3, 0], rot: [0, 0, -0.14], color: BARK2 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4, tilt = 0.75 + (i % 2) * 0.25, len = 2.6 + (i % 3) * 0.5;
    const dx = Math.cos(a), dz = Math.sin(a), s = Math.sin(tilt), c = Math.cos(tilt);
    // a branch from the fork, pointing up and out
    pb.cyl(0.05, 0.13, len, 5, { pos: [0.2 + dx * s * len / 2, 5.4 + c * len / 2, dz * s * len / 2], rot: [dz * tilt, 0, -dx * tilt], color: BARK2 });
  }
  return pb.geometry();
}

function strandGeometry(strands, leaf, rng) {
  const pos = [], col = [], nrm = [], sway = [], idx = [];
  const top = new THREE.Color(leaf).multiplyScalar(0.72), low = new THREE.Color(leaf).lerp(new THREE.Color(0xd8c35a), 0.45);
  const R = 3.5, SEG = 3;
  for (let k = 0; k < strands; k++) {
    const a = rng() * Math.PI * 2, rr = R * Math.sqrt(rng()), u = rr / R;
    const x0 = 0.2 + Math.cos(a) * rr, z0 = Math.sin(a) * rr, y0 = 6.5 + (1 - u * u) * 1.5;
    const len = (3.2 + rng() * 2.8) * (0.75 + 0.25 * u), w = 0.07 + rng() * 0.07;
    const tx = -Math.sin(a + rng() * 2), tz = Math.cos(a + rng() * 2), base = pos.length / 3;
    for (let j = 0; j <= SEG; j++) {
      const t = j / SEG, out = 0.5 * Math.sin(t * 1.6) * u, ww = w * (1 - t * 0.5);
      const x = x0 + Math.cos(a) * out, z = z0 + Math.sin(a) * out, y = y0 - len * t;
      pos.push(x - tx * ww, y, z - tz * ww, x + tx * ww, y, z + tz * ww);
      const c = top.clone().lerp(low, t).multiplyScalar(0.85 + rng() * 0.3);
      col.push(c.r, c.g, c.b, c.r, c.g, c.b);
      nrm.push(Math.cos(a) * 0.5, 0.86, Math.sin(a) * 0.5, Math.cos(a) * 0.5, 0.86, Math.sin(a) * 0.5);
      sway.push(Math.pow(t, 1.4), Math.pow(t, 1.4));
      if (j < SEG) { const p = base + j * 2; idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aSway', new THREE.Float32BufferAttribute(sway, 1));
  g.setIndex(idx);
  return g;
}

export function createWillows({ trees = [], heightAt = () => 0, leaf = 0x9aa043, strands = 150, seed = 12 } = {}) {
  const group = new THREE.Group();
  group.name = 'Willows';
  const n = trees.length;
  if (!n) return group;
  const rng = makeRng(seed);
  const trunks = new THREE.InstancedMesh(trunkGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), n);
  const leafMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x33360f });
  const uTime = addSway(leafMat, 0.34, 0.8);
  const crowns = new THREE.InstancedMesh(strandGeometry(strands, leaf, rng), leafMat, n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  trees.forEach(([x, z, s = 1, yaw = 0], i) => {
    q.setFromAxisAngle(up, yaw);
    m.compose(new THREE.Vector3(x, heightAt(x, z) - 0.1, z), q, new THREE.Vector3(s, s, s));
    trunks.setMatrixAt(i, m); crowns.setMatrixAt(i, m);
  });
  trunks.castShadow = crowns.castShadow = true;
  trunks.computeBoundingSphere(); crowns.computeBoundingSphere();
  group.add(trunks, crowns);
  group.userData.update = (t) => { uTime.value = t; };
  return group;
}
