// TangMarket — one of Chang'an's two walled markets: a square enclosure with two gates per side,
// streets laid out like the character 井, rows of shops with coloured awnings, the market
// office in the middle, and (optionally) a camel caravan arriving.
//   createTangMarket({ rect: { x, z, w, d }, caravan: { from: [x, z], to: [x, z], count: 12 } })
// userData.lights = lantern positions; userData.smoke = good places for cooking smoke.
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { makeRng } from '../core/rng.js';
import { CityHallBatch } from './CityHalls.js';
import { houseGeometry, instanced } from './TangWards.js';

const AWNINGS = [0xb8372a, 0x2f5d7a, 0xd09a3a, 0x4f7a55, 0x8a3f6a, 0xd9cdb0, 0xc5622d];

function camelGeometry() {
  const pb = new PartBuilder(), fur = 0xc49a62, dark = 0x9a744a;
  pb.sphere(0.5, { pos: [0, 0.95, 0], scale: [1.15, 0.62, 0.55], color: fur }, 7, 5);
  pb.sphere(0.2, { pos: [-0.2, 1.3, 0], scale: [1, 1.1, 0.8], color: dark }, 6, 4);
  pb.sphere(0.2, { pos: [0.24, 1.3, 0], scale: [1, 1.1, 0.8], color: dark }, 6, 4);
  pb.box(0.5, 0.3, 0.62, { pos: [0.02, 1.22, 0], color: 0x9c3a2c });                      // saddle cloth + packs
  pb.box(0.34, 0.3, 0.2, { pos: [0.02, 1.0, 0.36], color: 0xd9c9a0 });
  pb.box(0.34, 0.3, 0.2, { pos: [0.02, 1.0, -0.36], color: 0x6f5a3c });
  pb.cyl(0.08, 0.11, 0.72, 5, { pos: [0.66, 1.26, 0], rot: [0, 0, -0.62], color: fur });   // neck
  pb.sphere(0.13, { pos: [0.93, 1.56, 0], scale: [1.5, 0.85, 0.8], color: fur }, 6, 4);     // head
  for (const [lx, lz] of [[0.36, 0.16], [0.36, -0.16], [-0.38, 0.16], [-0.38, -0.16]]) pb.cyl(0.05, 0.045, 0.78, 4, { pos: [lx, 0.39, lz], color: dark });
  return pb.geometry();
}

export function createTangMarket({
  rect, seed = 21, wallColor = 0xd3bd94, caravan = null, name = 'TangMarket',
} = {}) {
  const { x, z, w, d } = rect;
  const group = new THREE.Group();
  group.name = name;
  const rng = makeRng(seed);
  const batch = new CityHallBatch({ name: 'MarketHalls' });
  const shops = [], awnings = [], lights = [], smoke = [];
  const gx = w / 6, gz = d / 6, lane = 1.7;

  // wall with two gates on every side, lined up with the 井 streets
  const gaps = [];
  for (const s of [-1, 1]) {
    gaps.push({ side: 'N', at: s * gx, width: 2.2 }, { side: 'S', at: s * gx, width: 2.2 }, { side: 'E', at: s * gz, width: 2.2 }, { side: 'W', at: s * gz, width: 2.2 });
    for (const t of [-1, 1]) {
      batch.hall({ x: x + s * gx, z: z + t * d / 2, w: 3, d: 1.3, h: 1.5, base: 0, eave: 0.5, roofH: 0.8, timber: 0x9a3323, plaster: 0x9a3323 });
      batch.hall({ x: x + t * w / 2, z: z + s * gz, w: 3, d: 1.3, h: 1.5, base: 0, eave: 0.5, roofH: 0.8, rot: Math.PI / 2, timber: 0x9a3323, plaster: 0x9a3323 });
    }
  }
  batch.enclosure({ x, z, w, d, h: 1.1, t: 0.45, color: wallColor, gaps });

  // nine blocks; the middle one holds the market office and an open square
  const tintOf = () => new THREE.Color().setHSL(rng.range(0.06, 0.11), rng.range(0.1, 0.35), rng.range(0.62, 0.8)).multiplyScalar(1.28);
  for (let bx = -1; bx <= 1; bx++) for (let bz = -1; bz <= 1; bz++) {
    const cx = x + bx * 2 * gx, cz = z + bz * 2 * gz;
    const bw = 2 * gx - lane - (bx ? 0.5 : 0), bd = 2 * gz - lane - (bz ? 0.5 : 0);
    const ox = cx - (bx ? bx * 0.25 : 0), oz = cz - (bz ? bz * 0.25 : 0);
    if (!bx && !bz) {
      batch.hall({ x: ox, z: oz - bd * 0.2, w: bw * 0.62, d: 2.6, h: 1.6, base: 0.4, eave: 0.9, roofH: 1.3, detail: true, lit: true });   // market office 市署
      batch.hall({ x: ox + bw * 0.3, z: oz + bd * 0.24, w: 1.8, d: 1.8, h: 1.9, base: 0.3, eave: 0.6, roofH: 1, tiers: 2 });               // drum tower
      lights.push([ox - 1.5, 1.4, oz - bd * 0.2 + 1.8], [ox + 1.5, 1.4, oz - bd * 0.2 + 1.8]);
      for (let i = 0; i < 9; i++) awnings.push({ x: ox - bw * 0.36 + (i % 5) * 1.25, z: oz + bd * 0.12 + Math.floor(i / 5) * 1.5, y: 0.62, sx: 0.9, sy: 1, sz: 0.9, rot: rng.range(-0.2, 0.2), color: rng.pick(AWNINGS) });
      smoke.push([ox - bw * 0.2, 0.8, oz + bd * 0.2]);
      continue;
    }
    // shop rows round the edge of the block, shop fronts opening on the streets
    const rows = [[0, -1], [0, 1], [-1, 0], [1, 0]];
    for (const [sx, sz] of rows) {
      const along = sx ? bd : bw, n = Math.max(2, Math.floor(along / 2.2));
      const step = along / n;
      for (let i = 0; i < n; i++) {
        const u = -along / 2 + step * (i + 0.5);
        if (Math.abs(u) > along / 2 - 0.9 && sx) continue;       // corners belong to the E–W rows
        const px = ox + (sx ? sx * (bw / 2 - 0.62) : u), pz = oz + (sz ? sz * (bd / 2 - 0.62) : u);
        shops.push({ x: px, z: pz, rot: sx ? Math.PI / 2 : 0, sx: step - 0.12, sy: rng.range(0.85, 1.15), sz: 1.15, color: tintOf() });
        if (rng() < 0.75) {
          awnings.push({ x: px + sx * 0.62, z: pz + sz * 0.62, y: 0.5, rot: Math.atan2(sx, sz), sx: step * 0.8, sy: 1, sz: 1, color: rng.pick(AWNINGS) });
        }
        if (rng() < 0.16) lights.push([px + sx * 1.0, 0.75, pz + sz * 1.0]);
      }
    }
    // storehouses and a tree or two inside the block
    if (bw > 5 && bd > 5) {
      shops.push({ x: ox, z: oz, sx: Math.min(4, bw - 4.2), sy: 1.25, sz: Math.min(2.4, bd - 4), color: tintOf() });
      if (rng() < 0.6) smoke.push([ox + 1, 1, oz]);
    }
  }

  // awning: a little slanted cloth roof on two poles
  const apb = new PartBuilder();
  apb.box(1, 0.04, 0.7, { pos: [0, 0.12, 0.3], rot: [0.32, 0, 0], color: 0xffffff });
  for (const s of [-1, 1]) apb.box(0.04, 0.5, 0.04, { pos: [s * 0.45, -0.22, 0.58], color: 0x6a4a30 });

  group.add(batch.build());
  group.add(instanced(houseGeometry(), shops, 'MarketShops'));
  const aw = instanced(apb.geometry(), awnings, 'MarketAwnings');
  aw.material.side = THREE.DoubleSide;
  group.add(aw);

  if (caravan) { // camels filing along the street toward a market gate: caravan = { from: [x, z], to: [x, z], count }
    const camels = [];
    const [fx, fz] = caravan.from, [tx, tz] = caravan.to, n = caravan.count ?? 12;
    const rot = Math.atan2(-(tz - fz), tx - fx);
    for (let i = 0; i < n; i++) {
      const k = (i + rng.range(-0.15, 0.15)) / (n - 1);
      camels.push({
        x: fx + (tx - fx) * k + rng.range(-0.12, 0.12), z: fz + (tz - fz) * k + rng.range(-0.12, 0.12),
        rot: rot + rng.range(-0.08, 0.08), sx: 0.95, sy: 0.95, sz: 0.95, color: new THREE.Color().setScalar(rng.range(0.9, 1.15)),
      });
    }
    group.add(instanced(camelGeometry(), camels, 'Caravan'));
    group.userData.caravan = new THREE.Vector3((fx + tx) / 2, 1.5, (fz + tz) / 2);
  }
  group.userData.lights = lights;
  group.userData.smoke = smoke;
  return group;
}
