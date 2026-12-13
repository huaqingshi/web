// ShrineFox — a seated stone fox (kitsune) on a plinth, the messenger of Inari, wearing the
// red votive bib worshippers tie on. Faces +Z; pass mirror: true for the partner statue.
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';

export function createShrineFox({ stone = 0x9a9a94, bib = 0xc8301c, scale = 1, mirror = false } = {}) {
  const pb = new PartBuilder();
  const dark = new THREE.Color(stone).multiplyScalar(0.78);
  // plinth
  pb.box(1.5, 0.45, 2.0, { pos: [0, 0.225, 0], color: dark });
  pb.box(1.15, 1.0, 1.6, { pos: [0, 0.95, 0], color: stone });
  pb.box(1.35, 0.18, 1.8, { pos: [0, 1.54, 0], color: dark });
  const y0 = 1.63;
  // haunches, torso, chest
  pb.sphere(0.42, { pos: [0, y0 + 0.34, -0.3], scale: [1, 0.85, 1.15], color: stone }, 8, 6);
  pb.cyl(0.2, 0.36, 1.0, 7, { pos: [0, y0 + 0.72, 0.02], rot: [0.42, 0, 0], color: stone });
  pb.sphere(0.24, { pos: [0, y0 + 1.02, 0.26], scale: [1, 1.1, 0.9], color: stone }, 7, 5);
  // front legs + paws
  for (const s of [-1, 1]) {
    pb.cyl(0.07, 0.085, 0.86, 5, { pos: [s * 0.15, y0 + 0.43, 0.42], color: stone });
    pb.box(0.15, 0.09, 0.24, { pos: [s * 0.15, y0 + 0.05, 0.5], color: stone });
    pb.sphere(0.2, { pos: [s * 0.3, y0 + 0.2, -0.12], scale: [0.7, 1, 1.5], color: stone }, 6, 5); // hind feet
  }
  // neck, head, snout, ears
  pb.cyl(0.14, 0.19, 0.4, 6, { pos: [0, y0 + 1.25, 0.32], rot: [0.25, 0, 0], color: stone });
  pb.sphere(0.21, { pos: [0, y0 + 1.48, 0.38], scale: [1, 0.95, 1.15], color: stone }, 7, 6);
  pb.cone(0.11, 0.42, 6, { pos: [0, y0 + 1.43, 0.7], rot: [Math.PI / 2, 0, 0], color: stone });
  pb.sphere(0.035, { pos: [0, y0 + 1.43, 0.91], color: 0x1c1a1b }, 5, 4);
  for (const s of [-1, 1]) pb.cone(0.085, 0.27, 4, { pos: [s * 0.12, y0 + 1.74, 0.3], rot: [-0.1, 0, -s * 0.12], color: stone });
  // tail: upright and bushy
  pb.sphere(0.2, { pos: [0, y0 + 0.9, -0.74], scale: [1, 3.1, 1], rot: [-0.22, 0, 0], color: stone }, 7, 6);
  pb.cone(0.14, 0.34, 6, { pos: [0, y0 + 1.6, -0.9], rot: [-0.22, 0, 0], color: stone });
  // votive bib
  pb.box(0.4, 0.3, 0.05, { pos: [0, y0 + 0.98, 0.5], rot: [0.42, 0, 0], color: bib });
  pb.box(0.34, 0.06, 0.3, { pos: [0, y0 + 1.16, 0.34], rot: [0.3, 0, 0], color: bib });

  const mesh = pb.build(paintMaterial({ roughness: 1, flatShading: true }));
  mesh.name = 'ShrineFox';
  mesh.scale.set(mirror ? -scale : scale, scale, scale);
  if (mirror) mesh.material.side = THREE.DoubleSide; // mirrored winding
  return mesh;
}
