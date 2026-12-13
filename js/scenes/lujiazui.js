// THE LUJIAZUI SKYLINE — Shanghai in the 2020s, seen from the Bund promenade across the Huangpu at
// blue hour: the Oriental Pearl, Jin Mao, the World Financial Center and the Shanghai Tower, LED
// façades, cruise boats and sand barges, and the old Bund lamps in the foreground.
// (The same river as the 1930 Bund scene, looking the other way, a century later.)
//
// info = page text · atmosphere = mood · camera = start view · steps = build list (one per component)
import * as THREE from 'three';
import { createMist } from '../core/atmosphere.js';
import { createWater } from '../components/Water.js';
import { createBundStars } from '../components/BundStars.js';
import { createBundStreetlamps } from '../components/BundStreetlamps.js';
import { createBundReflections } from '../components/BundReflections.js';
import { createBundBuilding } from '../components/BundBuildings.js';
import { createClockTower } from '../components/ClockTower.js';
import { glassMaterial } from '../components/LujiazuiGlass.js';
import { createShanghaiTower, createFinancialCenter, createJinMao, createOrientalPearl } from '../components/LujiazuiTowers.js';
import { createLujiazuiSkyline, createConstructionSite, createOldWharf } from '../components/LujiazuiSkyline.js';
import { createLujiazuiPromenade } from '../components/LujiazuiPromenade.js';
import { createLujiazuiBoats } from '../components/LujiazuiBoats.js';

// Layout: the river runs along X. Pudong lies beyond z = SHORE (−Z); the Bund promenade starts at
// z = EDGE (+Z). Towers are drawn at about 1 unit = 5 m; the promenade in front is at human scale.
const SHORE = -10, GROUND = 1.6, EDGE = 100, DECK = 3;
const PEARL = [-58, -60], JINMAO = [30, -118], SWFC = [60, -150], TOWER = [92, -126], SITE = [128, -66], WHARF = [106, SHORE - 16];
const SKY = { top: 0x168aa6, horizon: 0xc04a84 };

const info = {
  title: 'The Lujiazui Skyline',
  cn: '陸家嘴',
  era: '2020s · People’s Republic of China',
  place: 'Shanghai, looking east from the Bund',
  summary: 'Blue hour on the Bund promenade, looking across the Huangpu at Lujiazui, the financial district of Pudong. In 1990 this bank was wharves, warehouses and fields. Within a single generation it became the most recognisable skyline in China — the showpiece of the reform era, built facing the treaty-port waterfront of the scene before.',
  hotspots: [
    {
      title: 'Before 1990', cn: '浦東 · 開發以前', position: [WHARF[0] + 30, 13, WHARF[1]],
      view: { position: [92, 8, 44], target: [WHARF[0] + 26, 9, WHARF[1] - 6] },
      text: 'Until 1990 Pudong — literally “east of the Huangpu” — was Shanghai’s back yard: wharves, godowns, shipyards and factories along the river, villages and vegetable fields behind. Most people crossed by ferry; the first bridge over the Huangpu in the city proper, the Nanpu Bridge, opened only in 1991. A local saying ran: “better a bed in Puxi than a room in Pudong.” A few brick warehouses and dock cranes survive along the riverside as reminders.',
    },
    {
      title: 'The 1990 decision', cn: '浦東開發開放', position: [PEARL[0], 64, PEARL[1]],
      view: { position: [-8, 11, 128], target: [PEARL[0], 28, PEARL[1]] },
      text: 'In April 1990, less than a year after the Tiananmen crackdown had put reform in doubt, Beijing announced that Pudong would be developed and opened to foreign investment. Deng Xiaoping, who had launched “reform and opening” in 1978, pressed the project and said during his 1992 southern tour that not opening Shanghai sooner had been his mistake. Lujiazui was made a finance and trade zone. The Oriental Pearl TV Tower (1994, 468 m) was its first landmark.',
    },
    {
      title: 'Joining the world economy', cn: '入世 · 2001', position: [SWFC[0] + 4, 104, SWFC[1] + 10],
      view: { position: [42, 10, 128], target: [SWFC[0] + 8, 32, SWFC[1] + 14] },
      text: 'Three towers mark three decades: the pagoda-tiered Jin Mao (1999, 421 m), the Shanghai World Financial Center (2008, 492 m) and the twisting Shanghai Tower (2015, 632 m), China’s tallest building. Between the first and the second, in December 2001, China joined the World Trade Organization after fifteen years of negotiation. Exports multiplied several times over in the decade that followed; by 2010 China was the world’s largest exporter and second-largest economy, and Shanghai its busiest container port.',
    },
    {
      title: 'The people who built it', cn: '農民工', position: [SITE[0], 52, SITE[1]],
      view: { position: [78, 14.5, 32], target: [SITE[0] - 2, 24, SITE[1]] },
      text: 'The skyline was built largely by migrant workers from the countryside (nongmingong) — close to 300 million people nationwide by the 2020s. Under the household registration (hukou) system they remain registered in their home villages, so access to city schools, health insurance and pensions has been limited even after decades of urban work. In the 2020 census roughly four in ten of Shanghai’s 25 million residents were migrants without a Shanghai hukou.',
    },
    {
      title: 'Looking back at the Bund', cn: '外灘 · 一江兩岸', position: [-8, 10, EDGE + 6],
      view: { position: [8, 12, 44], target: [-6, 15, EDGE + 70] },
      text: 'Turn round and the 1920s banks of the Bund are still there, floodlit gold — now a heritage backdrop and a viewing platform. Compare the scene before: in 1930 the capital and the power sat on this bank, under foreign administration, and Pudong was the dark shore. A century later the lights face the other way. The skyline opposite was planned to be read against this one, as the answer of a sovereign, wealthy China to the treaty-port waterfront.',
    },
  ],
};

export default {
  id: 'lujiazui',
  info,

  atmosphere: {
    exposure: 1.05,
    fog: { color: 0x2e2654, density: 0.0013 },
    sky: { top: SKY.top, horizon: SKY.horizon, bottom: 0x2a1c40, sunColor: 0xff8fa8, sunGlow: 0.12, stars: 0, curve: 0.26 },
    hemi: { sky: 0x6474c0, ground: 0x30203a, intensity: 1.05 },
    // not the sun (it has set behind us): the warm floodlighting that washes the Bund's façades
    sun: { color: 0xffb46e, intensity: 1.5, position: [24, 30, -200], target: [0, 0, EDGE], shadow: false },
    grade: { color: '#40206a', opacity: 0.08 },
    bloom: { strength: 0.9, threshold: 0.66, knee: 0.22, radius: 1 },
  },

  camera: {
    position: [-30, 9.5, 134], target: [10, 32, -120], fov: 42, near: 0.5, far: 1900,
    minDistance: 40, maxDistance: 290, maxPolar: 1.67, autoRotate: 0.035,
  },

  // first-person walk mode: where you start and what you face (see js/core/walk.js)
  walk: { start: [-12, 6, 112], look: [10, 30, -120] }, // on the Bund promenade, looking across the river

  // what you hear (see js/core/audio.js): pulsing piano over glassy synths; the river and the hum of the city
  sound: {
    music: { root: 52, scale: 'dorian', tempo: 88, pad: 'glass', lead: 'piano', style: 'arp', density: 0.7 },
    ambience: { water: 0.15, hum: 0.3, horn: 0.4 },
    steps: 'stone',
  },

  steps: [
    {
      label: 'Dusk over the Huangpu',
      run(ctx) {
        ctx.add(createBundStars({ count: ctx.lowPower ? 90 : 170, opacity: 0.55, size: 2.2 }));
        ctx.add(createWater({
          size: 1500, segments: ctx.lowPower ? 50 : 96, level: 0, deep: 0x0b1230, shallow: 0x1f2452, sky: 0x8a4a86,
          sunDir: ctx.atmo.sunDir, sunColor: 0xff9ab0, waveHeight: 0.16, opacity: 0.97, glint: 0.45,
        }));
      },
    },
    {
      label: 'Raising Pudong',
      run(ctx) {
        const glass = glassMaterial({ skyTop: SKY.top, skyHorizon: SKY.horizon, afterglow: 0xff9a8a });
        ctx.state.glass = glass;
        const tops = [[...PEARL, 94], [...JINMAO, 84], [...SWFC, 98], [...TOWER, 126]].map(([x, z, h]) => [x, GROUND + h + 0.6, z]);
        const skyline = createLujiazuiSkyline({
          material: glass, shoreZ: SHORE, ground: GROUND, count: ctx.lowPower ? 44 : 78, lights: ctx.lowPower ? 110 : 260,
          keepOut: [[...PEARL, 17], [...JINMAO, 11], [...SWFC, 13], [...TOWER, 15], [...SITE, 14], [WHARF[0] + 30, WHARF[1], 40]],
          screens: [
            { x: -36, z: -36, width: 17, depth: 8, height: 37, color: 0xffc040, tint: 0xffe0a0 },
            { x: -11, z: -38, width: 13, depth: 9, height: 43, color: 0x40c8ff, tint: 0xa8c8ff },
          ],
          beacons: tops,
        });
        ctx.add(skyline);
        ctx.state.streaks = skyline.userData.streaks;
      },
    },
    {
      label: 'The Oriental Pearl',
      run(ctx) {
        const pearl = createOrientalPearl({ material: ctx.state.glass });
        pearl.position.set(PEARL[0], GROUND, PEARL[1]);
        ctx.add(pearl);
      },
    },
    {
      label: 'Three supertall towers',
      run(ctx) {
        const jm = createJinMao({ material: ctx.state.glass });
        jm.position.set(JINMAO[0], GROUND, JINMAO[1]);
        const wfc = createFinancialCenter({ material: ctx.state.glass });
        wfc.position.set(SWFC[0], GROUND, SWFC[1]);
        wfc.rotation.y = 0.12;
        const st = createShanghaiTower({ material: ctx.state.glass });
        st.position.set(TOWER[0], GROUND, TOWER[1]);
        ctx.add(jm); ctx.add(wfc); ctx.add(st);
      },
    },
    {
      label: 'A tower going up, and the old wharf',
      run(ctx) {
        const site = createConstructionSite({ material: ctx.state.glass, sparks: !ctx.lowPower });
        site.position.set(SITE[0], GROUND, SITE[1]);
        ctx.add(site);
        const wharf = createOldWharf({ material: ctx.state.glass });
        wharf.position.set(WHARF[0], GROUND, WHARF[1]);
        ctx.add(wharf);
      },
    },
    {
      label: 'The Bund promenade',
      run(ctx) {
        ctx.add(createLujiazuiPromenade({ edgeZ: EDGE, height: DECK, people: ctx.lowPower ? 16 : 34 }));
        const lamps = [];
        for (let x = -190; x <= 190; x += 19) lamps.push([x, DECK, EDGE + 2.4]);
        if (!ctx.lowPower) for (let x = -171; x <= 180; x += 38) lamps.push([x, DECK, EDGE + 27]);
        ctx.add(createBundStreetlamps({ positions: lamps, height: 5.6, haloSize: 6, haloOpacity: 0.8, pool: 15, poolOpacity: 0.34 }));
        ctx.state.lamps = lamps;
        // real light where the visitor stands (the lamps themselves are only glowing globes)
        for (const x of ctx.lowPower ? [-34] : [-56, -12]) {
          const l = new THREE.PointLight(0xffc48a, 170, 48, 2);
          l.position.set(x, DECK + 6.5, EDGE + 5);
          ctx.scene.add(l);
        }
      },
    },
    {
      label: 'River traffic',
      run(ctx) {
        const boats = [
          { kind: 'cruise', x: -120, z: 26, dir: 1, speed: 5.2, color: 0xff6ac8, scale: 1.25 },
          { kind: 'cruise', x: 60, z: 48, dir: -1, speed: 4.4, color: 0x5ad0ff, scale: 1.1 },
          { kind: 'barge', x: -30, z: 14, dir: -1, speed: 2.6, scale: 1.3 },
          { kind: 'barge', x: 150, z: 62, dir: 1, speed: 2.2, scale: 1.0 },
          { kind: 'cruise', x: 210, z: 72, dir: 1, speed: 3.8, color: 0xffc860, scale: 0.9 },
          { kind: 'barge', x: -210, z: 38, dir: 1, speed: 2.9, scale: 1.2 },
          { kind: 'cruise', x: -260, z: 8, dir: -1, speed: 4.8, color: 0x8affc0, scale: 1.3 },
        ];
        ctx.add(createLujiazuiBoats({ boats: ctx.lowPower ? boats.slice(0, 4) : boats, range: [-340, 340] }));
      },
    },
    {
      label: 'The old Bund behind you',
      run(ctx) {
        // north is to the left (−X) when you face Pudong; these stand behind the camera's first position
        const ROW = [
          { x: 104, width: 22, depth: 20, height: 24, floors: 6, bays: 7, stone: 0xb0a48c, lit: 0.6, turrets: { count: 1, width: 6, height: 4 } },
          { x: 66, width: 44, depth: 24, height: 19, floors: 5, bays: 15, stone: 0xbcb29c, lit: 0.7, portico: { columns: 6, width: 0.3, height: 0.62 }, attic: { width: 0.36, height: 5.5 }, dome: { radius: 7.6, drum: 3.6 } }, // the old bank
          null, // the Custom House
          { x: -6, width: 19, depth: 20, height: 22, floors: 6, bays: 6, stone: 0xb4a890, lit: 0.6, pilasters: 2 },
          { x: -28, width: 18, depth: 22, height: 23, floors: 6, bays: 7, stone: 0x9a5444, lit: 0.7, bands: 0xd8ccb4, turrets: { count: 2, width: 4, height: 4, roofColor: 0x5a3a30 } },
          { x: -58, width: 25, depth: 30, height: 30, floors: 9, bays: 8, stone: 0xb6ac98, lit: 0.7, cornice: false, tower: { z: 8, width: 13.5, height: 15, floors: 4, steps: 2, roof: 'pyramid', roofHeight: 11, roofColor: 0x3f8468 } },
          { x: -92, width: 26, depth: 22, height: 24, floors: 7, bays: 9, stone: 0xaea28c, lit: 0.5 },
        ];
        const FRONT = EDGE + 76, list = ctx.lowPower ? ROW.filter((r, i) => !r || i === 1 || i === 5) : ROW;
        list.forEach((cfg, i) => {
          if (!cfg) return;
          const b = createBundBuilding({ ...cfg, seed: i + 11 });
          b.position.set(cfg.x, DECK - 1.6, FRONT + (cfg.depth ?? 18) / 2);
          b.rotation.y = Math.PI;
          ctx.add(b);
        });
        const k = 2.3, ch = createClockTower({ stone: 0xb8ae98 });
        ch.scale.setScalar(k);
        ch.position.set(24, DECK - 1.6, FRONT + 4.5 * k + 2);
        ch.rotation.y = Math.PI;
        ctx.add(ch);
      },
    },
    {
      label: 'Spilling light on the water',
      run(ctx) {
        const far = [
          ...(ctx.state.streaks ?? []),
          { x: PEARL[0], z: PEARL[1], color: 0xff4fb4, width: 9, length: 105, strength: 0.62 },
          { x: JINMAO[0], z: JINMAO[1], color: 0xffd08a, width: 7, length: 96, strength: 0.42 },
          { x: SWFC[0], z: SWFC[1], color: 0x9fc8ff, width: 6, length: 90, strength: 0.26 },
          { x: TOWER[0], z: TOWER[1], color: 0xdfeaff, width: 8, length: 108, strength: 0.4 },
          { x: SITE[0], z: SITE[1], color: 0xffe2a8, width: 5, length: 60, strength: 0.22 },
          { x: WHARF[0] + 30, z: WHARF[1], color: 0xffb060, width: 30, length: 40, strength: 0.14 },
        ];
        ctx.add(createBundReflections({ lights: far, edgeZ: SHORE + 0.6 }));
        // the promenade lamps, seen from the river
        const near = (ctx.state.lamps ?? []).filter(([, , z]) => z < EDGE + 10).map(([x]) => ({ x, z: EDGE - 0.6, color: 0xffc98a, width: 1.8, length: 34, strength: 0.5 }));
        ctx.add(createBundReflections({ lights: near, edgeZ: null }));
      },
    },
    {
      label: 'Evening haze',
      run(ctx) {
        ctx.add(createMist({ size: 900, y: 1.3, layers: ctx.lowPower ? 1 : 2, spacing: 2.6, color: 0x9a7ac0, opacity: 0.1, scale: 2.4, speed: 0.01, center: [0, 40] }));
        // Keep the visitor on the river side while they look at Pudong (no flying through the towers),
        // and let the slow automatic drift pan back and forth instead of circling. Looking back at
        // the Bund (target on the +Z side) is left free.
        const SWING = [-0.5, 0.22], LIMIT = [-0.85, 0.7];
        let last = null;
        ctx.onUpdate(() => {
          const c = ctx.controls, cam = ctx.camera;
          if (c.target.z > 20) { last = null; return; }
          const dx = cam.position.x - c.target.x, dz = cam.position.z - c.target.z, az = Math.atan2(dx, dz);
          if (c.autoRotate && last !== null && ((az > SWING[1] && az > last) || (az < SWING[0] && az < last))) c.autoRotateSpeed = -c.autoRotateSpeed;
          last = az;
          const lim = Math.min(LIMIT[1], Math.max(LIMIT[0], az));
          if (lim !== az) {
            const r = Math.hypot(dx, dz);
            cam.position.x = c.target.x + Math.sin(lim) * r;
            cam.position.z = c.target.z + Math.cos(lim) * r;
            cam.lookAt(c.target);
          }
        });
      },
    },
  ],
};
