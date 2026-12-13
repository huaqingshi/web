// RailTrack — a stretch of 1860s railway laid along a path: snowy roadbed, timber ties and two iron
// rails, with an optional telegraph line beside it. Everything is baked into one mesh (one draw call).
//
//   createRailTrack({ points, bedAt })
//   points : THREE.Vector3[] along the centre line, at the height of the top of the roadbed
//   bedAt  : (point, index) => boolean — false where the track runs on a bridge (no roadbed there)
import * as THREE from 'three';
import { PartBuilder, ribbonGeometry } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';

export function createRailTrack({
  points,
  gauge = 2.0,            // distance between the rails
  tieSpacing = 1.25,
  bedWidth = 6,
  bedAt = () => true,
  bedColor = 0xdfe7f2,    // snow lying on the roadbed
  tieColor = 0x4a382c,
  railColor = 0x6a6660,
  telegraph = null,       // { side: -1 | 1, offset: 4.5, spacing: 22, height: 8, from: 0, to: points.length - 1 }
} = {}) {
  const pb = new PartBuilder();
  const up = new THREE.Vector3(0, 1, 0);
  const side = (i) => { // unit vector pointing to the left of travel at point i
    const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
    return new THREE.Vector3().subVectors(b, a).setY(0).normalize().cross(up).negate();
  };

  // roadbed: one ribbon per unbroken run
  let run = [];
  const flush = () => {
    if (run.length > 1) pb.add(ribbonGeometry(run, { flip: true }), { color: bedColor });
    run = [];
  };
  points.forEach((p, i) => {
    if (!bedAt(p, i)) { flush(); return; }
    const s = side(i).multiplyScalar(bedWidth / 2);
    run.push([p.clone().add(s).setY(p.y - 0.02), p.clone().sub(s).setY(p.y - 0.02)]);
  });
  flush();

  // rails and ties, segment by segment
  let carry = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i], b = points[i + 1];
    const d = new THREE.Vector3().subVectors(b, a), len = d.length();
    const yaw = Math.atan2(-d.z, d.x), pitch = Math.asin(d.y / len);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const s = side(i).lerp(side(i + 1), 0.5).normalize();
    for (const k of [-1, 1]) {
      const p = mid.clone().addScaledVector(s, (k * gauge) / 2);
      pb.box(len + 0.04, 0.2, 0.13, { pos: [p.x, p.y + 0.32, p.z], rot: [0, yaw, pitch], color: railColor });
    }
    for (let t = carry; t < len; t += tieSpacing) {
      const p = a.clone().addScaledVector(d, t / len);
      pb.box(0.34, 0.2, gauge + 1.1, { pos: [p.x, p.y + 0.12, p.z], rot: [0, yaw, pitch], color: tieColor });
      carry = t + tieSpacing - len;
    }
  }

  // telegraph poles with a single wire
  if (telegraph) {
    const { side: k = -1, offset = 4.5, spacing = 22, height = 8, from = 0, to = points.length - 1, groundAt = null } = telegraph;
    let dist = spacing, last = null;
    for (let i = from; i < to; i++) {
      dist += points[i].distanceTo(points[i + 1]);
      if (dist < spacing) continue;
      dist = 0;
      const p = points[i].clone().addScaledVector(side(i), k * offset);
      const y = groundAt ? groundAt(p.x, p.z) : p.y;
      pb.cyl(0.11, 0.16, height, 5, { pos: [p.x, y + height / 2, p.z], color: 0x3d3027 });
      pb.box(0.14, 0.14, 1.5, { pos: [p.x, y + height - 0.6, p.z], rot: [0, Math.atan2(-(points[i + 1].z - points[i].z), points[i + 1].x - points[i].x), 0], color: 0x3d3027 });
      pb.box(0.7, 0.3, 0.7, { pos: [p.x, y + height + 0.1, p.z], color: 0xe6edf6 }); // snow cap
      const top = new THREE.Vector3(p.x, y + height - 0.45, p.z);
      if (last) { // the wire sags between poles
        const N = 4;
        for (let j = 0; j < N; j++) {
          const u0 = j / N, u1 = (j + 1) / N;
          const q0 = last.clone().lerp(top, u0), q1 = last.clone().lerp(top, u1);
          q0.y -= Math.sin(u0 * Math.PI) * 0.7; q1.y -= Math.sin(u1 * Math.PI) * 0.7;
          const w = new THREE.Vector3().subVectors(q1, q0), wl = w.length();
          pb.box(wl, 0.035, 0.035, { pos: [(q0.x + q1.x) / 2, (q0.y + q1.y) / 2, (q0.z + q1.z) / 2], rot: [0, Math.atan2(-w.z, w.x), Math.asin(w.y / wl)], color: 0x20222a });
        }
      }
      last = top;
    }
  }

  const mesh = pb.build(paintMaterial({ roughness: 0.9 }));
  mesh.name = 'RailTrack';
  return mesh;
}
