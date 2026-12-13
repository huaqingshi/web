// GinzaTelegraph — a line of telegraph poles with crossarms, insulators and sagging wires.
// Two draw calls: the poles (one merged mesh) and the wires (line segments).
//   poles  : [[x, z], ...] in order along the line
//   height : pole height            arms  : crossarms per pole        pairs : insulators each side of an arm
//   sag    : how far the wires dip between poles
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';

export function createTelegraphLine({ poles = [], height = 9.4, arms = 3, pairs = 2, sag = 0.55, y = 0.18, wood = 0x3b2f25, wire = 0x0d0e12, yaw = 0 } = {}) {
  const group = new THREE.Group();
  group.name = 'Telegraph';
  const pb = new PartBuilder(), slots = [];
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  for (let a = 0; a < arms; a++) for (let k = 0; k < pairs; k++) for (const s of [-1, 1]) slots.push([s * (0.34 + k * 0.36), height - 0.55 - a * 0.62 + 0.14]);
  for (const [x, z] of poles) {
    pb.cyl(0.085, 0.14, height, 6, { pos: [x, y + height / 2, z], color: wood });
    for (let a = 0; a < arms; a++) pb.box(1.0 + pairs * 0.5, 0.09, 0.09, { pos: [x, y + height - 0.55 - a * 0.62, z], rot: [0, yaw, 0], color: wood });
    for (const [off, h] of slots) pb.cyl(0.03, 0.04, 0.12, 4, { pos: [x + off * cy, y + h - 0.04, z - off * sy], color: 0xd9d4c4 });
  }
  if (!pb.empty) group.add(pb.build(new THREE.MeshLambertMaterial({ vertexColors: true }), { shadows: false }));
  const pts = [], SEG = 6;
  for (let i = 0; i + 1 < poles.length; i++) {
    const [x0, z0] = poles[i], [x1, z1] = poles[i + 1];
    for (const [off, h] of slots) {
      for (let j = 0; j < SEG; j++) {
        for (const u of [j / SEG, (j + 1) / SEG]) pts.push(x0 + (x1 - x0) * u + off * cy, y + h + 0.03 - sag * 4 * u * (1 - u), z0 + (z1 - z0) * u - off * sy);
      }
    }
  }
  const lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)), new THREE.LineBasicMaterial({ color: wire, transparent: true, opacity: 0.8 }));
  lines.frustumCulled = false;
  group.add(lines);
  return group;
}
