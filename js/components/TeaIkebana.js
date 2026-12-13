// TeaIkebana — a single flowering branch in a tall vase, the kind of spare arrangement set in an alcove.
//   createTeaIkebana({ height: 9, blossom: 0xf6d2da, vase: 0x3d5a52 })
// Stands on y = 0; the branch leans toward +X. Units are 10 cm.
import * as THREE from 'three';
import { makeRng } from '../core/rng.js';
import { PartBuilder } from '../core/geo.js';
import { lathe, rod, ceramic } from './TeaParts.js';

export function createTeaIkebana({ height = 9, vase = 0x3d5a52, bark = 0x2c2019, blossom = 0xf6d2da, bud = 0xb8405a, blossoms = 46, seed = 8 } = {}) {
  const group = new THREE.Group();
  group.name = 'TeaIkebana';
  const rng = makeRng(seed), vh = height * 0.34;
  const pot = new PartBuilder();
  pot.add(lathe([[0, 0.04], [0.42, 0.04], [0.42, 0], [0.56, 0], [0.66, 0.2], [0.7, vh * 0.42], [0.55, vh * 0.75], [0.3, vh * 0.92], [0.28, vh], [0.36, vh + 0.08], [0.3, vh + 0.08], [0.22, vh], [0.22, vh * 0.9], [0, vh * 0.85]], { segments: 28 }), { color: vase });
  group.add(pot.build(ceramic({ roughness: 0.28 })));

  // the branch: a main stem with side twigs, blossoms scattered toward the tips
  const pb = new PartBuilder(), flowers = new PartBuilder();
  const stem = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, vh * 0.9, 0), new THREE.Vector3(0.25, vh + height * 0.2, 0.15), new THREE.Vector3(1.1, vh + height * 0.4, 0.1),
    new THREE.Vector3(2.4, vh + height * 0.53, -0.3), new THREE.Vector3(3.4, vh + height * 0.66, -0.2),
  ]);
  const N = 12, pts = stem.getPoints(N).map((p) => [p.x, p.y, p.z]);
  for (let i = 0; i < N; i++) rod(pb, pts[i], pts[i + 1], 0.1 - i * 0.006, 0.1 - (i + 1) * 0.006, bark, 6);
  const tips = [pts[N]];
  for (let i = 3; i < N; i += 2) {
    const a = pts[i], up = rng.range(0.5, 1.3), out = rng.range(-1, 1), len = rng.range(0.9, 1.8);
    const mid = [a[0] + rng.range(-0.3, 0.5) * len, a[1] + up * len * 0.55, a[2] + out * len * 0.6];
    const end = [mid[0] + rng.range(-0.2, 0.5) * len, mid[1] + up * len * 0.5, mid[2] + out * len * 0.4];
    rod(pb, a, mid, 0.045, 0.03, bark, 5); rod(pb, mid, end, 0.03, 0.014, bark, 5);
    tips.push(mid, end);
  }
  for (let i = 0; i < blossoms; i++) {
    const t = rng.pick(tips), open = rng() < 0.7, r = open ? rng.range(0.1, 0.16) : rng.range(0.05, 0.08);
    const p = [t[0] + rng.range(-0.3, 0.3), t[1] + rng.range(-0.35, 0.25), t[2] + rng.range(-0.3, 0.3)];
    flowers.add(new THREE.IcosahedronGeometry(r, 0), { pos: p, rot: [rng() * 3, rng() * 3, 0], scale: [1, 0.6, 1], color: open ? new THREE.Color(blossom).multiplyScalar(rng.range(0.85, 1.1)) : bud });
  }
  group.add(pb.build(ceramic({ roughness: 0.85, env: 0.1 })));
  group.add(flowers.build(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, flatShading: true, emissive: 0x3a1a22, emissiveIntensity: 0.6 })));
  return group;
}
