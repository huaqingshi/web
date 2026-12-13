// RiceSeedlings — young rice plants standing in the flooded paddies, in rows that follow the terrace.
//
//   createRiceSeedlings({ field, focus: [x, z], radius: 46, count: 5000 })
//
// `field` comes from terraceField() in RiceTerraces.js. Only planted paddies within `radius` of `focus`
// get real plants (one instanced mesh = one draw call); farther away the water itself is tinted in rows.
// Options: spacing (metres between plants along a row), height, color/tip (leaf colours).
import * as THREE from 'three';
import { makeRng } from '../core/rng.js';

function tuftGeometry(blades = 4, height = 0.42) {
  const pos = [], col = [], nor = [];
  const rng = makeRng(5);
  for (let b = 0; b < blades; b++) {
    const a = (b / blades) * Math.PI * 2 + rng() * 0.8, lean = 0.12 + rng() * 0.14, w = 0.045, h = height * (0.75 + rng() * 0.4);
    const cx = Math.cos(a), cz = Math.sin(a);
    pos.push(-cz * w, 0, cx * w, cz * w, 0, -cx * w, cx * lean, h, cz * lean);
    col.push(0.55, 0.62, 0.5, 0.55, 0.62, 0.5, 1.12, 1.12, 0.95);   // darker at the water, bright tips
    for (let i = 0; i < 3; i++) nor.push(0, 1, 0);                  // lit like the ground, whatever the blade's angle
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

export function createRiceSeedlings({
  field, focus = [0, 0], radius = 46, count = 5000, spacing = 0.62, height = 0.36, blades = 4,
  color = 0x6f9a34, tip = 0x97b848, seed = 4, keep = () => true,
} = {}) {
  const rng = makeRng(seed);
  const spots = [];
  const step = field.step, rows = field.rows;
  for (let level = 0; level < 22; level++) {
    for (let r = 1; r < rows - 1; r++) {
      const frac = (r + 0.5) / rows, h = (level + frac) * step;
      const d0 = (h + 2.2) / field.slope;
      if (d0 > field.reach + 20) continue;
      let guess = d0;
      for (let a = rng() * 0.02; a < Math.PI * 2;) {
        // quick reject before solving for the exact spot
        const ax = field.bowl[0] + Math.cos(a) * guess, az = field.bowl[1] + Math.sin(a) * guess;
        const far = Math.hypot(ax - focus[0], az - focus[1]);
        if (far > radius + 14) { a += Math.max(spacing, far - radius - 14) / Math.max(8, guess); continue; }
        const p = field.along(a, h, guess);
        guess = p.d;
        a += spacing / Math.max(6, p.d);
        const dist = Math.hypot(p.x - focus[0], p.z - focus[1]);
        if (dist > radius) continue;
        if (rng() < (dist / radius) ** 3 * 0.8) continue;           // thin out toward the edge
        const paddy = field.paddyAt(p.x, p.z);
        if (!paddy || paddy.level !== level || !paddy.planted || !keep(p.x, p.z, level)) continue;
        spots.push([p.x + (rng() - 0.5) * 0.1, paddy.water - 0.03, p.z + (rng() - 0.5) * 0.1]);
      }
    }
  }
  // too many? keep an even random sample
  for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; }
  const n = Math.min(count, spots.length);

  // unlit on purpose: thin two-sided blades lit normally go black on their far side
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const mesh = new THREE.InstancedMesh(tuftGeometry(blades, height), mat, Math.max(1, n));
  mesh.name = 'RiceSeedlings';
  mesh.count = n;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3(), v = new THREE.Vector3();
  const cA = new THREE.Color(color), cB = new THREE.Color(tip), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const k = 0.8 + rng() * 0.4;
    m.compose(v.set(...spots[i]), q.setFromAxisAngle(up, rng() * 6.283), s.set(k, k * (0.85 + rng() * 0.4), k));
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, c.copy(cA).lerp(cB, rng()));
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = false; mesh.receiveShadow = false;
  mesh.computeBoundingSphere();
  mesh.userData.planted = n;
  return mesh;
}
