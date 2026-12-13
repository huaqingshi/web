// LujiazuiPromenade — the Bund's raised riverside promenade today: granite deck, flood wall and
// railing, benches, and an evening crowd looking across at Pudong (some holding up phones, a few
// children with light-up balloons). 3 draw calls: stonework, people, and everything that glows.
//   createLujiazuiPromenade({ length, edgeZ, depth, height, people, seed })
// The deck runs along X; its river edge is at z = edgeZ and the river lies toward −Z.
// userData.height = deck level, userData.railZ = where people stand.
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { makeRng } from '../core/rng.js';

const COATS = [0x26324a, 0x7a2a2e, 0xb8a888, 0xd8d4cc, 0x2a2a30, 0x3f5a4a, 0xc89a3a, 0x56304a, 0x9a4a3a, 0x30485a];

export function createLujiazuiPromenade({ length = 420, edgeZ = 100, depth = 30, height = 3, people = 34, road = 44, seed = 3 } = {}) {
  const group = new THREE.Group();
  group.name = 'LujiazuiPromenade';
  const rng = makeRng(seed), stone = new PartBuilder(), folk = new PartBuilder(), glow = new PartBuilder();
  const GRANITE = 0x5a5c68, DARK = 0x3c3e48, PALE = 0x8a8c96, IRON = 0x1c1d22;

  // --- deck, flood wall, parapet --------------------------------------------------------------
  stone.box(length, height + 2, depth, { pos: [0, height / 2 - 1, edgeZ + depth / 2], color: GRANITE });
  stone.box(length, 0.5, 1.4, { pos: [0, height - 0.1, edgeZ + 0.1], color: PALE });                                 // coping
  stone.box(length, 0.9, 0.5, { pos: [0, height + 0.45, edgeZ + 0.45], color: PALE });                               // low parapet wall
  for (let x = -length / 2 + 6; x < length / 2; x += 12) stone.box(1.4, 0.02, depth - 3, { pos: [x, height + 0.012, edgeZ + depth / 2 + 1], color: DARK }); // paving bands
  stone.box(length, 0.02, 1.2, { pos: [0, height + 0.012, edgeZ + 5], color: DARK });
  // railing on the parapet
  stone.box(length, 0.09, 0.12, { pos: [0, height + 1.32, edgeZ + 0.45], color: IRON });
  for (let x = -length / 2 + 1; x < length / 2; x += 2.6) stone.box(0.1, 0.44, 0.1, { pos: [x, height + 1.1, edgeZ + 0.45], color: IRON });
  // the road behind and below the promenade
  stone.box(length, 1, road, { pos: [0, height - 2.1, edgeZ + depth + road / 2], color: 0x23252c });
  stone.box(length, 0.03, 0.3, { pos: [0, height - 1.58, edgeZ + depth + road / 2], color: 0x8a8050 });
  // benches and planters
  for (let x = -length / 2 + 14; x < length / 2; x += 26) {
    stone.box(3.2, 0.12, 0.8, { pos: [x, height + 0.5, edgeZ + 9], color: 0x6a4a34 });
    for (const s of [-1.3, 1.3]) stone.box(0.14, 0.5, 0.7, { pos: [x + s, height + 0.25, edgeZ + 9], color: IRON });
    stone.box(3.4, 0.7, 3.4, { pos: [x + 12, height + 0.35, edgeZ + 15], color: PALE });
    stone.sphere(1.25, { pos: [x + 12, height + 1.15, edgeZ + 15], scale: [1, 0.7, 1], color: 0x24402e }, 8, 6);
  }
  // a line of light under the coping, as on the real flood wall
  glow.box(length, 0.1, 0.06, { pos: [0, height - 0.5, edgeZ - 0.62], color: new THREE.Color(0xffc070).multiplyScalar(1.1) });

  // --- the crowd ------------------------------------------------------------------------------
  const person = (x, z, yaw, o = {}) => {
    const h = o.h ?? rng.range(1.52, 1.84), coat = o.coat ?? rng.pick(COATS), k = h / 1.7, y = height;
    const c = Math.cos(yaw), s = Math.sin(yaw), at = (lx, ly, lz) => [x + lx * c + lz * s, y + ly * k, z - lx * s + lz * c];
    folk.box(0.34 * k, 0.86 * k, 0.24 * k, { pos: at(0, 0.43, 0), rot: [0, yaw, 0], color: 0x1c1e26 });                // legs
    folk.box(0.46 * k, 0.62 * k, 0.28 * k, { pos: at(0, 1.16, 0), rot: [0, yaw, 0], color: coat });                    // coat
    folk.sphere(0.125 * k, { pos: at(0, 1.6, 0), color: 0xc9a488 }, 7, 5);
    folk.box(0.26 * k, 0.1 * k, 0.26 * k, { pos: at(0, 1.69, -0.01), rot: [0, yaw, 0], color: rng.pick([0x15151a, 0x2a1c14, 0x1a1a1a, 0x5a4a3a]) }); // hair
    if (o.phone) {              // arms up, a bright screen
      folk.box(0.1 * k, 0.46 * k, 0.1 * k, { pos: at(0.2, 1.5, 0.16), rot: [0.9, yaw, 0], color: coat });
      folk.box(0.1 * k, 0.46 * k, 0.1 * k, { pos: at(-0.2, 1.5, 0.16), rot: [0.9, yaw, 0], color: coat });
      glow.box(0.17, 0.1, 0.02, { pos: at(0, 1.72, 0.34), rot: [0, yaw, 0], color: new THREE.Color(0xcfe2ff).multiplyScalar(1.6) });
    } else {
      folk.box(0.1 * k, 0.56 * k, 0.12 * k, { pos: at(0.28, 1.14, 0), rot: [0, yaw, 0], color: coat });
      folk.box(0.1 * k, 0.56 * k, 0.12 * k, { pos: at(-0.28, 1.14, 0), rot: [0, yaw, 0], color: coat });
    }
    if (o.balloon) {            // a light-up balloon on a string
      const [bx, by, bz] = at(0.45, 2.5 / k, 0.1), col = new THREE.Color(o.balloon);
      folk.box(0.015, 1.3, 0.015, { pos: [bx - 0.06, by - 0.75, bz], rot: [0, 0, 0.1], color: 0x9a9aa0 });
      glow.sphere(0.2, { pos: [bx, by, bz], scale: [1, 1.15, 1], color: col.multiplyScalar(1.5) }, 8, 6);
    }
  };
  const railZ = edgeZ + 1.25;
  for (let i = 0; i < people; i++) {
    const atRail = i < people * 0.62, x = (rng() - 0.5) * (length * 0.62) + (atRail ? 0 : rng.range(-8, 8));
    if (atRail) {
      const phone = rng() < 0.36;
      person(x, railZ + rng.range(0, 0.5), Math.PI + rng.range(-0.25, 0.25), { phone });     // facing the river (−Z)
      if (rng() < 0.4) person(x + rng.range(0.55, 0.75), railZ + rng.range(0, 0.4), Math.PI + rng.range(-0.3, 0.3), {});
    } else {
      const child = rng() < 0.3;
      person(x, edgeZ + rng.range(4, depth - 5), rng.sign() * Math.PI / 2 + rng.range(-0.5, 0.5), child ? { h: rng.range(1.0, 1.25), balloon: rng.pick([0xff5aa0, 0x5ad0ff, 0xffd24a, 0x8aff9a]) } : {});
    }
  }
  // a photographer with a tripod
  const px = -length * 0.06, pz = railZ + 1.6;
  person(px + 0.5, pz + 0.5, Math.PI + 0.2, { coat: 0x2a2a30 });
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4; folk.cyl(0.02, 0.02, 1.5, 4, { pos: [px + Math.cos(a) * 0.22, height + 0.72, pz + Math.sin(a) * 0.22], rot: [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3], color: 0x18181c }); }
  folk.box(0.2, 0.14, 0.24, { pos: [px, height + 1.5, pz], color: 0x101014 });
  glow.box(0.1, 0.07, 0.01, { pos: [px, height + 1.5, pz + 0.13], color: new THREE.Color(0xcfe2ff).multiplyScalar(1.3) });

  const deck = stone.build(paintMaterial({ roughness: 0.72 }), { shadows: false });
  const crowd = folk.build(paintMaterial({ roughness: 0.9 }), { shadows: false });
  const lights = glow.build(new THREE.MeshBasicMaterial({ vertexColors: true, fog: true }), { shadows: false });
  deck.name = 'Deck'; crowd.name = 'Crowd'; lights.name = 'Lights';
  group.add(deck, crowd, lights);
  group.userData.height = height;
  group.userData.railZ = railZ;
  return group;
}
