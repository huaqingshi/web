// RiceFarmers — the people (and the animal) working the paddies.
//
//   createRiceFarmers({ people: [{ x, y, z, yaw, mode: 'plant' | 'stand' | 'carry', color, phase, scale }] })
//       Low-poly figures in conical hats. 'plant' bends and dabs at the water; 'stand' and 'carry' are still.
//       All figures share three instanced meshes (legs, clothes, hat-and-skin) = three draw calls.
//   createPloughTeam({ path: (s) => ({ x, y, z, yaw }), length, speed })
//       A water buffalo pulling a wooden plough, with its ploughman. `path(s)` gives the place s metres
//       along the furrow; the team walks to the end, turns round and comes back.
//   createSeedlingBundles({ spots: [[x, y, z], ...] })
//       Bundles of pulled seedlings waiting in the water, and a carrying pole with two baskets.
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { makeRng } from '../core/rng.js';

const SKIN = 0xc9976b, STRAW = 0xd8bf7e, HIP = 0.84;
const CLOTHES = [0x4d5f8f, 0x6b7a94, 0x8a6f52, 0x56705a, 0x7b4f4a, 0x9aa0a8, 0x3f4d6e];

function rod(pb, a, b, r0, r1, color, seg = 6) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
  pb.add(g, { color });
}

// The three parts of a figure. Legs stand on y = 0; the two upper parts are built around the hip joint
// (their origin), so rotating them about X bends the figure forward at the waist.
function figureParts() {
  const legs = new PartBuilder();
  for (const sx of [-1, 1]) {
    legs.cyl(0.05, 0.045, 0.4, 6, { pos: [sx * 0.1, 0.2, 0], color: SKIN });
    legs.cyl(0.075, 0.06, 0.46, 6, { pos: [sx * 0.1, 0.62, 0], color: 0x3b3f4c });
  }
  legs.box(0.32, 0.16, 0.2, { pos: [0, HIP, 0], color: 0x3b3f4c });
  const clothes = new PartBuilder();
  clothes.box(0.36, 0.52, 0.2, { pos: [0, 0.3, 0], color: 0xffffff });
  for (const sx of [-1, 1]) rod(clothes, [sx * 0.21, 0.5, 0], [sx * 0.2, 0.18, 0.3], 0.055, 0.045, 0xffffff);
  const top = new PartBuilder();
  top.sphere(0.105, { pos: [0, 0.66, 0.02], color: SKIN }, 8, 6);
  top.cone(0.36, 0.2, 10, { pos: [0, 0.82, 0.01], color: STRAW });
  top.cyl(0.36, 0.37, 0.015, 10, { pos: [0, 0.715, 0.01], color: 0xb89c5c });
  for (const sx of [-1, 1]) top.sphere(0.05, { pos: [sx * 0.2, 0.14, 0.33], color: SKIN }, 6, 5);
  return { legs: legs.geometry(), clothes: clothes.geometry(), top: top.geometry() };
}

export function createRiceFarmers({ people = [], seed = 3 } = {}) {
  const group = new THREE.Group();
  group.name = 'RiceFarmers';
  const rng = makeRng(seed), n = people.length, parts = figureParts();
  const mat = paintMaterial({ roughness: 0.9 });
  const legs = new THREE.InstancedMesh(parts.legs, mat, n);
  const clothes = new THREE.InstancedMesh(parts.clothes, mat, n);
  const top = new THREE.InstancedMesh(parts.top, mat, n);
  const base = [], who = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), hip = new THREE.Matrix4();
  const c = new THREE.Color();
  people.forEach((f, i) => {
    const k = f.scale ?? 0.94 + rng() * 0.12;
    const b = new THREE.Matrix4().compose(p.set(f.x, f.y, f.z), q.setFromEuler(e.set(0, f.yaw ?? 0, 0)), s.set(k, k, k));
    base.push(b);
    legs.setMatrixAt(i, b);
    clothes.setColorAt(i, c.set(f.color ?? CLOTHES[Math.floor(rng() * CLOTHES.length)]));
    who.push({ mode: f.mode ?? 'plant', phase: f.phase ?? rng(), rate: 0.11 + rng() * 0.05, lean: f.lean ?? 0.06 });
  });
  for (const mesh of [legs, clothes, top]) { mesh.castShadow = true; mesh.frustumCulled = false; group.add(mesh); }

  const pose = (t) => {
    for (let i = 0; i < n; i++) {
      const w = who[i];
      let bend = w.lean, twist = 0;
      if (w.mode === 'plant') {
        const u = (t * w.rate + w.phase) % 1;
        if (u < 0.78) { bend = 1.2 + 0.1 * Math.sin(u * 6.283 * 7); twist = 0.22 * Math.sin(u * 6.283 * 3.5); }   // dab, dab, dab along the row
        else bend = 1.2 - 0.95 * Math.sin(((u - 0.78) / 0.22) * Math.PI);                                         // straighten the back
      }
      hip.compose(p.set(0, HIP, 0), q.setFromEuler(e.set(bend, twist, 0)), s.set(1, 1, 1));
      m.multiplyMatrices(base[i], hip);
      clothes.setMatrixAt(i, m);
      top.setMatrixAt(i, m);
    }
    clothes.instanceMatrix.needsUpdate = true;
    top.instanceMatrix.needsUpdate = true;
  };
  pose(0);
  legs.instanceMatrix.needsUpdate = true;
  if (clothes.instanceColor) clothes.instanceColor.needsUpdate = true;
  if (people.some((f) => (f.mode ?? 'plant') === 'plant')) group.userData.update = (t) => pose(t);
  return group;
}

// --- water buffalo, plough and ploughman --------------------------------------------------------
function buffaloParts() {
  const hide = 0x4b4a50, dark = 0x38373c, horn = 0x2c2a2b;
  const body = new PartBuilder();
  body.sphere(1, { pos: [0, 0.98, 0], scale: [0.44, 0.45, 1.02], color: hide }, 10, 8);
  body.sphere(1, { pos: [0, 1.16, 0.52], scale: [0.33, 0.3, 0.42], color: hide }, 8, 6);          // shoulders
  body.sphere(1, { pos: [0, 1.0, -0.6], scale: [0.4, 0.4, 0.5], color: dark }, 8, 6);             // rump
  rod(body, [0, 1.1, 0.85], [0, 0.98, 1.32], 0.24, 0.17, hide, 8);                                 // neck
  body.sphere(1, { pos: [0, 0.94, 1.48], scale: [0.19, 0.2, 0.34], color: hide }, 8, 6);          // head
  body.box(0.22, 0.17, 0.2, { pos: [0, 0.86, 1.78], color: dark });                                // muzzle
  for (const sx of [-1, 1]) {
    rod(body, [sx * 0.12, 1.1, 1.36], [sx * 0.4, 1.17, 1.28], 0.06, 0.05, horn);                   // horns sweep out, then back
    rod(body, [sx * 0.4, 1.17, 1.28], [sx * 0.56, 1.27, 1.05], 0.05, 0.035, horn);
    rod(body, [sx * 0.56, 1.27, 1.05], [sx * 0.5, 1.36, 0.8], 0.035, 0.012, horn);
    body.box(0.16, 0.03, 0.09, { pos: [sx * 0.25, 1.0, 1.3], rot: [0, 0, sx * -0.4], color: dark });   // ears
  }
  rod(body, [0, 1.12, -1.02], [0, 0.5, -1.14], 0.03, 0.02, dark);                                  // tail
  body.sphere(0.05, { pos: [0, 0.46, -1.14], color: horn }, 5, 4);
  rod(body, [-0.36, 1.26, 0.78], [0.36, 1.26, 0.78], 0.045, 0.045, 0x7a5a38);                      // yoke
  const leg = (pb, x, z) => { rod(pb, [x, 0.86, z], [x, 0.4, z], 0.12, 0.085, hide, 7); rod(pb, [x, 0.4, z], [x, 0, z + 0.03], 0.08, 0.07, dark, 7); };
  const a = new PartBuilder(), b = new PartBuilder();
  leg(a, -0.25, 0.62); leg(a, 0.25, -0.62);
  leg(b, 0.25, 0.62); leg(b, -0.25, -0.62);
  return { body: body.geometry(), legsA: a.geometry(), legsB: b.geometry() };
}

export function createPloughTeam({ path, length = 20, speed = 0.45, turn = 5, color = 0x5a6a8c } = {}) {
  const group = new THREE.Group();
  group.name = 'PloughTeam';
  const mat = paintMaterial({ roughness: 0.85 });
  const parts = buffaloParts();
  const body = new THREE.Mesh(parts.body, mat), legsA = new THREE.Mesh(parts.legsA, mat), legsB = new THREE.Mesh(parts.legsB, mat);

  // plough, harness and the ploughman are rigid: one merged mesh
  const wood = 0x7a5a38, rope = 0xb5a27a;
  const pb = new PartBuilder();
  for (const sx of [-1, 1]) rod(pb, [sx * 0.36, 1.22, 0.78], [sx * 0.1, 0.42, -1.75], 0.014, 0.014, rope, 4);   // traces
  rod(pb, [0, 0.62, -1.55], [0, 0.14, -2.55], 0.05, 0.05, wood);                                 // beam
  pb.box(0.14, 0.3, 0.5, { pos: [0, 0.06, -2.5], rot: [0.5, 0, 0], color: 0x4a4038 });           // share, half under water
  rod(pb, [0, 0.12, -2.6], [0, 1.02, -3.0], 0.035, 0.03, wood);                                  // handle
  // ploughman: leans on the handle, switch in the other hand
  const man = figureParts(), mz = -3.3, lean = 0.32;
  pb.add(man.legs, { pos: [0, -0.05, mz] });
  const tint = (g, col) => { const c = new THREE.Color(col), a = g.attributes.color; for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) * c.r, a.getY(i) * c.g, a.getZ(i) * c.b); return g; };
  pb.add(tint(man.clothes, color), { pos: [0, HIP - 0.05, mz], rot: [lean, 0, 0] });
  pb.add(man.top, { pos: [0, HIP - 0.05, mz], rot: [lean, 0, 0] });
  rod(pb, [0.22, 0.98, mz + 0.42], [0.5, 1.5, mz + 1.25], 0.012, 0.006, 0x8c7a4a, 4);            // bamboo switch
  const rig = pb.build(mat);
  // the team moves and the scene's shadows are drawn only once, so it casts none
  for (const mesh of [body, legsA, legsB, rig]) { mesh.castShadow = false; mesh.receiveShadow = false; group.add(mesh); }

  const walk = length / speed, cycle = 2 * (walk + turn);
  const place = (t) => {
    const u = ((t + walk * 0.35) % cycle + cycle) % cycle;
    let s, spin = 0, moving = 1;
    if (u < walk) s = (u / walk) * length;
    else if (u < walk + turn) { s = length; spin = ((u - walk) / turn) * Math.PI; moving = 0.4; }
    else if (u < 2 * walk + turn) { s = length - ((u - walk - turn) / walk) * length; spin = Math.PI; }
    else { s = 0; spin = Math.PI + ((u - 2 * walk - turn) / turn) * Math.PI; moving = 0.4; }
    const p = path(s);
    group.position.set(p.x, p.y + Math.abs(Math.sin(t * 2.2)) * 0.012, p.z);
    group.rotation.y = p.yaw + spin;
    const stride = t * 2.2;
    legsA.position.set(0, Math.max(0, Math.cos(stride)) * 0.07 * moving, Math.sin(stride) * 0.13 * moving);
    legsB.position.set(0, Math.max(0, -Math.cos(stride)) * 0.07 * moving, -Math.sin(stride) * 0.13 * moving);
    body.rotation.z = Math.sin(stride) * 0.018;
  };
  place(0);
  group.userData.update = (t) => place(t);
  return group;
}

// --- seedling bundles and a carrying pole ---------------------------------------------------------
export function createSeedlingBundles({ spots = [], pole = null, seed = 8 } = {}) {
  const rng = makeRng(seed), pb = new PartBuilder();
  for (const [x, y, z] of spots) {
    const k = 0.8 + rng() * 0.4;
    pb.cone(0.13 * k, 0.42 * k, 6, { pos: [x, y + 0.2 * k, z], rot: [Math.PI + (rng() - 0.5) * 0.5, rng() * 6, (rng() - 0.5) * 0.5], color: rng() > 0.5 ? 0x8fbd45 : 0x7aa838 });
    pb.cyl(0.06 * k, 0.06 * k, 0.04, 6, { pos: [x, y + 0.1 * k, z], color: 0xc9b070 });
  }
  if (pole) {
    // a shoulder pole laid across two baskets of seedlings on the bund
    const [x, y, z, yaw = 0] = pole, dx = Math.cos(yaw), dz = Math.sin(yaw);
    for (const sgn of [-1, 1]) {
      const bx = x + dx * 0.75 * sgn, bz = z + dz * 0.75 * sgn;
      pb.cyl(0.3, 0.22, 0.3, 9, { pos: [bx, y + 0.15, bz], color: 0xb08d57 });
      pb.cone(0.27, 0.34, 7, { pos: [bx, y + 0.44, bz], color: 0x86b83e });
    }
    rod(pb, [x - dx * 1.05, y + 0.36, z - dz * 1.05], [x + dx * 1.05, y + 0.36, z + dz * 1.05], 0.022, 0.022, 0xa8905a, 5);
  }
  const mesh = pb.build(paintMaterial({ roughness: 0.95 }), { shadows: false });
  mesh.name = 'SeedlingBundles';
  mesh.castShadow = true;
  return mesh;
}
