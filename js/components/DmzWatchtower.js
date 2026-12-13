// DmzWatchtower — guard towers and guard posts. Three kinds:
//   'steel'    an open steel frame carrying a cabin (southern style)
//   'concrete' a tapering concrete shaft with a wide cabin on top (northern style)
//   'post'     a small guard post at ground level
//
//   createDmzWatchtower({ kind: 'steel', height: 11 })                      // one tower
//   createDmzWatchtowers([{ x, y, z, yaw, kind, height }, ...])             // many, merged: 2 draw calls
//
// Each stands on y = 0 at its own origin and looks along +Z.
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';

const GLASS = 0x18222b;
const LAMP = new THREE.Color(1.6, 1.45, 1.1);

// Builds one tower into `pb` (and its lamp into `glow`), at the origin.
function buildTower(pb, glow, { kind = 'steel', height = 11, color, lamp = true } = {}) {
  if (kind === 'post') {
    const c = color ?? 0xb9beb8;
    pb.box(3.6, 0.3, 3.6, { pos: [0, 0.15, 0], color: 0x9c9a92 });
    pb.box(3.0, 2.5, 3.0, { pos: [0, 1.55, 0], color: c });
    pb.box(3.06, 0.85, 3.06, { pos: [0, 1.95, 0], color: GLASS });
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pb.box(0.22, 0.9, 0.22, { pos: [x * 1.45, 1.95, z * 1.45], color: c });
    pb.box(3.9, 0.2, 3.9, { pos: [0, 2.9, 0], color: 0x6f757a });
    pb.box(0.9, 1.9, 0.08, { pos: [0.6, 1.25, -1.52], color: 0x596066 });
    return;
  }
  if (kind === 'concrete') {
    const c = color ?? 0xbdb8aa;
    const shaft = new THREE.CylinderGeometry(1.25, 1.75, height, 4).toNonIndexed();
    shaft.computeVertexNormals();                                              // four flat faces
    pb.add(shaft, { pos: [0, height / 2, 0], rot: [0, Math.PI / 4, 0], color: c });
    pb.box(4.6, 0.35, 4.6, { pos: [0, height + 0.17, 0], color: 0xa9a497 });
    pb.box(4.0, 2.5, 4.0, { pos: [0, height + 1.6, 0], color: c });
    pb.box(4.06, 0.95, 4.06, { pos: [0, height + 1.95, 0], color: GLASS });
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pb.box(0.3, 1.0, 0.3, { pos: [x * 1.9, height + 1.95, z * 1.9], color: c });
    pb.box(4.8, 0.28, 4.8, { pos: [0, height + 2.98, 0], color: 0x8b8a82 });
    pb.cyl(0.05, 0.06, 3.2, 5, { pos: [1.4, height + 4.7, -1.4], color: 0x666a6e });
    if (lamp) { pb.box(0.5, 0.45, 0.4, { pos: [0, height + 3.35, 2.0], color: 0x4c5257 }); glow.box(0.38, 0.32, 0.05, { pos: [0, height + 3.35, 2.22], color: LAMP }); }
    return;
  }
  // steel frame
  const c = color ?? 0x4d5a4a, steel = 0x5d6468, half = 1.5, splay = 0.55;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    // each leg leans in toward the platform
    const len = Math.hypot(height, splay * Math.SQRT2);
    pb.box(0.2, len, 0.2, { pos: [sx * (half + splay / 2), height / 2, sz * (half + splay / 2)], rot: [-sz * Math.atan2(splay, height), 0, sx * Math.atan2(splay, height)], color: steel });
  }
  const bays = Math.max(2, Math.round(height / 4));
  for (let b = 0; b < bays; b++) {
    const y0 = (b / bays) * height, y1 = ((b + 1) / bays) * height, ym = (y0 + y1) / 2, w = half + splay * (1 - ym / height);
    const diag = Math.hypot(w * 2, y1 - y0), a = Math.atan2(y1 - y0, w * 2) * (b % 2 ? 1 : -1);
    for (const s of [-1, 1]) {
      pb.box(diag, 0.09, 0.09, { pos: [0, ym, s * w], rot: [0, 0, a], color: steel });
      pb.box(0.09, 0.09, diag, { pos: [s * w, ym, 0], rot: [-a, 0, 0], color: steel });
      pb.box(w * 2, 0.1, 0.1, { pos: [0, y1 - 0.05, s * w], color: steel });
      pb.box(0.1, 0.1, w * 2, { pos: [s * w, y1 - 0.05, 0], color: steel });
    }
  }
  pb.box(4.4, 0.22, 4.4, { pos: [0, height + 0.11, 0], color: 0x6a6f6c });
  pb.box(3.3, 2.3, 3.3, { pos: [0, height + 1.37, 0], color: c });
  pb.box(3.36, 0.85, 3.36, { pos: [0, height + 1.7, 0], color: GLASS });
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pb.box(0.22, 0.9, 0.22, { pos: [x * 1.6, height + 1.7, z * 1.6], color: c });
  pb.cone(3.0, 1.1, 4, { pos: [0, height + 3.07, 0], rot: [0, Math.PI / 4, 0], color: 0x3c4640 });
  // railing and ladder
  for (const s of [-1, 1]) {
    pb.box(4.4, 0.07, 0.07, { pos: [0, height + 1.1, s * 2.17], color: steel });
    pb.box(0.07, 0.07, 4.4, { pos: [s * 2.17, height + 1.1, 0], color: steel });
    pb.box(0.07, height, 0.07, { pos: [s * 0.3 - 1.0, height / 2, -half - splay / 2 - 0.15], rot: [Math.atan2(splay, height), 0, 0], color: steel });
  }
  if (lamp) { pb.box(0.5, 0.45, 0.4, { pos: [1.2, height + 1.3, 2.3], color: 0x3a4044 }); glow.box(0.38, 0.32, 0.05, { pos: [1.2, height + 1.3, 2.52], color: LAMP }); }
}

function finish(pb, glow, name) {
  const group = new THREE.Group();
  group.name = name;
  group.add(pb.build(paintMaterial({ roughness: 0.85 })));
  if (!glow.empty) group.add(new THREE.Mesh(glow.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: true })));
  return group;
}

export function createDmzWatchtower(opts = {}) {
  const pb = new PartBuilder(), glow = new PartBuilder();
  buildTower(pb, glow, opts);
  return finish(pb, glow, 'DmzWatchtower');
}

// towers: [{ x, y, z, yaw, kind, height, color, lamp }]
export function createDmzWatchtowers(towers = []) {
  const all = new PartBuilder(), allGlow = new PartBuilder();
  for (const t of towers) {
    const pb = new PartBuilder(), glow = new PartBuilder();
    buildTower(pb, glow, t);
    const at = { pos: [t.x, t.y ?? 0, t.z], rot: [0, t.yaw ?? 0, 0] };
    all.add(pb.geometry(), at);
    if (!glow.empty) allGlow.add(glow.geometry(), at);
  }
  return finish(all, allGlow, 'DmzWatchtowers');
}
