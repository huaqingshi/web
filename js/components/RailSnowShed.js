// RailSnowShed — a timber gallery roofed over the track so that trains could run under the Sierra
// snow and its avalanches. Runs along X, centred on the origin, with the roadbed at y = 0.
// The uphill side (−Z) is boarded solid; the valley side (+Z) is left open between the posts.
//
//   createRailSnowShed({ length: 22, snow: true })
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { woodMaterial, paintMaterial } from '../core/materials.js';

export function createRailSnowShed({
  length = 22,
  width = 6.6,
  height = 6.4,       // clear height at the uphill wall
  drop = 1.5,         // how much lower the roof is on the valley side
  bay = 2.8,          // spacing of the posts
  color = 0x7a5c44,
  snow = true,
} = {}) {
  const group = new THREE.Group();
  group.name = 'RailSnowShed';
  const pb = new PartBuilder();
  const light = 0xffffff, mid = 0xcfc8c0, dark = 0x9c958e;
  const hw = width / 2, n = Math.round(length / bay), pitch = Math.atan2(drop, width);
  const beam = (a, b, t, c = light) => {
    const d = new THREE.Vector3().subVectors(b, a), len = d.length();
    pb.box(len, t, t, { pos: [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2], rot: [0, Math.atan2(-d.z, d.x), Math.asin(THREE.MathUtils.clamp(d.y / len, -1, 1))], color: c, tile: 3 });
  };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  for (let i = 0; i <= n; i++) {
    const x = -length / 2 + (i / n) * length;
    beam(V(x, 0, -hw), V(x, height, -hw), 0.36);
    beam(V(x, 0, hw), V(x, height - drop, hw), 0.36);
    beam(V(x, height + 0.1, -hw - 0.5), V(x, height - drop - 0.05, hw + 0.7), 0.34, mid);   // rafter
    beam(V(x, height - 1.9, hw), V(x, height - drop * 0.6 + 0.05, hw - 1.7), 0.22, dark);   // knee braces
    beam(V(x, height - 1.6, -hw), V(x, height - 0.2, -hw + 1.7), 0.22, dark);
    if (i < n && i % 2 === 0) beam(V(x, 0.3, hw), V(x + bay, height - drop - 0.6, hw), 0.2, dark); // sway brace on the open side
  }
  // plates along the tops of the posts, boarding on the uphill side, a plank rail on the open side
  beam(V(-length / 2 - 0.3, height, -hw), V(length / 2 + 0.3, height, -hw), 0.34);
  beam(V(-length / 2 - 0.3, height - drop, hw), V(length / 2 + 0.3, height - drop, hw), 0.34);
  pb.box(length, height - 0.5, 0.1, { pos: [0, height / 2 + 0.1, -hw - 0.2], color: dark, tile: 2.2 });
  pb.box(length, 0.9, 0.08, { pos: [0, height - drop - 0.8, hw + 0.2], color: mid, tile: 2.2 });
  // roof deck
  const slope = Math.hypot(width + 1.4, drop + 0.2);
  pb.box(length + 0.8, 0.16, slope, { pos: [0, height - drop / 2 + 0.3, 0.1], rot: [pitch, 0, 0], color: mid, tile: 2.2 });
  group.add(pb.build(woodMaterial(color)));

  if (snow) { // a heavy, uneven load of snow on the roof and a drift against the uphill wall
    const sn = new PartBuilder();
    const segs = Math.max(3, Math.round(length / 5));
    for (let i = 0; i < segs; i++) {
      const x = -length / 2 + ((i + 0.5) / segs) * length, t = 0.5 + 0.35 * Math.sin(i * 2.4 + 1);
      sn.box(length / segs + 0.5, t, slope - 0.2 - (i % 2) * 0.4, { pos: [x, height - drop / 2 + 0.42 + t / 2, 0.05 - (i % 2) * 0.2], rot: [pitch, 0, 0], color: i % 2 ? 0xe9eff8 : 0xf3f6fb });
    }
    sn.add(new THREE.SphereGeometry(1, 8, 5), { pos: [0, 0.2, -hw - 1.4], scale: [length * 0.55, 2.4, 2.2], color: 0xeaf0f8 });
    const snowMesh = sn.build(paintMaterial({ roughness: 1 }));
    snowMesh.castShadow = false;
    group.add(snowMesh);
  }
  return group;
}
