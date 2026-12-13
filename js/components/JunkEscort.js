// JunkEscort — the smaller ships of the fleet.
//   createJunk({ length, masts })          one mid-sized junk in three draw calls (hull, fittings, sails)
//   createJunkFlotilla({ ships: [...] })   many far-off junks in ONE draw call, each bobbing on the swell
// Bow toward +X, waterline at y = 0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { makeRng } from '../core/rng.js';
import { waveHeightAt } from './Water.js';
import { junkHullGeometry, junkHullMaterial } from './JunkHull.js';
import { junkSailGeometry, junkSailMaterial } from './JunkSail.js';
import { createJunkWake } from './JunkWake.js';

// mast plans by number of masts: [t along hull, sideways offset, height as a share of hull length, rake]
const PLANS = {
  2: [[0.74, 0, 0.5, 0.08], [0.4, 0, 0.72, 0]],
  3: [[0.82, -0.2, 0.42, 0.12], [0.52, 0, 0.74, 0.02], [0.2, 0.2, 0.4, -0.1]],
  4: [[0.86, -0.22, 0.36, 0.14], [0.64, 0, 0.6, 0.05], [0.42, 0, 0.7, 0], [0.18, 0.22, 0.38, -0.1]],
  5: [[0.9, -0.25, 0.3, 0.16], [0.72, 0.2, 0.46, 0.08], [0.53, 0, 0.62, 0.02], [0.35, 0, 0.52, -0.03], [0.14, 0.25, 0.32, -0.1]],
  6: [[0.91, -0.25, 0.26, 0.16], [0.76, 0.2, 0.4, 0.09], [0.6, 0, 0.56, 0.03], [0.44, 0, 0.6, 0], [0.28, 0, 0.44, -0.05], [0.1, 0.3, 0.28, -0.12]],
  7: [[0.92, -0.28, 0.22, 0.18], [0.8, 0.22, 0.32, 0.1], [0.66, 0, 0.46, 0.05], [0.52, 0, 0.54, 0.01], [0.38, 0, 0.48, -0.03], [0.24, 0.2, 0.36, -0.07], [0.08, -0.3, 0.22, -0.13]],
};

// Builds the pieces of a junk. Returns { hull, parts (PartBuilder with fittings), sails: [geometry] }.
function assemble({ length, beam, masts, detail = true, battens = 6 }) {
  const k = length / 30;
  const hull = junkHullGeometry({
    length, beam, freeboard: 2.3 * k, draft: 2 * k, bulwark: 0.7 * k, bowSheer: 2.4 * k, sternSheer: 3.8 * k,
    stations: detail ? 18 : 8, ring: detail ? 6 : 3,
  });
  const X = hull.xAt, D = hull.deckAt, B = hull.deckHalfAt;
  const pb = new PartBuilder();
  const WOOD = 0x6e4a30, DARK = 0x3d2a1e, RED = 0x9c3122, PLANK = 0x8a6844;
  // stern castle (two tiers) and a little forecastle
  const half = B(0.1) * 0.92;
  const y1 = D(0.05) + 0.7 * k;
  pb.box(X(0.3) - X(0), y1 - D(0.3) + 0.3 * k, half * 2, { pos: [(X(0) + X(0.3)) / 2, (y1 + D(0.3) - 0.3 * k) / 2, 0], color: WOOD });
  pb.box(X(0.3) - X(0) + 0.3 * k, 0.16 * k, half * 2 + 0.4 * k, { pos: [(X(0) + X(0.3)) / 2, y1, 0], color: PLANK });
  const y2 = y1 + 2 * k;
  pb.box(X(0.16) - X(-0.015), 2 * k, half * 1.7, { pos: [(X(-0.015) + X(0.16)) / 2, y1 + 1 * k, 0], color: RED });
  pb.box(X(0.16) - X(-0.015) + 0.4 * k, 0.16 * k, half * 1.7 + 0.5 * k, { pos: [(X(-0.015) + X(0.16)) / 2, y2, 0], color: PLANK });
  if (detail) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) pb.box(0.7 * k, 0.75 * k, 0.06, { pos: [X(0.03) + i * 1.3 * k, y1 + 1.05 * k, s * (half * 0.85 + 0.02)], color: 0xffc070 });
  const yf = D(0.96) + 0.5 * k;
  pb.box(X(0.99) - X(0.87), yf - D(0.87) + 0.3 * k, B(0.92) * 1.8, { pos: [(X(0.87) + X(0.99)) / 2, (yf + D(0.87) - 0.3 * k) / 2, 0], color: WOOD });
  // deck, rudder
  pb.add(hull.deck.clone(), { color: PLANK });
  pb.box(2.4 * k, 4.6 * k, 0.26 * k, { pos: [X(0) - 0.9 * k, 0.1 * k, 0], color: DARK });

  const sails = [];
  const m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion();
  (PLANS[masts] || PLANS[3]).forEach(([t, off, hs, rake], i) => {
    const h = hs * length;
    const base = new THREE.Vector3(X(t), t < 0.16 ? y2 : t < 0.3 ? y1 : t > 0.87 ? yf : D(t), off * B(t));
    const r = Math.max(0.12, h * 0.017);
    pb.cyl(r * 0.5, r, h, detail ? 6 : 4, { pos: [base.x + Math.sin(rake) * h / 2, base.y + Math.cos(rake) * h / 2, base.z], rot: [0, 0, -rake], color: 0x5a2c1e });
    const { geometry } = junkSailGeometry({ width: h * 0.6, height: h * 0.7, battens: detail ? battens : 2, curve: 0.11, peak: 0.3 + (i % 3) * 0.03, spars: detail });
    e.set(0, Math.PI / 2 - 0.5 + (i % 2 ? 0.1 : -0.06), rake * 0.4);
    m.compose(new THREE.Vector3(base.x + Math.sin(rake) * h * 0.15 + 0.25 * k, base.y + h * 0.15, base.z), q.setFromEuler(e), new THREE.Vector3(1, 1, 1));
    geometry.applyMatrix4(m);
    sails.push(geometry);
  });
  return { hull, pb, sails, k };
}

export function createJunk({
  length = 30, beam = length * 0.3, masts = 3, sailColor = '#b9704a', waveHeight = 0.9, wake = true, seed = 1, glow = 0.22,
} = {}) {
  const group = new THREE.Group();
  group.name = 'Junk';
  const ship = new THREE.Group();
  group.add(ship);
  const { hull, pb, sails } = assemble({ length, beam, masts });
  const hullMesh = new THREE.Mesh(hull.geometry, junkHullMaterial());
  const body = pb.build(paintMaterial({ roughness: 0.85, side: THREE.DoubleSide }));
  const sailMesh = new THREE.Mesh(mergeGeometries(sails, false), junkSailMaterial({ color: sailColor, battens: 6, glow, seed: 3 + (seed % 3) }));
  sailMesh.name = 'JunkSails';
  for (const m of [hullMesh, body, sailMesh]) { m.castShadow = false; m.receiveShadow = false; ship.add(m); }
  if (wake) group.add(createJunkWake({ length, beam, waveHeight, opacity: 0.5 }));

  const phase = seed * 2.37;
  group.userData.update = (t) => {
    const cos = Math.cos(group.rotation.y), sin = Math.sin(group.rotation.y);
    const at = (lx) => waveHeightAt(group.position.x + lx * cos, group.position.z - lx * sin, t, waveHeight);
    const bow = at(length * 0.35), stern = at(-length * 0.35);
    ship.position.y = (bow + stern) * 0.5 * 0.6;
    ship.rotation.z = ((bow - stern) / (length * 0.7)) * 0.7;
    ship.rotation.x = Math.sin(t * 0.6 + phase) * 0.03;
  };
  return group;
}

/**
 * Distant ships, all in one InstancedMesh.
 * ships: [{ x, z, heading (radians), scale }]
 */
export function createJunkFlotilla({ ships = [], length = 30, waveHeight = 0.9, seed = 5 } = {}) {
  const { hull, pb, sails } = assemble({ length, beam: length * 0.3, masts: 3, detail: false });
  // colour the plain hull by height: pale bottom, dark planks
  const hg = hull.geometry.clone();
  const uv = hg.attributes.uv, col = new Float32Array(uv.count * 3), c = new THREE.Color();
  for (let i = 0; i < uv.count; i++) { c.set(uv.getY(i) < 0.6 ? 0xb9b2a0 : uv.getY(i) > 0.9 ? 0x9c3122 : 0x3b2a20); col.set([c.r, c.g, c.b], i * 3); }
  hg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  pb.add(hg);
  for (const s of sails) pb.add(s, { color: 0xc97a48 });
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x7a3418, emissiveIntensity: 0.35 });
  const mesh = new THREE.InstancedMesh(pb.geometry(), mat, Math.max(1, ships.length));
  mesh.name = 'JunkFlotilla';
  mesh.count = ships.length;
  mesh.frustumCulled = false;
  const rng = makeRng(seed);
  const tint = new THREE.Color();
  ships.forEach((s, i) => mesh.setColorAt(i, tint.setScalar(rng.range(0.8, 1.1))));
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  const place = (t) => {
    ships.forEach((s, i) => {
      const k = s.scale ?? 1;
      const y = waveHeightAt(s.x, s.z, t, waveHeight) * 0.5;
      e.set(Math.sin(t * 0.6 + i * 1.9) * 0.03, s.heading ?? 0, Math.sin(t * 0.45 + i * 0.7) * 0.02);
      m.compose(p.set(s.x, y, s.z), q.setFromEuler(e), sc.setScalar(k));
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  place(0);
  mesh.userData.update = (t) => place(t);
  return mesh;
}
