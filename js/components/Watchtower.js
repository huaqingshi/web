// Watchtower — a Ming-style brick "enemy tower" (敌台) with battlements, arrow windows,
// a small guard hut on top and an optional signal fire.
//
//   passage : { width: 2.4, height: 2.7, from: y, to: y } — an arched doorway straight through the
//             tower along Z, for a wall-walk that runs through it. `from` and `to` are the heights of
//             the floor (measured from the tower's foot) at the −Z and the +Z face; they may differ
//             where the wall climbs. In walk mode you can walk through it.
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { masonryMaterial } from '../core/materials.js';
import { createHall } from './Hall.js';
import { createFire } from './Fire.js';

export function createWatchtower({
  size = 9, height = 11, brick = 0xb5ab98, color = 0xf0ebe0, beacon = false, hut = true, lit = false, seed = 0, passage = null,
} = {}) {
  const group = new THREE.Group();
  group.name = 'Watchtower';
  const pb = new PartBuilder();
  const top = size * 0.93, bot = size * 1.06;
  const tile = 3.2;

  // battered (sloping) brick body: a 4-sided frustum turned 45°
  if (passage) bodyWithPassage(pb, { top, bot, height, color, tile, passage });
  else pb.cyl(top / Math.SQRT2, bot / Math.SQRT2, height, 4, { pos: [0, height / 2, 0], rot: [0, Math.PI / 4, 0], color, tile });
  pb.box(bot + 0.8, 0.9, bot + 0.8, { pos: [0, 0.2, 0], color: new THREE.Color(color).multiplyScalar(0.8), tile }); // plinth
  pb.box(top + 0.7, 0.45, top + 0.7, { pos: [0, height + 0.1, 0], color: new THREE.Color(color).multiplyScalar(1.08), tile }); // corbel

  // parapet + merlons
  const py = height + 0.32, ring = top + 0.4;
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2, sx = Math.sin(a), cz = Math.cos(a);
    pb.box(ring, 0.7, 0.4, { pos: [sx * (ring / 2 - 0.2), py + 0.35, cz * (ring / 2 - 0.2)], rot: [0, a, 0], color, tile });
    const n = Math.max(3, Math.round(ring / 1.9));
    for (let i = 0; i < n; i++) {
      const u = -ring / 2 + 0.55 + (i * (ring - 1.1)) / (n - 1);
      pb.box(0.95, 0.85, 0.42, {
        pos: [sx * (ring / 2 - 0.2) + cz * u, py + 1.1, cz * (ring / 2 - 0.2) - sx * u], rot: [0, a, 0],
        color: new THREE.Color(color).multiplyScalar(0.92 + ((i + k + seed) % 3) * 0.05), tile,
      });
    }
    // arched arrow windows (dark recesses)
    const rows = height > 9 ? 2 : 1;
    for (let r = 0; r < rows; r++) {
      const wy = height * (rows === 2 ? 0.52 + r * 0.26 : 0.68);
      const halfAt = (bot + (top - bot) * (wy / height)) / 2 + 0.02;
      for (const u of [-size * 0.26, 0, size * 0.26]) {
        if (passage && u === 0 && k % 2 === 0) continue; // the doorway takes the middle of these two faces
        pb.box(0.85, 1.5, 0.18, { pos: [sx * halfAt + cz * u, wy, cz * halfAt - sx * u], rot: [0, a, 0], color: lit ? 0xffb45a : 0x14110e });
        pb.cyl(0.425, 0.425, 0.18, 8, { pos: [sx * halfAt + cz * u, wy + 0.75, cz * halfAt - sx * u], rot: [Math.PI / 2, 0, a], color: lit ? 0xffb45a : 0x14110e });
      }
    }
  }
  const mesh = pb.build(masonryMaterial({ color: brick, mortar: 0x5b554c }));
  group.add(mesh);

  if (hut) {
    const h = createHall({ width: size * 0.5, depth: size * 0.36, height: 1.7, base: 0.15, eave: 0.7, roofHeight: 1.25, steps: false, lit, wallColor: 0x9c8f7a, columnColor: 0x6e2a20, roofColor: 0x454c50 });
    h.position.set(0, py, 0);
    group.add(h);
  }
  if (beacon) {
    const fire = createFire({ size: 1.3, intensity: 180, distance: 70 });
    fire.position.set(top * 0.3, py + 0.2, -top * 0.3);
    group.add(fire);
  }
  group.userData.top = py;
  return group;
}

// The same sloping body, built face by face so that an arched tunnel can run through it along Z.
function bodyWithPassage(pb, { top, bot, height, color, tile, passage }) {
  const halfWidth = (y) => (bot + (top - bot) * (y / height)) / 2;   // the body narrows toward the top
  const flat = (points, uvs) => {                                     // a strip of triangles from corner lists
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(points.flat()), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs.flat()), 2));
    return g;
  };
  const quad = (a, b, c, d, ua, ub, uc, ud) => flat([a, b, c, a, c, d], [ua, ub, uc, ua, uc, ud]);

  // the two plain faces (±X)
  for (const s of [1, -1]) {
    const b = (s * bot) / 2, t = (s * top) / 2;
    pb.add(quad([b, 0, b], [b, 0, -b], [t, height, -t], [t, height, t],
      [0, 0], [bot / tile, 0], [(bot + top) / 2 / tile, height / tile], [(bot - top) / 2 / tile, height / tile]), { color });
  }

  // outline of the doorway: up the left jamb, over the arch, down the right jamb (x, height above the floor)
  const r = (passage.width ?? 2.4) / 2, ph = passage.height ?? 2.7, sill = -0.7;
  const outline = [[-r, sill], [-r, ph - r]];
  for (let i = 1; i < 8; i++) { const a = Math.PI - (i * Math.PI) / 8; outline.push([Math.cos(a) * r, ph - r + Math.sin(a) * r]); }
  outline.push([r, ph - r], [r, sill]);

  // the two faces the wall-walk passes through (±Z), each with the doorway cut out
  const ends = [[1, passage.to], [-1, passage.from]].map(([dir, floor]) => [dir, Math.max(floor, 0.9 - sill)]);
  for (const [dir, floor] of ends) {
    const shape = new THREE.Shape([[-bot / 2, 0], [bot / 2, 0], [top / 2, height], [-top / 2, height]].map(([x, y]) => new THREE.Vector2(x, y)));
    shape.holes.push(new THREE.Path(outline.map(([x, y]) => new THREE.Vector2(x, floor + y))));
    const g = new THREE.ShapeGeometry(shape);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      uv.setXY(i, x / tile, y / tile);
      p.setXYZ(i, x * dir, y, dir * halfWidth(y));
    }
    g.deleteAttribute('normal');
    pb.add(g, { color });
  }

  // the tunnel: the doorway's outline stretched from one face to the other, in shadow
  const shade = new THREE.Color(color).multiplyScalar(0.42);
  const [[, toY], [, fromY]] = ends;
  const at = (k, front) => { const [x, y] = outline[k], h = (front ? toY : fromY) + y; return [x, h, (front ? 1 : -1) * halfWidth(h)]; };
  let run = 0;
  for (let k = 0; k < outline.length - 1; k++) {
    const len = Math.hypot(outline[k + 1][0] - outline[k][0], outline[k + 1][1] - outline[k][1]);
    const u0 = -bot / 2 / tile, u1 = bot / 2 / tile, v0 = run / tile, v1 = (run + len) / tile;
    pb.add(quad(at(k, false), at(k, true), at(k + 1, true), at(k + 1, false), [u0, v0], [u1, v0], [u1, v1], [u0, v1]), { color: shade });
    run += len;
  }
}
