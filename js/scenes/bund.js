// THE BUND — Shanghai's treaty-port waterfront on a night around 1930, seen from across the
// Huangpu River: banks and trading houses, the Custom House clock, trams, junks and a steamer.
//
// info = page text · atmosphere = mood · camera = start view · steps = build list (one per component)
import * as THREE from 'three';
import { createMist, createGlow } from '../core/atmosphere.js';
import { createWater } from '../components/Water.js';
import { createClockTower } from '../components/ClockTower.js';
import { createBundBuilding } from '../components/BundBuildings.js';
import { createBundBackdrop } from '../components/BundBackdrop.js';
import { createBundQuay } from '../components/BundQuay.js';
import { createBundStreetlamps } from '../components/BundStreetlamps.js';
import { createBundTraffic } from '../components/BundTraffic.js';
import { createBundJunk } from '../components/BundJunk.js';
import { createBundSampans } from '../components/BundSampans.js';
import { createBundSteamer } from '../components/BundSteamer.js';
import { createBundReflections } from '../components/BundReflections.js';
import { createBundNeon } from '../components/BundNeon.js';
import { createBundStars } from '../components/BundStars.js';
import { createBundBuoys } from '../components/BundBuoys.js';

// Layout: the river runs along X; the quay wall is at z = EDGE and the city lies behind it (−Z).
const EDGE = -8, QUAY = 2.4, FRONT = -36.5; // FRONT = building line
const CUSTOM_X = 11, HSBC_X = -32, SASSOON_X = 111;

// The waterfront, south (left) to north (right). Each row is one building — edit freely.
const ROW = [
  { x: -137, width: 24, depth: 20, height: 21, floors: 6, bays: 8, stone: 0x7f7a72, lit: 0.35, pilasters: 2 },
  { x: -111, width: 22, depth: 20, height: 26, floors: 7, bays: 8, stone: 0x8f887c, lit: 0.45, turrets: { count: 1, width: 6, height: 4 } },
  { x: -88, width: 20, depth: 20, height: 19, floors: 5, bays: 7, stone: 0xa39a88, lit: 0.6, portico: { columns: 6, width: 0.5, height: 0.5 }, turrets: { count: 2, width: 4, height: 4.5, roofColor: 0x5a4a40 } }, // club
  { x: -67, width: 18, depth: 20, height: 24, floors: 6, bays: 6, stone: 0x8a857c, lit: 0.4, tower: { x: 5.5, z: 6.5, width: 5.5, height: 6, floors: 2, steps: 1, roof: 'cupola' } },
  { x: HSBC_X, width: 46, depth: 24, height: 19, floors: 5, bays: 15, stone: 0x9a968c, lit: 0.5, portico: { columns: 6, width: 0.3, height: 0.62 }, attic: { width: 0.36, height: 5.5 }, dome: { radius: 7.6, drum: 3.6 } }, // the bank
  null, // ← the Custom House (ClockTower) stands here
  { x: 41, width: 19, depth: 20, height: 22, floors: 6, bays: 6, stone: 0x857f76, lit: 0.4, pilasters: 2 },
  { x: 61, width: 16, depth: 20, height: 32, floors: 9, bays: 5, stone: 0x8d8980, lit: 0.55, turrets: { count: 2, width: 4.4, height: 5 } },                 // newspaper building
  { x: 80.5, width: 18, depth: 22, height: 23, floors: 6, bays: 7, stone: 0x7c3f33, lit: 0.6, bands: 0xbdb4a2, turrets: { count: 2, width: 4, height: 4, roofColor: 0x5a3a30 } }, // red-brick hotel
  { x: SASSOON_X, width: 25, depth: 30, height: 30, floors: 9, bays: 8, stone: 0x8e8a80, lit: 0.6, cornice: false, tower: { z: 8, width: 13.5, height: 15, floors: 4, steps: 2, roof: 'pyramid', roofHeight: 11, roofColor: 0x3f8468 } }, // art-deco tower
  { x: 140, width: 26, depth: 22, height: 24, floors: 7, bays: 9, stone: 0x807b73, lit: 0.35 },
];
const NANJING_ROAD_X = 94; // the gap between the hotel and the art-deco tower

const info = {
  title: 'The Bund',
  cn: '外灘',
  era: 'c. 1930 · Republic of China',
  place: 'Shanghai, the Huangpu River waterfront',
  summary: 'Shanghai’s Bund on a night around 1930, seen from across the Huangpu River. Banks, trading houses and the Custom House line a waterfront that was governed not by China but by the foreign-run International Settlement — the most visible face of the treaty-port system created after the Opium War.',
  hotspots: [
    {
      title: 'A treaty-port waterfront', cn: '通商口岸', position: [-55, QUAY + 7, EDGE - 6],
      view: { position: [-30, 11, 52], target: [-58, 14, FRONT] },
      text: 'The Treaty of Nanjing (1842), which ended the First Opium War, opened Shanghai and four other ports to British trade and residence. A muddy towpath north of the walled Chinese city became the waterfront of the British settlement — the “Bund”, an Anglo-Indian word for an embankment. By the 1920s it was the financial centre of China.',
    },
    {
      title: 'A city under foreign law', cn: '租界 · 治外法權', position: [NANJING_ROAD_X, QUAY + 16, FRONT + 2],
      view: { position: [62, 15, 46], target: [NANJING_ROAD_X + 6, 22, FRONT - 6] },
      text: 'Under the “unequal treaties”, foreigners in China answered to their own consuls’ courts rather than to Chinese law (extraterritoriality). In Shanghai the British and American areas merged in 1863 into the International Settlement, run by a Municipal Council elected by foreign ratepayers, while France kept a separate concession. Chinese residents were the great majority and paid most of the taxes, yet had no seats on the council until 1928; the system ended only in 1943.',
    },
    {
      title: 'The Custom House', cn: '江海關', position: [CUSTOM_X, QUAY + 66, FRONT - 12],
      view: { position: [38, 20, 44], target: [CUSTOM_X, 33, FRONT - 12] },
      text: 'The Custom House, completed in 1927, was the Shanghai headquarters of the Chinese Maritime Customs Service; its clock and chimes were modelled on Big Ben. The Service collected duties for the Chinese government but was run by foreign commissioners — led from 1863 to 1911 by the Ulsterman Robert Hart — and its revenue was pledged to repay China’s foreign loans and indemnities. (The clock here shows your own local time.)',
    },
    {
      title: 'Banks and global finance', cn: '滙豐銀行', position: [HSBC_X, QUAY + 46, FRONT - 12],
      view: { position: [-58, 15, 36], target: [HSBC_X, 19, FRONT - 10] },
      text: 'The domed Hongkong and Shanghai Bank building opened in 1923 and was praised at the time as the finest building between the Suez Canal and the Bering Strait. Founded in 1865 to finance the China trade, the bank dominated foreign exchange, issued loans to Chinese governments and, after 1911, held the Customs revenue. To the north rises an art-deco tower with a green pyramid roof, modelled on Sassoon House (1929), home of the Cathay Hotel.',
    },
    {
      title: 'The river: junks and steamers', cn: '黃浦江', position: [24, 9, 50],
      view: { position: [64, 9, 104], target: [8, 8, 20] },
      text: 'Wooden junks and sampans shared the Huangpu with ocean steamers, and the city behind the stone façades was overwhelmingly Chinese. Shanghai roughly tripled in size between 1900 and 1930, to more than three million people, most of them migrants who worked its docks, cotton mills and shops. In this city of capital and labour the Chinese Communist Party held its first congress in July 1921, in a house in the French Concession.',
    },
  ],
};

export default {
  id: 'bund',
  info,

  atmosphere: {
    exposure: 1.2,
    fog: { color: 0x131b2e, density: 0.0032 },
    sky: { top: 0x04060e, horizon: 0x1f2a46, bottom: 0x0a0f1c, sunColor: 0xbfd0ff, sunGlow: 0.45, stars: 0, curve: 0.5 },
    hemi: { sky: 0x465a90, ground: 0x1c1714, intensity: 0.72 },
    sun: { color: 0x9ab0e0, intensity: 0.95, position: [-90, 130, 150], shadowSize: 190, shadowMap: 2048 }, // moonlight on the façades
    grade: { color: '#1c3a6a', opacity: 0.14 },
    bloom: { strength: 1.3, threshold: 0.5, knee: 0.3, radius: 1.2 }, // night scene: let lamps, lit windows, neon and their reflections glow
  },

  camera: {
    position: [-62, 20, 128], target: [6, 17, FRONT], fov: 42, near: 0.5, far: 1600,
    minDistance: 14, maxDistance: 280, maxPolar: Math.PI / 2 - 0.02, autoRotate: 0.06,
  },

  // first-person walk mode: where you start and what you face (see js/core/walk.js)
  walk: { start: [-6, 4, -11], look: [11, 20, -48] }, // on the quay, facing the Custom House

  // what you hear (see js/core/audio.js): a hotel-lounge piano with a Chinese fiddle; the river, a steamer's horn
  sound: {
    music: { root: 51, scale: 'major', tempo: 70, pad: 'strings', lead: 'piano', answer: 'erhu', density: 0.6 },
    ambience: { water: 0.15, horn: 0.6 },
    steps: 'stone',
  },

  steps: [
    {
      label: 'Flooding the Huangpu',
      run(ctx) {
        ctx.add(createBundStars({ count: ctx.lowPower ? 300 : 520 }));
        ctx.add(createWater({
          size: 1100, segments: ctx.lowPower ? 60 : 100, level: 0, deep: 0x04070e, shallow: 0x0b1524, sky: 0x243352,
          sunDir: ctx.atmo.sunDir, sunColor: 0x9ab0e0, waveHeight: 0.2, opacity: 0.97, glint: 0.5,
        }));
      },
    },
    {
      label: 'Building the embankment',
      run(ctx) { ctx.add(createBundQuay({ edgeZ: EDGE, height: QUAY })); },
    },
    {
      label: 'Raising banks and trading houses',
      run(ctx) {
        ROW.forEach((cfg, i) => {
          if (!cfg) return;
          const b = createBundBuilding({ ...cfg, seed: i + 2 });
          b.position.set(cfg.x, QUAY, FRONT - (cfg.depth ?? 18) / 2);
          ctx.add(b);
        });
      },
    },
    {
      label: 'Winding the Custom House clock',
      run(ctx) {
        const k = 2.3; // the ClockTower component is small; scale it up to Bund size
        const ch = createClockTower({ stone: 0x8b867d });
        ch.scale.setScalar(k);
        ch.position.set(CUSTOM_X, QUAY, FRONT - 4.5 * k - 2);
        // its walls are self-lit; dim them so the building sits in the night like its neighbours
        ch.traverse((o) => { if (o.material?.isMeshBasicMaterial && o.material.map && !o.material.transparent) o.material.color.multiplyScalar(0.5); });
        ctx.add(ch);
      },
    },
    {
      label: 'Filling in the city behind',
      run(ctx) {
        ctx.add(createBundBackdrop({ area: [-230, 230, FRONT - 34, FRONT - 190], y: QUAY, count: ctx.lowPower ? 60 : 110, windows: ctx.lowPower ? 200 : 420 }));
        // the low, dark far bank (Pudong: wharves and godowns) behind the starting camera
        const bank = new THREE.Mesh(new THREE.BoxGeometry(700, 5, 160), new THREE.MeshLambertMaterial({ color: 0x12151c }));
        bank.position.set(0, -1, 300);
        ctx.add(bank);
        ctx.add(createBundBackdrop({ area: [-300, 300, 232, 300], y: 1.5, count: 36, minHeight: 4, maxHeight: 11, windows: 50, seed: 77 }));
        // glow of the city on the haze
        const sky = createGlow(0xff8a48, 560, 0.2);
        sky.material.fog = false;
        sky.position.set(10, 22, FRONT - 120);
        ctx.add(sky);
      },
    },
    {
      label: 'Lighting the street lamps',
      run(ctx) {
        const lamps = [];
        for (let x = -176; x <= 176; x += 16) lamps.push([x, QUAY, EDGE - 9.2]);
        for (let x = -164; x <= 164; x += 24) lamps.push([x + 6, QUAY, FRONT + 1.2]);
        ctx.add(createBundStreetlamps({ positions: lamps }));
        ctx.state.lamps = lamps;
        // three real lights wash the road and the foot of the façades (two on weak machines)
        for (const x of ctx.lowPower ? [-46, 54] : [-78, 4, 86]) {
          const l = new THREE.PointLight(0xffb46a, 360, 96, 2);
          l.position.set(x, QUAY + 9, EDGE - 13);
          ctx.scene.add(l);
        }
      },
    },
    {
      label: 'Starting the trams',
      run(ctx) {
        const roadZ = EDGE - 10 - 7;
        ctx.add(createBundTraffic({
          y: QUAY + 0.06, range: [-215, 215],
          lanes: [
            { z: roadZ - 1.8, dir: 1, kind: 'tram', count: 2, speed: 5 },
            { z: roadZ + 1.8, dir: -1, kind: 'tram', count: 2, speed: 4.4 },
            { z: roadZ - 5, dir: 1, kind: 'car', count: ctx.lowPower ? 3 : 5, speed: 9 },
            { z: roadZ + 5, dir: -1, kind: 'car', count: ctx.lowPower ? 3 : 5, speed: 8 },
          ],
        }));
      },
    },
    {
      label: 'Hanging the neon signs',
      run(ctx) {
        const signs = [
          { text: '大飯店', color: 0xff4a3a, height: 11, at: [NANJING_ROAD_X - 2.4, QUAY + 14, FRONT + 0.7], ry: 0 },
          { text: '百貨公司', color: 0x3dffb4, height: 12, at: [NANJING_ROAD_X + 2.4, QUAY + 14, FRONT - 9], ry: 0 },
          { text: '舞廳', color: 0xff5ab0, height: 6.5, at: [NANJING_ROAD_X - 0.5, QUAY + 8, FRONT - 30], ry: 0 },
          { text: '茶樓', color: 0xffb040, height: 6, at: [-77, QUAY + 9, FRONT - 26], ry: 0 },
        ];
        ctx.state.neon = signs;
        for (const s of signs) {
          const sign = createBundNeon({ text: s.text, color: s.color, height: s.height });
          sign.position.set(...s.at);
          sign.rotation.y = s.ry;
          ctx.add(sign);
        }
      },
    },
    {
      label: 'Mooring junks and a steamer',
      run(ctx) {
        const steamer = createBundSteamer({ waveHeight: 0.2 });
        steamer.position.set(-84, 0, 26);
        steamer.rotation.y = 0.05;
        ctx.add(steamer);

        const junks = [
          { at: [-18, 40], yaw: 0.3, length: 19, masts: 3, sailColor: 0x8a4a32 },
          { at: [34, 58], yaw: -2.8, length: 16, masts: 2, sailColor: 0x7a4a3a },
          { at: [50, 24], yaw: 0.5, length: 20, masts: 3, sailColor: 0x93523a },
          { at: [124, 54], yaw: 2.9, length: 15, masts: 2, sailColor: 0x6e4a3c },
          { at: [-140, 70], yaw: -0.4, length: 17, masts: 3, sailColor: 0x84503a },
        ].slice(0, ctx.lowPower ? 3 : 5);
        const waterLights = [];
        junks.forEach((j, i) => {
          const junk = createBundJunk({ length: j.length, masts: j.masts, sailColor: j.sailColor, seed: i * 1.7 + 0.4 });
          junk.position.set(j.at[0], 0, j.at[1]);
          junk.rotation.y = j.yaw;
          ctx.add(junk);
          junk.updateMatrixWorld(true);
          const p = junk.localToWorld(junk.userData.lantern.clone());
          waterLights.push({ x: p.x, z: p.z, color: 0xffb060, width: 1.6, length: 22, strength: 0.6 });
        });

        const quay = ctx.scene.getObjectByName('BundQuay');
        const sampans = [[-58, 12, 0.2], [-50, 15, 2.9, 0.9], [2, 13, -0.1], [10, 17, 3.3, 1.1], [52, 12, 0.4], [44, 30, 1.2], [-30, 64, -0.6, 1.1], [92, 44, 2.6], [16, 86, 0.9, 1.15], [-70, 52, -2.4], [112, 16, 0.1, 0.9], [-112, 44, 1.9]];
        const fleet = createBundSampans({ boats: sampans.slice(0, ctx.lowPower ? 7 : 12) });
        ctx.add(fleet);
        for (const [x, , z] of fleet.userData.lights()) waterLights.push({ x, z, color: 0xffb868, width: 1.1, length: 13, strength: 0.5 });
        for (const [x, y, z] of quay?.userData.lamps ?? []) {
          const g = createGlow(0xffd09a, 5, 0.9); g.position.set(x, y, z); ctx.add(g);
          waterLights.push({ x, z, color: 0xffc888, width: 1.8, length: 26, strength: 0.7 });
        }
        waterLights.push({ x: -84, z: 31, color: 0xffc070, width: 14, length: 30, strength: 0.22 }); // the steamer's lit decks
        // channel buoys flashing red and green out in the stream
        const buoys = [[-8, 50, 0xff3a2a], [62, 34, 0x3dff8a], [-96, 44, 0x3dff8a], [124, 68, 0xff3a2a]].slice(0, ctx.lowPower ? 2 : 4);
        ctx.add(createBundBuoys({ buoys }));
        for (const [x, z, color] of buoys) waterLights.push({ x, z, color, width: 1.0, length: 9, strength: 0.3 });
        ctx.state.waterLights = waterLights;
      },
    },
    {
      label: 'Spilling light on the water',
      run(ctx) {
        // lights on shore: their streaks begin at the quay wall and run toward the viewer
        const shore = [];
        for (const [x, , z] of ctx.state.lamps ?? []) if (z > FRONT + 6) shore.push({ x, z, color: 0xffc98a, width: 2.1, length: 52, strength: 0.5 });
        for (const cfg of ROW) if (cfg) shore.push({ x: cfg.x, z: FRONT, color: 0xffb060, width: cfg.width * 0.62, length: 78, strength: 0.1 + 0.16 * (cfg.lit ?? 0.5) });
        shore.push({ x: CUSTOM_X, z: FRONT - 12, color: 0xffd9a0, width: 5, length: 110, strength: 0.42 });        // the clock faces
        shore.push({ x: CUSTOM_X, z: FRONT, color: 0xffb870, width: 22, length: 80, strength: 0.2 });
        shore.push({ x: SASSOON_X, z: FRONT - 6, color: 0x7fe0b4, width: 7, length: 95, strength: 0.2 });           // the floodlit copper roof
        for (const s of ctx.state.neon ?? []) shore.push({ x: s.at[0], z: s.at[2], color: s.color, width: 3.2, length: 84, strength: 0.34 });
        ctx.add(createBundReflections({ lights: shore, edgeZ: EDGE + 0.8 }));
        ctx.add(createBundReflections({ lights: ctx.state.waterLights ?? [], edgeZ: null }));
      },
    },
    {
      label: 'River mist',
      run(ctx) {
        ctx.add(createMist({ size: 620, y: 1.4, layers: 2, spacing: 3, color: 0x7f90b8, opacity: 0.13, scale: 2.4, speed: 0.01, center: [0, 110] }));
        ctx.add(createMist({ size: 620, y: 26, layers: 1, color: 0x8a7a80, opacity: 0.07, scale: 2, speed: 0.006, center: [0, -120], seed: 4 }));
      },
    },
  ],
};
