// RiceVillage — a cluster of farmhouses on a level shelf above the paddies, with cooking smoke at dawn.
//
//   createRiceVillage({ x, z, y, r: 12, facing: angleTowardTheValley, houses: 7, smoke: 3 })
//
// Thatched and tiled hip roofs, earth walls, lamplit windows, a raised granary, firewood and a drying rack.
// Everything solid is ONE merged mesh, the lit windows a second; each smoke plume is one small particle cloud.
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial, glowMaterial } from '../core/materials.js';
import { createPlume } from '../core/atmosphere.js';
import { makeRng } from '../core/rng.js';

const WALLS = [0xcbb994, 0xb9a27c, 0xd8cdb4, 0x9c7f5c], THATCH = [0xa89260, 0x97814f, 0xb39c68], TILE = [0x4c545c, 0x565a5e];

// A hip roof: a box whose top is pinched into a ridge.
function hipRoof(w, h, d, ridge) {
  const g = new THREE.BoxGeometry(w, h, d, 1, 1, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, Math.sign(p.getX(i)) * ridge / 2); p.setZ(i, p.getZ(i) * 0.03); }
  g.computeVertexNormals();
  return g;
}

export function createRiceVillage({ x = 0, z = 0, y = 0, r = 12, facing = 0, houses = 7, smoke = 3, seed = 12, lit = 0xffb866 } = {}) {
  const group = new THREE.Group();
  group.name = 'RiceVillage';
  group.position.set(x, y, z);
  group.rotation.y = facing;               // local +z looks out over the valley
  const rng = makeRng(seed), pb = new PartBuilder(), win = new PartBuilder();
  const chimneys = [];

  // trodden earth yard
  pb.cyl(r * 0.98, r * 1.05, 0.5, 18, { pos: [0, -0.24, 0], color: 0x8f7c5e });

  const house = (hx, hz, yaw, w, d, tiled) => {
    const wallH = 2.3 + rng() * 0.4, roofH = tiled ? 1.5 : 2.1, wall = rng.pick(WALLS), roof = rng.pick(tiled ? TILE : THATCH);
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const at = (lx, ly, lz) => [hx + lx * c + lz * s, ly, hz - lx * s + lz * c];
    pb.box(w + 0.5, 0.4, d + 0.5, { pos: at(0, 0.2, 0), rot: [0, yaw, 0], color: 0x77705f });                 // stone footing
    pb.box(w, wallH, d, { pos: at(0, 0.4 + wallH / 2, 0), rot: [0, yaw, 0], color: wall });
    pb.box(w + 0.06, 0.16, d + 0.06, { pos: at(0, 0.4 + wallH * 0.52, 0), rot: [0, yaw, 0], color: 0x5a4532 });   // timber band
    pb.add(hipRoof(w + 1.5, roofH, d + 1.5, w * (tiled ? 0.62 : 0.5)), { pos: at(0, 0.4 + wallH + roofH / 2 - 0.05, 0), rot: [0, yaw, 0], color: roof });
    pb.box(w * (tiled ? 0.66 : 0.54), 0.16, 0.3, { pos: at(0, 0.4 + wallH + roofH, 0), rot: [0, yaw, 0], color: tiled ? 0x3b4046 : 0x7d6a40 });   // ridge
    pb.box(0.95, 1.75, 0.1, { pos: at(w * 0.18, 0.4 + 0.875, d / 2 + 0.03), rot: [0, yaw, 0], color: 0x3a2a1e });                               // door
    // paper windows glowing with lamplight; a doorway spilling light
    win.box(0.9, 0.7, 0.06, { pos: at(-w * 0.24, 0.4 + wallH * 0.56, d / 2 + 0.04), rot: [0, yaw, 0], color: 0xffffff });
    if (rng() > 0.4) win.box(0.06, 0.6, 0.8, { pos: at(w / 2 + 0.04, 0.4 + wallH * 0.56, 0), rot: [0, yaw, 0], color: 0xdddddd });
    if (rng() > 0.5) win.box(0.5, 1.5, 0.05, { pos: at(w * 0.18 + 0.2, 0.4 + 0.8, d / 2 + 0.09), rot: [0, yaw, 0], color: 0xbbbbbb });
    chimneys.push(new THREE.Vector3(...at(w * 0.2, 0.4 + wallH + roofH * 0.8, -d * 0.1)));
  };

  // two loose rows of houses facing the valley
  let made = 0;
  for (let row = 0; row < 2 && made < houses; row++) {
    const perRow = Math.ceil(houses / 2) + (row ? -1 : 0), span = r * (row ? 1.15 : 1.5);
    for (let i = 0; i < perRow && made < houses; i++, made++) {
      const u = perRow > 1 ? i / (perRow - 1) - 0.5 : 0;
      const hx = u * span + (rng() - 0.5) * 1.2, hz = (row ? -r * 0.42 : r * 0.28) + (rng() - 0.5) * 1.6 - Math.abs(u) * r * 0.25;
      house(hx, hz, (rng() - 0.5) * 0.5 - u * 0.5, 4.6 + rng() * 2.2, 3.4 + rng() * 0.9, rng() > 0.62);
    }
  }

  // granary on stilts
  const gx = -r * 0.62, gz = r * 0.5;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pb.cyl(0.09, 0.11, 1.1, 5, { pos: [gx + sx * 0.8, 0.55, gz + sz * 0.8], color: 0x5a4532 });
  pb.box(2.1, 1.5, 2.1, { pos: [gx, 1.85, gz], color: 0x8a6c48 });
  pb.add(hipRoof(3.1, 1.5, 3.1, 0.2), { pos: [gx, 3.3, gz], color: THATCH[1] });
  // firewood stacks
  for (let i = 0; i < 3; i++) pb.box(1.6, 0.9, 0.5, { pos: [r * 0.55 + (rng() - 0.5) * 2, 0.45, r * 0.5 - i * 1.4], rot: [0, 0.3 + rng() * 0.3, 0], color: 0x6f573c });
  // drying rack with bundles of last year's straw
  const rx = r * 0.1, rz = r * 0.72;
  for (const sx of [-1.6, 0, 1.6]) pb.cyl(0.05, 0.05, 1.7, 5, { pos: [rx + sx, 0.85, rz], color: 0x6b5a3a });
  pb.box(3.4, 0.06, 0.06, { pos: [rx, 1.6, rz], color: 0x6b5a3a });
  for (let i = 0; i < 8; i++) pb.cone(0.2, 0.7, 5, { pos: [rx - 1.4 + i * 0.4, 1.25, rz], color: i % 2 ? 0xc9ae62 : 0xb89c56 });
  // low stone wall on the valley edge
  for (let i = 0; i < 12; i++) {
    const a = (i / 11 - 0.5) * 1.9;
    pb.box(1.9, 0.5 + rng() * 0.15, 0.45, { pos: [Math.sin(a) * r * 0.96, 0.22, Math.cos(a) * r * 0.96], rot: [0, a, 0], color: rng() > 0.5 ? 0x7c766a : 0x6d685f });
  }

  const solid = pb.build(paintMaterial({ roughness: 0.95, flatShading: true }));
  group.add(solid);
  const windows = win.build(glowMaterial(lit, 1.5, { vertexColors: true }), { shadows: false });
  windows.name = 'VillageWindows';
  group.add(windows);

  for (let i = 0; i < Math.min(smoke, chimneys.length); i++) {
    const p = chimneys[Math.floor((i * chimneys.length) / smoke)];
    const plume = createPlume({ count: 34, color: 0xe9dcd6, size: 7, opacity: 0.3, rise: 15, spread: 2.2, rate: 0.055, wind: [5, 0, 1.5], seed: 30 + i });
    plume.position.copy(p);
    group.add(plume);
  }
  group.userData.chimneys = chimneys;
  return group;
}
