// CastleWalls — white plastered parapet walls with a tiled coping and rows of loopholes (sama)
// for arrows and guns: round, triangular and rectangular in turn, as at Himeji.
//
//   runs : [{ points: [[x, z], ...], y }]  each run is a polyline at height y (the top of a
//          terrace or revetment). Leave a gap between two runs where a gate stands.
//   height, thickness : of the wall itself;  every : spacing of the loopholes
// One draw call for all runs.
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';

export function createCastleWalls({
  runs = [], height = 2.3, thickness = 0.7, every = 2.6,
  plaster = 0xeeebe2, coping = 0x5c656c, dark = 0x2b2e30, foot = 0x8d897f,
} = {}) {
  const pb = new PartBuilder();
  const shapes = ['rect', 'round', 'tri', 'rect', 'tall'];
  let n = 0;
  for (const run of runs) {
    const y = run.y ?? 0;
    for (let i = 0; i < run.points.length - 1; i++) {
      const [x0, z0] = run.points[i], [x1, z1] = run.points[i + 1];
      const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
      if (len < 0.01) continue;
      const yaw = Math.atan2(-dz, dx), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      pb.box(len + thickness, 0.3, thickness + 0.3, { pos: [mx, y + 0.15, mz], rot: [0, yaw, 0], color: foot });
      pb.box(len + thickness, height, thickness, { pos: [mx, y + height / 2, mz], rot: [0, yaw, 0], color: plaster });
      // tiled coping: a low triangular prism lying along the wall
      pb.add(new THREE.CylinderGeometry(thickness * 1.25, thickness * 1.25, len + thickness + 0.3, 3, 1, false, Math.PI / 2),
        { pos: [mx, y + height + thickness * 0.22, mz], rot: [0, yaw, Math.PI / 2], scale: [0.5, 1, 1], color: coping });
      // loopholes, punched right through so they show from both sides
      const count = Math.floor((len - 1.5) / every);
      for (let k = 0; k < count; k++) {
        const u = (k + 0.5 - count / 2) * every;
        const px = mx + (dx / len) * u, pz = mz + (dz / len) * u, py = y + height * 0.52;
        const shape = shapes[n++ % shapes.length], deep = thickness + 0.08;
        if (shape === 'rect') pb.box(0.34, 0.34, deep, { pos: [px, py, pz], rot: [0, yaw, 0], color: dark });
        else if (shape === 'tall') pb.box(0.24, 0.62, deep, { pos: [px, py, pz], rot: [0, yaw, 0], color: dark });
        else pb.add(new THREE.CylinderGeometry(0.22, 0.22, deep, shape === 'round' ? 10 : 3, 1, false, Math.PI / 2),
          { pos: [px, py, pz], rot: [0, yaw + Math.PI / 2, Math.PI / 2], color: dark });
      }
    }
  }
  const mesh = pb.build(paintMaterial({ roughness: 0.92 }));
  mesh.name = 'CastleWalls';
  return mesh;
}
