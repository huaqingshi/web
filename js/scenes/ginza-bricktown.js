// GINZA BRICKTOWN — Tokyo around 1882, at dusk. The main street of Ginza, rebuilt in red brick
// after the fire of 1872: colonnades, gas lamps being lit, willows, rickshaws, a horse tram,
// telegraph wires, and a crowd in kimono and frock coats. Warm lamplight against a blue evening.
//
// info = page text · atmosphere = mood · camera = start view · steps = build list (one per component)
// The street runs along Z (the camera looks toward -Z, into the afterglow); x = 0 is its centre line.
import * as THREE from 'three';
import { createFujiMountain } from '../components/FujiMountain.js';
import { createGinzaWillows } from '../components/GinzaWillows.js';
import { createCastleTown } from '../components/CastleTown.js';
import { createGinzaStreet } from '../components/GinzaStreet.js';
import { createGinzaBuildings } from '../components/GinzaBuildings.js';
import { createClockTurret } from '../components/GinzaClockTurret.js';
import { createTownLights } from '../components/GinzaBackdrop.js';
import { createGasLamps, createLamplighter } from '../components/GinzaGasLamps.js';
import { createTelegraphLine } from '../components/GinzaTelegraph.js';
import { createRickshaws } from '../components/GinzaRickshaw.js';
import { createHorseTram } from '../components/GinzaHorseTram.js';
import { createStreetPeople } from '../components/GinzaPeople.js';

// --- the plan of the street (edit these to rearrange it) --------------------------------------
const ROAD = 7.4, FRONT = 13.4;                    // half-width of the roadway; distance to the building line
const Z0 = 120, Z1 = -184;                         // the two ends of the street
const CROSS = [-28, -112], CROSS_W = 10;           // cross streets
const TRACKS = [-1.9, 1.9];                        // tram tracks (traffic keeps left)
const KERB = 8.5;                                  // the line of lamps and willows
const HORIZON = 0x7a6490;

// Each block is a row of buildings: [frontage in metres, options]. Signs read right-to-left.
const BLOCKS = {
  west: [
    { from: Z0, lots: [[16, { sign: '洋傘' }], [14, { sign: '舶來品', stucco: true }], [18, { sign: '洋服店', kanban: '洋服' }], [20, { sign: '牛鍋', kanban: '牛肉' }],
      [17, { sign: '書林', tint: 0xe6d2c8 }], [22, { sign: '寫眞館', kanban: '寫眞' }], [18, { sign: '煙草', stucco: true, kanban: '煙草' }], [18, { sign: '藥舗', kanban: '藥' }]] },
    { from: -33, lots: [[19, { sign: '西洋料理', kanban: '洋食' }], [18, { sign: '眼鏡', tint: 0xf0d8cc }], [20, { sign: '唐物店', shop: false }], [17, { sign: '麺麭', kanban: 'パン' }]] },
    { from: -117, lots: [[22, { sign: '洋酒' }], [23, { sign: '銀行', stucco: true }], [22, { sign: '帽子' }]] },
  ],
  east: [
    { from: Z0, lots: [[15, { sign: '靴' }], [15, { sign: '陶器', shop: false }], [20, { sign: '洋酒', kanban: '麦酒' }], [17, { sign: '帽子', kanban: '帽子', tint: 0xecd6cc }],
      [19, { sign: '麺麭', kanban: 'パン', stucco: true }], [22, { sign: '日報社', kanban: '新聞', kind: 'news', lit: 0.9 }], [16, { sign: '靴店', kanban: '靴' }], [19, { sign: '洋燈', kanban: 'ランプ' }]] },
    { from: -33, lots: [[17, { sign: '時計店', kanban: '時計', kind: 'clock', lit: 0.7 }], [21, { sign: '筆墨', tint: 0xe8d4c6 }], [18, { sign: '呉服', stucco: true }], [18, { sign: '洋服' }]] },
    { from: -117, lots: [[24, { sign: '洋品店' }], [21, { sign: '藥種' }], [22, { sign: '書肆' }]] },
  ],
};
function buildLots() {
  const lots = [];
  for (const [name, side] of [['west', -1], ['east', 1]]) {
    for (const block of BLOCKS[name]) {
      let z = block.from;
      block.lots.forEach(([w, opts], i) => {
        const ends = [];
        if (i === 0) ends.push(side);                                   // the end wall facing the camera's end of the street
        if (i === block.lots.length - 1) ends.push(-side);              // ... and the far end
        lots.push({ side, z0: z, z1: z - w, ends, ...opts });
        z -= w;
      });
    }
  }
  return lots;
}
const LOTS = buildLots();
const NEWS = LOTS.find((l) => l.kind === 'news'), CLOCK = LOTS.find((l) => l.kind === 'clock');

// a row of things along the kerb every `step` metres, nudged clear of the cross streets
function along(from, step, to = Z1 + 8) {
  const out = [];
  for (let z = from; z > to; z -= step) {
    const c = CROSS.find((k) => Math.abs(z - k) < CROSS_W / 2 + 1.5);
    out.push(c === undefined ? z : c + (z > c ? 1 : -1) * (CROSS_W / 2 + 2));
  }
  return out;
}
const LAMPS = [...along(118, 18).map((z) => [-KERB, z]), ...along(109, 18).map((z) => [KERB, z])];
const lampAt = (x, z) => LAMPS.findIndex((l) => l[0] === x && l[1] === z);
const DARK = [lampAt(-KERB, 28), lampAt(-KERB, 46), lampAt(KERB, 37), lampAt(KERB, 55)].filter((i) => i >= 0); // not yet lit when the scene opens

const info = {
  title: 'Ginza Bricktown',
  cn: '銀座煉瓦街',
  era: 'Meiji period · c. 1882',
  place: 'Ginza, Tokyo',
  summary: 'Dusk on the main street of Ginza, rebuilt in brick after the fire of 1872. Lamplighters are working along the gas lamps; rickshaws and a horse tram share the roadway; kimono and frock coats mix under the colonnades. This one street was the Meiji government’s advertisement for “civilisation and enlightenment” — and a good place to ask who paid for it.',
  hotspots: [
    {
      title: '“Civilisation and enlightenment”', cn: '文明開化', position: [0, 10.5, -8],
      view: { position: [2.6, 6.4, 46], target: [-2.4, 4.6, -20] },
      text: 'Bunmei kaika — “civilisation and enlightenment” — was the slogan of the 1870s, and Ginza was built to be its shop window. The street lay between Shinbashi, terminus of Japan’s first railway (1872), and the foreign settlement at Tsukiji, so it was the first Tokyo many visitors saw. People came here to look at brick, glass and gaslight, to eat beef and bread, and to try on hats and shoes — often, as the crowd shows, worn with kimono.',
    },
    {
      title: 'After the fire: Waters’s brick town', cn: '煉瓦街', position: [-FRONT + 2.4, 9.8, 24],
      view: { position: [5.6, 3.4, 41], target: [-FRONT, 5.2, 23] },
      text: 'In February 1872 a fire swept Ginza and Tsukiji and destroyed some three thousand houses. The government resolved to rebuild in fireproof brick and gave the design to Thomas Waters, an Irish-born engineer. He laid out a broad avenue with a roadway and separate pavements, lined by two-storey terraces with colonnades in a plain Georgian manner. Finished by 1877, the houses were costly and damp; many stood empty at first, and their occupants soon adapted them to Japanese habits. Almost all were lost in the earthquake of 1923.',
    },
    {
      title: 'Gaslight, rickshaw, horse tram', cn: '瓦斯燈・人力車・鉄道馬車', position: [KERB, 5.6, 19],
      view: { position: [-1.6, 2.5, 34], target: [7, 3.5, 13] },
      text: 'Three new machines of the street. Gas lamps were lit along this avenue in 1874, each one by a lamplighter at dusk. The rickshaw (jinrikisha), devised in Tokyo around 1869–70, spread with astonishing speed: within a few years tens of thousands worked the city, and it was soon exported across Asia. From 1882 horse-drawn trams ran on rails from Shinbashi through Ginza to Nihonbashi. Overhead run the telegraph wires that had linked Tokyo with Yokohama since about 1870.',
    },
    {
      title: 'Newspapers and a reading public', cn: '新聞', position: [FRONT - 1, 12, (NEWS.z0 + NEWS.z1) / 2],
      view: { position: [-6.2, 3.4, 37], target: [FRONT, 5.6, 20] },
      text: 'Ginza became Tokyo’s newspaper quarter. Dailies founded in the 1870s — the Tokyo Nichinichi, the Yūbin Hōchi, the Chōya, the Yomiuri — set up offices here, close to the ministries, the telegraph and the station, and posted each day’s edition outside for passers-by. Their editorials carried the Freedom and People’s Rights movement’s demand for a constitution and an elected assembly. The government answered in 1875 with a Press Ordinance and a Libel Law, under which editors were fined and jailed.',
    },
    {
      title: 'Who paid for it?', cn: '地租改正', position: [-40, 17, -80],
      view: { position: [40, 44, 44], target: [-26, 0, -44] },
      text: 'Step back, and the brick avenue is a thin strip in a city still built of wood. Meiji’s railways, arsenals, schools and show streets were paid for largely by farmers. The Land Tax Reform of 1873 fixed the tax at 3 per cent of the assessed value of land, payable in cash whatever the harvest, and in the 1870s it supplied the great bulk of government revenue. Rural protests forced a cut to 2.5 per cent in 1877; in the deflation of the 1880s many smallholders lost their land and became tenants.',
    },
  ],
};

export default {
  id: 'ginza-bricktown',
  info,

  atmosphere: {
    exposure: 1.2,
    fog: { color: 0x5a5682, density: 0.0052 },
    sky: { top: 0x101d52, horizon: HORIZON, bottom: 0x1c1d2e, sunColor: 0xffb070, sunGlow: 1.0, curve: 0.34, haze: 0xf09a62, hazeAmount: 0.8 },
    hemi: { sky: 0x8296dc, ground: 0x5a4a52, intensity: 1.7 },
    sun: { color: 0xff9a5c, intensity: 1.0, position: [52, 15, -180], shadowSize: 120, shadowMap: 2048 }, // the last light, low down the street
    grade: { color: '#2b3f8f', opacity: 0.1 },
    bloom: { strength: 0.95, threshold: 0.6, knee: 0.25, radius: 1.15, saturation: 1.08 },             // gas lamps, shop windows, the clock
  },

  camera: {
    position: [3.2, 4.6, 52], target: [-3.6, 4.4, -16], fov: 50, near: 0.3, far: 1700,
    minDistance: 6, maxDistance: 170, maxPolar: Math.PI / 2 - 0.02, autoRotate: 0,
  },

  // first-person walk mode: where you start and what you face (see js/core/walk.js)
  walk: { start: [5.6, 2, 44], look: [-3, 4.5, -20] }, // in the roadway, looking up the street

  // what you hear (see js/core/audio.js): shamisen answered by a Western piano — the old city meeting the new; the evening crowd
  sound: {
    music: { root: 52, scale: 'hirajoshi', tempo: 66, pad: 'warm', lead: 'shamisen', answer: 'piano', density: 0.65 },
    ambience: { crowd: 0.2 },
    steps: 'stone',
  },

  steps: [
    {
      label: 'Paving the avenue',
      run(ctx) {
        ctx.add(createGinzaStreet({ z0: Z0, z1: Z1, road: ROAD, walk: FRONT, cross: CROSS, crossWidth: CROSS_W, tracks: TRACKS }));
      },
    },
    {
      label: 'Laying brick on brick',
      run(ctx) {
        ctx.add(createGinzaBuildings({ lots: LOTS, front: FRONT, detail: !ctx.lowPower }));
        const turret = createClockTurret({ size: 3.6, height: 8.5 });
        turret.position.set(FRONT + 2.2, 8.1, CLOCK.z0 - 2.4);            // on the street corner of the clockmaker's shop
        ctx.add(turret);
      },
    },
    {
      label: 'The old city beyond',
      run(ctx) {
        const blocks = [], areas = [];
        for (const s of [-1, 1]) for (const [a, b] of [[30, 58], [62, 90]]) {
          for (let z = 128; z > -190; z -= 34) blocks.push(s > 0 ? { x0: a, x1: b, z0: z - 28, z1: z } : { x0: -b, x1: -a, z0: z - 28, z1: z });
          areas.push(s > 0 ? { x0: a, x1: b + 40, z0: -200, z1: 130 } : { x0: -b - 40, x1: -a, z0: -200, z1: 130 });
        }
        ctx.add(createCastleTown({ blocks, max: ctx.lowPower ? 170 : 340, wall: 0x5a4a3c, roof: 0x4a5058, seed: 12 }));
        ctx.add(createTownLights({ areas, count: ctx.lowPower ? 80 : 180, size: 4.5 }));
        const fuji = createFujiMountain({
          height: 150, radius: 330, segments: 48, rings: 16, color: 0x3d4372, shade: 0x2d3160, snow: 0xd9b0a8,
          haze: HORIZON, hazeTop: 0.5, sunDir: ctx.atmo.sunDir, sunColor: 0xff9a6a,
        });
        fuji.position.set(340, -12, -1150);
        ctx.add(fuji);
      },
    },
    {
      label: 'Planting willows, stringing wires',
      run(ctx) {
        const trees = [];
        const rows = [...along(109, 18).map((z) => [-KERB - 0.2, z]), ...along(100, 18).map((z) => [KERB + 0.2, z])];
        rows.forEach(([x, z], i) => { if ((!ctx.lowPower || i % 2 === 0) && Math.hypot(x - 3.2, z - 52) > 9) trees.push([x, z, 0.98 + ((i * 7) % 5) * 0.05, i * 1.7]); });
        ctx.add(createGinzaWillows({ trees, strands: ctx.lowPower ? 80 : 130 }));
        ctx.add(createTelegraphLine({ poles: along(64, 36, Z1).map((z) => [KERB - 0.75, z]) }));
      },
    },
    {
      label: 'Lighting the gas',
      run(ctx) {
        const lamps = ctx.add(createGasLamps({ lamps: LAMPS, dark: DARK }));
        ctx.add(createLamplighter({ lamps, x: -KERB, from: 20, to: 96, order: [lampAt(-KERB, 28), lampAt(-KERB, 46)], side: 1 }));
        ctx.add(createLamplighter({ lamps, x: KERB, from: 22, to: 96, order: [lampAt(KERB, 37), lampAt(KERB, 55)], side: -1 }));
        // a few real lights near the camera; every other lamp is painted light only
        const real = (ctx.lowPower ? [[-KERB, 10]] : [[-KERB, 10], [KERB, 19], [-KERB, 28]]).map(([x, z]) => {
          const light = new THREE.PointLight(0xffb060, 0, 30, 2);
          light.position.set(x + Math.sign(-x) * 0.6, lamps.userData.height - 0.3, z);
          ctx.add(light);
          return { light, i: lampAt(x, z) };
        });
        ctx.onUpdate((t) => { for (const { light, i } of real) light.intensity = 46 * lamps.userData.level[i] * (0.94 + 0.06 * Math.sin(t * 9 + i)); });
      },
    },
    {
      label: 'Rickshaws and the horse tram',
      run(ctx) {
        ctx.add(createRickshaws({ count: ctx.lowPower ? 3 : 6, lanes: [{ x: -5.3, dir: -1 }, { x: 5.3, dir: 1 }], z0: Z0 - 2, z1: Z1 + 6 }));
        ctx.add(createHorseTram({ x: TRACKS[0], dir: -1, z0: Z0 - 4, z1: Z1 + 4, start: 0.37 }));
        if (!ctx.lowPower) ctx.add(createHorseTram({ x: TRACKS[1], dir: 1, z0: Z0 - 4, z1: Z1 + 4, start: 0.3, color: 0x6a2420 }));
      },
    },
    {
      label: 'The evening crowd',
      run(ctx) {
        const lanes = [];
        for (const s of [-1, 1]) for (const x of [9.7, 12.1]) lanes.push({ x: s * x, z0: Z0 - 3, z1: Z1 + 5 });
        const mid = (NEWS.z0 + NEWS.z1) / 2;
        ctx.add(createStreetPeople({
          lanes, walkers: ctx.lowPower ? 18 : 40,
          standing: [ // readers at the newspaper board, and a few knots of talkers
            [FRONT - 1.5, mid - 5.2, Math.PI / 2, 0], [FRONT - 1.6, mid - 4.3, Math.PI / 2, 2], [FRONT - 1.4, mid - 3.5, Math.PI / 2 + 0.2, 1],
            [-9.4, 33.5, 0.6, 0], [-8.9, 34.4, 3.6, 2], [9.3, 6, -2.2, 1], [9.9, 5.2, 0.8, 3], [-9.2, -6, 1.2, 1], [-9.9, -5.2, -2, 0],
          ],
        }));
      },
    },
  ],
};
