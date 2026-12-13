// CastleTown — the castle town (jōkamachi) below the walls: rows of low tile-roofed townhouses
// along straight streets, with a few white-walled storehouses (kura). Every house is an instance
// of one small model, so the whole town costs two draw calls.
//
//   blocks : [{ x0, x1, z0, z1 }]  rectangles to fill; houses line the long sides, back to back
//   heightAt(x, z) : ground height;  accept(x, z) : veto a plot (roads, the camera's spot…)
//   max    : upper limit on the number of houses
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { makeRng } from '../core/rng.js';

function houseGeometry(wall, roof, plaster) {
  const pb = new PartBuilder();
  // unit house: 1 wide (X, the street front), 1 deep (Z), walls 1 high; scaled per instance
  pb.box(1, 1, 1, { pos: [0, 0.5, 0], color: wall });
  pb.box(1.02, 0.34, 0.04, { pos: [0, 0.62, 0.5], color: plaster });        // plastered upper front
  pb.box(0.9, 0.36, 0.05, { pos: [0, 0.2, 0.505], color: 0x2a2320 });       // lattice shop front
  // gable roof, ridge along X (parallel to the street), eaves overhanging front and back
  const g = new THREE.BufferGeometry();
  const e = 0.62, r = 0.5;
  g.setAttribute('position', new THREE.Float32BufferAttribute([
    -0.56, 1, e, 0.56, 1, e, 0.56, 1 + r, 0, -0.56, 1, e, 0.56, 1 + r, 0, -0.56, 1 + r, 0,      // front slope
    0.56, 1, -e, -0.56, 1, -e, -0.56, 1 + r, 0, 0.56, 1, -e, -0.56, 1 + r, 0, 0.56, 1 + r, 0,   // back slope
    -0.5, 1, 0.5, -0.5, 1 + r * 0.8, 0, -0.5, 1, -0.5, 0.5, 1, -0.5, 0.5, 1 + r * 0.8, 0, 0.5, 1, 0.5, // gable ends
  ], 3));
  g.computeVertexNormals();
  pb.add(g, { color: roof });
  return pb.geometry();
}

export function createCastleTown({
  blocks = [], heightAt = () => 0, accept = () => true, max = 160, seed = 6,
  wall = 0x6b5440, roof = 0x596168, plaster = 0xe6e0d2,
} = {}) {
  const rng = makeRng(seed);
  const plots = [];
  for (const b of blocks) {
    const alongX = b.x1 - b.x0 >= b.z1 - b.z0;
    const len = alongX ? b.x1 - b.x0 : b.z1 - b.z0, across = alongX ? b.z1 - b.z0 : b.x1 - b.x0;
    for (const side of [-1, 1]) {
      let u = 0;
      while (u < len - 3) {
        const w = rng.range(4.2, 6.8), d = Math.min(across / 2 - 0.4, rng.range(6.5, 9.5));
        if (u + w > len) break;
        const cu = u + w / 2, cv = side * (across / 2 - d / 2);
        const x = alongX ? b.x0 + cu : (b.x0 + b.x1) / 2 + cv, z = alongX ? (b.z0 + b.z1) / 2 + cv : b.z0 + cu;
        const yaw = alongX ? (side > 0 ? 0 : Math.PI) : (side > 0 ? Math.PI / 2 : -Math.PI / 2);
        if (accept(x, z)) plots.push({ x, z, w, d, yaw, kura: rng() < 0.07, h: rng.range(2.5, 3.3), tone: rng.range(0.8, 1.15) });
        u += w + (rng() < 0.12 ? rng.range(1.5, 3) : 0.15);
      }
    }
  }
  const list = plots.length > max ? plots.filter((_, i) => (i * max) % plots.length < max) : plots;
  const mesh = new THREE.InstancedMesh(houseGeometry(wall, roof, plaster), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), list.length);
  mesh.name = 'CastleTown';
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  list.forEach((p, i) => {
    q.setFromAxisAngle(up, p.yaw);
    const h = p.kura ? p.h * 1.5 : p.h;
    m.compose(new THREE.Vector3(p.x, heightAt(p.x, p.z) - 0.1, p.z), q, new THREE.Vector3(p.w, h, p.d));
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, p.kura ? c.setRGB(1.9, 1.9, 1.85) : c.setScalar(p.tone)); // storehouses: lifted toward white plaster
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  return mesh;
}
