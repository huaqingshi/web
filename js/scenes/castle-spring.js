// THE CASTLE IN SPRING — Himeji around 1610, a bright April morning. A white five-tiered keep
// stands on stacked stone terraces above a moat, cherry trees in full bloom, the castle town at
// its feet. The deliberate opposite of the shrine path: open, sunlit, built for display and war.
//
// info = page text · atmosphere = mood · camera = start view · steps = build list (one per component)
import * as THREE from 'three';
import { fbm2, ridged2, smoothstep, lerp } from '../core/rng.js';
import { createParticles } from '../core/atmosphere.js';
import { createTerrain } from '../components/Terrain.js';
import { createForest } from '../components/Trees.js';
import { createWater } from '../components/Water.js';
import { createDistantMountains } from '../components/DistantMountains.js';
import { createBanner } from '../components/Banner.js';
import { createStoneBase, createStoneStairs } from '../components/CastleStoneBase.js';
import { createCastleKeep } from '../components/CastleKeep.js';
import { createCastleWalls } from '../components/CastleWalls.js';
import { createCastleGate } from '../components/CastleGate.js';
import { createCastleBridge } from '../components/CastleBridge.js';
import { createCastleTown } from '../components/CastleTown.js';
import { createHerons, createRipples } from '../components/CastleWildlife.js';
import { createClouds } from '../components/CastleClouds.js';

// --- the plan of the castle (move these to rearrange it) -------------------------------------
const GROUND = 2;                                   // level of the town and the outer bailey
const MOAT = { z0: 58, z1: 82, bed: -3.4 };         // the moat runs east–west; water level is 0
const GATE_X = 16;                                  // the main gate and bridge
const T1 = { x: -4, z: 6, w: 104, d: 76, top: 8 };  // second bailey (lower terrace)
const T2 = { x: -8, z: -6, w: 62, d: 50, top: 15 }; // main bailey (upper terrace)
const KEEP = { x: -8, z: -10, w: 27, d: 23, top: 23.5 };  // stone base of the great keep
const SMALL = [                                     // small keeps joined to the great one
  { x: -29.5, z: -4, w: 12, d: 11, top: 21 },
  { x: 13, z: -22, w: 12, d: 11, top: 21 },
  { x: -29.5, z: -23.5, w: 11, d: 10, top: 20.5 },
];
const STAIRS = [                                    // flights of steps between the levels
  { x: GATE_X, z: 53.5, width: 8, from: GROUND, to: T1.top, run: 9.5 },
  { x: 9, z: 28.5, width: 7, from: T1.top, to: T2.top, run: 9.5 },
];
const HOME = [56, 15, 126];

function heightAt(x, z) {
  let h = GROUND + (fbm2(x * 0.03, z * 0.03, { seed: 4 }) - 0.5) * 0.8;
  h = lerp(h, MOAT.bed, smoothstep(MOAT.z0 - 4, MOAT.z0, z) * smoothstep(MOAT.z1 + 4, MOAT.z1, z));
  const rise = smoothstep(-48, -150, z) + smoothstep(-70, -170, x) * 0.8 + smoothstep(84, 190, x) * smoothstep(40, -70, z) * 0.6;
  return h + rise * (12 + ridged2(x * 0.012, z * 0.012, { seed: 9 }) * 32);
}
const inRect = (r, x, z, pad = 0) => Math.abs(x - r.x) < r.w / 2 + pad && Math.abs(z - r.z) < r.d / 2 + pad;
const standAt = (x, z) => (inRect(T2, x, z) ? T2.top : inRect(T1, x, z) ? T1.top : heightAt(x, z)); // where a tree would stand
function clearOfCastle(x, z) {
  for (const r of [T1, T2]) if (inRect(r, x, z, 4.5) && !inRect(r, x, z, -3)) return false;   // terrace walls and their slopes
  if (inRect(KEEP, x, z, 6.5)) return false;
  for (const s of SMALL) if (inRect(s, x, z, 5)) return false;
  for (const s of STAIRS) if (Math.abs(x - s.x) < s.width / 2 + 2.5 && z < s.z + 2 && z > s.z - s.run - 7) return false;
  if (z > MOAT.z0 - 6.5 && z < MOAT.z1 + 3) return false;                                       // moat and revetment
  if (Math.abs(x - GATE_X) < 6.5 && z > T1.z + T1.d / 2) return false;                          // the approach road
  if (x > -4 && x < 16 && z > 2 && z < 19) return false;                                         // the court below the great keep
  if (z > MOAT.z1 && x > GATE_X - 9 && x < GATE_X + 31) return false;                            // open bank beside the bridge
  return Math.hypot(x - HOME[0], z - HOME[2]) > 14;
}

const info = {
  title: 'The Castle in Spring',
  cn: '姫路城',
  era: 'Early Edo period · c. 1610',
  place: 'Himeji, Harima province',
  summary: 'An April morning at Himeji, a year or so after its great keep was finished. White plaster, grey tile and cut stone rise in tiers above the moat, and the cherry trees are in bloom. Castles like this were built in a single generation around 1600, as a century of civil war ended — part fortress, part proclamation that a new order had arrived.',
  hotspots: [
    {
      title: 'A keep for the end of the wars', cn: '天守', position: [KEEP.x, 50.5, KEEP.z],
      view: { position: [46, 31, 72], target: [KEEP.x, 31, KEEP.z] },
      text: 'The towering keep (tenshu) is a late invention. For most of the Warring States period (1467–c. 1600) lords fought from hilltop stockades; multi-storey keeps on stone bases appeared only from the 1570s, with Oda Nobunaga’s Azuchi. Firearms, in use in Japan from the 1540s, made thick plastered walls and wide moats worthwhile — and a keep visible for miles told everyone who now ruled the province. Himeji’s is nicknamed the White Heron.',
    },
    {
      title: 'Stone base and killing ground', cn: '石垣・狭間', position: [KEEP.x + 13.5, 20, KEEP.z + 11.5],
      view: { position: [11, 17.4, 16.5], target: [KEEP.x + 4, 24.5, KEEP.z] },
      text: 'The base is dry-stone: fitted without mortar, steep at the foot and curving to vertical at the top — the “fan slope” — so that it sheds earthquakes and attackers alike. The parapet walls are pierced with loopholes (sama), round and triangular for guns and tall rectangles for bows. An enemy who crossed the moat still had to climb through a maze of gates and turning passages, under fire the whole way. In the event Himeji was never attacked.',
    },
    {
      title: 'Ikeda Terumasa rebuilds, 1601–1609', cn: '池田輝政', position: [SMALL[1].x, 37.5, SMALL[1].z],
      view: { position: [50, 28, 6], target: [4, 28, -18] },
      text: 'After his victory at Sekigahara in 1600, Tokugawa Ieyasu gave Harima province to his son-in-law Ikeda Terumasa, with the task of watching the western lords whose loyalty he doubted. Between 1601 and 1609 Terumasa replaced Toyotomi Hideyoshi’s smaller castle with the one seen here: a great keep linked to three small ones, built with the labour of the province. Like other castles of these years it was a Tokugawa strongpoint as much as a family seat.',
    },
    {
      title: 'The castle town', cn: '城下町', position: [GATE_X + 22, 9, 106],
      view: { position: [GATE_X + 54, 33, 164], target: [GATE_X - 6, 11, 80] },
      text: 'Below the walls lies the castle town (jōkamachi). From the late sixteenth century warriors were taken off the land and required to live here on stipends, near their lord; merchants and artisans were settled in their own quarters to supply them. With farmers disarmed and samurai urbanised, a fighting class slowly turned into a salaried administration. Many of Japan’s cities today, including Tokyo, Osaka and Nagoya, grew from castle towns.',
    },
    {
      title: 'One domain, one castle', cn: '一国一城令', position: [GATE_X, 13.5, 57],
      view: { position: [GATE_X + 12, 7, 101], target: [GATE_X - 2, 9.5, 56] },
      text: 'In 1615, having destroyed the Toyotomi at Osaka, the Tokugawa ordered each lord to keep a single castle and pull down the rest; the same year’s laws for warrior houses forbade new building and required permission even for repairs. Hundreds of fortifications vanished. More were demolished after the Meiji government abolished the domains in the 1870s, and others burned in the air raids of 1945. Only twelve keeps built before the 1860s still stand; Himeji’s is the largest.',
    },
  ],
};

export default {
  id: 'castle-spring',
  info,

  atmosphere: {
    exposure: 1.0,
    fog: { color: 0xc6d9ea, density: 0.0021 },
    sky: { top: 0x2a6fd6, horizon: 0xc2dcf3, bottom: 0x9fb4c4, sunColor: 0xfff3d6, sunGlow: 0.8, curve: 0.44 },
    hemi: { sky: 0xcfe0ff, ground: 0xa6a294, intensity: 1.15 },  // neutral bounce, so the white eaves stay white
    sun: { color: 0xfff0d8, intensity: 3.1, position: [80, 95, 110], shadowSize: 150, shadowMap: 2048 }, // high spring sun from the south-east
    grade: { color: '#ffd7e2', opacity: 0.07 },
    bloom: { strength: 0.45, threshold: 0.86, knee: 0.12, radius: 1.1, saturation: 1.1 }, // only the sunlit plaster and the water glint
  },

  camera: {
    position: HOME, target: [-6, 20, -6], fov: 40, near: 0.5, far: 1100,
    minDistance: 12, maxDistance: 260, maxPolar: Math.PI / 2 - 0.03, autoRotate: 0.08,
  },

  // first-person walk mode: where you start and what you face (see js/core/walk.js)
  walk: { start: [16, 6, 94], look: [-8, 26, -10] }, // in the castle town, before the bridge

  // what you hear (see js/core/audio.js): koto in the bright folk scale, answered by a bamboo flute; birdsong and the moat
  sound: {
    music: { root: 55, scale: 'yo', tempo: 60, pad: 'strings', lead: 'koto', answer: 'shakuhachi', density: 0.7 },
    ambience: { birds: 0.45, water: 0.1 },
    steps: 'stone',
  },

  steps: [
    {
      label: 'Laying out plain, moat and hills',
      run(ctx) {
        ctx.add(createTerrain({
          size: 520, segments: ctx.lowPower ? 84 : 118, heightFn: heightAt, seed: 6,
          palette: { sand: 0x9c9378, grass: 0x7fa052, forest: 0x4f7a46, rock: 0x7f7a6c, snow: 0xe8e8e2, path: 0xc9b891 },
          levels: { sand: 0.6, grass: 26, rock: 70, snow: 200 },
          pathFn: (x, z) => Math.max(
            smoothstep(5.5, 3.5, Math.abs(x - GATE_X)) * smoothstep(MOAT.z1 + 2, MOAT.z1 + 6, z),      // the road to the bridge
            smoothstep(3.5, 2, Math.abs(z - 120)) * smoothstep(84, 90, z) * 0.9,                           // the town's cross street
            smoothstep(5.5, 3.5, Math.abs(x - GATE_X)) * smoothstep(MOAT.z0 - 3, MOAT.z0 - 6, z) * smoothstep(40, 46, z), // inside the gate
          ),
        }));
        ctx.add(createDistantMountains({ radius: 300, spacing: 90, rings: 3, height: 70, base: -6, near: 0x7f9fb6, far: 0xb7cbdc, seed: 31 }));
        ctx.add(createClouds({ count: ctx.lowPower ? 7 : 12 }));
        ctx.add(createWater({
          size: 560, segments: ctx.lowPower ? 20 : 34, level: 0, waveHeight: 0.1, deep: 0x285a4c, shallow: 0x5e9a84, sky: 0xcfe2f2,
          sunDir: ctx.atmo.sunDir, sunColor: 0xfff3d6, opacity: 0.93, glint: 0.9,
        }));
      },
    },
    {
      label: 'Fitting the stone walls',
      run(ctx) {
        const place = (mesh, x, y, z) => { mesh.position.set(x, y, z); return ctx.add(mesh); };
        // moat revetment, then the two terraces, then the bases of the keeps
        place(createStoneBase({ width: 250, depth: 6, height: GROUND + 0.4 - MOAT.bed, batter: 1.7, rows: 6, capColor: 0xb7a98a }), 0, MOAT.bed, MOAT.z0 - 2);
        // a stone landing under the town end of the bridge, so the road meets the deck (and walkers can step on)
        place(createStoneBase({ width: 9, depth: 7.4, height: GROUND + 0.25 - MOAT.bed, batter: 1.3, rows: 5, capColor: 0xc2b28e }), GATE_X, MOAT.bed, MOAT.z1 + 5.4);
        place(createStoneBase({ width: T1.w, depth: T1.d, height: T1.top - 1, batter: 3.0, capColor: 0x8f9a62 }), T1.x, 1, T1.z);
        place(createStoneBase({ width: T2.w, depth: T2.d, height: T2.top - T1.top + 0.5, batter: 3.0, capColor: 0xa39b78 }), T2.x, T1.top - 0.5, T2.z);
        place(createStoneBase({ width: KEEP.w, depth: KEEP.d, height: KEEP.top - T2.top + 0.3, batter: 3.8, rows: 10, capColor: 0x9a927c }), KEEP.x, T2.top - 0.3, KEEP.z);
        for (const s of SMALL) place(createStoneBase({ width: s.w, depth: s.d, height: s.top - T2.top + 0.3, batter: 2.6, capColor: 0x9a927c }), s.x, T2.top - 0.3, s.z);
        for (const s of STAIRS) place(createStoneStairs({ width: s.width, rise: s.to - s.from, run: s.run }), s.x, s.from, s.z);
      },
    },
    {
      label: 'Raising the great keep',
      run(ctx) {
        const keep = createCastleKeep({ tiers: 5, width: KEEP.w - 3, depth: KEEP.d - 3 });
        keep.position.set(KEEP.x, KEEP.top, KEEP.z);
        ctx.add(keep);
        SMALL.forEach((s, i) => {
          const k = createCastleKeep({ tiers: 3, width: s.w - 1.6, depth: s.d - 1.6, storey: 3.6, eave: 1.4, roofHeight: 2.0, topScale: 0.6 });
          k.position.set(s.x, s.top, s.z);
          k.rotation.y = i ? Math.PI / 2 : 0;
          ctx.add(k);
        });
      },
    },
    {
      label: 'Walls, turrets and the gate',
      run(ctx) {
        const wallY = GROUND + 0.4, wz = MOAT.z0 - 1.6;
        const ring = (r, inset, gap) => { // a rectangle of wall round a terrace, open at `gap` on the south side
          const x0 = r.x - r.w / 2 + inset, x1 = r.x + r.w / 2 - inset, z0 = r.z - r.d / 2 + inset, z1 = r.z + r.d / 2 - inset;
          return [{ y: r.top, points: [[gap[1], z1], [x1, z1], [x1, z0], [x0, z0], [x0, z1], [gap[0], z1]] }];
        };
        ctx.add(createCastleWalls({
          runs: [
            { y: wallY, points: [[-124, wz], [GATE_X - 9, wz]] },
            { y: wallY, points: [[GATE_X + 9, wz], [124, wz]] },
            ...ring(T1, 0.9, [STAIRS[0].x - 5.4, STAIRS[0].x + 5.4]),
            ...ring(T2, 0.9, [STAIRS[1].x - 4.9, STAIRS[1].x + 4.9]),
          ],
        }));
        // corner turrets watch the approaches
        const turret = (x, z, y, yaw = 0) => {
          const t = createCastleKeep({ tiers: 2, width: 8, depth: 7, storey: 3.2, eave: 1.3, roofHeight: 1.8, topScale: 0.72, gables: false, finials: false });
          t.position.set(x, y, z); t.rotation.y = yaw;
          ctx.add(t);
        };
        const e1 = T1.x + T1.w / 2 - 4.6, w1 = T1.x - T1.w / 2 + 4.6, s1 = T1.z + T1.d / 2 - 4.2;
        turret(e1, s1, T1.top); turret(w1, s1, T1.top);
        if (!ctx.lowPower) turret(e1, T1.z - T1.d / 2 + 4.2, T1.top);
        turret(T2.x + T2.w / 2 - 4.6, T2.z + T2.d / 2 - 4.2, T2.top, Math.PI / 2);
        turret(T2.x - T2.w / 2 + 4.6, T2.z + T2.d / 2 - 4.2, T2.top, Math.PI / 2);

        const gate = createCastleGate({ width: 7, height: 5.4, depth: 5, pier: 5.5 });
        gate.position.set(GATE_X, wallY - 0.3, wz);
        ctx.add(gate);
        const bridge = createCastleBridge({ length: MOAT.z1 - MOAT.z0 + 5.5, width: 5.6, rise: 1.0, depth: wallY - MOAT.bed });
        bridge.position.set(GATE_X, wallY - 0.1, (MOAT.z0 + MOAT.z1) / 2 + 1.6);
        ctx.add(bridge);
      },
    },
    {
      label: 'Settling the castle town',
      run(ctx) {
        const blocks = [];
        for (const [x0, x1] of [[-140, -112], [-106, -78], [-72, -44], [-38, -10], [24, 52], [58, 86], [92, 120]]) {
          for (const [z0, z1] of [[92, 116], [124, 148]]) blocks.push({ x0, x1, z0, z1 });
        }
        ctx.add(createCastleTown({
          blocks, heightAt, max: ctx.lowPower ? 90 : 170,
          accept: (x, z) => Math.hypot(x - HOME[0], z - HOME[2]) > 9,
        }));
        // banners along the approach
        const colors = [['#f3efe4', '#1d1d1f'], ['#b3261e', '#f3efe4'], ['#22375e', '#f3efe4']];
        const spots = [[-4.6, 88], [4.6, 88], [-4.6, 100], [4.6, 100], [-4.6, 112], [4.6, 112]].slice(0, ctx.lowPower ? 2 : 6);
        spots.forEach(([dx, z], i) => {
          const [color, trim] = colors[i % colors.length];
          const b = createBanner({ color, trim, vertical: true, height: 6.4, width: 1.0, length: 4.2 });
          b.position.set(GATE_X + dx, heightAt(GATE_X + dx, z), z);
          b.rotation.y = Math.PI / 2 + (i % 2 ? 0.25 : -0.2);
          ctx.add(b);
        });
      },
    },
    {
      label: 'Cherry trees in full bloom',
      run(ctx) {
        const zones = [ // [share, x0, x1, z0, z1]
          [0.34, T1.x - T1.w / 2, T1.x + T1.w / 2, T1.z - T1.d / 2, T1.z + T1.d / 2],
          [0.1, T2.x - T2.w / 2, T2.x + T2.w / 2, T2.z - T2.d / 2, T2.z + T2.d / 2],
          [0.16, -118, 118, T1.z + T1.d / 2 + 4, MOAT.z0 - 7],
          [0.26, -125, 125, MOAT.z1 + 3, MOAT.z1 + 9],
          [0.14, -150, 150, -60, 60],
        ];
        ctx.add(createForest({
          kind: 'sakura', count: ctx.lowPower ? 110 : 210, heightAt: standAt, seed: 14, scale: [1.5, 2.5],
          colors: [0xf6bfd0, 0xfad3de, 0xf2a9c1, 0xfde6ec, 0xf7c4d4],
          place: (rng) => {
            let u = rng(), zone = zones[0];
            for (const zn of zones) { if (u < zn[0]) { zone = zn; break; } u -= zn[0]; }
            return [rng.range(zone[1], zone[2]), rng.range(zone[3], zone[4])];
          },
          accept: (x, y, z) => clearOfCastle(x, z) && y < 16,
        }));
        ctx.add(createForest({
          kind: 'pine', count: ctx.lowPower ? 150 : 300, area: 500, center: [0, -40], heightAt, seed: 23, scale: [1.8, 3.4],
          colors: [0x3f6a48, 0x4a7850, 0x356040, 0x55824f],
          accept: (x, y, z) => y > 4.5 && !inRect(T1, x, z, 8),
        }));
        ctx.add(createForest({
          kind: 'pine', count: 14, heightAt: standAt, seed: 37, scale: [1.4, 2.2], colors: [0x2f5a3c, 0x3b6a44],
          place: (rng) => [rng.range(T2.x - T2.w / 2, T2.x + T2.w / 2), rng.range(T2.z - T2.d / 2, T2.z + T2.d / 2)],
          accept: (x, y, z) => clearOfCastle(x, z) && (x < -20 || z < -18),                     // old pines behind the keeps
        }));
      },
    },
    {
      label: 'Herons, carp and falling petals',
      run(ctx) {
        const bank = MOAT.z1 + 2.1; // the shallows under the south bank
        const standing = [[-22, bank, 0.4], [-19.5, bank + 0.3, 2.6], [34, bank, -0.6], [58, bank + 0.2, 1.8], [-64, bank, 0.9]]
          .map(([x, z, yaw]) => [x, Math.max(heightAt(x, z), -0.5), z, yaw, 1.15]);
        ctx.add(createHerons({ standing, flying: ctx.lowPower ? 1 : 3, center: [6, 34, 44], radius: 58, height: 10 }));
        const spots = [];
        for (let i = 0; i < (ctx.lowPower ? 7 : 14); i++) spots.push([-70 + ((i * 37) % 150), MOAT.z0 + 5 + ((i * 11) % 15)]);
        ctx.add(createRipples({ spots, y: 0.14, size: 5.5 }));
        ctx.add(createParticles({ count: ctx.lowPower ? 140 : 300, box: [190, 44, 150], center: [0, 22, 40], color: 0xffd3e0, size: 0.42, opacity: 0.95, velocity: [1.1, -1.0, 0.5], sway: 1.6, seed: 8 }));
      },
    },
  ],
};
