// GOLD MOUNTAIN — the Sierra Nevada, winter 1867: Chinese crews of the Central Pacific Railroad
// carry the line across the granite summit. A ledge cut into the mountainside, a timber trestle over
// a ravine, a snow shed, the mouth of a tunnel, a wood-burning locomotive and the work camp below it.
//
// info = page text · atmosphere = mood · camera = start view · steps = build list (one per component)
// Compass: the mountain rises to −Z (north); the valley falls away to +Z; the line runs west (−X) to east (+X).
import * as THREE from 'three';
import { fbm2, ridged2, smoothstep, lerp } from '../core/rng.js';
import { createMist, createParticles } from '../core/atmosphere.js';
import { createTerrain } from '../components/Terrain.js';
import { createForest } from '../components/Trees.js';
import { createDistantMountains } from '../components/DistantMountains.js';
import { createRailTrack } from '../components/RailTrack.js';
import { createRailTrestle } from '../components/RailTrestle.js';
import { createRailSnowShed } from '../components/RailSnowShed.js';
import { createRailTunnelPortal } from '../components/RailTunnelPortal.js';
import { createRailLocomotive } from '../components/RailLocomotive.js';
import { createWorkCamp } from '../components/CampTents.js';
import { createWorkers } from '../components/CampWorkers.js';

const FOG = 0x7686b2;

// --- the lie of the land -------------------------------------------------------
const TRACK_Y = 20;                                    // height of the roadbed
const trackZ = (x) => 5 * Math.sin(x * 0.014);         // the line curves gently along the mountainside
const trackYaw = (x) => Math.atan2(-0.07 * Math.cos(x * 0.014), 1);
const PORTAL_X = -63.2;                                // tunnel mouth
const SHED = { x: -40, length: 22 };                   // snow shed
const RAVINE = { x: 46, from: 30, to: 62 };            // spanned by the trestle
const CAMP = { x: 5, z: 27, y: 17, r: 15 };            // work camp on a terrace below the line
const ravine = (x, dz) => Math.exp(-(((x - RAVINE.x - dz * 0.06) / 12) ** 2));

function heightAt(x, z) {
  const dz = z - trackZ(x);                            // > 0 downhill, < 0 uphill
  const up = Math.max(0, -dz), down = Math.max(0, dz);
  let h = TRACK_Y + up * 0.85 - 46 * (1 - Math.exp(-down / 62));
  h += smoothstep(25, 230, up) * ridged2(x * 0.0065 + 3, z * 0.0065, { seed: 4, octaves: 4 }) * 95;  // granite peaks
  h += smoothstep(150, 270, down) * (18 + ridged2(x * 0.007, z * 0.007, { seed: 11, octaves: 4 }) * 60); // far side of the valley
  h += (fbm2(x * 0.035, z * 0.035, { seed: 2 }) - 0.5) * 8 * smoothstep(8, 34, Math.abs(dz));
  const rav = ravine(x, dz);
  h -= rav * (14 + 12 * smoothstep(-30, 50, dz)) * smoothstep(-110, -30, dz);
  h += smoothstep(-65, -71, x) * 36 * smoothstep(70, 14, dz);                                       // the spur the tunnel pierces
  // the ledge blasted for the line, and the camp terrace
  const bench = smoothstep(13, 7, Math.abs(dz)) * (1 - smoothstep(0.08, 0.3, rav)) * (1 - smoothstep(-65, -68, x));
  h = lerp(h, TRACK_Y - 0.1, bench);
  h = lerp(h, CAMP.y, smoothstep(CAMP.r + 7, CAMP.r - 2, Math.hypot(x - CAMP.x, z - CAMP.z)));
  return h;
}
const onGrade = (x, z) => (Math.abs(z - trackZ(x)) < 3.2 ? TRACK_Y : heightAt(x, z));

const info = {
  title: 'Gold Mountain',
  cn: '金山',
  era: 'Winter 1867 · the Central Pacific Railroad',
  place: 'The Sierra Nevada, California',
  summary: 'Dusk near the summit of the Sierra Nevada, where the Central Pacific Railroad is being driven east to meet the Union Pacific. Most of the men cutting this ledge, boring the tunnels and raising the trestles came from Guangdong in south China. They called California Gam Saan, “Gold Mountain”; their labour tied the Pacific coast to the rest of the United States, and within fifteen years the country they had helped to build closed its doors to them.',
  hotspots: [
    {
      title: 'Gold Mountain', cn: '金山', position: [CAMP.x - 8, CAMP.y + 4, CAMP.z + 2],
      view: { position: [34, 27, 62], target: [CAMP.x - 2, CAMP.y + 2, CAMP.z - 4] },
      text: 'News of the gold found in California in 1848 reached the Pearl River delta within months. Over the next two decades tens of thousands of men left Guangdong for “Gold Mountain”, pushed by poverty, rebellion and local warfare at home and drawn by wages they could send back to their families. Most came from a handful of counties around Taishan, travelled on credit, and expected to return. By 1870 about 63,000 Chinese lived in the United States, most of them in California.',
    },
    {
      title: 'The summit tunnel', cn: '隧道', position: [PORTAL_X + 1, TRACK_Y + 8, trackZ(PORTAL_X)],
      view: { position: [-37, 25.5, 21], target: [PORTAL_X, TRACK_Y + 3, trackZ(PORTAL_X)] },
      text: 'The Central Pacific began hiring Chinese workers in 1865, when it could not find or keep enough others. By 1867 they were roughly nine in ten of its construction force, more than ten thousand men. The hardest work was here: fifteen tunnels through Sierra granite, the longest of them at the summit, drilled by hand and blasted with black powder and nitroglycerine. Crews worked from both ends and from a shaft sunk in the middle, and in the winter of 1866–67 they lived and worked in passages dug under the snow.',
    },
    {
      title: 'The strike of June 1867', cn: '罷工', position: [RAVINE.x, TRACK_Y + 4, trackZ(RAVINE.x)],
      view: { position: [72, 15.5, 36], target: [RAVINE.x, TRACK_Y - 6, trackZ(RAVINE.x)] },
      text: 'In late June 1867 several thousand Chinese workers along the line laid down their tools together. They asked for forty dollars a month, a shorter working day — ten hours in the open and eight in the tunnels — and an end to overseers’ beatings. It was one of the largest strikes the country had yet seen. The company’s construction chief, Charles Crocker, cut off the camps’ food supplies, and after about a week the men went back to work. They won no formal concessions, but they had shown that they could act together.',
    },
    {
      title: 'Wages, tea and the uncounted dead', cn: '華工', position: [CAMP.x + 0.5, CAMP.y + 2.6, CAMP.z + 0.5],
      view: { position: [CAMP.x + 11, CAMP.y + 9.5, CAMP.z + 15], target: [CAMP.x - 1, CAMP.y + 1.2, CAMP.z] },
      text: 'Chinese crews were paid around thirty dollars a month and fed themselves out of it; white workers earned as much or more with board included. They hired their own cooks, ate rice, dried fish and vegetables, and drank boiled tea, which spared them much of the sickness that ran through other camps. The company paid gangs through headmen and seldom recorded individual names. It kept no count of the men killed by blasting, rockfalls and avalanches, and estimates of the dead range from a few dozen to more than a thousand.',
    },
    {
      title: 'From the railroad to exclusion', cn: '排華', position: [13, TRACK_Y + 7.5, trackZ(13)],
      view: { position: [36, 23.5, 21], target: [7, TRACK_Y + 2.5, trackZ(7)] },
      text: 'The rails met at Promontory Summit, Utah, on 10 May 1869. The year before, the Burlingame Treaty had recognised the right of Chinese and Americans to migrate freely between the two countries. The promise did not last. In the depression of the 1870s, politicians and labour leaders in the West blamed Chinese workers for low wages, and riots and killings followed. The Chinese Exclusion Act of 1882 barred Chinese labourers from entering and Chinese residents from becoming citizens. It was repealed only in 1943.',
    },
  ],
};

export default {
  id: 'gold-mountain',
  info,

  atmosphere: {
    exposure: 1.0,
    fog: { color: FOG, density: 0.0042 },
    sky: { top: 0x0f1c46, horizon: 0xf0a48e, bottom: 0x3d4c7c, sunColor: 0xffb08c, sunGlow: 0.9, stars: 0.6, curve: 0.5 },
    hemi: { sky: 0x86a2e2, ground: 0x3c4866, intensity: 0.95 },
    sun: { color: 0xffa27c, intensity: 1.7, position: [-190, 44, 150], target: [0, TRACK_Y, 6], shadowSize: 130, shadowMap: 2048 }, // last light from the west-south-west
    grade: { color: '#3d62b8', opacity: 0.1 },
    bloom: { strength: 0.8, threshold: 0.8, knee: 0.15, radius: 1.1 },
  },

  camera: {
    position: [62, 27, 66], target: [0, 25, -4], fov: 42, near: 0.5, far: 2400,
    minDistance: 9, maxDistance: 250, maxPolar: Math.PI / 2 + 0.06, autoRotate: 0.05,
  },

  // first-person walk mode: where you start and what you face (see js/core/walk.js)
  walk: { start: [28.5, TRACK_Y + 1.5, trackZ(28.5) + 4.6], look: [13, TRACK_Y + 3, trackZ(13) - 1] }, // on the bench beside the track (not on the trestle: its ties have gaps), facing the locomotive

  // what you hear (see js/core/audio.js): a frontier banjo answered by a Chinese flute; mountain wind, hammers on iron, the locomotive
  sound: {
    music: { root: 45, scale: 'yu', tempo: 52, pad: 'strings', lead: 'banjo', answer: 'xiao', density: 0.55 },
    ambience: { wind: 0.4, hammer: 0.4, steam: 0.3 },
    steps: 'snow',
  },

  steps: [
    {
      label: 'Raising the Sierra',
      run(ctx) {
        ctx.add(createDistantMountains({ rings: 3, radius: 330, spacing: 120, height: 95, base: -50, near: 0x5a6896, far: 0x9a98bd, seed: 5 }));
        ctx.add(createTerrain({
          size: 560, segments: ctx.lowPower ? 120 : 176, heightFn: heightAt, seed: 6,
          palette: { sand: 0x8f97a8, grass: 0x8a92a4, forest: 0x7a8296, rock: 0x666b79, snow: 0xe4ecf7, path: 0xc9ccd4 },
          levels: { sand: -400, grass: -60, rock: 520, snow: -200 },
        }));
      },
    },
    {
      label: 'Laying the track',
      run(ctx) {
        const points = [];
        for (let x = PORTAL_X + 0.4; x <= 190; x += 2.5) points.push(new THREE.Vector3(x, TRACK_Y, trackZ(x)));
        ctx.state.track = points;
        ctx.add(createRailTrack({
          points, bedAt: (p) => p.x < RAVINE.from + 0.5 || p.x > RAVINE.to - 0.5,
          telegraph: ctx.lowPower ? null : { side: 1, offset: 5.2, spacing: 26, height: 8.5, from: 30, to: points.length - 1, groundAt: (x, z) => Math.min(TRACK_Y, heightAt(x, z)) - 0.3 },
        }));
      },
    },
    {
      label: 'Raising the trestle',
      run(ctx) {
        const x0 = RAVINE.from, x1 = RAVINE.to, z0 = trackZ(x0), z1 = trackZ(x1);
        const len = Math.hypot(x1 - x0, z1 - z0);
        const trestle = createRailTrestle({
          length: len, depthAt: (s) => TRACK_Y - heightAt(lerp(x0, x1, s / len), lerp(z0, z1, s / len)) + 0.6,
        });
        trestle.position.set(x0, TRACK_Y - 0.02, z0);
        trestle.rotation.y = Math.atan2(-(z1 - z0), x1 - x0);
        ctx.add(trestle);
      },
    },
    {
      label: 'Roofing the snow shed',
      run(ctx) {
        const shed = createRailSnowShed({ length: SHED.length });
        shed.position.set(SHED.x, TRACK_Y - 0.1, trackZ(SHED.x));
        shed.rotation.y = trackYaw(SHED.x);
        ctx.add(shed);
      },
    },
    {
      label: 'Opening the tunnel',
      run(ctx) {
        const portal = createRailTunnelPortal({ light: !ctx.lowPower, faceWidth: 17, faceHeight: 11.5 });
        portal.position.set(PORTAL_X, TRACK_Y - 0.1, trackZ(PORTAL_X));
        portal.rotation.y = trackYaw(PORTAL_X);
        ctx.add(portal);
      },
    },
    {
      label: 'Firing up the locomotive',
      run(ctx) {
        const train = createRailLocomotive({ cars: ['timber', 'rails'], lampLight: !ctx.lowPower, steam: !ctx.lowPower });
        const xa = -22, xb = 16.6;                              // tail and nose of the train along the line
        train.position.set(10, TRACK_Y + 0.42, lerp(trackZ(xa), trackZ(xb), (10 - xa) / (xb - xa)));
        train.rotation.y = Math.atan2(-(trackZ(xb) - trackZ(xa)), xb - xa);
        train.traverse((o) => { if (o.isMesh && o.material.isMeshStandardMaterial) { o.castShadow = true; o.receiveShadow = true; } });
        ctx.add(train);
      },
    },
    {
      label: 'Pitching the camp',
      run(ctx) {
        const camp = createWorkCamp({ tents: ctx.lowPower ? 7 : 10, radius: CAMP.r - 3, light: true, secondFire: !ctx.lowPower });
        camp.position.set(CAMP.x, CAMP.y, CAMP.z);
        ctx.add(camp);
      },
    },
    {
      label: 'Calling the crews',
      run(ctx) {
        const people = [];
        const add = (x, z, yaw, pose, y) => people.push({ x, z, yaw, pose, y: y ?? onGrade(x, z) });
        // round the cooking fire
        const fx = CAMP.x + 0.5, fz = CAMP.z + 0.5;
        [[0.4, 'squat'], [1.5, 'squat'], [2.7, 'stand'], [3.6, 'squat'], [4.6, 'stand'], [5.5, 'squat']].forEach(([a, pose]) => add(fx + Math.cos(a) * 2.5, fz + Math.sin(a) * 2.5, Math.PI - a + 0, pose, CAMP.y));
        add(CAMP.x + 7.5, CAMP.z - 6.5, 2.4, 'stand', CAMP.y); add(CAMP.x - 6, CAMP.z + 5, 0.4, 'carry', CAMP.y); add(CAMP.x - 9, CAMP.z - 3, -0.8, 'stand', CAMP.y);
        // carrying spoil out of the tunnel
        [[-59, 2.6, 0.1], [-55.5, 3.4, 0.05], [-27, 4.2, 0], [-24, 3.5, Math.PI]].forEach(([x, dz, yaw]) => add(x, trackZ(x) + dz, yaw, 'carry'));
        add(-58, trackZ(-58) - 2.6, 0.3, 'swing'); add(-60.5, trackZ(-60.5) + 4.4, 2.2, 'stand');
        // by the train
        add(19.5, trackZ(19.5) + 3.4, 2.6, 'stand'); add(21, trackZ(21) + 2.2, 3.4, 'stand'); add(-6, trackZ(-6) + 3.3, 1.2, 'carry');
        // the gang at the trestle: tools down
        if (!ctx.lowPower) [[26.5, 1.2, 0.3], [27.5, -0.8, -0.2], [25.2, -0.2, 0.1], [24.4, 1.9, 0.5], [28.6, 0.4, 3.0]].forEach(([x, dz, yaw]) => add(x, trackZ(x) + dz, yaw, 'stand', TRACK_Y + 0.2));
        add(64.5, trackZ(64.5) + 1.5, 3.3, 'swing', TRACK_Y + 0.2); add(66.5, trackZ(66.5) - 1.2, 2.9, 'swing', TRACK_Y + 0.2); add(68, trackZ(68) + 0.6, 3.1, 'stand', TRACK_Y + 0.2);
        const crew = createWorkers({ people });
        crew.castShadow = true;
        ctx.add(crew);
      },
    },
    {
      label: 'Planting the pines',
      run(ctx) {
        const steep = (x, z) => Math.hypot(heightAt(x + 2, z) - heightAt(x - 2, z), heightAt(x, z + 2) - heightAt(x, z - 2)) / 4;
        ctx.add(createForest({
          kind: 'pine', count: ctx.lowPower ? 380 : 760, area: 500, center: [0, 30], heightAt, seed: 17, scale: [1.7, 3.8],
          colors: [0x2f4a42, 0x3b594e, 0x4d6c66, 0x7d95a2, 0x93a8b6],
          accept: (x, y, z) => {
            const dz = z - trackZ(x);
            if (Math.abs(dz) < 12 && x > -66) return false;                          // the cleared grade
            if (Math.hypot(x - CAMP.x, z - CAMP.z) < CAMP.r + 5) return false;
            if (ravine(x, dz) > 0.35 && dz > -40 && dz < 60) return false;
            return y > -30 && y < 78 && steep(x, z) < 0.95 && fbm2(x * 0.018, z * 0.018, { seed: 23 }) > 0.36;
          },
        }));
      },
    },
    {
      label: 'Snowfall',
      run(ctx) {
        ctx.add(createParticles({ count: ctx.lowPower ? 450 : 1100, box: [230, 90, 230], center: [10, 44, 20], color: 0xf2f6ff, size: 0.95, opacity: 0.85, velocity: [1.6, -5.5, 0.6], sway: 1.3, seed: 3 }));
        ctx.add(createMist({ size: 760, y: -20, layers: ctx.lowPower ? 1 : 2, spacing: 6, color: 0xa9b6dc, opacity: 0.42, scale: 2.4, speed: 0.008, center: [10, 170] }));
      },
    },
  ],
};
