// YUANMINGYUAN IN RUINS — the European-style palaces (Xiyang Lou) of the Old Summer Palace as they
// stand today, on a late autumn afternoon: broken marble among tall grass, a lotus pond, willows.
//
// info = page text · atmosphere = mood · camera = start view · steps = build list (one per component)
import * as THREE from 'three';
import { createMist, createParticles } from '../core/atmosphere.js';
import { fbm2, smoothstep, lerp } from '../core/rng.js';
import { createTerrain, distanceToPath } from '../components/Terrain.js';
import { createWater } from '../components/Water.js';
import { createForest } from '../components/Trees.js';
import { createDistantMountains } from '../components/DistantMountains.js';
import { createHarborGulls } from '../components/HarborGulls.js';
import { createRuinColonnade } from '../components/RuinColonnade.js';
import { createRuinArch, createStoneScreens } from '../components/RuinArch.js';
import { createShellBasin, createZodiacFountain } from '../components/FountainBasin.js';
import { createRuinBlocks, createRuinGrass } from '../components/RuinField.js';
import { createWillows } from '../components/Willow.js';
import { createLotusBed } from '../components/LotusPond.js';

// --- Layout (x = east, z = south; 1 unit ≈ 1 m) -------------------------------------------------
const HALL = { x: 0, z: -31 };       // Yuanying Guan: the terrace with the tall columns
const ARCH = { x: 0, z: -7 };        // Dashuifa: the Great Fountain's arched screen
const BASIN = { x: 0, z: 7 };        // its scalloped pool
const SCREENS = { x: 0, z: 41 };     // Guanshuifa: the carved screens behind the emperor's seat
const ZODIAC = { x: -64, z: -8 };    // Haiyan Tang: the water-clock fountain
const POND = { x: 68, z: 20, rx: 38, rz: 30, level: -0.7 };

const PATHS = [
  [[0, 36], [0, 15]], [[-9, 6], [-12, -14], [-7, -20]], [[9, 6], [12, -14], [7, -20]],
  [[-9, 10], [-34, 2], [-52, -2]], [[9, 12], [30, 16]],
];
const pathAt = (x, z) => Math.max(...PATHS.map((p) => 1 - smoothstep(1.3, 2.6, distanceToPath(x, z, p))));
const pondAt = (x, z) => Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz) + (fbm2(x * 0.05, z * 0.05, { octaves: 2, seed: 9 }) - 0.5) * 0.35;
const FLATS = [[HALL.x, HALL.z, 27], [ARCH.x, 0, 17], [SCREENS.x, SCREENS.z, 12], [ZODIAC.x, ZODIAC.z + 4, 15]];
function heightAt(x, z) {
  let y = (fbm2(x * 0.021, z * 0.021, { octaves: 4, seed: 3 }) - 0.5) * 4.4 + 1.3;
  y += smoothstep(-62, -120, z) * (3 + fbm2(x * 0.02, z * 0.02, { octaves: 3, seed: 5 }) * 9);   // wooded mounds to the north
  let flat = 0;
  for (const [fx, fz, r] of FLATS) flat = Math.max(flat, smoothstep(r + 13, r, Math.hypot(x - fx, z - fz)));
  y = lerp(y, 0.05, flat);
  return y - smoothstep(1.18, 0.72, pondAt(x, z)) * (y + 3.1);
}
const onStone = (x, z) => (Math.abs(x - HALL.x) < 24 && Math.abs(z - HALL.z) < 16) || (Math.abs(x - ARCH.x) < 10.5 && Math.abs(z - ARCH.z) < 3.4)
  || Math.hypot(x - BASIN.x, z - BASIN.z) < 8.2 || (Math.abs(x - SCREENS.x) < 12 && Math.abs(z - SCREENS.z) < 4.5)
  || (Math.abs(x - ZODIAC.x) < 12 && Math.abs(z - ZODIAC.z - 3) < 8.5);

const info = {
  title: 'Yuanmingyuan in Ruins',
  cn: '圓明園遺址',
  era: 'After 1860 · late Qing to today',
  place: 'Haidian, north-west Beijing',
  summary: 'An autumn afternoon among the marble ruins of the Yuanmingyuan, the garden-palace of the Qing emperors. In October 1860, at the end of the Second Opium War, British and French troops looted it and British troops burned it. What you see is a corner of the garden’s European-style palaces — almost the only part built of stone — left as it fell.',
  hotspots: [
    {
      title: 'A garden to rule from', cn: '圓明園', position: [POND.x - 12, 3, POND.z - 2],
      view: { position: [24, 6.5, 38], target: [POND.x - 6, 0.5, POND.z] },
      text: 'The Yuanmingyuan, the “Garden of Perfect Brightness”, began in 1707 as the Kangxi emperor’s gift to the son who became the Yongzheng emperor. Under Yongzheng and Qianlong it grew into three linked gardens covering about 350 hectares: lakes, man-made hills and hundreds of halls and pavilions, nearly all of timber. From the 1720s until 1860 five Qing emperors spent much of each year here and governed the empire from it. The Forbidden City was for ceremony; this was where they lived.',
    },
    {
      title: 'The Western Mansions', cn: '西洋樓 · 遠瀛觀', position: [HALL.x, 13.5, HALL.z + 5],
      view: { position: [27, 6.5, -4], target: [HALL.x - 2, 7.5, HALL.z + 2] },
      text: 'These columns belong to the Xiyang Lou, a group of European-style palaces, fountains and a maze built for the Qianlong emperor from 1747. The Italian Jesuit painter Giuseppe Castiglione designed the buildings and the French Jesuit Michel Benoist the waterworks; Chinese craftsmen carved baroque façades in white marble and roofed them with glazed tiles. They filled only a narrow strip at the garden’s northern edge — a few per cent of the whole — but because they were stone, they are most of what the fire left standing.',
    },
    {
      title: 'October 1860', cn: '火燒圓明園', position: [ARCH.x, 12.6, ARCH.z],
      view: { position: [-11, 4.2, 22], target: [ARCH.x, 6.2, ARCH.z] },
      text: 'This arch was the centrepiece of the Great Fountain (Dashuifa). In 1860 an Anglo-French army marched on Beijing to enforce the Treaty of Tianjin, and the Xianfeng emperor fled to Chengde. The troops reached the gardens on 6–7 October and looted them. When a negotiating party seized by Qing forces was found to have been tortured — about half of its thirty-nine members died — the British envoy Lord Elgin ordered the palace destroyed, to punish the emperor himself. British troops burned it on 18–19 October; the Convention of Peking followed within a week.',
    },
    {
      title: 'Twelve empty plinths', cn: '海晏堂 · 十二生肖獸首', position: [ZODIAC.x, 3.4, ZODIAC.z + 5],
      view: { position: [ZODIAC.x - 6, 5.5, ZODIAC.z + 25], target: [ZODIAC.x + 1.5, 1.6, ZODIAC.z + 3] },
      text: 'In front of the Haiyan Tang stood a water clock: twelve seated figures with bronze heads of the zodiac animals, each spouting water in turn for its two-hour watch. The heads vanished — in the looting of 1860 or in the decades after; accounts differ — and from the 1980s began to surface at auctions abroad. Seven are back in China, bought or donated (ox, tiger, monkey, pig, horse, rat and rabbit); the dragon, snake, goat, rooster and dog are unaccounted for. The attempted sale of the rat and rabbit in Paris in 2009 made them emblems of the argument over looted art.',
    },
    {
      title: 'Ruins as memory', cn: '國恥 · 遺址公園', position: [SCREENS.x, 6.4, SCREENS.z],
      view: { position: [-15, 4.6, 60], target: [SCREENS.x + 1, 3.6, SCREENS.z - 4] },
      text: 'These carved screens stood behind the seat from which the emperor watched the fountains play. The gardens were never rebuilt: a restoration begun in the 1870s was abandoned for lack of money, the site was stripped again in 1900, and for decades its stone and timber were carted off as building material. In the twentieth century the ruins became the emblem of a “century of humiliation” that began with the Opium War. Opened as a park in 1988, they are a fixture of patriotic education — and proposals to rebuild are refused on the grounds that the ruin itself is the monument.',
    },
  ],
};

export default {
  id: 'yuanmingyuan',
  info,

  atmosphere: {
    exposure: 1.02,
    fog: { color: 0xdcbf9e, density: 0.0046 },
    sky: { top: 0x5f84b4, horizon: 0xf6cfa6, bottom: 0x8d7c70, sunGlow: 1.1, curve: 0.5 },
    hemi: { sky: 0xa9bcdc, ground: 0x66533a, intensity: 0.9 },
    sun: { color: 0xffc58c, intensity: 3.5, position: [-116, 35, 50], target: [0, 0, 0], shadowSize: 105, shadowMap: 2048, bias: -0.0004, normalBias: 0.25 },
    grade: { color: '#ffb070', opacity: 0.1 },
    bloom: { strength: 0.55, threshold: 0.8, knee: 0.2 },
  },

  camera: {
    position: [-33, 9, 66], target: [2, 6, -10], fov: 40, near: 0.5, far: 1400,
    minDistance: 9, maxDistance: 190, maxPolar: Math.PI / 2 - 0.03, autoRotate: 0.05,
  },

  // what you hear (see js/core/audio.js): a two-string fiddle lamenting over slow strings; wind in the grass
  sound: {
    music: { root: 50, scale: 'yu', tempo: 44, pad: 'strings', lead: 'erhu', answer: 'guzheng', density: 0.5, bell: 'bonsho', bellEvery: 16 },
    ambience: { wind: 0.3, birds: 0.15 },
    steps: 'grass',
  },

  steps: [
    {
      label: 'Laying out the old garden',
      run(ctx) {
        ctx.add(createTerrain({
          size: 440, segments: ctx.lowPower ? 70 : 104, heightFn: heightAt, pathFn: pathAt, seed: 6,
          palette: { sand: 0x6f6347, grass: 0x97893f, forest: 0x7c7636, rock: 0x8a7d66, snow: 0xd9c9a8, path: 0xb7a98c },
          levels: { sand: -1.0, grass: 16, rock: 60, snow: 200 },
        }));
        ctx.add(createDistantMountains({ rings: 3, radius: 330, spacing: 85, height: 30, base: -4, near: 0x9a8f88, far: 0xd4bfa6, seed: 21 }));
      },
    },
    {
      label: 'Raising the columns of the Yuanying Guan',
      run(ctx) {
        const columns = [
          { x: -15, z: 5, state: 'broken' }, { x: -10, z: 5 }, { x: -5.6, z: 5 }, { x: -2, z: 5 },
          { x: 2, z: 5 }, { x: 5.6, z: 5, state: 'broken' }, { x: 10, z: 5 }, { x: 15, z: 5, state: 'stump' },
          { x: -12, z: -4 }, { x: -6, z: -4, state: 'stump' }, { x: 6, z: -4 }, { x: 12, z: -4, state: 'broken' },
          { x: -19, z: -1, state: 'stump', radius: 0.55 }, { x: 19, z: -3, height: 7.5 },
        ];
        const hall = createRuinColonnade({ columns, beams: [[2, 3], [1, 2, 'half'], [6, 4, 'half']], crows: [3, 10, 13] });
        hall.position.set(HALL.x, 0, HALL.z);
        ctx.add(hall);
      },
    },
    {
      label: 'Setting up the Great Fountain',
      run(ctx) {
        const arch = createRuinArch();
        arch.position.set(ARCH.x, 0, ARCH.z);
        ctx.add(arch);
        const basin = createShellBasin({ radius: 7 });
        basin.position.set(BASIN.x, 0.02, BASIN.z);
        ctx.add(basin);
        const screens = createStoneScreens();
        screens.position.set(SCREENS.x, 0, SCREENS.z);
        screens.rotation.y = Math.PI; // they face the fountain
        ctx.add(screens);
      },
    },
    {
      label: 'The twelve empty plinths',
      run(ctx) {
        const zodiac = createZodiacFountain();
        zodiac.position.set(ZODIAC.x, 0, ZODIAC.z);
        zodiac.rotation.y = 0.3;
        ctx.add(zodiac);
      },
    },
    {
      label: 'Scattering fallen stone',
      run(ctx) {
        const k = ctx.lowPower ? 0.5 : 1;
        const piles = [[-14, 5, 5, 14], [14, 7, 5, 14], [1, 21, 6, 10], [-17, -13, 6, 14], [18, -12, 6, 14], [-6, -17, 5, 10],
          [8, -18, 5, 10], [-33, -24, 7, 10], [31, -26, 7, 10], [ZODIAC.x + 15, ZODIAC.z + 12, 6, 10], [ZODIAC.x - 14, ZODIAC.z + 8, 5, 8], [-24, 30, 8, 8], [26, 34, 7, 8]]
          .map(([x, z, r, n]) => [x, z, r, Math.round(n * k)]);
        ctx.add(createRuinBlocks({ piles, heightAt }));
      },
    },
    {
      label: 'Filling the lotus pond',
      run(ctx) {
        const water = createWater({
          size: 112, segments: 16, level: POND.level, deep: 0x2c3628, shallow: 0x58624a, sky: 0xf0cda6,
          sunDir: ctx.atmo.sunDir, sunColor: 0xffd7a0, waveHeight: 0.035, opacity: 0.93, glint: 0.8,
        });
        water.position.x = POND.x; water.position.z = POND.z;
        ctx.add(water);
        ctx.add(createLotusBed({
          count: ctx.lowPower ? 130 : 280, level: POND.level,
          place: (rng) => { const a = rng() * 6.28, r = Math.pow(rng(), 0.6); return [POND.x + Math.cos(a) * r * POND.rx * 0.95 + 4, POND.z + Math.sin(a) * r * POND.rz * 0.95]; },
          accept: (x, z) => heightAt(x, z) < POND.level - 0.25 && !(Math.hypot(x - (POND.x - 16), z - (POND.z + 4)) < 9), // leave open water near the bank
          egrets: [[POND.x - 22, POND.z + 2, 0.5], [POND.x - 19.5, POND.z + 4.6, 2.9]],
        }));
      },
    },
    {
      label: 'Planting willows and autumn trees',
      run(ctx) {
        const willows = [];
        for (let i = 0; i < 11; i++) {
          const a = 1.9 + i * 0.52, k = 1.14 + (i % 3) * 0.05;
          willows.push([POND.x + Math.cos(a) * POND.rx * k, POND.z + Math.sin(a) * POND.rz * k, 1 + (i % 4) * 0.13, i * 1.7]);
        }
        willows.push([ZODIAC.x - 17, ZODIAC.z - 6, 1.25, 1], [-36, 26, 1.1, 2.2], [36, -40, 1.2, 0.6]);
        ctx.add(createWillows({ trees: ctx.lowPower ? willows.filter((_, i) => i % 2 === 0) : willows, heightAt, strands: ctx.lowPower ? 70 : 150 }));

        const clear = (x, y, z) => y > POND.level + 0.5 && !onStone(x, z) && pathAt(x, z) < 0.3
          && Math.hypot(x, z - 4) > 30 && Math.hypot(x - ZODIAC.x, z - ZODIAC.z) > 22 && pondAt(x, z) > 1.25 && !(x > -66 && x < 34 && z > 16 && z < 96);
        ctx.add(createForest({ kind: 'autumn', count: ctx.lowPower ? 90 : 170, area: 330, center: [0, -10], heightAt, accept: clear, scale: [2.3, 4.4], colors: [0xdca63e, 0xc87a2c, 0xb0502a, 0x9a9a3c, 0xe6ba52, 0x8c4a2a], seed: 31 }));
        ctx.add(createForest({ kind: 'cedar', count: ctx.lowPower ? 40 : 80, area: 340, center: [0, -30], heightAt, accept: (x, y, z) => clear(x, y, z) && (z < -62 || Math.abs(x) > 95), scale: [1.6, 2.6], colors: [0x36503a, 0x2c4434, 0x40583c], seed: 8 }));
      },
    },
    {
      label: 'Letting the grass grow',
      run(ctx) {
        ctx.add(createRuinGrass({
          count: ctx.lowPower ? 1500 : 3400, area: [200, 150], center: [-4, 6], heightAt,
          accept: (x, y, z) => y > POND.level + 0.15 && !onStone(x, z) && pathAt(x, z) < 0.55,
        }));
      },
    },
    {
      label: 'Crows, falling leaves and evening haze',
      run(ctx) {
        ctx.add(createHarborGulls({ count: ctx.lowPower ? 5 : 9, center: [HALL.x, 23, HALL.z + 6], radius: 32, size: 1.15, color: 0x0f0f13, speed: 0.75, seed: 4 }));
        ctx.add(createParticles({ count: ctx.lowPower ? 90 : 220, box: [150, 26, 130], center: [0, 12, 5], color: 0xd89a34, size: 0.5, opacity: 0.9, velocity: [0.9, -1.2, 0.3], sway: 1.5, seed: 3 }));
        if (!ctx.lowPower) ctx.add(createParticles({ count: 140, box: [110, 14, 90], center: [0, 7, 6], color: 0xffe2b0, size: 0.16, opacity: 0.55, velocity: [0.1, 0.05, 0.05], sway: 0.9, twinkle: 0.6, additive: true, seed: 11 }));
        ctx.add(createMist({ size: 150, y: POND.level + 0.9, layers: ctx.lowPower ? 1 : 2, spacing: 1.2, color: 0xf6e0c2, opacity: 0.16, scale: 2.2, speed: 0.008, center: [POND.x, POND.z] }));
        ctx.add(createMist({ size: 460, y: 5, layers: 1, color: 0xf2d4b0, opacity: 0.07, scale: 2.4, speed: 0.005, center: [0, -40], seed: 7 }));
      },
    },
  ],
};
