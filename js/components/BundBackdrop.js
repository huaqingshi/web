// BundBackdrop — the dark city behind the waterfront: low blocks with a scatter of lit windows.
// Two draw calls (instanced boxes + one point cloud), so it can be as dense as you like.
//   area: [xMin, xMax, zNear, zFar]   (zNear is the side facing the river)
import * as THREE from 'three';
import { glowTexture } from '../core/textures.js';
import { makeRng } from '../core/rng.js';

export function createBundBackdrop({
  area = [-200, 200, -70, -190], y = 0, count = 90, minHeight = 7, maxHeight = 24,
  color = 0x171b26, windowColor = 0xffc070, windows = 320, windowSize = 1.5, seed = 31,
} = {}) {
  const group = new THREE.Group();
  group.name = 'BundBackdrop';
  const rng = makeRng(seed);
  const [x0, x1, z0, z1] = area;

  const boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), count);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), pts = [];
  for (let i = 0; i < count; i++) {
    const w = rng.range(10, 26), d = rng.range(10, 22), k = rng();
    const h = minHeight + (maxHeight - minHeight) * k * k;
    const x = rng.range(x0, x1), z = rng.range(z0, z1);
    m.compose(new THREE.Vector3(x, y + h / 2, z), q, new THREE.Vector3(w, h, d));
    boxes.setMatrixAt(i, m);
    boxes.setColorAt(i, c.set(color).multiplyScalar(rng.range(0.7, 1.35)));
    const n = Math.round((windows / count) * rng.range(0.2, 1.8));
    for (let j = 0; j < n; j++) pts.push(x + rng.range(-0.46, 0.46) * w, y + rng.range(0.25, 0.92) * h, z + d / 2 + 0.2);
  }
  boxes.instanceMatrix.needsUpdate = true;
  boxes.instanceColor.needsUpdate = true;
  boxes.computeBoundingSphere();
  group.add(boxes);

  if (pts.length) {
    const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const dots = new THREE.Points(geo, new THREE.PointsMaterial({
      map: glowTexture(), color: windowColor, size: windowSize, sizeAttenuation: true, transparent: true, opacity: 0.85,
      depthWrite: false, blending: THREE.AdditiveBlending, fog: true,
    }));
    dots.renderOrder = 12;
    group.add(dots);
  }
  return group;
}
