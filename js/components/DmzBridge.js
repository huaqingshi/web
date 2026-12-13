// DmzBridge — a short, plain concrete road bridge with low parapets (modelled loosely on the
// "Bridge of No Return" at the western edge of the Joint Security Area), closed by a row of
// bollards and a weathered sign.
//
//   createDmzBridge({ length: 24, width: 5.5, depth: 5 })
//
// Runs along X, centred on the origin, deck surface at y = 0. `depth` is how far the piers reach down.
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';

export function createDmzBridge({ length = 24, width = 5.5, depth = 5, concrete = 0xb3b0a5, piers = 3, bollards = true, sign = true } = {}) {
  const pb = new PartBuilder();
  const dark = 0x8f8c82;
  pb.box(length, 0.5, width, { pos: [0, -0.25, 0], color: concrete });
  pb.box(length, 0.35, width - 1.4, { pos: [0, -0.65, 0], color: dark });
  for (let i = 0; i < piers; i++) {
    const x = ((i + 0.5) / piers - 0.5) * length;
    pb.box(1.0, depth, width - 0.8, { pos: [x, -0.8 - depth / 2, 0], color: dark });
    pb.box(1.5, 0.4, width - 0.3, { pos: [x, -1.0, 0], color: concrete });
  }
  // parapets: posts and two rails a side, with heavier end blocks
  for (const s of [-1, 1]) {
    const z = s * (width / 2 - 0.2), n = Math.round(length / 2.4);
    for (let i = 0; i <= n; i++) pb.box(0.28, 0.85, 0.28, { pos: [(i / n - 0.5) * (length - 0.6), 0.42, z], color: concrete });
    pb.box(length - 0.4, 0.16, 0.2, { pos: [0, 0.8, z], color: concrete });
    pb.box(length - 0.4, 0.12, 0.16, { pos: [0, 0.45, z], color: dark });
    for (const e of [-1, 1]) pb.box(0.7, 1.15, 0.6, { pos: [e * (length / 2 + 0.1), 0.57, z], color: concrete });
  }
  if (bollards) { // blue-and-white bollards across the eastern end
    for (let i = 0; i < 4; i++) {
      const z = ((i + 0.5) / 4 - 0.5) * (width - 1.2);
      pb.cyl(0.13, 0.13, 0.9, 8, { pos: [length / 2 + 1.6, 0.45, z], color: 0x3f78c2 });
      pb.cyl(0.135, 0.135, 0.22, 8, { pos: [length / 2 + 1.6, 0.62, z], color: 0xf0efe9 });
    }
  }
  if (sign) { // a rusting yellow marker on two posts beside the road
    const x = length / 2 + 3.2, z = width / 2 + 1.2;
    for (const s of [-1, 1]) pb.box(0.08, 1.9, 0.08, { pos: [x, 0.95, z + s * 0.5], color: 0x5b4a3c });
    pb.box(0.06, 0.75, 1.3, { pos: [x, 1.6, z], color: 0xc29a3a });
    pb.box(0.07, 0.2, 1.3, { pos: [x, 1.32, z], color: 0x8a5a30 });
  }
  const mesh = pb.build(paintMaterial({ roughness: 0.95 }));
  mesh.name = 'DmzBridge';
  return mesh;
}
