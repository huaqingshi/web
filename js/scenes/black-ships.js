// THE BLACK SHIPS — dawn off Uraga at the mouth of Edo Bay, July 1853: Commodore Perry's two
// steam frigates and two sailing sloops at anchor, ringed by Japanese guard boats, with the
// shore defences, a fishing village, pine hills and Mount Fuji beyond.
//
// info = page text · atmosphere = mood · camera = start view · steps = build list (one per component)
// Compass: −Z is west (the shore), +X is north, the sun rises behind the viewer in the east-north-east.
import * as THREE from 'three';
import { makeRng, fbm2, ridged2, smoothstep, lerp } from '../core/rng.js';
import { createMist } from '../core/atmosphere.js';
import { createTerrain, TERRAIN_PALETTES } from '../components/Terrain.js';
import { createForest } from '../components/Trees.js';
import { createWater } from '../components/Water.js';
import { createDistantMountains } from '../components/DistantMountains.js';
import { createBlackShip } from '../components/BlackShip.js';
import { createEdoSloop } from '../components/EdoSloop.js';
import { createEdoGuardBoats } from '../components/EdoGuardBoats.js';
import { createEdoVillage } from '../components/EdoVillage.js';
import { createEdoEncampment } from '../components/EdoEncampment.js';
import { createFujiMountain } from '../components/FujiMountain.js';
import { createBirdFlock } from '../components/BirdFlock.js';

const FOG = 0xe4c4b6;

// --- the shore ---------------------------------------------------------------
const shoreZ = (x) => -108 + 0.0017 * x * x + 16 * Math.sin(x * 0.013 + 0.8); // the bay curves round the anchorage
const CAMP = { x: -34, z: shoreZ(-34) - 22, r: 24 };     // shore defences
const VILLAGE = { x: 66, z: shoreZ(66) - 26, r: 34 };    // fishing village
function heightAt(x, z) {
  const inland = shoreZ(x) - z; // > 0 on land
  let h = lerp(-9, 1.5, smoothstep(-45, 5, inland)) + smoothstep(4, 20, inland) * 1.5;
  h += (fbm2(x * 0.06, z * 0.06, { seed: 2 }) - 0.5) * 1.2 * smoothstep(3, 14, inland);
  let hills = smoothstep(20, 125, inland) * (6 + fbm2(x * 0.012, z * 0.012, { seed: 5 }) * 36 + ridged2(x * 0.006, z * 0.006, { seed: 9 }) * 22);
  for (const s of [CAMP, VILLAGE]) hills *= smoothstep(s.r * 0.8, s.r * 2, Math.hypot(x - s.x, z - s.z));
  return h + hills;
}

// --- the squadron (anchored in line, broadsides to the shore) ------------------
const SHIPS = [
  { name: 'Plymouth', kind: 'sloop', at: [-84, 20], yaw: 0.12 },
  { name: 'Susquehanna', kind: 'steamer', at: [-24, 4], yaw: 0.05, length: 50, beam: 9 },   // the flagship
  { name: 'Mississippi', kind: 'steamer', at: [46, 14], yaw: -0.05, length: 45, beam: 8 },
  { name: 'Saratoga', kind: 'sloop', at: [106, 28], yaw: -0.1 },
];

const info = {
  title: 'The Black Ships',
  cn: '黒船来航',
  era: 'Dawn, July 1853 · late Edo period',
  place: 'Off Uraga, at the entrance to Edo Bay',
  summary: 'In July 1853 four American warships under Commodore Matthew C. Perry anchored off Uraga, at the mouth of the bay leading to the shogun’s capital, Edo. Two of them were steamers, which could move against wind and tide and poured out black coal smoke. Guard boats swarmed around them and troops lined the shore, while the shogunate decided how to answer a demand it could not simply refuse.',
  hotspots: [
    {
      title: 'Four ships at Uraga', cn: '浦賀沖', position: [SHIPS[1].at[0], 34, SHIPS[1].at[1]],
      view: { position: [-76, 8, 92], target: [-14, 14, -6] },
      text: 'Perry’s squadron arrived on 8 July 1853: the steam frigates Susquehanna (his flagship) and Mississippi, and the sailing sloops Plymouth and Saratoga. He refused to go to Nagasaki, the port designated for foreign contact, and insisted on delivering a letter from President Millard Fillmore to a high official near Edo. The letter was received with ceremony at Kurihama on 14 July, and Perry left promising to return for an answer the following year.',
    },
    {
      title: 'Why steam mattered', cn: '蒸気船', position: [SHIPS[2].at[0], 16, SHIPS[2].at[1]],
      view: { position: [16, 9, 58], target: [SHIPS[2].at[0], 9, SHIPS[2].at[1]] },
      text: 'These side-wheel steamers burned coal, and coal was at the heart of the American request. After the United States acquired California in 1848, steamship lines across the Pacific to China seemed within reach, but they would need coaling stations along the way. Fillmore’s letter asked for friendship, trade, coal and provisions, and protection for shipwrecked sailors — many of them from the American whaling fleet then working the North Pacific.',
    },
    {
      title: 'The shogunate’s dilemma', cn: '幕府の苦悩', position: [CAMP.x, 12, CAMP.z],
      view: { position: [CAMP.x + 16, 10, CAMP.z + 62], target: [CAMP.x, 4, CAMP.z + 2] },
      text: 'Domain troops were rushed to the coast, where they set up cloth-screened encampments and old-fashioned batteries that could not match Perry’s guns. The senior councillor Abe Masahiro took the unprecedented step of asking the daimyō for their opinions, which exposed the shogunate’s weakness and invited debate on national policy. When Perry returned with a larger squadron, the Convention of Kanagawa (31 March 1854) opened Shimoda and Hakodate to American ships for supplies and allowed a consul to reside at Shimoda.',
    },
    {
      title: 'Kurofune in Japanese memory', cn: '黒船', position: [8, 6, -44],
      view: { position: [CAMP.x - 6, 7, CAMP.z + 26], target: [2, 9, 10] },
      text: '“Black ships” (kurofune) was an old word for the dark-hulled vessels of the Europeans, but in 1853 it gained a new force. A popular verse of the time punned on jōkisen — both a brand of strong tea and “steamships” — of which just four cups (ships) were enough to keep the nation awake at night. The crisis the ships set off discredited the Tokugawa order, and only fifteen years later it fell in the Meiji Restoration of 1868.',
    },
    {
      title: 'Gunboat diplomacy', cn: '砲艦外交', position: [SHIPS[3].at[0], 15, SHIPS[3].at[1]],
      view: { position: [142, 9, 70], target: [SHIPS[3].at[0] - 4, 10, SHIPS[3].at[1]] },
      text: 'Perry was instructed to use force only in self-defence, but he made the threat plain: his ships cleared for action, surveyed the bay under the guns of the guard boats and steamed closer to Edo. The 1854 convention was limited, but the commercial treaty negotiated by Townsend Harris in 1858 opened more ports, fixed low tariffs and gave Americans extraterritorial rights, on the model of the treaties imposed on China after the Opium War. Revising these “unequal treaties” became a central goal of Meiji diplomacy, achieved only in the 1890s and finally in 1911.',
    },
  ],
};

export default {
  id: 'black-ships',
  info,

  atmosphere: {
    exposure: 1.04,
    fog: { color: FOG, density: 0.0013 },
    sky: { top: 0x3364b4, horizon: 0xf5b890, bottom: 0x8d92ab, sunColor: 0xffd9a8, sunGlow: 0.8, stars: 0, curve: 0.38 },
    hemi: { sky: 0xa9c0ea, ground: 0x6a5a50, intensity: 0.8 },
    sun: { color: 0xffc898, intensity: 3.4, position: [150, 58, 270], shadowSize: 230, shadowMap: 2048 }, // low in the east-north-east
    grade: { color: '#ffbd96', opacity: 0.1 },
    // glow: only the sun's path on the water, the watch fires and the ships' lanterns should bloom — the sky here is already bright
    bloom: { strength: 0.6, threshold: 0.88, knee: 0.1, radius: 1.15 },
  },

  camera: {
    position: [-60, 9, 165], target: [10, 16, -40], fov: 44, near: 0.5, far: 3000,
    minDistance: 12, maxDistance: 330, maxPolar: Math.PI / 2 - 0.025, autoRotate: 0.06,
  },

  // first-person walk mode: where you start and what you face (see js/core/walk.js)
  walk: { start: [CAMP.x + 14, 6, CAMP.z + 15], look: [SHIPS[1].at[0], 8, SHIPS[1].at[1]] }, // on the beach by the shore defences, looking out at the squadron

  // what you hear (see js/core/audio.js): an uneasy flute and a slow alarm drum; surf, and the steamers breathing offshore
  sound: {
    music: { root: 45, scale: 'in', tempo: 46, pad: 'strings', lead: 'shakuhachi', answer: 'koto', density: 0.45, drum: 'taiko' },
    ambience: { waves: 0.45, steam: 0.2 },
    steps: 'soft',
  },

  steps: [
    {
      label: 'Raising Mount Fuji',
      run(ctx) {
        const fuji = createFujiMountain({ height: 250, radius: 620, haze: FOG, hazeTop: 0.36, sunDir: ctx.atmo.sunDir });
        fuji.position.set(20, -6, -900);
        ctx.add(fuji);
        ctx.add(createDistantMountains({ rings: 2, radius: 440, spacing: 130, height: 46, base: -4, near: 0x8f95b0, far: 0xb6b0c6, seed: 12, gap: { angle: Math.PI / 2, width: 1.5 } }));
      },
    },
    {
      label: 'Shaping the coast',
      run(ctx) {
        ctx.add(createTerrain({
          size: 1000, segments: ctx.lowPower ? 100 : 130, heightFn: heightAt, seed: 3,
          palette: { ...TERRAIN_PALETTES.dawn, sand: 0xbfae8c, grass: 0x73804e, forest: 0x48603f },
          levels: { sand: 2.6, grass: 12, rock: 70, snow: 400 },
        }));
      },
    },
    {
      label: 'Filling the bay',
      run(ctx) {
        ctx.add(createWater({
          size: 2800, segments: ctx.lowPower ? 64 : 96, level: 0, deep: 0x284660, shallow: 0x4c7890, sky: 0xf2c2a8,
          sunDir: ctx.atmo.sunDir, sunColor: 0xffd9a8, waveHeight: 0.5, opacity: 0.96, glint: 2.0,
        }));
      },
    },
    {
      label: 'Anchoring the squadron',
      run(ctx) {
        for (const s of SHIPS) {
          const ship = s.kind === 'steamer'
            ? createBlackShip({ length: s.length, beam: s.beam, smoke: true, lights: true, waveHeight: 0.5 })
            : createEdoSloop({ waveHeight: 0.5 });
          ship.position.set(s.at[0], 0, s.at[1]);
          ship.rotation.y = s.yaw;
          ctx.add(ship);
        }
      },
    },
    {
      label: 'Launching the guard boats',
      run(ctx) {
        const rng = makeRng(41), boats = [];
        const clear = (x, z) => SHIPS.every((s) => Math.abs(x - s.at[0]) > 34 || Math.abs(z - s.at[1]) > 11) && boats.every((b) => Math.hypot(b[0] - x, b[1] - z) > 9);
        const want = ctx.lowPower ? 24 : 40;
        for (let tries = 0; boats.length < want && tries < 4000; tries++) {
          let x, z, yaw;
          if (rng() < 0.62) { // circling the foreign ships
            const s = rng.pick(SHIPS), a = rng() * Math.PI * 2, r = rng.range(20, 52);
            x = s.at[0] + Math.cos(a) * r * 1.3; z = s.at[1] + Math.sin(a) * r * 0.75;
            yaw = -a + Math.PI / 2 + rng.range(-0.5, 0.5);
          } else { // coming and going between the shore and the squadron
            x = rng.range(-110, 130); z = rng.range(-78, -18);
            yaw = (rng() < 0.6 ? -Math.PI / 2 : Math.PI / 2) + rng.range(-0.6, 0.6);
          }
          if (!clear(x, z) || shoreZ(x) - z > -14) continue;
          boats.push([x, z, yaw, rng.range(0.9, 1.25), rng() < 0.22]);
        }
        ctx.add(createEdoGuardBoats({ boats, waveHeight: 0.5 }));
      },
    },
    {
      label: 'Manning the shore defences',
      run(ctx) {
        const camp = createEdoEncampment({ width: 32, depth: 15 });
        camp.position.set(CAMP.x, heightAt(CAMP.x, CAMP.z) + 0.05, CAMP.z);
        camp.rotation.y = 0.08;
        ctx.add(camp);
      },
    },
    {
      label: 'Waking the fishing village',
      run(ctx) {
        const beach = [];
        for (let i = 0; i < 9; i++) { const x = VILLAGE.x - 40 + i * 9.5 + (i % 2) * 3; beach.push([x, shoreZ(x) - 5.5 - (i % 3), Math.PI / 2 + 0.3 * Math.sin(i * 2.1)]); }
        ctx.add(createEdoVillage({
          count: ctx.lowPower ? 20 : 34, center: [VILLAGE.x, VILLAGE.z], radius: VILLAGE.r, heightAt, beach,
          accept: (x, y, z) => y > 2.4 && y < 6.5 && shoreZ(x) - z > 12,
        }));
      },
    },
    {
      label: 'Planting the pine hills',
      run(ctx) {
        const near = (s, x, z, k) => Math.hypot(x - s.x, z - s.z) < s.r * k;
        ctx.add(createForest({
          kind: 'pine', count: ctx.lowPower ? 480 : 850, heightAt, seed: 23, scale: [1.6, 3.6],
          place: (rng) => { const x = rng.range(-430, 430); return [x, rng.range(-540, shoreZ(x) - 10)]; },   // only the slopes the bay can see
          colors: [0x3f5a3c, 0x4a6642, 0x35503a, 0x566e46],
          accept: (x, y, z) => y > 3.2 && Math.abs(x) < 480 && !near(CAMP, x, z, 1.25) && !near(VILLAGE, x, z, 1.2) && fbm2(x * 0.02, z * 0.02, { seed: 31 }) > 0.3,
        }));
        // wind-bent pines along the back of the beach
        ctx.add(createForest({
          kind: 'pine', count: 80, heightAt, seed: 6, scale: [1.3, 2.3], colors: [0x3a5238, 0x48603f],
          place: (rng) => { const x = rng.range(-300, 300); return [x, shoreZ(x) - rng.range(13, 30)]; },
          accept: (x, y, z) => y > 2.2 && !near(CAMP, x, z, 1.1) && !near(VILLAGE, x, z, 0.5),
        }));
      },
    },
    {
      label: 'Morning mist',
      run(ctx) {
        ctx.add(createMist({ size: 760, y: 1.1, layers: 2, spacing: 1.6, color: 0xf6e4da, opacity: 0.22, scale: 2.2, speed: 0.01, center: [0, -60] }));
        ctx.add(createMist({ size: 1100, y: 1.0, layers: 2, spacing: 2.4, color: 0xf2dfd8, opacity: 0.12, scale: 3, speed: 0.012, center: [0, 160], seed: 7 }));
      },
    },
    {
      label: 'Gulls over the bay',
      run(ctx) {
        // one flock working the fishing beach, another wheeling round the flagship's masts (one draw call each)
        const gulls = { pattern: 'wheel', size: 1.5, neck: 0.3, legs: 0, flap: 1.7, body: 0xf6f0e6, trailing: 0xb9b6b4, neckColor: 0xf6f0e6 };
        ctx.add(createBirdFlock({ ...gulls, count: ctx.lowPower ? 7 : 14, center: [VILLAGE.x - 8, 17, shoreZ(VILLAGE.x) + 12], radius: [44, 26], seed: 3 }));
        if (!ctx.lowPower) ctx.add(createBirdFlock({ ...gulls, count: 9, center: [SHIPS[1].at[0] + 6, 31, SHIPS[1].at[1] - 4], radius: [34, 22], seed: 11 }));
      },
    },
  ],
};
