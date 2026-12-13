// DmzNorthHall — the large pale stone hall that faces the conference huts from the northern side
// (modelled loosely on Panmungak): three storeys, a colonnaded centre with a balcony over a broad
// flight of steps, and lower wings.
//
//   createDmzNorthHall({ width: 46, depth: 13, height: 12 })
//
// The front faces +Z; the ground is y = 0 and the building is centred on the origin.
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';

export function createDmzNorthHall({
  width = 46, depth = 13, height = 12, stone = 0xd5d0c2, trim = 0xebe7dc, dark = 0x232c34, roof = 0x8d9296, lit = 3, columns = 8,
} = {}) {
  const group = new THREE.Group();
  group.name = 'DmzNorthHall';
  const pb = new PartBuilder(), glow = new PartBuilder();
  const podium = 1.4, front = depth / 2, centre = width * 0.56, wing = (width - centre) / 2, floor = height / 3;
  const LIT = new THREE.Color(1.0, 0.56, 0.2);

  // podium, steps and terrace
  pb.box(width + 3, podium, depth + 7, { pos: [0, podium / 2, 1.5], color: 0xb9b5a8 });
  const steps = 7, stairW = centre * 0.62;
  for (let i = 0; i < steps; i++) {
    const d = (steps - i) * 0.5;                                              // each tread runs back to the podium
    pb.box(stairW + (steps - i) * 0.5, podium / steps, d, { pos: [0, (i + 0.5) * (podium / steps), front + 5.0 + d / 2], color: i % 2 ? 0xc6c2b5 : 0xbdb9ac });
  }

  // centre block and wings
  pb.box(centre, height, depth, { pos: [0, podium + height / 2, 0], color: stone });
  for (const s of [-1, 1]) pb.box(wing, height - floor * 0.75, depth - 1.5, { pos: [s * (centre / 2 + wing / 2), podium + (height - floor * 0.75) / 2, -0.4], color: 0xcbc6b8 });
  // cornices and the roof
  pb.box(centre + 1.2, 0.55, depth + 1.2, { pos: [0, podium + height + 0.27, 0], color: trim });
  pb.box(centre - 1, 0.5, depth - 1, { pos: [0, podium + height + 0.8, 0], color: roof });
  for (const s of [-1, 1]) pb.box(wing + 0.8, 0.45, depth - 0.5, { pos: [s * (centre / 2 + wing / 2 + 0.1), podium + height - floor * 0.75 + 0.22, -0.4], color: trim });

  // the colonnade: square columns two storeys high, carrying a balcony
  const colH = floor * 2 - 0.3, bayW = centre * 0.82;
  for (let i = 0; i < columns; i++) {
    const x = (i / (columns - 1) - 0.5) * bayW;
    pb.box(0.85, colH, 0.85, { pos: [x, podium + colH / 2, front + 2.6], color: trim });
    pb.box(1.1, 0.25, 1.1, { pos: [x, podium + 0.12, front + 2.6], color: 0xc2bdb0 });
  }
  pb.box(bayW + 1.6, 0.6, 3.8, { pos: [0, podium + colH + 0.3, front + 1.5], color: trim });
  // balcony rail
  pb.box(bayW + 1.6, 0.12, 0.12, { pos: [0, podium + colH + 1.6, front + 3.3], color: 0xb5b0a3 });
  for (let i = 0; i <= 16; i++) pb.box(0.1, 1.0, 0.1, { pos: [(i / 16 - 0.5) * (bayW + 1.5), podium + colH + 1.1, front + 3.3], color: 0xb5b0a3 });

  // windows: three floors across the centre, two across the wings; a few are lit
  let k = 0;
  const win = (x, y, z, w, h, side) => {
    const isLit = lit > 0 && (k++ * 7) % 23 < lit;
    const size = side ? [0.1, h, w] : [w, h, 0.1];
    pb.box(size[0] + (side ? 0 : 0.3), h + 0.3, size[2] + (side ? 0.3 : 0), { pos: [x - (side ? Math.sign(x) * 0.03 : 0), y, z - (side ? 0 : Math.sign(z) * 0.03)], color: trim });
    (isLit ? glow : pb).box(...size, { pos: [x, y, z], color: isLit ? LIT : dark });
  };
  const cols = 10;
  for (let f = 0; f < 3; f++) {
    const y = podium + f * floor + floor * 0.55;
    for (let i = 0; i < cols; i++) {
      const x = (i / (cols - 1) - 0.5) * (centre - 4);
      if (f === 0 && Math.abs(x) < 4.2) continue;                           // the doors are here
      win(x, y, front + 0.04, 1.5, floor * 0.5, false);
      win(x, y, -front - 0.04, 1.5, floor * 0.5, false);
    }
    if (f < 2) for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) win(s * (centre / 2 + (i + 0.5) * (wing / 3)), y, front - 1.1, 1.4, floor * 0.5, false);
      for (let i = 0; i < 2; i++) win(s * (width / 2 + 0.04), y, (i - 0.5) * 4.5 - 0.4, 1.5, floor * 0.5, true);
    }
  }
  // three tall doors under the colonnade
  for (const x of [-2.9, 0, 2.9]) {
    pb.box(2.2, floor * 0.8 + 0.3, 0.1, { pos: [x, podium + floor * 0.4, front + 0.03], color: trim });
    pb.box(1.8, floor * 0.8, 0.14, { pos: [x, podium + floor * 0.4, front + 0.04], color: dark });
  }
  // roof clutter: a stair head and two masts
  pb.box(5, 1.6, 4, { pos: [-centre * 0.22, podium + height + 1.8, -1], color: 0xc4c0b3 });
  for (const x of [-centre * 0.38, centre * 0.38]) pb.cyl(0.07, 0.09, 5, 5, { pos: [x, podium + height + 3.4, 0], color: 0x7d8286 });

  const mesh = pb.build(paintMaterial({ roughness: 0.9 }));
  group.add(mesh);
  if (!glow.empty) group.add(new THREE.Mesh(glow.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: true })));
  group.userData.height = podium + height;
  return group;
}
