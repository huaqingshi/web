// THE NIGHT MARKET — street food after dark.
//
// An open-air lane under strings of bulbs and red lanterns: two rows of canvas-roofed stalls, steam and
// charcoal smoke, plastic stools, hand-painted signs in Chinese, Japanese and Korean. It is a composite —
// part Taipei, part Osaka, part Seoul — because the food itself has travelled.
//
//   info        text shown on the page: title, summary and the numbered points of interest
//   atmosphere  ALL the mood settings: tone, fog, sky, light, colour grade, glow
//   camera      where the visitor starts and how far they can roam
//   steps       the build list — one entry per component, which also drives the loading bar
import * as THREE from 'three';
import { createParticles, flicker } from '../core/atmosphere.js';
import { createMarketGround, createMarketBackdrop } from '../components/MarketBackdrop.js';
import { createMarketStalls, createMarketSeating, stallFrame, stallPoint, stoolSpot } from '../components/MarketStall.js';
import { createMarketFoods, createFlourSacks } from '../components/MarketFoods.js';
import { createMarketSigns } from '../components/MarketSigns.js';
import { createBulbStrings, createHangingLanterns, createLightPools } from '../components/MarketLights.js';
import { createMarketCrowd } from '../components/MarketCrowd.js';

// ---- the stalls: move, re-theme or re-order them here -------------------------------------------
// side -1 = left of the lane, +1 = right; z runs from the camera end (+) to the gate (-).
// kind = what is on the counter (MarketFoods.js); board / banner = which painted signs (MarketSigns.js).
const STALLS = [
  { side: -1, z: 9.0, kind: 'noodles', board: 'noodles', banner: 'ramen', awning: [0xb3262a, 0xefe6d2], body: 0x8d979c },
  { side: -1, z: 4.5, kind: 'steamers', board: 'buns', banner: 'bao', awning: [0xe0a92e, 0xf1ece0], body: 0x7a8288 },
  { side: -1, z: 0.0, kind: 'eggs', board: 'eggs', banner: 'oden', awning: [0x7a2a1e, 0xe9dfc8], body: 0x6b5a48, cart: true },
  { side: -1, z: -4.5, kind: 'jajang', board: 'jajang', banner: 'dumpling', awning: [0x26375a, 0xe9e2d0], body: 0x8d979c },
  { side: -1, z: -9.0, kind: 'tofu', board: 'tofu', banner: 'rice', awning: [0x2f6a4d, 0xf1ece0], body: 0x7a8288 },
  { side: -1, z: -13.5, kind: 'omelette', board: 'omelette', banner: 'douhua', awning: [0x2f62b0, 0xf1ece0], body: 0x8d979c },
  { side: 1, z: 9.0, kind: 'grill', board: 'grill', banner: 'yakisoba', awning: [0xb3262a, 0xf4efe2], body: 0x4a3a30, cart: true },
  { side: 1, z: 4.5, kind: 'tanghulu', board: 'tanghulu', banner: 'ice', awning: [0xf1e6c8, 0xc2201c], body: 0x9a2a22, cart: true },
  { side: 1, z: 0.0, kind: 'tteok', board: 'tteok', banner: 'hotteok', awning: [0xd9582a, 0xf6efdc], body: 0x8d979c },
  { side: 1, z: -4.5, kind: 'boba', board: 'boba', banner: 'chicken', awning: [0xf4efe2, 0x8a5a36], body: 0xd8d2c4 },
  { side: 1, z: -9.0, kind: 'takoyaki', board: 'takoyaki', banner: 'gimbap', awning: [0xe8b93a, 0xb3262a], body: 0x4a3a30, cart: true },
  { side: 1, z: -13.5, kind: 'steamers', board: 'buns', banner: 'shaobing', awning: [0x3f8a6a, 0xf1ece0], body: 0x7a8288 },
];
const stall = (kind) => STALLS.find((s) => s.kind === kind);

// folding tables in the lane (x, z, how many stools)
const SEATS = [
  { x: -1.9, z: 10.4, yaw: 0.3, stools: 4 }, { x: 2.0, z: 6.9, yaw: 0.1, stools: 3 }, { x: -2.1, z: 2.2, yaw: 0.5, stools: 4 },
  { x: 1.8, z: -6.8, yaw: 0, stools: 3 }, { x: -1.9, z: -10.8, yaw: 0.2, stools: 4 },
];
const GATE_Z = -18;
const SACKS = { x: -3.8, z: 6.75, yaw: Math.PI / 2 };        // flour sacks between the noodle and the bun stall

const info = {
  title: 'The Night Market',
  cn: '夜市',
  era: 'After dark · today',
  place: 'A lane between Taipei, Osaka and Seoul',
  summary: 'Steam, charcoal smoke and bare bulbs: a lane of food stalls after dark. The signs are in three languages because the food is — beef noodles and ramen, oden and tea eggs, jajangmyeon and tteokbokki share one street. Eating out at night is one of the oldest habits of the East Asian city, and almost every dish here has crossed a border to get to this lane.',
  hotspots: [
    {
      title: 'Markets that never closed', cn: '夜市', position: [0, 5.9, GATE_Z],
      text: 'Tang-dynasty cities locked their walled wards and markets at dusk to the beat of a curfew drum. In the Song capital Kaifeng the ward walls gave way and the curfew lapsed: shops opened straight onto the street and trade ran through the night. Meng Yuanlao’s memoir of the city (Dongjing meng Hua lu, 1147) remembers the night market at Zhou Bridge selling roast meats, noodles and sweets until the third watch — and opening again at the fifth. After 1127 the same life moved south with the court to Hangzhou.',
      view: { position: [0.9, 2.5, -7.5], target: [0, 4.3, GATE_Z] },
    },
    {
      title: 'Street food and working life', cn: '小吃 · 屋台', position: [0, 0, 0],
      text: 'Street food is city food. Cramped rooms without kitchens, dear fuel and long working days made it cheaper to buy a hot bowl than to cook one. Edo’s soba, tempura and hand-pressed sushi all began as stall (yatai) food for a city full of single working men; treaty-port Shanghai and colonial Seoul fed their labourers the same way. A stall needs little capital — a cart, a stove, a family’s labour — so it has long been a first rung for migrants, and a regular target of licences, police and clean-up campaigns.',
    },
    {
      title: 'Dishes that migrate', cn: '拉麵 · 짜장면', position: [0, 0, 0],
      text: 'Ramen began as “Chinese soba”: wheat noodles in broth sold by Chinese cooks in Yokohama’s Chinatown and, from 1910, at Rairaiken in Tokyo’s Asakusa. Jajangmyeon descends from Shandong’s zhajiangmian, brought to Incheon by Chinese migrants after the port opened in 1883 and remade for Korean taste with a darker, sweeter black-bean sauce. Both were foreigners’ food within living memory; both are now counted as national dishes — and both, like Taiwan’s beef noodle soup, are stories of people on the move.',
    },
    {
      title: 'American wheat', cn: '麵粉 · 中美合作', position: [0, 0, 0],
      text: 'After 1945 the United States sent its surplus wheat to East Asian allies as aid and on easy credit (“Food for Peace”, Public Law 480, from 1954). In Japan it filled school lunches with bread and the black markets with gyoza and ramen made by returnees from China. In Taiwan, sacks stamped 中美合作 — “Sino-American cooperation” — were sewn into children’s clothes, and mainlander families turned the flour into buns, dumplings and beef noodles. In South Korea the state promoted flour-based meals (bunsik) to save rice. Much of this lane runs on wheat.',
    },
    {
      title: 'Taiwan’s night markets today', cn: '臺灣夜市', position: [0, 0, 0],
      text: 'Taiwan’s night markets grew up around temples and transport hubs and boomed with the factory economy of the 1960s–70s. Their menus are a map of the island’s history: Hokkien and Hakka snacks, the wheat foods of the mainlanders who arrived in 1949, Japanese legacies such as oden and tempura (甜不辣), and newer inventions like pearl milk tea, which teahouses in Taichung and Tainan both claim to have created in the 1980s. Markets such as Shilin in Taipei are now tourist sights — and a few stalls appear in the Michelin guide.',
    },
  ],
};

export default {
  id: 'night-market',
  info,

  atmosphere: {
    exposure: 1.12,
    fog: { color: 0x1d1626, density: 0.016 },
    sky: { top: 0x060818, horizon: 0x3a2746, bottom: 0x1a1420, sunColor: 0xdfe6ff, sunGlow: 0.1, stars: 0.75, curve: 0.45 },
    hemi: { sky: 0x5a62a8, ground: 0x3a2620, intensity: 0.42 },
    ambient: { color: 0xff9a5c, intensity: 0.14 },
    // the "sun" here is the moon: a faint cool light with no shadows
    sun: { color: 0x9fb4ff, intensity: 0.55, position: [-12, 23, -90], shadow: false },
    grade: { color: '#ff9a58', opacity: 0.08 },
    // bulbs, lanterns, coals and lit signs all bloom; the scene still reads without it
    bloom: { strength: 0.85, threshold: 0.66, knee: 0.2, radius: 1.1, saturation: 1.1 },
  },

  camera: {
    position: [0.9, 3.5, 16.6], target: [0, 2.0, -3], fov: 46,
    minDistance: 2.5, maxDistance: 30, maxPolar: Math.PI / 2 - 0.04, autoRotate: 0.08,
  },

  // what you hear (see js/core/audio.js): a lively lute and fiddle with a light hand drum; the crowd and the griddles
  sound: {
    music: { root: 50, scale: 'gong', tempo: 84, pad: 'warm', lead: 'pipa', answer: 'erhu', density: 0.75, drum: 'hand' },
    ambience: { crowd: 0.35, sizzle: 0.4 },
    steps: 'stone',
  },

  steps: [
    {
      label: 'Paving the lane',
      run(ctx) {
        ctx.add(createMarketGround());
        const street = createMarketBackdrop({ gateZ: GATE_Z, lowPower: ctx.lowPower });
        ctx.add(street);
        ctx.state.gate = street.userData.gate;
      },
    },
    {
      label: 'Pitching the stalls',
      run(ctx) {
        ctx.add(createMarketStalls({ stalls: STALLS }));
        ctx.add(createMarketSeating({ sets: ctx.lowPower ? SEATS.slice(0, 3) : SEATS }));
        const sacks = createFlourSacks(SACKS);
        ctx.add(sacks);
        ctx.state.sackLabels = sacks.userData.labels;
      },
    },
    {
      label: 'Lighting the stoves',
      run(ctx) {
        const foods = createMarketFoods({ stalls: STALLS, lowPower: ctx.lowPower });
        ctx.add(foods);
        const at = (kind, dx = 0, dy = 0, dz = 0) => { const p = foods.userData.spots[kind]; return [p[0] + dx, p[1] + dy, p[2] + dz]; };
        // pin the points of interest to the stalls they talk about
        const grill = at('grill');
        info.hotspots[1].position = [grill[0], grill[1] + 1.1, grill[2]];
        info.hotspots[1].view = { position: [0.4, 2.25, grill[2] + 2.6], target: [grill[0] + 0.6, 1.15, grill[2] - 0.1] };
        const jj = stallPoint(stall('jajang'), 0, 1.2, 0.8);
        info.hotspots[2].position = [jj[0], 2.2, jj[2]];
        info.hotspots[2].view = { position: [-0.3, 2.3, jj[2] + 3.4], target: [jj[0] - 0.8, 1.55, jj[2] + 0.1] };
        info.hotspots[3].position = [SACKS.x, 1.45, SACKS.z];
        info.hotspots[3].view = { position: [-0.7, 1.75, SACKS.z + 2.3], target: [SACKS.x - 0.2, 0.6, SACKS.z - 0.1] };
        const boba = stallPoint(stall('boba'), 0, 1.2, 0.8);
        info.hotspots[4].position = [boba[0], 2.2, boba[2]];
        info.hotspots[4].view = { position: [0.2, 2.3, boba[2] + 3.6], target: [boba[0] + 0.8, 1.5, boba[2] + 0.1] };
      },
    },
    {
      label: 'Painting the signs',
      run(ctx) {
        const boards = [], banners = [];
        for (const s of STALLS) {
          const f = stallFrame(s);
          boards.push({ id: s.board, pos: stallPoint(s, 0, 2.74, 1.93), yaw: f.yaw, width: 2.7, glow: 1.0, tilt: 0.1 });
          // a cloth banner on the corner pole, turned to face people walking up the lane
          banners.push({ id: s.banner, pos: stallPoint(s, s.side * 1.86, 1.5, 1.5), yaw: s.z > -20 ? 0 : Math.PI, height: 1.55, glow: 0.72 });
        }
        // light-box signs on the buildings, read down the street
        const high = [['ramen', -7.25, 6.6, 6], ['sundae', 7.25, 7.2, 2], ['rice', -7.25, 7.4, -3], ['yakisoba', 7.25, 6.4, -7], ['dumpling', -7.25, 6.2, -12], ['gimbap', 7.25, 7.0, -15], ['beef', -7.25, 6.9, 13], ['oden', 7.25, 6.6, 11]];
        for (const [id, x, y, z] of ctx.lowPower ? high.slice(0, 5) : high) banners.push({ id, pos: [x, y, z], yaw: 0, height: 3.0, glow: 1.12 });
        boards.push({ id: 'gate', pos: ctx.state.gate.sign, yaw: 0, width: 3.6, height: 0.9, glow: 1.15 });
        for (const l of ctx.state.sackLabels) banners.push({ ...l, glow: 0.62 });
        ctx.add(createMarketSigns({ boards, banners }));
      },
    },
    {
      label: 'Stringing bulbs and lanterns',
      run(ctx) {
        // bulbs zig-zag across the lane from pole to pole
        // (the poles stand in the gaps between stalls, so they never block a counter)
        const strings = [], Y = 3.65, X = 4.3;
        for (let z = 11.25; z > GATE_Z + 4; z -= 4.5) {
          strings.push({ a: [-X, Y, z], b: [X, Y, z - 4.5], bulbs: ctx.lowPower ? 5 : 9, sag: 0.5 });
          if (!ctx.lowPower) strings.push({ a: [X, Y, z], b: [-X, Y, z - 4.5], bulbs: 9, sag: 0.42 });
        }
        // two long wires for the lanterns
        const spots = [];
        for (const x of [-2.5, 2.5]) {
          for (let z = 12; z > GATE_Z + 3; z -= 4.5) strings.push({ a: [x, 3.95, z], b: [x, 3.95, z - 4.5], bulbs: 0, sag: 0.1, poles: false });
          for (let z = 10.2, i = 0; z > GATE_Z + 2; z -= ctx.lowPower ? 3 : 1.5, i++) spots.push([x + Math.sin(i * 2.1) * 0.05, 3.9, z + (x > 0 ? 0.7 : 0)]);
        }
        spots.push(...ctx.state.gate.lanterns);
        ctx.add(createBulbStrings({ strings }));
        ctx.add(createHangingLanterns({ spots, size: 0.21, sway: !ctx.lowPower }));

        // fake light on the ground in front of every stall, and three real lamps for the whole lane
        const pools = STALLS.map((s, i) => { const p = stallPoint(s, 0, 0, 2.5); return { x: p[0], z: p[2], r: 3.0, color: i % 3 ? 0xffac5c : 0xffc07a, strength: 0.2 }; });
        for (let z = 11; z > GATE_Z; z -= 5.8) pools.push({ x: 0, z, r: 3.4, color: 0xff6a3a, strength: 0.07 });
        ctx.add(createLightPools({ pools }));
        const lamps = ctx.lowPower ? [[0.3, 2.9, 8.2, 80], [-0.2, 3.0, -5.5, 80]] : [[0.4, 2.9, 9.2, 62], [-0.4, 2.9, 0.4, 58], [0.3, 3.0, -9.5, 58]];
        lamps.forEach(([x, y, z, power], i) => {
          const lamp = new THREE.PointLight(0xffab66, power, 20, 1.7);
          lamp.position.set(x, y, z);
          ctx.add(lamp);
          ctx.onUpdate(flicker(lamp, { amount: 0.05, speed: 7, seed: i * 31 }));
        });
      },
    },
    {
      label: 'Letting the crowd in',
      run(ctx) {
        const people = [];
        // a vendor behind every counter (every other one on slow machines)
        STALLS.forEach((s, i) => {
          if (ctx.lowPower && i % 2) return;
          const p = stallPoint(s, i % 2 ? 0.5 : -0.35, 0, -0.12), f = stallFrame(s);
          people.push({ x: p[0], z: p[2], yaw: f.yaw + (i % 3 - 1) * 0.25, pose: 'vendor', scarf: i % 3 === 0 ? false : [0xf1ece0, 0xd9482a, 0x2f62b0][i % 3], apron: i % 2 ? 0xe9e2d0 : 0x3a4a6a });
        });
        // customers at the counters
        const front = (kind, lx, o) => { const s = stall(kind), p = stallPoint(s, lx, 0, 1.78), f = stallFrame(s); people.push({ x: p[0], z: p[2], yaw: f.yaw + Math.PI + (o.turn ?? 0), ...o }); };
        front('grill', 0.5, { pose: 'eat', hold: 'skewer', treat: 0x8a4a22, turn: 0.5 });
        front('tanghulu', 0.7, { pose: 'stand', hold: 'skewer', shirt: 0xe9e2d0, longHair: true, height: 0.8 });
        front('noodles', -0.6, { pose: 'stand', hold: 'bowl' });
        if (!ctx.lowPower) {
          front('grill', -0.6, { pose: 'stand', hold: 'cup', turn: -0.3 });
          front('tanghulu', 0.05, { pose: 'stand', hold: 'bag', turn: 0.2 });
          front('steamers', 0.4, { pose: 'stand', hold: 'bag' });
          front('boba', 0.6, { pose: 'stand', hold: 'cup', longHair: true });
          front('eggs', -0.3, { pose: 'eat', hold: 'skewer', treat: 0xe9d9b8 });
          front('tteok', 0.2, { pose: 'eat', hold: 'cup', turn: 0.4 });
          front('jajang', 0.5, { pose: 'stand' });
          front('takoyaki', -0.2, { pose: 'stand', hold: 'bag', turn: -0.4 });
        }
        // diners on the stools
        const sets = ctx.lowPower ? SEATS.slice(0, 3) : SEATS;
        sets.forEach((set, k) => {
          for (let i = 0; i < set.stools; i++) {
            if ((i + k) % 2 && !(k === 0 && i === 1)) continue;        // leave some stools free
            const p = stoolSpot(set, i);
            people.push({ x: p.x, z: p.z, yaw: p.yaw, pose: 'sit', hold: 'bowl', longHair: (i + k) % 3 === 0 });
          }
        });
        // strollers
        if (!ctx.lowPower) people.push({ x: -0.6, z: -7.6, yaw: 0.2, pose: 'stand', hold: 'cup' }, { x: -0.3, z: -11.6, yaw: 2.9, pose: 'stand' }, { x: 0.45, z: -11.9, yaw: 3.3, pose: 'stand', hold: 'bag', longHair: true }, { x: 0.7, z: 3.4, yaw: -2.6, pose: 'eat', hold: 'skewer' });
        ctx.add(createMarketCrowd({ people }));
        // moths and dust in the lamplight
        ctx.add(createParticles({ count: ctx.lowPower ? 50 : 120, box: [9, 3, 34], center: [0, 3.2, -2], color: 0xffd9a0, size: 0.035, opacity: 0.6, velocity: [0.1, 0.03, 0.05], sway: 0.35, twinkle: 0.7, additive: true, seed: 17 }));
      },
    },
  ],
};
