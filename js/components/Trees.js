// Trees — instanced low-poly forests. One draw call per forest, however many trees.
//   createForest({ kind: 'pine' | 'broadleaf' | 'sakura' | 'cedar', count, place, ... })
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { makeRng } from '../core/rng.js';

const TRUNK = 0x3b2a22;

function treeGeometry(kind) {
  const pb = new PartBuilder();
  if (kind === 'pine') {
    pb.cyl(0.12, 0.2, 1.6, 5, { pos: [0, 0.8, 0], color: TRUNK });
    pb.cone(1.25, 2.2, 6, { pos: [0, 2.1, 0], color: 0xffffff });
    pb.cone(0.98, 1.9, 6, { pos: [0, 3.2, 0], rot: [0, 0.5, 0], color: 0xf2f2f2 });
    pb.cone(0.66, 1.6, 6, { pos: [0, 4.2, 0], rot: [0, 1, 0], color: 0xe6e6e6 });
  } else if (kind === 'cedar') { // tall, narrow — Japanese sugi
    pb.cyl(0.16, 0.26, 4.2, 5, { pos: [0, 2.1, 0], color: TRUNK });
    pb.cone(1.0, 3.4, 6, { pos: [0, 5.0, 0], color: 0xffffff });
    pb.cone(0.8, 3.0, 6, { pos: [0, 6.8, 0], rot: [0, 0.6, 0], color: 0xefefef });
    pb.cone(0.5, 2.4, 6, { pos: [0, 8.4, 0], rot: [0, 1.2, 0], color: 0xe2e2e2 });
  } else { // broadleaf / sakura: bent trunk + blobby crown
    pb.cyl(0.13, 0.24, 2.0, 5, { pos: [0, 1.0, 0], rot: [0, 0, 0.08], color: TRUNK });
    pb.cyl(0.07, 0.11, 1.1, 4, { pos: [0.35, 2.1, 0], rot: [0, 0, -0.7], color: TRUNK });
    pb.cyl(0.07, 0.11, 1.0, 4, { pos: [-0.3, 2.1, 0.1], rot: [0.2, 0, 0.6], color: TRUNK });
    const blob = (r, x, y, z, k) => pb.add(new THREE.IcosahedronGeometry(r, 0), { pos: [x, y, z], scale: [1, 0.78, 1], color: new THREE.Color(k, k, k) });
    blob(1.25, 0, 3.0, 0, 1); blob(0.95, 0.95, 2.6, 0.2, 0.92); blob(0.9, -0.85, 2.7, -0.2, 0.95);
    blob(0.8, 0.1, 2.75, 0.9, 0.88); blob(0.75, -0.1, 3.5, -0.5, 1);
  }
  return pb.geometry();
}

const PALETTES = {
  pine: [0x2f4f3f, 0x375a45, 0x29463c, 0x41604a],
  cedar: [0x24402f, 0x2d4a36, 0x1f3a2c],
  broadleaf: [0x4d7045, 0x5a7d4a, 0x6b8a4f, 0x3f6340],
  sakura: [0xf3b6c8, 0xf7c9d6, 0xee9fb8, 0xfbe0e6],
  autumn: [0xc4622d, 0xd98a32, 0xa8412a, 0xe0a83c],
};

/**
 * @param place   (rng) => [x, z]  where to try planting (default: random in `area` square around `center`)
 * @param heightAt (x, z) => y     ground height
 * @param accept  (x, y, z) => boolean  veto positions (water, buildings, steep slopes…)
 */
export function createForest({
  kind = 'pine', count = 400, area = 200, center = [0, 0], place = null, heightAt = () => 0,
  accept = () => true, scale = [1.6, 3.2], colors = null, seed = 21, shadows = true,
} = {}) {
  const rng = makeRng(seed);
  const geo = treeGeometry(kind === 'sakura' || kind === 'autumn' ? 'broadleaf' : kind);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.name = `Forest:${kind}`;
  const palette = (colors || PALETTES[kind] || PALETTES.pine).map((c) => new THREE.Color(c));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  let n = 0;
  for (let tries = 0; n < count && tries < count * 12; tries++) {
    const [x, z] = place ? place(rng) : [center[0] + (rng() - 0.5) * area, center[1] + (rng() - 0.5) * area];
    const y = heightAt(x, z);
    if (!accept(x, y, z)) continue;
    const s = rng.range(scale[0], scale[1]);
    q.setFromAxisAngle(up, rng() * Math.PI * 2);
    m.compose(new THREE.Vector3(x, y - 0.15, z), q, new THREE.Vector3(s * rng.range(0.85, 1.15), s, s * rng.range(0.85, 1.15)));
    mesh.setMatrixAt(n, m);
    c.copy(rng.pick(palette)).multiplyScalar(rng.range(0.8, 1.15));
    mesh.setColorAt(n, c);
    n++;
  }
  mesh.count = n;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = shadows;
  mesh.receiveShadow = false;
  mesh.computeBoundingSphere();
  return mesh;
}
