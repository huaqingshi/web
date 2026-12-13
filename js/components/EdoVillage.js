// EdoVillage — a fishing village of the Edo period: thatched wooden houses scattered on the
// flat ground behind a beach, boats pulled up on the sand, a thread or two of hearth smoke.
// Houses are ONE InstancedMesh and the boats another, so the village can be large.
//   center/radius: where to scatter the houses · heightAt(x, z): ground height
//   beach: [[x, z, heading], ...] boats drawn up on the sand
import * as THREE from 'three';
import { PartBuilder, hullGeometry } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { createPlume } from '../core/atmosphere.js';
import { makeRng } from '../core/rng.js';

// A gable roof: ridge along X, eaves at y = 0, ridge at y = h.
function gableGeometry(w, d, h) {
  const x = w / 2, z = d / 2;
  const A = [-x, 0, z], B = [x, 0, z], C = [x, h, 0], D = [-x, h, 0], E = [x, 0, -z], F = [-x, 0, -z];
  const tris = [A, B, C, A, C, D, E, F, D, E, D, C, B, E, C, F, A, D];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3));
  g.computeVertexNormals();
  return g;
}

function houseGeometry() {
  const pb = new PartBuilder(), WALL = 0x6a5440, PLASTER = 0xb9ab90, THATCH = 0x8f7d58;
  pb.box(6.2, 2.3, 4.2, { pos: [0, 1.15, 0], color: WALL });
  pb.box(2.2, 1.5, 0.08, { pos: [-1.2, 1.1, 2.12], color: PLASTER });   // plastered panel + doorway
  pb.box(1.1, 1.8, 0.1, { pos: [1.5, 0.95, 2.12], color: 0x2a2018 });
  pb.add(gableGeometry(7.6, 6.2, 2.9), { pos: [0, 2.2, 0], color: THATCH });
  pb.box(7.0, 0.3, 0.7, { pos: [0, 5.05, 0], color: 0x6f6044 });         // ridge cap
  pb.box(2.6, 0.1, 1.5, { pos: [-1.2, 0.5, 2.9], color: 0x5a4632 });     // veranda
  return pb.geometry();
}

export function createEdoVillage({
  count = 26, center = [0, 0], radius = 36, heightAt = () => 0,
  accept = () => true, spacing = 8.5, facing = 0,   // facing: direction the doors look (radians; 0 = +Z)
  beach = [], smoke = 2, seed = 17,
} = {}) {
  const group = new THREE.Group();
  group.name = 'EdoVillage';
  const rng = makeRng(seed);

  const spots = [];
  for (let tries = 0; tries < count * 40 && spots.length < count; tries++) {
    const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * radius;
    const x = center[0] + Math.cos(a) * r * 1.5, z = center[1] + Math.sin(a) * r * 0.7; // a village strung out along the shore
    const y = heightAt(x, z);
    if (!accept(x, y, z) || spots.some((s) => Math.hypot(s[0] - x, s[2] - z) < spacing)) continue;
    spots.push([x, y, z]);
  }
  const houses = new THREE.InstancedMesh(houseGeometry(), paintMaterial({ roughness: 0.95, side: THREE.DoubleSide, flatShading: true }), Math.max(1, spots.length));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  spots.forEach(([x, y, z], i) => {
    const s = rng.range(0.85, 1.3);
    q.setFromAxisAngle(up, facing + rng.range(-0.35, 0.35) + (rng() < 0.2 ? Math.PI / 2 : 0));
    houses.setMatrixAt(i, m.compose(new THREE.Vector3(x, y - 0.15, z), q, new THREE.Vector3(s * rng.range(0.9, 1.25), s, s)));
    const k = rng.range(0.8, 1.15);
    houses.setColorAt(i, c.setRGB(k, k * rng.range(0.94, 1), k * rng.range(0.88, 1)));
  });
  houses.count = spots.length;
  houses.instanceMatrix.needsUpdate = true;
  if (houses.instanceColor) houses.instanceColor.needsUpdate = true;
  houses.castShadow = houses.receiveShadow = true;
  houses.computeBoundingSphere();
  group.add(houses);

  if (beach.length) {
    const pb = new PartBuilder();
    const hull = hullGeometry({ length: 7, beam: 1.7, depth: 0.8, stations: 10, ring: 3, bowTaper: 0.5, sternTaper: 0.2, sternFull: 0.7, bowSheer: 1.0, sternSheer: 0.4, colorAt: (v) => (v > 0.7 ? 0x7a6248 : 0x45342a), deckColor: 0x5e4a36 });
    pb.add(hull.geometry, { pos: [0, 0.75, 0] });
    const boats = new THREE.InstancedMesh(pb.geometry(), paintMaterial({ roughness: 0.9, side: THREE.DoubleSide, flatShading: true }), beach.length);
    const e = new THREE.Euler();
    beach.forEach(([x, z, yaw = 0], i) => {
      q.setFromEuler(e.set(rng.range(-0.04, 0.04), yaw, rng.range(0.1, 0.22), 'YXZ')); // heeled over on the sand
      boats.setMatrixAt(i, m.compose(new THREE.Vector3(x, heightAt(x, z) - 0.1, z), q, new THREE.Vector3(1, 1, 1)));
    });
    boats.instanceMatrix.needsUpdate = true;
    boats.castShadow = true;
    boats.computeBoundingSphere();
    group.add(boats);
  }

  for (let i = 0; i < Math.min(smoke, spots.length); i++) {
    const [x, y, z] = spots[Math.floor((i + 0.5) * spots.length / smoke)];
    const plume = createPlume({ count: 26, color: 0xe6dcd6, size: 6, opacity: 0.22, rise: 9, spread: 1.4, rate: 0.07, wind: [3, 0.5, -1.5], seed: 5 + i });
    plume.position.set(x, y + 5.2, z);
    group.add(plume);
  }
  group.userData.houses = spots;
  return group;
}
