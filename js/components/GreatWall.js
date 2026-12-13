// GreatWall — a brick wall that follows the terrain along a path, with crenellations on the
// outer (enemy-facing) side and watchtowers at intervals.
//   points:   [[x, z], ...] control points of the wall line
//   heightAt: (x, z) => ground height (usually terrain.userData.heightAt)
import * as THREE from 'three';
import { ribbonGeometry, mergeColored } from '../core/geo.js';
import { masonryMaterial } from '../core/materials.js';
import { createWatchtower } from './Watchtower.js';

export function createGreatWall({
  points, heightAt = () => 0, width = 4.6, height = 5.4, step = 1.6,
  towerEvery = 46, towerOffset = 0.5, towerSize = 8.5, towerHeight = 10.5, beacons = [], litTowers = false,
  color = 0xb5ab98,
} = {}) {
  const group = new THREE.Group();
  group.name = 'GreatWall';
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'catmullrom', 0.5);
  const length = curve.getLength();
  const n = Math.ceil(length / step);
  const half = width / 2;

  // sample the line
  const S = [];
  for (let i = 0; i <= n; i++) {
    const p = curve.getPointAt(i / n), t = curve.getTangentAt(i / n);
    t.y = 0; t.normalize();
    const nx = -t.z, nz = t.x;
    const hc = heightAt(p.x, p.z), hl = heightAt(p.x + nx * half, p.z + nz * half), hr = heightAt(p.x - nx * half, p.z - nz * half);
    S.push({ p, t, nx, nz, top: Math.max(hc, hl, hr) + height, bottom: Math.min(hc, hl, hr) - 2.5 });
  }
  // smooth the walkway so it flows over bumps
  for (let pass = 0; pass < 3; pass++) {
    const tops = S.map((s) => s.top);
    for (let i = 1; i < S.length - 1; i++) S[i].top = (tops[i - 1] + tops[i] * 2 + tops[i + 1]) / 4;
  }

  const V = (s, side, y) => new THREE.Vector3(s.p.x + s.nx * half * side, y, s.p.z + s.nz * half * side);
  const tile = 1 / 3.4;
  const parts = [
    ribbonGeometry(S.map((s) => [V(s, 1, s.bottom), V(s, 1, s.top + 1.0)]), { uScale: tile, vScale: tile }),   // outer face + parapet
    ribbonGeometry(S.map((s) => [V(s, -1, s.bottom), V(s, -1, s.top + 0.8)]), { uScale: tile, vScale: tile }), // inner face + parapet
    ribbonGeometry(S.map((s) => [V(s, 1, s.top), V(s, -1, s.top)]), { uScale: tile }),                          // walkway
    ribbonGeometry(S.map((s) => [V(s, 0.84, s.top + 1.0), V(s, 0.84, s.top)]), { uScale: tile, vScale: tile }), // parapet backs
    ribbonGeometry(S.map((s) => [V(s, -0.86, s.top + 0.8), V(s, -0.86, s.top)]), { uScale: tile, vScale: tile }),
    ribbonGeometry(S.map((s) => [V(s, 1, s.top + 1.0), V(s, 0.84, s.top + 1.0)]), { uScale: tile }),
    ribbonGeometry(S.map((s) => [V(s, -1, s.top + 0.8), V(s, -0.86, s.top + 0.8)]), { uScale: tile }),
  ];
  const mat = masonryMaterial({ color, mortar: 0x5b554c });
  const wall = new THREE.Mesh(mergeColored(parts), mat);
  wall.castShadow = wall.receiveShadow = true;
  group.add(wall);

  // merlons (the "teeth") along the outer parapet — instanced
  const every = Math.max(1, Math.round(2.3 / step));
  const count = Math.floor(S.length / every);
  const merlons = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.85, 1.25), mat, count);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < count; i++) {
    const s = S[i * every];
    q.setFromAxisAngle(up, Math.atan2(s.t.x, s.t.z));
    m.compose(new THREE.Vector3(s.p.x + s.nx * half * 0.92, s.top + 1.42, s.p.z + s.nz * half * 0.92), q, new THREE.Vector3(1, 1, 1));
    merlons.setMatrixAt(i, m);
  }
  merlons.castShadow = true;
  group.add(merlons);

  // towers
  const towers = [];
  if (towerEvery > 0) {
    let k = 0;
    for (let d = towerEvery * towerOffset; d < length - 4; d += towerEvery, k++) {
      const i = Math.round((d / length) * n), s = S[i];
      // the wall-walk runs through the tower: a doorway at each end, at the height the walk has there
      const baseY = s.top - height - 1.2, reach = Math.ceil((towerSize * 0.53) / step);
      const from = S[Math.max(0, i - reach)].top - baseY, to = S[Math.min(n, i + reach)].top - baseY;
      const tower = createWatchtower({
        size: towerSize, height: Math.max(towerHeight, Math.max(from, to) + 3.2), beacon: beacons.includes(k), lit: litTowers, seed: k,
        passage: { width: 2.4, height: 2.7, from, to },
      });
      tower.position.set(s.p.x, baseY, s.p.z);
      tower.rotation.y = Math.atan2(s.t.x, s.t.z);
      group.add(tower);
      towers.push(tower);
    }
  }
  group.userData.towers = towers;
  group.userData.samples = S;
  return group;
}
