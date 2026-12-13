// THE RICE TERRACES — a valley at dawn, transplanting season.
//
// Flooded paddies step down a mountainside, each one a mirror for the pink-gold sky. A line of farmers
// is setting out seedlings, a water buffalo drags a plough through the lowest field, bamboo spouts pass
// water from terrace to terrace and the village above is lighting its cooking fires.
//
//   info        text shown on the page: title, summary and the numbered points of interest
//   atmosphere  ALL the mood settings: tone, fog, sky, light, colour grade, glow
//   camera      where the visitor starts and how far they can roam
//   steps       the build list — one entry per component, which also drives the loading bar
import * as THREE from 'three';
import { createMist, createParticles } from '../core/atmosphere.js';
import { createForest } from '../components/Trees.js';
import { createDistantMountains } from '../components/DistantMountains.js';
import { terraceField, createRiceTerraces } from '../components/RiceTerraces.js';
import { createRiceSeedlings } from '../components/RiceSeedlings.js';
import { createRiceFarmers, createPloughTeam, createSeedlingBundles } from '../components/RiceFarmers.js';
import { createRiceVillage } from '../components/RiceVillage.js';
import { createBambooSpouts } from '../components/RiceWaterworks.js';
import { createEgretFlock, createStandingEgrets } from '../components/Egrets.js';

// ---- the lie of the land (change these to reshape the valley) ---------------------------------
const STEP = 1.5;                       // height of one terrace
const BOWL = [6, 34];                   // lowest point of the valley
const CENTER = [6, 30];                 // middle of the detailed ground
const NORTH = -Math.PI / 2;             // angles are measured round the bowl: 0 = east, -PI/2 = north (away from the camera)
const SHAPE = { step: STEP, bowl: BOWL, slope: 0.2, reach: 84, rows: 9 };

const PLANTED = new Set([2, 3, 5, 6, 8, 9, 11]);   // terraces already green; the rest are bare mirrors
const PLANT_LEVEL = 1;                              // the terrace being planted this morning…
const PLANT_LINE = NORTH - 0.16;                    // …and how far round it the planters have got
const angleOf = (x, z) => Math.atan2(z - BOWL[1], x - BOWL[0]);

const VILLAGE = { x: -40, z: -2, r: 12 };
VILLAGE.y = Math.floor(terraceField(SHAPE).raw(VILLAGE.x, VILLAGE.z) / STEP) * STEP + 0.3;

const field = terraceField({
  ...SHAPE, pads: [VILLAGE],
  plant: (level, x, z) => (level === PLANT_LEVEL ? angleOf(x, z) > PLANT_LINE && angleOf(x, z) < 0.9 : PLANTED.has(level)),
});

const SUN = [-70, 52, -200];            // low in the north, behind the hills: the paddies catch its glare
const SKY = { top: 0x3b4f86, horizon: 0xffb98e };

const info = {
  title: 'The Rice Terraces',
  cn: '梯田',
  era: 'Transplanting season',
  place: 'A mountain valley at dawn',
  summary: 'Dawn in a terraced valley somewhere between Yunnan and Kyushu. Each paddy is a shallow pond held by an earth bank; for a few weeks after transplanting, before the rice closes over, the whole hillside mirrors the sky. Wet rice fed East Asia’s dense populations — and shaped its villages, taxes and calendars.',
  hotspots: [
    {
      title: 'Fields made of water', cn: '水田', position: [0, 0, 0],
      text: 'A paddy is a small reservoir: levelled, banked with earth and kept under a few centimetres of water for most of the growing season. Standing water smothers weeds and brings nutrients, so the same field can be cropped year after year without fallow. The price is labour — ploughing and harrowing the mud behind a water buffalo, mending the banks, weeding, and watching the water day and night. Wet rice gave more food per hectare than any other grain in premodern East Asia, and asked for more hands.',
    },
    {
      title: 'Transplanting', cn: '插秧 · 田植え', position: [0, 0, 0],
      text: 'Seedlings are raised thickly in a nursery bed, then pulled, bundled and set out by hand in spaced rows about a month later. Transplanting gives the rice a head start on the weeds, saves seed and keeps the main field free a few weeks longer — often long enough for a second crop. It has to be done fast, so households pooled their labour and worked in lines, backing across the field. In Japan the day had its own songs and rites (taue); in Korea, farmers’ bands played the planters on.',
    },
    {
      title: 'Shared water', cn: '水利', position: [0, 0, 0],
      text: 'Every terrace is fed from the one above. Water is led from springs along contour channels and handed down from field to field through notches in the banks or bamboo pipes like these, so no family controls its own supply. Building the walls, dredging the channels and deciding who gets water in a dry year were village business, with rules, turns and fines. Some systems are very old: the Hani terraces of Honghe in Yunnan have been farmed for more than a thousand years.',
    },
    {
      title: 'Champa rice', cn: '占城稻', position: [0, 0, 0],
      text: 'In 1012 the Song emperor Zhenzong ordered seed of a quick-ripening, drought-hardy rice from Champa (central Vietnam) distributed from Fujian to the lower Yangzi. It matured in about a hundred days, and farmers selected still faster strains — so two crops a year, or rice followed by winter wheat, became common in the south, and paddies climbed hillsides that had never been farmed. Song China’s population roughly doubled, passing 100 million, and its centre of gravity moved to the rice-growing south.',
    },
    {
      title: 'Rice as tax and money', cn: '石高 · 漕糧', position: [0, 0, 0],
      text: 'Rice was also what governments counted. Chinese dynasties took much of their land tax in grain and shipped it north along the Grand Canal to feed the capital. In Tokugawa Japan the whole political order was measured in rice: the koku — about 180 litres, roughly what one person ate in a year — was the unit in which a village’s yield was assessed, a lord’s rank was fixed (a daimyo held 10,000 koku or more) and a samurai’s stipend was paid.',
    },
  ],
};

export default {
  id: 'rice-terraces',
  info,

  atmosphere: {
    exposure: 1.04,
    fog: { color: 0xecbfae, density: 0.0056 },
    sky: { top: SKY.top, horizon: SKY.horizon, bottom: 0x8d86a6, sunGlow: 1.45, stars: 0.05, curve: 0.5 },
    hemi: { sky: 0xc6ccf2, ground: 0x8a6e58, intensity: 1.7 },
    ambient: { color: 0xffd6bc, intensity: 0.55 },
    sun: { color: 0xffc48c, intensity: 3.4, position: SUN, shadowSize: 105, shadowMap: 2048 },
    grade: { color: '#ffb68c', opacity: 0.1 },
    // the sun's glare on the water and the lamplit windows bloom a little
    bloom: { strength: 0.6, threshold: 0.8, knee: 0.16, radius: 1.1 },
  },

  camera: {
    position: [22, 17, 78], target: [-9, 11, 0], fov: 42,
    minDistance: 8, maxDistance: 150, maxPolar: Math.PI / 2 - 0.1, autoRotate: 0.1,
  },

  // first-person walk mode: you may scramble up the bank from one terrace to the next (see js/core/walk.js)
  walk: { climb: STEP + 0.5 },

  // what you hear (see js/core/audio.js): a bright bamboo flute over the valley; birds at dawn and water running from paddy to paddy
  sound: {
    music: { root: 55, scale: 'gong', tempo: 56, pad: 'strings', lead: 'dizi', answer: 'guzheng', density: 0.65 },
    ambience: { birds: 0.45, water: 0.3 },
    steps: 'water',
  },

  steps: [
    {
      label: 'Cutting the terraces',
      run(ctx) {
        const land = createRiceTerraces({
          field, size: 200, center: CENTER, segments: ctx.lowPower ? 108 : 150,
          sunDir: new THREE.Vector3(...SUN), zenith: 0x8799cc, horizon: 0xffb98a, sunColor: 0xffc67a,
        });
        ctx.add(land);
        ctx.add(createDistantMountains({ radius: 330, spacing: 100, rings: 3, height: 90, base: -12, near: 0x7d789c, far: 0xd9b3b6, seed: 23, center: CENTER }));
      },
    },
    {
      label: 'Setting out seedlings',
      run(ctx) {
        const work = field.edgeAt(PLANT_LINE, PLANT_LEVEL, 4);
        ctx.add(createRiceSeedlings({ field, focus: [work.x - 2, work.z - 6], radius: 44, count: ctx.lowPower ? 2400 : 5200 }));
      },
    },
    {
      label: 'Farmers, buffalo and plough',
      run(ctx) {
        const people = [], floor = PLANT_LEVEL * STEP - 0.04;
        // the planting line: across the paddy, facing the rows already set
        const tangent = PLANT_LINE + Math.PI / 2;                      // direction of travel round the terrace
        const faceYaw = Math.atan2(Math.cos(tangent), Math.sin(tangent));
        const inner = field.along(PLANT_LINE, (PLANT_LEVEL + 0.2) * STEP), outer = field.along(PLANT_LINE, (PLANT_LEVEL + 0.9) * STEP);
        const N = ctx.lowPower ? 5 : 7;
        for (let i = 0; i < N; i++) {
          const u = i / (N - 1), back = Math.sin(i * 2.1) * 0.35;
          people.push({
            x: inner.x + (outer.x - inner.x) * u - Math.cos(tangent) * back, y: floor, z: inner.z + (outer.z - inner.z) * u - Math.sin(tangent) * back,
            yaw: faceYaw + Math.sin(i * 1.7) * 0.2, mode: 'plant', phase: i * 0.37,
          });
        }
        // two more patching a terrace higher up, one carrying bundles along the bund, one watching the water
        const up = field.along(NORTH + 0.62, (3 + 0.5) * STEP);
        people.push({ x: up.x, y: 3 * STEP - 0.04, z: up.z, yaw: 2.2, mode: 'plant', phase: 0.2 });
        people.push({ x: up.x + 1.6, y: 3 * STEP - 0.04, z: up.z + 0.9, yaw: 2.6, mode: 'plant', phase: 0.7 });
        const bund = field.edgeAt(PLANT_LINE - 0.28, PLANT_LEVEL, 0.1);
        people.push({ x: bund.x, y: PLANT_LEVEL * STEP + 0.3, z: bund.z, yaw: faceYaw, mode: 'stand', lean: 0.18, color: 0x8a6f52 });
        const gate = field.edgeAt(NORTH + 0.5, 2, 0.1);
        people.push({ x: gate.x, y: 2 * STEP + 0.3, z: gate.z, yaw: 0.6, mode: 'stand', lean: 0.3, color: 0x56705a });
        ctx.add(createRiceFarmers({ people }));

        // bundles of seedlings thrown ahead of the planters, baskets and pole on the bund
        const spots = [];
        for (let i = 0; i < 12; i++) {
          const a = PLANT_LINE - 0.05 - (i % 4) * 0.07, p = field.along(a, (PLANT_LEVEL + 0.22 + ((i * 0.37) % 0.6)) * STEP);
          spots.push([p.x, PLANT_LEVEL * STEP + 0.1, p.z]);
        }
        ctx.add(createSeedlingBundles({ spots, pole: [bund.x - Math.cos(tangent) * 1.6, PLANT_LEVEL * STEP + 0.3, bund.z - Math.sin(tangent) * 1.6, tangent] }));

        // the plough team works the lowest paddy, back and forth along the contour
        const A0 = NORTH - 0.75, A1 = NORTH + 0.55, H = 0.62 * STEP, mid = field.along((A0 + A1) / 2, H);
        const LEN = Math.abs(A1 - A0) * mid.d;
        const furrow = (s) => {
          const a = A0 + (A1 - A0) * (s / LEN), p = field.along(a, H, mid.d), q = field.along(a + 0.02, H, mid.d);
          return { x: p.x, y: -0.02, z: p.z, yaw: Math.atan2(q.x - p.x, q.z - p.z) };
        };
        ctx.add(createPloughTeam({ path: furrow, length: LEN, speed: 0.42 }));

        // egrets follow the plough for whatever it turns up
        const birds = [];
        for (const [a, f, lvl] of [[NORTH - 0.35, 0.35, 0], [NORTH - 0.1, 0.8, 0], [NORTH + 0.28, 0.4, 0], [NORTH + 0.5, 0.55, 1], [NORTH - 0.6, 0.5, 2]]) {
          const p = field.along(a, (lvl + f) * STEP);
          birds.push([p.x, lvl * STEP, p.z, a * 7]);
        }
        ctx.add(createStandingEgrets({ spots: ctx.lowPower ? birds.slice(0, 3) : birds, scale: 1.15 }));

        info.hotspots[0].position = [mid.x, 2.4, mid.z];
        info.hotspots[0].view = { position: [mid.x + 9, 5.2, mid.z + 17], target: [mid.x - 1, 0.8, mid.z - 1] };
        const line = field.along(PLANT_LINE, (PLANT_LEVEL + 0.55) * STEP);
        info.hotspots[1].position = [line.x, PLANT_LEVEL * STEP + 2.6, line.z];
        info.hotspots[1].view = { position: [line.x + 12.5, PLANT_LEVEL * STEP + 4.4, line.z + 4.5], target: [line.x - 1, PLANT_LEVEL * STEP + 0.7, line.z - 0.3] };
      },
    },
    {
      label: 'Leading the water down',
      run(ctx) {
        const spouts = [];
        const lines = ctx.lowPower ? [[NORTH + 0.42, 1, 6]] : [[NORTH + 0.42, 1, 7], [NORTH - 0.62, 2, 6], [NORTH + 1.15, 2, 5]];
        for (const [a, from, to] of lines) for (let level = from; level <= to; level++) {
          const p = field.edgeAt(a + Math.sin(level * 2.3) * 0.05, level);
          if (!p.farmed) continue;
          spouts.push({ x: p.x, y: p.y, z: p.z, dir: [-p.dir[0], -p.dir[1]], drop: STEP });
        }
        ctx.add(createBambooSpouts({ spouts }));
        const s = spouts[1] ?? spouts[0];
        info.hotspots[2].position = [s.x, s.y + 1.6, s.z];
        info.hotspots[2].view = { position: [s.x + 7.5, s.y + 2.6, s.z + 8], target: [s.x - 0.4, s.y - 0.4, s.z - 1.5] };
      },
    },
    {
      label: 'Raising the village',
      run(ctx) {
        const facing = Math.atan2(BOWL[0] - VILLAGE.x, BOWL[1] - VILLAGE.z);
        ctx.add(createRiceVillage({ ...VILLAGE, facing, houses: ctx.lowPower ? 5 : 7, smoke: ctx.lowPower ? 2 : 3 }));
        info.hotspots[4].position = [VILLAGE.x, VILLAGE.y + 7.5, VILLAGE.z];
        info.hotspots[4].view = { position: [VILLAGE.x + 19, VILLAGE.y + 8.5, VILLAGE.z + 15], target: [VILLAGE.x - 1, VILLAGE.y + 2.2, VILLAGE.z] };
        // the green terraces above the valley floor: new land for a faster rice
        const green = field.along(NORTH + 0.2, 5.5 * STEP);
        info.hotspots[3].position = [green.x, 5 * STEP + 2.5, green.z];
        info.hotspots[3].view = { position: [green.x + 20, 5 * STEP + 15, green.z + 34], target: [green.x - 5, 5 * STEP + 1, green.z - 10] };
      },
    },
    {
      label: 'Planting pines on the hills',
      run(ctx) {
        const offPad = (x, z, r) => Math.hypot(x - VILLAGE.x, z - VILLAGE.z) > VILLAGE.r * r;
        ctx.add(createForest({
          kind: 'pine', count: ctx.lowPower ? 160 : 320, area: 215, center: CENTER, heightAt: field.heightAt, seed: 3, scale: [1.0, 2.1],
          accept: (x, y, z) => !field.farmedAt(x, z) && y > 2.5 && offPad(x, z, 1.5),
        }));
        // broadleaf trees shade the village and the field edges
        const toBowl = [BOWL[0] - VILLAGE.x, BOWL[1] - VILLAGE.z].map((v, i, a) => v / Math.hypot(a[0], a[1]));
        const behind = (x, z) => (x - VILLAGE.x) * toBowl[0] + (z - VILLAGE.z) * toBowl[1] < 1 || !(Math.hypot(x - VILLAGE.x, z - VILLAGE.z) < VILLAGE.r * 2.2);
        ctx.add(createForest({
          kind: 'broadleaf', count: ctx.lowPower ? 28 : 60, heightAt: field.heightAt, seed: 9, scale: [1.0, 1.8],
          place: (rng) => (rng() < 0.45
            ? [VILLAGE.x + Math.cos(rng() * 6.283) * VILLAGE.r * (1.2 + rng() * 0.7), VILLAGE.z + Math.sin(rng() * 6.283) * VILLAGE.r * (1.2 + rng() * 0.7)]
            : [CENTER[0] + (rng() - 0.5) * 200, CENTER[1] + (rng() - 0.5) * 200]),
          accept: (x, y, z) => !field.farmedAt(x, z) && y > 1.5 && offPad(x, z, 1.12) && behind(x, z),
        }));
      },
    },
    {
      label: 'Mist, egrets and first light',
      run(ctx) {
        ctx.add(createMist({ size: 230, y: 1.0, layers: 2, spacing: 2.6, color: 0xffeadd, opacity: 0.4, scale: 2.2, speed: 0.008, center: [BOWL[0] - 6, BOWL[1] - 20] }));
        if (!ctx.lowPower) ctx.add(createMist({ size: 520, y: 19, layers: 1, spacing: 6, color: 0xffdcc8, opacity: 0.16, scale: 2, speed: 0.012, seed: 7, center: CENTER }));
        ctx.add(createEgretFlock({ count: ctx.lowPower ? 4 : 6, center: [BOWL[0] - 4, 11, BOWL[1] - 20], radius: [30, 20], speed: 0.15, scale: 1.5 }));
        if (!ctx.lowPower) ctx.add(createEgretFlock({ count: 3, center: [-18, 27, -22], radius: [52, 30], speed: -0.09, scale: 1.6, start: 2, seed: 5 }));
        ctx.add(createParticles({ count: ctx.lowPower ? 70 : 160, box: [120, 26, 120], center: [BOWL[0], 13, BOWL[1] - 16], color: 0xffe6c8, size: 0.3, opacity: 0.5, velocity: [0.5, 0.08, 0.2], sway: 1.2, twinkle: 0.6, additive: true }));
      },
    },
  ],
};
