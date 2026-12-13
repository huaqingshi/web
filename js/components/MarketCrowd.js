// MarketCrowd — the people of the night market: vendors behind their counters, customers standing with a
// snack or sitting on stools over a bowl. Low-poly and still; all of them bake into ONE mesh.
//
//   createMarketCrowd({ people: [{ x, z, yaw, pose, shirt, pants, hair, hold, height }] })
//       pose   'stand' | 'sit' | 'vendor' | 'eat' (standing, hand raised to the mouth)
//       hold   'bowl' | 'skewer' | 'cup' | 'bag' — something in the hand
//       yaw    which way they face (0 = toward +z); a seated figure's stool is at (x, z)
// Colours are picked at random from a street-clothes palette unless given.
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { makeRng } from '../core/rng.js';

const SHIRTS = [0xc9482a, 0x2f62b0, 0xe9e2d0, 0x3f6f5a, 0xd9a22e, 0x6a4a8a, 0x8a8f96, 0xb85a7a, 0x23304a, 0xdcdcdc];
const PANTS = [0x23283a, 0x3a3a3e, 0x4a5a7a, 0x5a4a3a, 0x1c1c20];
const SKIN = [0xd9a87e, 0xc99670, 0xe0b48c];
const HAIR = [0x16120f, 0x1f1a18, 0x2a2018, 0x5a5a5e];

function rod(pb, a, b, r, color, seg = 5) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
  const g = new THREE.CylinderGeometry(r * 0.85, r, len, seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
  pb.add(g, { color });
}

function figure(pb, o, rng) {
  const shirt = o.shirt ?? rng.pick(SHIRTS), pants = o.pants ?? rng.pick(PANTS), skin = o.skin ?? rng.pick(SKIN), hair = o.hair ?? rng.pick(HAIR);
  const sit = o.pose === 'sit', vendor = o.pose === 'vendor';
  let hip, lean, sh;                                            // hip height, forward lean, shoulder height
  if (sit) {
    hip = 0.47; lean = 0.2;
    for (const sx of [-1, 1]) {
      pb.box(0.13, 0.12, 0.42, { pos: [sx * 0.09, hip + 0.02, 0.2], color: pants });
      pb.box(0.11, 0.46, 0.12, { pos: [sx * 0.1, 0.24, 0.38], color: pants });
      pb.box(0.1, 0.06, 0.2, { pos: [sx * 0.1, 0.03, 0.43], color: 0x1c1c20 });
    }
  } else {
    hip = 0.84; lean = vendor ? 0.1 : 0.03;
    for (const sx of [-1, 1]) {
      pb.box(0.13, hip, 0.15, { pos: [sx * 0.09, hip / 2, 0], color: pants });
      pb.box(0.1, 0.06, 0.22, { pos: [sx * 0.09, 0.03, 0.04], color: 0x1c1c20 });
    }
  }
  const torso = 0.56, top = hip + torso, fz = (y) => (y - hip) * Math.sin(lean);   // how far forward the body is at height y
  pb.box(0.36, torso, 0.2, { pos: [0, hip + torso / 2, fz(hip + torso / 2)], rot: [lean, 0, 0], color: shirt });
  if (vendor) {                                                   // apron and headscarf
    pb.box(0.3, 0.72, 0.02, { pos: [0, hip + 0.12, fz(hip + 0.2) + 0.11], rot: [lean, 0, 0], color: o.apron ?? 0xe9e2d0 });
  }
  const hy = top + 0.16, hz = fz(hy) + 0.02;
  pb.cyl(0.045, 0.05, 0.08, 6, { pos: [0, top + 0.03, fz(top)], color: skin });
  pb.sphere(0.11, { pos: [0, hy, hz], scale: [0.95, 1.08, 1], color: skin }, 8, 6);
  if (vendor && o.scarf !== false) pb.sphere(0.12, { pos: [0, hy + 0.035, hz - 0.01], scale: [1, 0.8, 1.02], color: o.scarf ?? 0xf1ece0 }, 8, 5);
  else pb.sphere(0.118, { pos: [0, hy + 0.03, hz - 0.022], scale: [1, 0.92, 1], color: hair }, 8, 5);
  if (o.longHair) pb.box(0.2, 0.22, 0.06, { pos: [0, hy - 0.1, hz - 0.1], color: hair });

  sh = top - 0.06;
  const shoulder = (sx) => [sx * 0.21, sh, fz(sh)];
  const arm = (sx, hand) => {
    const s = shoulder(sx), elbow = [sx * 0.25, (s[1] + hand[1]) / 2 - 0.08, (s[2] + hand[2]) / 2 - 0.03];
    rod(pb, s, elbow, 0.05, shirt); rod(pb, elbow, hand, 0.04, skin);
    pb.sphere(0.042, { pos: hand, color: skin }, 5, 4);
  };
  const reach = sit ? [0.13, hip + 0.33, 0.4] : vendor ? [0.15, hip + 0.22, 0.36] : [0.15, hip + 0.3, 0.3];
  const down = (sx) => [sx * 0.25, hip + 0.04, fz(hip) + 0.04];
  const mouth = [0.07, hy - 0.06, hz + 0.16];
  if (o.pose === 'eat') { arm(1, mouth); arm(-1, [-reach[0], reach[1], reach[2]]); }
  else if (sit || vendor || o.hold) { arm(1, reach); arm(-1, sit || vendor ? [-reach[0], reach[1] - 0.03, reach[2] - 0.05] : down(-1)); }
  else { arm(1, down(1)); arm(-1, down(-1)); }

  const hand = o.pose === 'eat' ? mouth : reach;
  if (o.hold === 'bowl') {
    const p = o.pose === 'eat' ? [-reach[0], reach[1] + 0.03, reach[2] + 0.02] : [0, reach[1] + 0.02, reach[2] + 0.05];
    pb.cyl(0.1, 0.055, 0.07, 9, { pos: p, color: 0xf1ece0 });
    pb.cyl(0.088, 0.088, 0.01, 9, { pos: [p[0], p[1] + 0.035, p[2]], color: 0xb5722e });
    if (o.pose === 'eat') rod(pb, [mouth[0] - 0.02, mouth[1] - 0.14, mouth[2] + 0.02], [mouth[0] + 0.03, mouth[1] + 0.06, mouth[2] - 0.02], 0.006, 0xd8c08a, 4);
  } else if (o.hold === 'skewer') {
    rod(pb, [hand[0], hand[1] - 0.04, hand[2]], [hand[0] + 0.02, hand[1] + 0.3, hand[2] + 0.04], 0.006, 0xd8c08a, 4);
    for (let j = 0; j < 4; j++) pb.sphere(0.04, { pos: [hand[0] + 0.006 + j * 0.004, hand[1] + 0.08 + j * 0.065, hand[2] + 0.012 + j * 0.008], color: o.treat ?? 0xd2161a }, 6, 5);
  } else if (o.hold === 'cup') {
    pb.cyl(0.045, 0.035, 0.14, 8, { pos: [hand[0], hand[1] + 0.05, hand[2]], color: 0xc9a070 });
    pb.box(0.01, 0.12, 0.01, { pos: [hand[0] + 0.01, hand[1] + 0.17, hand[2]], color: 0xd9482a });
  } else if (o.hold === 'bag') {
    const d = down(-1);
    pb.box(0.22, 0.26, 0.1, { pos: [d[0] - 0.02, d[1] - 0.18, d[2]], color: 0xf1ece0 });
  }
}

export function createMarketCrowd({ people = [], seed = 11 } = {}) {
  const rng = makeRng(seed), master = new PartBuilder();
  for (const o of people) {
    const pb = new PartBuilder();
    figure(pb, o, rng);
    const g = pb.geometry(), k = o.height ?? 0.94 + rng() * 0.1;
    g.scale(k, k, k);
    g.rotateY(o.yaw ?? 0);
    g.translate(o.x, 0, o.z);
    master.add(g);
  }
  const mesh = master.build(paintMaterial({ roughness: 0.85 }), { shadows: false });
  mesh.name = 'MarketCrowd';
  return mesh;
}
