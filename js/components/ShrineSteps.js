// ShrineSteps — a long flight of mossy stone steps that follows a curving path up a hillside.
// One InstancedMesh (tread + kerb stones). Also exports pathSampler(), which the torii tunnel
// and lanterns use to stand on the same line.
//   points:   [[x, z], ...] control points of the path, bottom to top
//   heightAt: (x, z) => ground height
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { mottledTexture } from '../core/textures.js';
import { makeRng } from '../core/rng.js';

// Returns sample(t), t = 0 (bottom) … 1 (top) -> { p: Vector3 on the ground, tan: unit tangent (xz), yaw }
export function pathSampler(points, heightAt) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'catmullrom', 0.5);
  const length = curve.getLength();
  const sample = (t) => {
    const k = Math.max(0, Math.min(1, t));
    const p = curve.getPointAt(k), tan = curve.getTangentAt(k);
    tan.y = 0; tan.normalize();
    p.y = heightAt(p.x, p.z);
    return { p, tan, yaw: Math.atan2(tan.x, tan.z) };
  };
  sample.total = length;
  sample.curve = curve;
  return sample;
}

export function createShrineSteps({
  points, heightAt = () => 0, width = 4.4, tread = 0.95, stone = 0x8a8a84, moss = 0x5d6b4a, seed = 4,
} = {}) {
  const sample = pathSampler(points, heightAt);
  const n = Math.floor(sample.total / tread);

  // one step = a deep block (so no gaps show on steep parts) + a kerb stone each side
  const pb = new PartBuilder();
  pb.box(width, 2.2, tread * 1.14, { pos: [0, -1.1, 0], color: 0xffffff, tile: 2.4 });
  for (const s of [-1, 1]) pb.box(0.34, 2.36, tread * 1.14, { pos: [s * (width / 2 + 0.17), -1.02, 0], color: 0xb9c7a4, tile: 2.4 });
  const mat = new THREE.MeshStandardMaterial({ map: mottledTexture({ color: stone, contrast: 0.3, scale: 6, seed: 23 }), vertexColors: true, roughness: 1 });
  const mesh = new THREE.InstancedMesh(pb.geometry(), mat, n);
  mesh.name = 'ShrineSteps';

  const rng = makeRng(seed);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  const cStone = new THREE.Color(0xffffff), cMoss = new THREE.Color(moss).multiplyScalar(1.6);
  for (let i = 0; i < n; i++) {
    const s = sample((i + 0.5) / n);
    q.setFromAxisAngle(up, s.yaw);
    m.compose(new THREE.Vector3(s.p.x, s.p.y + 0.06, s.p.z), q, new THREE.Vector3(1, 1, 1));
    mesh.setMatrixAt(i, m);
    c.copy(cStone).lerp(cMoss, rng() * 0.35).multiplyScalar(rng.range(0.8, 1.08));
    mesh.setColorAt(i, c);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  mesh.userData.sample = sample;
  return mesh;
}
