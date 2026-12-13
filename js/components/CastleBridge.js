// CastleBridge — a gently arched timber bridge across a moat, with post-and-rail balustrades
// topped by onion-shaped finials (giboshi). It runs along Z, centred on the origin; y = 0 is the
// level of the two banks.
//
//   length, width : of the deck;  rise : height of the arch at mid-span
//   depth         : how far the piers reach down (to the moat bed)
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { woodMaterial } from '../core/materials.js';

export function createCastleBridge({ length = 24, width = 5.5, rise = 1.1, depth = 5.5, wood = 0x9a7c58, dark = 0x5a4634, bronze = 0x4e6b5c } = {}) {
  const pb = new PartBuilder();
  const yAt = (z) => rise * (1 - Math.pow((2 * z) / length, 2));
  const n = Math.round(length / 1.2);
  for (let i = 0; i < n; i++) {
    const z0 = -length / 2 + (i * length) / n, z1 = z0 + length / n, zm = (z0 + z1) / 2;
    const slope = Math.atan2(yAt(z1) - yAt(z0), z1 - z0);
    const tone = new THREE.Color(wood).multiplyScalar(0.9 + ((i * 7) % 5) * 0.04);
    pb.box(width, 0.22, length / n + 0.06, { pos: [0, yAt(zm) - 0.11, zm], rot: [-slope, 0, 0], color: tone });           // deck planks
    for (const s of [-1, 1]) {
      pb.box(0.3, 0.42, length / n + 0.06, { pos: [s * (width / 2 - 0.1), yAt(zm) - 0.36, zm], rot: [-slope, 0, 0], color: dark }); // edge beams
      for (const h of [0.55, 1.0]) pb.box(0.12, 0.12, length / n + 0.08, { pos: [s * (width / 2 - 0.15), yAt(zm) + h, zm], rot: [-slope, 0, 0], color: dark }); // rails
    }
  }
  // balustrade posts; every third one carries a bronze giboshi
  const posts = Math.round(length / 2);
  for (let i = 0; i <= posts; i++) {
    const z = -length / 2 + (i * length) / posts, y = yAt(z);
    for (const s of [-1, 1]) {
      const x = s * (width / 2 - 0.15);
      pb.box(0.2, 1.25, 0.2, { pos: [x, y + 0.6, z], color: dark });
      if (i % 3 === 0) {
        pb.cyl(0.15, 0.15, 0.18, 8, { pos: [x, y + 1.3, z], color: bronze });
        pb.sphere(0.17, { pos: [x, y + 1.5, z], color: bronze }, 8, 6);
        pb.cone(0.09, 0.22, 6, { pos: [x, y + 1.72, z], color: bronze });
      }
    }
  }
  // piers: three trestles standing in the water
  for (const f of [-0.3, 0, 0.3]) {
    const z = f * length, y = yAt(z);
    for (const s of [-1, 0, 1]) pb.cyl(0.2, 0.24, depth + y, 7, { pos: [s * (width / 2 - 0.5), (y - depth) / 2 - 0.3, z], color: dark });
    pb.box(width + 0.4, 0.3, 0.34, { pos: [0, y - 0.7, z], color: dark });
    pb.box(width, 0.2, 0.22, { pos: [0, -depth * 0.35, z], rot: [0, 0, 0.22], color: dark });
  }
  const mesh = pb.build(woodMaterial(0xb09a80, { roughness: 0.9 }));
  mesh.name = 'CastleBridge';
  return mesh;
}
