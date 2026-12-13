// CastleGate — a fortified gate (yagura-mon): two stone piers, a heavy timber frame with
// iron-banded doors standing open, and a plastered guard room with its own roof spanning the top.
// The opening faces ±Z; the origin is on the ground in the middle of the passage.
//
//   width, height : clear opening;  depth : thickness of the gate (along Z)
//   pier          : width of each stone pier
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { stoneBaseGeometry, stoneMaterial } from './CastleStoneBase.js';
import { createCastleKeep } from './CastleKeep.js';

export function createCastleGate({
  width = 7, height = 5.4, depth = 5, pier = 5.5, timber = 0x3b2c22, iron = 0x1d1d1f,
  plaster = 0xeeebe2, roofColor = 0x5c656c,
} = {}) {
  const group = new THREE.Group();
  group.name = 'CastleGate';

  // stone piers
  const stone = stoneMaterial();
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(stoneBaseGeometry({ width: pier, depth, height, batter: 0.9, rows: 5, tile: 4, cap: false }), stone);
    m.position.x = s * (width / 2 + pier / 2);
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  }

  // timber frame and doors
  const pb = new PartBuilder();
  for (const s of [-1, 1]) {
    pb.box(0.7, height, 0.7, { pos: [s * (width / 2 - 0.35), height / 2, 0], color: timber });
    pb.box(0.5, height * 0.8, 0.5, { pos: [s * (width / 2 - 0.3), height * 0.4, -depth * 0.3], color: timber });
    // door leaf, swung open into the passage
    const leaf = width / 2 - 0.5, a = s * 1.25;
    const cx = s * (width / 2 - 0.7) - Math.cos(a) * s * leaf / 2, cz = 0.2 + Math.abs(Math.sin(a)) * leaf / 2;
    pb.box(leaf, height * 0.86, 0.18, { pos: [cx, height * 0.43, cz], rot: [0, a, 0], color: new THREE.Color(timber).multiplyScalar(1.25) });
    for (const f of [0.18, 0.5, 0.82]) pb.box(leaf + 0.04, 0.16, 0.22, { pos: [cx, height * 0.86 * f, cz], rot: [0, a, 0], color: iron });
  }
  pb.box(width + 1.2, 0.8, 0.9, { pos: [0, height - 0.4, 0], color: timber });           // lintel
  pb.box(width + pier * 2 + 0.6, 0.5, depth + 0.8, { pos: [0, height + 0.25, 0], color: timber }); // sill of the guard room
  for (let i = 0; i < 7; i++) pb.box(0.22, 0.22, depth + 1.4, { pos: [(i - 3) * (width + pier * 1.6) / 6, height + 0.05, 0], color: timber }); // joist ends
  group.add(pb.build(paintMaterial({ roughness: 0.85 })));

  // guard room over the passage
  const room = createCastleKeep({ tiers: 1, width: width + pier * 2 - 0.4, depth: depth + 0.4, storey: 3.2, eave: 1.3, roofHeight: 1.7, plaster, roofColor, gables: false });
  room.position.y = height + 0.5;
  group.add(room);
  group.userData.top = height + 0.5 + room.userData.top;
  return group;
}
