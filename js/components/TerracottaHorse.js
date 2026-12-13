// TerracottaHorse — low-poly Qin chariot horses, instanced. A horse faces +X and stands on y = 0;
// it is about 2 m long and 1.7 m to the ears (1 unit = 1 m).
//
//   createTerracottaHorses({ placements: [{ x, z, turn, scale }] })   many horses, one draw call
//   chariotTeam(x, z)   → { horses: [...placements], crew: [...placements] }
//       four horses abreast and the three-man crew behind them; the wooden chariot itself has
//       rotted away, so a gap is left where it stood.
import * as THREE from 'three';
import { makeRng } from '../core/rng.js';
import { PartBuilder } from '../core/geo.js';
import { terracottaMaterial, TERRACOTTA_TINTS } from './TerracottaWarrior.js';

function plainUV(g) {
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.06 + uv.getX(i) * 0.4, 0.8 + uv.getY(i) * 0.16);
  return g;
}

export function terracottaHorseGeometry() {
  const pb = new PartBuilder();
  const part = (g, o) => pb.add(plainUV(g), o);
  const body = new THREE.SphereGeometry(0.36, 8, 6);
  body.scale(2.15, 1, 0.9);
  part(body, { pos: [0, 1.12, 0], color: 0xf4f4f4 });
  part(new THREE.CylinderGeometry(0.105, 0.2, 0.8, 7, 1, true), { pos: [0.7, 1.5, 0], rot: [0, 0, -0.6], scale: [1, 1, 0.85], color: 0xf4f4f4 }); // neck
  part(new THREE.CylinderGeometry(0.125, 0.07, 0.52, 6), { pos: [1.1, 1.74, 0], rot: [0, 0, 1.0], scale: [1, 1, 0.78], color: 0xffffff });   // head: poll up and back, muzzle forward and down
  part(new THREE.BoxGeometry(0.56, 0.09, 0.05), { pos: [0.6, 1.62, 0], rot: [0, 0, 0.97], color: 0xcfcfcf });                             // cropped mane
  for (const s of [-1, 1]) {
    part(new THREE.ConeGeometry(0.035, 0.14, 3), { pos: [0.9, 1.97, s * 0.07], rot: [0, 0, 0.25], color: 0xe6e6e6 });                      // ears
    for (const [x, lean] of [[0.52, 0.05], [-0.55, -0.1]]) {                                                                              // legs
      part(new THREE.CylinderGeometry(0.085, 0.05, 0.62, 5, 1, true), { pos: [x - lean * 0.3, 0.68, s * 0.17], rot: [0, 0, lean], color: 0xe9e9e9 });
      part(new THREE.CylinderGeometry(0.05, 0.062, 0.4, 5), { pos: [x - lean * 0.75, 0.2, s * 0.17], color: 0xdcdcdc });
    }
  }
  part(new THREE.CylinderGeometry(0.045, 0.03, 0.42, 4), { pos: [-0.84, 1.08, 0], rot: [0, 0, -0.75], color: 0xcfcfcf }); // tail, tied up short
  return pb.geometry();
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

export function createTerracottaHorses({ placements = [], seed = 3 } = {}) {
  const mesh = new THREE.InstancedMesh(terracottaHorseGeometry(), terracottaMaterial(), placements.length);
  mesh.name = 'TerracottaHorses';
  const rng = makeRng(seed);
  placements.forEach((pl, i) => {
    const k = (pl.scale ?? 1) * (0.97 + rng() * 0.06);
    _e.set(0, (pl.turn ?? 0) + (rng() - 0.5) * 0.06, 0);
    _m.compose(_p.set(pl.x, pl.y ?? 0, pl.z), _q.setFromEuler(_e), _s.setScalar(k));
    mesh.setMatrixAt(i, _m);
    mesh.setColorAt(i, _c.set(TERRACOTTA_TINTS[Math.floor(rng() * TERRACOTTA_TINTS.length)]).multiplyScalar(0.88 + rng() * 0.16));
  });
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** Placements for one chariot team centred on (x, z): horses in front (toward +X), crew behind. */
export function chariotTeam(x, z, { spacing = 0.72 } = {}) {
  const horses = [-1.5, -0.5, 0.5, 1.5].map((k) => ({ x: x + 1.2, z: z + k * spacing }));
  const crew = [-0.85, 0, 0.85].map((k) => ({ x: x - 2.9, z: z + k }));
  return { horses, crew };
}
