// THE TREASURE FLEET — Ming dynasty, 1405–1433. Zheng He's ships on the open ocean at sunset.
//
// Anatomy of a scene file (every scene on the site follows this shape):
//   info        text shown on the page: title, summary and the numbered points of interest
//   atmosphere  ALL the mood settings: tone, fog, sky, light, colour grade
//   camera      where the visitor starts and how far they can roam
//   steps       the build list — one entry per component, which also drives the loading bar
//
// The fleet sails toward +X with the wind astern; the sun is setting behind it.
import * as THREE from 'three';
import { makeRng } from '../core/rng.js';
import { createMist, createParticles } from '../core/atmosphere.js';
import { createWater } from '../components/Water.js';
import { createTreasureShip } from '../components/TreasureShip.js';
import { createJunk, createJunkFlotilla } from '../components/JunkEscort.js';
import { createJunkWake } from '../components/JunkWake.js';
import { createHarborGulls } from '../components/HarborGulls.js';

const WAVES = 0.9;     // swell height, shared by the water and every ship that rides it

// The ships near the flagship: [x, z, length, masts, heading]. Move, add or remove freely.
const ESCORTS = [
  [-66, 64, 30, 3, 0.05], [-34, -82, 34, 4, -0.04], [78, -118, 28, 3, 0.02], [-150, -36, 46, 6, 0.03],
  [-138, 128, 30, 3, -0.06], [96, 142, 26, 2, 0.08], [-236, -150, 50, 7, 0], [-262, 52, 32, 4, 0.04], [170, -40, 26, 3, -0.03],
];

// A sea surface needs fine waves near the camera but reaches the horizon: a grid that is dense
// in the middle and stretches toward the edges gives both without a huge triangle count.
function oceanGrid(half, segments) {
  const geo = new THREE.PlaneGeometry(2, 2, segments, segments);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  const stretch = (u) => Math.sign(u) * half * (0.04 * Math.abs(u) + 0.96 * Math.pow(Math.abs(u), 3.6));
  for (let i = 0; i < p.count; i++) p.setXYZ(i, stretch(p.getX(i)), 0, stretch(p.getZ(i)));
  geo.computeBoundingSphere();
  return geo;
}

const info = {
  title: 'The Treasure Fleet',
  cn: '鄭和下西洋',
  era: 'Ming dynasty · 1405–1433',
  place: 'The Indian Ocean',
  summary: 'Sunset on the Indian Ocean, some time between 1405 and 1433. Seven times in those years the Ming court sent great fleets under the eunuch admiral Zheng He to Southeast Asia, India, the Persian Gulf, Arabia and the coast of East Africa. At the centre sailed the “treasure ships” (baochuan), among the largest wooden vessels of their age.',
  hotspots: [
    {
      title: 'The treasure ship', cn: '寶船', position: [0, 0, 0],
      text: 'The official Ming history gives the largest treasure ships a length of 44 zhang and a beam of 18 — well over 120 metres — with nine masts. Many historians and naval architects doubt that a wooden hull so long could have been built or sailed, and suggest something nearer 60–70 metres; the argument is not settled. This model follows the cautious estimate, which still makes it one of the biggest wooden ships of its time, far longer than the ships Columbus sailed decades later.',
    },
    {
      title: 'Seven voyages', cn: '七下西洋', position: [0, 0, 0],
      text: 'Between 1405 and 1433 the fleet went seven times “down to the Western Ocean”, timing its passages to the monsoon winds. It called at Champa, Java, Sumatra, Malacca, Sri Lanka and Calicut; later voyages reached Hormuz, Aden and the Swahili coast of East Africa, and some of the company visited Mecca. Among the gifts that came back were giraffes from East Africa, welcomed at court as the auspicious qilin.',
    },
    {
      title: 'A fleet like a floating city', cn: '船隊', position: [0, 0, 0],
      text: 'Chinese sources put the first expedition at about 27,000 men in well over two hundred vessels — treasure ships surrounded by horse ships, supply ships, troop transports and water carriers; the exact counts vary from source to source. Its purpose was to display Ming power, draw foreign rulers into the tribute system and carry on state-run trade, not to found colonies. It could still use force: it destroyed a pirate fleet at Palembang and, in 1411, carried a Sri Lankan ruler back to China as a captive.',
    },
    {
      title: 'Zheng He', cn: '鄭和', position: [0, 0, 0],
      text: 'Born Ma He around 1371 into a Muslim family in Yunnan, he was captured as a boy when Ming armies conquered the province, castrated, and sent to serve the prince who later seized the throne as the Yongle emperor. He rose in that prince’s service, was given the surname Zheng, and commanded all seven expeditions. He died around 1433, probably during or soon after the last voyage.',
    },
    {
      title: 'How a junk works', cn: '造船術', position: [0, 0, 0],
      text: 'The fleet drew on centuries of Chinese shipbuilding: hulls divided by watertight bulkheads, sails stiffened with bamboo battens that could be reefed quickly from the deck, a great stern-mounted rudder that could be raised in shallow water, and the magnetic compass alongside star sightings for navigation. After 1433 the voyages stopped. They were expensive, many officials opposed them, and the court’s attention turned to the northern frontier; later much of the fleet’s documentation was lost — by some accounts deliberately destroyed.',
    },
  ],
};

export default {
  id: 'treasure-fleet',
  info,

  atmosphere: {
    exposure: 1.05,
    fog: { color: 0xcf957c, density: 0.0019 },
    sky: { top: 0x1d2f63, horizon: 0xffa468, bottom: 0x6f5560, sunGlow: 1.4, stars: 0.18, curve: 0.55 },
    hemi: { sky: 0x86a4e6, ground: 0x2c5666, intensity: 1.05 },
    ambient: { color: 0xffb48c, intensity: 0.4 },   // warm light bounced off the sea, so the shaded hulls keep their colour
    // the sun sits low astern of the fleet, so sails glow and the sea carries a path of light
    sun: { color: 0xffa860, intensity: 5.2, position: [-300, 46, -175], target: [0, 8, 0], shadowSize: 62, shadowMap: 2048, normalBias: 0.15 },
    grade: { color: '#ff8f5c', opacity: 0.1 },
  },

  camera: {
    position: [62, 15, 66], target: [-3, 13, 0], fov: 42, near: 0.5, far: 3400,
    minDistance: 16, maxDistance: 430, maxPolar: Math.PI / 2 - 0.035, autoRotate: 0.1,
  },

  // what you hear (see js/core/audio.js): a flute over wide strings and a ship's drum; the open sea
  sound: {
    music: { root: 48, scale: 'zhi', tempo: 54, pad: 'strings', lead: 'dizi', answer: 'guzheng', density: 0.6, drum: 'taiko' },
    ambience: { waves: 0.45, wind: 0.15 },
    steps: 'wood',
  },

  steps: [
    {
      label: 'Filling the ocean',
      run(ctx) {
        const water = createWater({
          size: 10, segments: 2, level: 0, deep: 0x0a2338, shallow: 0x1b6272, sky: 0xb0746e,
          sunDir: ctx.atmo.sunDir, sunColor: 0xffc88e, waveHeight: WAVES, opacity: 0.96, glint: 0.9,
        });
        water.geometry.dispose();
        water.geometry = oceanGrid(4200, ctx.lowPower ? 130 : 200);   // reaches past the far plane, so the horizon is a clean line
        water.frustumCulled = false;
        ctx.add(water);
      },
    },
    {
      label: 'Launching the treasure ship',
      run(ctx) {
        const ship = createTreasureShip({ length: 64, waveHeight: WAVES, crew: ctx.lowPower ? 30 : 56 });
        ship.add(createJunkWake({ length: 64, beam: 18, waveHeight: WAVES }));
        ctx.add(ship);
        const s = ship.userData.spots;
        info.hotspots[0].position = [s.mainMast.x, s.mainMast.y + 3, s.mainMast.z];
        info.hotspots[0].view = { position: [16, 24, 96], target: [0, 13, 0] };
        info.hotspots[1].position = [s.bow.x, s.bow.y + 3, s.bow.z];
        info.hotspots[1].view = { position: [96, 11, 26], target: [6, 12, -6] };
        info.hotspots[3].position = [s.stern.x, s.stern.y + 3, s.stern.z];
        info.hotspots[3].view = { position: [-62, 23, 40], target: [-22, 13, 0] };
        info.hotspots[4].position = [s.rudder.x, s.rudder.y + 2, s.rudder.z];
        info.hotspots[4].view = { position: [-70, 9, -30], target: [-18, 9, 0] };
      },
    },
    {
      label: 'Assembling the fleet',
      run(ctx) {
        const escorts = ctx.lowPower ? ESCORTS.slice(0, 6) : ESCORTS;
        escorts.forEach(([x, z, length, masts, heading], i) => {
          const junk = createJunk({ length, masts, waveHeight: WAVES, seed: i + 1, sailColor: i % 3 === 1 ? '#a8603f' : i % 3 === 2 ? '#c28a55' : '#b9704a' });
          junk.position.set(x, 0, z);
          junk.rotation.y = heading;
          ctx.add(junk);
        });
        // the rest of the fleet, strung out toward the horizon and fading into the haze
        const rng = makeRng(12), far = [];
        for (let tries = 0; far.length < (ctx.lowPower ? 22 : 40) && tries < 600; tries++) {
          const x = rng.range(-1000, 360), z = rng.range(-760, 620);
          if (Math.hypot(x, z) < 230 || far.some((s) => Math.hypot(s.x - x, s.z - z) < 70)) continue;
          far.push({ x, z, heading: rng.range(-0.08, 0.08), scale: rng.range(0.9, 1.9) });
        }
        ctx.add(createJunkFlotilla({ ships: far, waveHeight: WAVES }));
        const e = ESCORTS[2];
        info.hotspots[2].position = [e[0], 24, e[1]];
        info.hotspots[2].view = { position: [118, 74, 150], target: [-50, 2, -10] };
      },
    },
    {
      label: 'Sea haze, spray and gulls',
      run(ctx) {
        ctx.add(createMist({ size: 2600, y: 9, layers: 2, spacing: 12, color: 0xffc6a0, opacity: 0.07, scale: 2.2, speed: 0.005 }));
        ctx.add(createParticles({ count: ctx.lowPower ? 110 : 240, box: [240, 46, 240], center: [0, 24, 0], color: 0xffd9b0, size: 0.22, opacity: 0.3, velocity: [1.6, 0.05, 0.5], sway: 1.1, twinkle: 0.7, additive: true }));
        ctx.add(createHarborGulls({ count: 12, center: [-14, 36, 6], radius: 44, size: 1.1 }));
        ctx.add(createHarborGulls({ count: 7, center: [70, 22, -60], radius: 30, size: 1.1, seed: 9 }));
      },
    },
  ],
};
