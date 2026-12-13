// BundQuay — the embankment itself: stone river wall, promenade with plane trees, road with
// tram rails, pavement, and floating landing stages (pontoons) reached by gangways.
// Everything is one merged mesh. The river side faces +Z; the wall stands at z = edgeZ.
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { makeRng } from '../core/rng.js';

export function createBundQuay({
  length = 460, depth = 260, height = 2.4, edgeZ = -8,
  promenade = 10,          // width of the riverside walk
  road = 14,               // width of the carriageway behind it
  pavement = 4,            // pavement in front of the buildings
  stages = [-70, -8, 62],  // x positions of the landing stages
  trees = 26, seed = 8,
} = {}) {
  const pb = new PartBuilder(), rng = makeRng(seed);
  const STONE = 0x56544f, WALK = 0x4f4d49, ROAD = 0x232429, RAIL = 0x6a6c72, WOOD = 0x4a3a2c, GROUND = 0x25252a;

  pb.box(length, height + 6, depth, { pos: [0, height - (height + 6) / 2, edgeZ - depth / 2], color: GROUND });
  pb.box(length, 0.6, 1.1, { pos: [0, height + 0.3, edgeZ - 0.55], color: STONE });                              // parapet
  pb.box(length, 0.5, 0.5, { pos: [0, height - 0.9, edgeZ + 0.2], color: 0x3c3b38 });                            // wale along the wall
  pb.box(length, 0.1, promenade, { pos: [0, height + 0.05, edgeZ - promenade / 2], color: WALK });
  const roadZ = edgeZ - promenade - road / 2;
  pb.box(length, 0.06, road, { pos: [0, height + 0.03, roadZ], color: ROAD });
  for (const dz of [-2.4, -1.2, 1.2, 2.4]) pb.box(length, 0.04, 0.12, { pos: [0, height + 0.08, roadZ + dz], color: RAIL }); // two tram tracks
  pb.box(length, 0.16, pavement, { pos: [0, height + 0.08, edgeZ - promenade - road - pavement / 2], color: WALK });
  for (let x = -length / 2 + 6; x < length / 2; x += 11) pb.cyl(0.22, 0.28, 0.7, 6, { pos: [x, height + 0.9, edgeZ - 0.55], color: 0x1c1c1e }); // bollards

  // plane trees along the promenade
  for (let i = 0; i < trees; i++) {
    const x = -length * 0.42 + (i / (trees - 1)) * length * 0.84 + rng.range(-1.5, 1.5), z = edgeZ - promenade + 1.6, s = rng.range(0.85, 1.25);
    pb.cyl(0.16 * s, 0.24 * s, 3.2 * s, 5, { pos: [x, height + 1.6 * s, z], color: 0x2a221c });
    const leaf = new THREE.Color(0x2c3d33).multiplyScalar(rng.range(0.8, 1.3));
    pb.add(new THREE.IcosahedronGeometry(1.7 * s, 1), { pos: [x, height + 4.1 * s, z], rot: [rng() * 3, rng() * 3, 0], scale: [1.2, 0.85, 1.1], color: leaf });
    pb.add(new THREE.IcosahedronGeometry(1.2 * s, 1), { pos: [x + rng.range(-0.9, 0.9), height + 5.2 * s, z + rng.range(-0.7, 0.7)], rot: [rng() * 3, rng() * 3, 0], color: leaf });
  }

  // landing stages: gangway down to a floating pontoon with a small shelter
  const lamps = [];
  for (const x of stages) {
    const pz = edgeZ + 15;
    pb.box(2.4, 0.2, 11.4, { pos: [x, height / 2 + 0.55, edgeZ + 5.4], rot: [0.16, 0, 0], color: WOOD });
    pb.box(20, 1.2, 6.5, { pos: [x, 0.25, pz], color: 0x2c2a28 });
    pb.box(20.3, 0.14, 6.8, { pos: [x, 0.9, pz], color: WOOD });
    pb.box(8, 2.3, 3.2, { pos: [x - 4, 2.1, pz - 0.6], color: 0x3d3a34 });
    pb.box(9, 0.2, 4.2, { pos: [x - 4, 3.35, pz - 0.6], color: 0x26272c });
    for (const dx of [-9.5, 9.5]) pb.cyl(0.22, 0.22, 5, 6, { pos: [x + dx, 1.6, pz + 3.4], color: 0x1c1c1e }); // mooring piles
    pb.cyl(0.07, 0.07, 3.4, 5, { pos: [x + 6, 2.6, pz], color: 0x1c1c1e });
    lamps.push([x + 6, 4.4, pz]);
  }

  const mesh = pb.build(paintMaterial({ roughness: 0.95 }));
  mesh.name = 'BundQuay';
  mesh.userData.lamps = lamps;     // where to hang a light on each landing stage
  mesh.userData.roadZ = roadZ;
  mesh.userData.height = height;
  return mesh;
}
