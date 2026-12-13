// LotusPond — an autumn lotus bed: floating and raised leaves turning from green to brown,
// dry seed pods, a few last blossoms, and a pair of egrets standing in the shallows.
// (The water itself is the shared Water component; this only adds what grows in it.)
//   createLotusBed({ count, place: (rng) => [x, z], accept: (x, z) => boolean, level })   5 draw calls
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { makeRng } from '../core/rng.js';

function leafGeometry() {
  const seg = 12, pos = [0, -0.1, 0], col = [0.72, 0.8, 0.62], nrm = [0, 1, 0], idx = [];
  const span = Math.PI * 1.88;
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * span;
    pos.push(Math.cos(a), 0.05 * Math.sin(a * 3), Math.sin(a));
    col.push(1, 1, 1); nrm.push(0, 1, 0);
    if (i < seg) idx.push(0, i + 2, i + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}
function flowerGeometry() {
  const pb = new PartBuilder();
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + ring * 0.45, tilt = ring ? 0.35 : 0.85;
    pb.sphere(0.17, { pos: [Math.cos(a) * 0.14 * (2 - ring), 0.14 + ring * 0.06, Math.sin(a) * 0.14 * (2 - ring)], rot: [Math.sin(a) * tilt, 0, -Math.cos(a) * tilt], scale: [0.55, 1.5, 0.3], color: ring ? 0xffd9e0 : 0xf29cb4 }, 6, 4);
  }
  pb.cyl(0.07, 0.05, 0.1, 6, { pos: [0, 0.2, 0], color: 0xe6c04a });
  return pb.geometry();
}
function egretGeometry(spots) {
  const pb = new PartBuilder(), W = 0xf6f4ee, LEG = 0x2a2a26;
  for (const [x, y, z, yaw] of spots) {
    const dx = Math.cos(yaw), dz = Math.sin(yaw), at = (f, h) => [x + dx * f, y + h, z + dz * f];
    pb.cyl(0.02, 0.02, 0.9, 4, { pos: at(-0.03, 0.4), color: LEG });
    pb.cyl(0.02, 0.02, 0.9, 4, { pos: at(0.08, 0.4), color: LEG });
    pb.sphere(0.2, { pos: at(0, 0.98), rot: [0, -yaw, 0.35], scale: [1.9, 1, 1], color: W }, 8, 6);
    pb.cyl(0.04, 0.06, 0.5, 5, { pos: at(0.3, 1.32), rot: [0, -yaw, -0.5], color: W });
    pb.cyl(0.035, 0.04, 0.34, 5, { pos: at(0.4, 1.66), rot: [0, -yaw, 0.35], color: W });
    pb.sphere(0.075, { pos: at(0.38, 1.86), scale: [1.3, 1, 1], rot: [0, -yaw, 0], color: W }, 6, 5);
    pb.cone(0.025, 0.3, 4, { pos: at(0.58, 1.84), rot: [0, -yaw, -Math.PI / 2 - 0.15], color: 0xd9a530 });
  }
  return pb.geometry();
}

export function createLotusBed({
  count = 260, place = (rng) => [rng.range(-20, 20), rng.range(-20, 20)], accept = () => true, level = 0,
  flowers = 7, egrets = [[0, 0, 0.4], [2.2, 1.4, 2.6]], seed = 17,
} = {}) {
  const group = new THREE.Group();
  group.name = 'LotusBed';
  const rng = makeRng(seed);
  const spots = [];
  for (let tries = 0; spots.length < count && tries < count * 10; tries++) { const [x, z] = place(rng); if (accept(x, z)) spots.push([x, z]); }
  const n = spots.length;
  if (!n) return group;

  const lambert = (o = {}) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
  const leaves = new THREE.InstancedMesh(leafGeometry(), lambert({ side: THREE.DoubleSide }), n);
  const stems = new THREE.InstancedMesh(new PartBuilder().cyl(0.022, 0.03, 1, 4, { pos: [0, 0.5, 0], color: 0xffffff }).geometry(), lambert(), n * 2 + flowers + 2);
  const nPods = Math.round(n * 0.22);
  const pods = new THREE.InstancedMesh(new PartBuilder().cyl(0.17, 0.05, 0.22, 8, { color: 0xffffff }).geometry(), lambert(), nPods);
  const blooms = new THREE.InstancedMesh(flowerGeometry(), lambert(), Math.max(1, flowers));

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), v = new THREE.Vector3(), s = new THREE.Vector3();
  const GREEN = new THREE.Color(0x5f7f46), YELLOW = new THREE.Color(0xb7a548), BROWN = new THREE.Color(0x6b4e30);
  let iStem = 0, iPod = 0, iBloom = 0;
  const stem = (x, z, h, tone) => { m.compose(v.set(x, level - 0.3, z), q.identity(), s.set(1, h + 0.3, 1)); stems.setMatrixAt(iStem, m); stems.setColorAt(iStem++, c.set(tone)); };
  spots.forEach(([x, z], i) => {
    const kind = rng(), r = rng.range(0.45, 1.15), yaw = rng() * 6.28, age = rng();
    c.copy(GREEN).lerp(YELLOW, Math.min(1, age * 1.6)).lerp(BROWN, Math.max(0, age * 2 - 1.1)).multiplyScalar(rng.range(0.8, 1.15));
    if (kind < 0.4) {                    // floating
      m.compose(v.set(x, level + 0.03, z), q.setFromEuler(e.set(0, yaw, 0)), s.set(r, 0.25, r));
    } else if (kind < 0.86) {            // held up on its stem, tipped to the light
      const h = rng.range(0.35, 1.25);
      m.compose(v.set(x, level + h, z), q.setFromEuler(e.set(rng.range(-0.45, 0.45), yaw, rng.range(-0.45, 0.45))), s.set(r, 1.1, r));
      stem(x, z, h, 0x5c6a3a);
    } else {                             // dead and folded over
      const h = rng.range(0.4, 0.9);
      c.copy(BROWN).multiplyScalar(rng.range(0.7, 1.1));
      m.compose(v.set(x, level + h, z), q.setFromEuler(e.set(rng.range(0.9, 1.5), yaw, 0)), s.set(r * 0.8, 2.6, r * 0.5));
      stem(x, z, h, 0x54432c);
    }
    leaves.setMatrixAt(i, m); leaves.setColorAt(i, c);
    if (iPod < nPods && rng() < 0.3) {   // a seed pod nodding nearby
      const px = x + rng.range(-0.5, 0.5), pz = z + rng.range(-0.5, 0.5), h = rng.range(0.9, 1.7);
      m.compose(v.set(px, level + h, pz), q.setFromEuler(e.set(rng.range(-0.6, 0.6), 0, rng.range(-0.6, 0.6))), s.set(1, 1, 1));
      pods.setMatrixAt(iPod, m); pods.setColorAt(iPod++, c.set(0x5a4630).multiplyScalar(rng.range(0.8, 1.2)));
      stem(px, pz, h - 0.08, 0x54432c);
    } else if (iBloom < flowers && rng() < 0.05) {
      const h = rng.range(0.9, 1.4), k = rng.range(0.9, 1.3);
      m.compose(v.set(x + 0.6, level + h, z + 0.3), q.setFromEuler(e.set(0.15, rng() * 6, 0.1)), s.set(k, k, k));
      blooms.setMatrixAt(iBloom, m); blooms.setColorAt(iBloom++, c.set(0xffffff));
      stem(x + 0.6, z + 0.3, h, 0x5c6a3a);
    }
  });
  stems.count = iStem; pods.count = iPod; blooms.count = iBloom;
  for (const im of [leaves, stems, pods, blooms]) {
    if (!im.count) continue;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
    group.add(im);
  }
  leaves.castShadow = true;

  if (egrets.length) {
    const birds = new THREE.Mesh(egretGeometry(egrets.map(([x, z, yaw]) => [x, level - 0.25, z, yaw ?? 0])), lambert());
    birds.castShadow = true;
    group.add(birds);
  }
  return group;
}
