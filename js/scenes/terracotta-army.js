// THE TERRACOTTA ARMY — Qin, 210 BCE. Pit 1 at the mausoleum of the First Emperor, seen as an
// excavation: shafts of dusty light falling on the ranks.
//
// Anatomy of a scene file (every scene on the site follows this shape):
//   info        text shown on the page: title, summary and the numbered points of interest
//   atmosphere  ALL the mood settings: tone, fog, sky, light, colour grade
//   camera      where the visitor starts and how far they can roam
//   steps       the build list — one entry per component, which also drives the loading bar
//
// 1 unit = 1 m. The army faces east (+X); the paved floor of the pit is y = 0.
import { createMist, createParticles } from '../core/atmosphere.js';
import { makeRng } from '../core/rng.js';
import { createTerracottaPit, createTerracottaLightShafts } from '../components/TerracottaPit.js';
import { createTerracottaWarriors } from '../components/TerracottaWarrior.js';
import { createTerracottaHorses, chariotTeam } from '../components/TerracottaHorse.js';

// --- the order of battle (edit these to re-draw the army) -----------------------------------
const EAST = 29;                      // east end of the partition walls
const FIRST_RANK = 27.3, RANK_GAP = 1.45, RANKS = 36;   // armoured infantry, four abreast per corridor
const ABREAST = [-1.2, -0.4, 0.4, 1.2];
const VANGUARD_X = [31.2, 32.7, 34.2]; // three ranks of unarmoured archers across the east end
// chariot teams: [corridor index, x of the team's centre]
const CHARIOTS = [[1, 20.5], [3, 20.5], [5, 20.5], [7, 20.5], [2, -1], [6, -1]];
const PAINTED_ROBES = [0xa63a30, 0x5f4f94, 0x3a7556, 0x44699f]; // red, "Han purple", green, blue
// where the light falls: [x, z, radius]
const LIGHT_SPOTS = [[30, 14.5, 6.5], [20.5, 2.7, 6.5], [22, -17.5, 5], [5, -12.5, 6], [2, 15.5, 5.5], [-11, 0, 7], [-15, -18, 5], [-31, 10, 8]];

const info = {
  title: 'The Terracotta Army',
  cn: '兵馬俑',
  era: 'Qin dynasty · 210 BCE',
  place: 'Mausoleum of the First Emperor, Lintong (near Xi’an)',
  summary: 'Pit 1 of the First Emperor’s mausoleum, as the excavation trenches reveal it: life-size clay soldiers drawn up in battle order, facing east. They were buried around 210 BCE in timber-roofed corridors to guard Qin Shi Huang, the king of Qin who conquered the other Warring States in 221 BCE, and they lay unknown until 1974.',
  hotspots: [
    {
      title: 'An army underground', cn: '一號坑', position: [8, 7, 0],
      text: 'Pit 1 measures about 230 by 62 metres and is thought to hold some 6,000 figures, of which roughly a third have been excavated; this scene shows only its eastern end. The soldiers stand four abreast in brick-paved corridors between walls of rammed earth, which once carried a timber roof covered with matting and soil. Farmers digging a well in a drought struck the first fragments in March 1974.',
      view: { position: [57, 27, 37], target: [2, 0, -3] },
    },
    {
      title: 'Painted in full colour', cn: '彩繪', position: [34.2, 2.8, 15.3],
      text: 'The grey-brown clay is not what Qin viewers saw. Each figure was coated in lacquer and painted — pink faces, black hair, robes of red, green, blue and a synthetic purple — as on the four figures restored here. Exposed to dry air the lacquer curls and flakes off within minutes, which is one reason most of the army is still left in the ground. The soldiers also carried real bronze weapons: swords, spears, halberds and crossbows with precisely made trigger mechanisms.',
      view: { position: [38.6, 2.3, 19.4], target: [34.1, 1.3, 15.4] },
    },
    {
      title: 'Mass-produced individuals', cn: '物勒工名', position: [FIRST_RANK, 2.8, 5.4],
      text: 'Legs, torsos, arms, hands and heads were made separately in a limited range of standard types, joined, and fired; faces, hair and armour were then finished by hand, so that no two figures look quite alike. Many are stamped or incised with the name of a foreman — more than eighty are known — following the Qin rule that makers sign their work so that faults could be traced. It is the same system of standards and accountability the Qin state applied to weapons, weights and measures.',
      view: { position: [31.6, 2.3, 8.6], target: [26.4, 1.3, 5.0] },
    },
    {
      title: 'Chariots and command', cn: '戰車', position: [21.5, 3, 5.4],
      text: 'Four-horse chariots stood at intervals among the infantry. The wooden cars have rotted away, leaving the horses and the crew behind them — usually a charioteer flanked by one or two soldiers. By the late Warring States period massed infantry and crossbowmen decided battles; chariots increasingly served as mobile command posts for officers, who signalled with drums and bells.',
      view: { position: [26.2, 4.2, 10.2], target: [20.4, 1.2, 5.2] },
    },
    {
      title: 'The emperor’s unopened tomb', cn: '秦始皇陵', position: [-25, 4.6, 0],
      text: 'The pits lie about 1.5 km east of the emperor’s tomb mound, one part of a mausoleum complex that covers many square kilometres and was built by a vast conscript and convict workforce — 700,000 men, according to the historian Sima Qian, writing a century later. He also described a burial chamber with rivers of mercury; the chamber has never been opened, though soil tests on the mound show unusually high mercury levels. Here, at the unexcavated end of the pit, the collapsed roof still covers the ranks.',
      view: { position: [-7, 8.5, 15], target: [-26, 1.2, -3] },
    },
  ],
};

export default {
  id: 'terracotta-army',
  info,

  atmosphere: {
    exposure: 1.12,
    fog: { color: 0x1c1611, density: 0.0105 },
    sky: false,                                  // an enclosed, dark space: the background is the haze itself
    hemi: { sky: 0xa39480, ground: 0x4a3a2c, intensity: 0.9 },
    // the "sun" only reaches the ground through the openings made by the light-shaft component
    sun: { color: 0xffdcae, intensity: 3.3, position: [26, 60, 18], target: [-3, 0, 0], shadowSize: 72, shadowMap: 3072, bias: -0.0006, normalBias: 0.08 },
    grade: { color: '#c9995a', opacity: 0.1 },
  },

  camera: {
    position: [36.5, 6.4, 20.5], target: [15, 1.2, 2], fov: 42, near: 0.3, far: 700,
    minDistance: 3, maxDistance: 90, maxPolar: Math.PI / 2 - 0.05, autoRotate: 0.08,
  },

  // first-person walk mode: where you start and what you face (see js/core/walk.js)
  walk: { start: [36, 1, 9], look: [27, 1.5, 4] }, // on the pit floor, face to face with the vanguard; a ramp in the corner leads up and round the pit

  // what you hear (see js/core/audio.js): a clay flute and a low zither in a great silent hall
  sound: {
    music: { root: 47, scale: 'yu', tempo: 46, pad: 'strings', lead: 'xun', answer: 'guqin', density: 0.4 },
    ambience: { wind: 0.2 },
    steps: 'stone',
  },

  steps: [
    {
      label: 'Digging the trench',
      run(ctx) {
        ctx.state.pit = ctx.add(createTerracottaPit({ east: EAST, lowPower: ctx.lowPower }));
      },
    },
    {
      label: 'Firing six thousand soldiers',
      run(ctx) {
        const { corridorZ, halfWidth, fillHeight } = ctx.state.pit.userData;
        const rng = makeRng(42);
        const near = [], far = [], archers = [], officers = [], horses = [], painted = [];
        const nearRanks = ctx.lowPower ? 5 : 10, ranks = ctx.lowPower ? 30 : RANKS;

        // chariot teams, and the stretches of corridor they occupy
        const gaps = [];
        for (const [c, x] of CHARIOTS) {
          const team = chariotTeam(x, corridorZ[c]);
          horses.push(...team.horses); officers.push(...team.crew);
          gaps.push([c, x - 3.7, x + 2.9]);
        }
        // armoured infantry in the corridors
        corridorZ.forEach((cz, c) => {
          for (let k = 0; k < ranks; k++) {
            const x = FIRST_RANK - k * RANK_GAP;
            if (gaps.some(([gc, x0, x1]) => gc === c && x > x0 && x < x1)) continue;
            for (const dz of ABREAST) {
              const z = cz + dz, buried = fillHeight(x, z);
              if (buried > 1.55) continue;                      // still under the earth
              const p = { x, z };
              if (x < -7) {                                      // toward the unexcavated end: gaps, leaning and fallen figures
                const r = rng();
                if (r < 0.22) continue;
                if (r < 0.34) Object.assign(p, { y: 0.24, lean: [0, (rng() > 0.5 ? 1 : -1) * (1.25 + rng() * 0.3)], turn: rng() * 6.28 });
                else if (r < 0.6) Object.assign(p, { lean: [(rng() - 0.5) * 0.5, (rng() - 0.5) * 0.5], turn: (rng() - 0.5) * 0.5 });
              }
              (k < nearRanks ? near : far).push(p);
            }
          }
        });
        // the vanguard: three ranks of archers across the whole front
        VANGUARD_X.forEach((x, r) => {
          for (let z = halfWidth - 0.8, i = 0; z > -halfWidth + 0.6; z -= 1.3, i++) {
            if (r === 2 && i >= 4 && i < 4 + PAINTED_ROBES.length) painted.push({ x, z });
            else archers.push({ x, z: z + (r % 2) * 0.3 });
          }
        });

        ctx.add(createTerracottaWarriors({ kind: 'armoured', detail: 'near', placements: near, seed: 1 }));
        ctx.add(createTerracottaWarriors({ kind: 'armoured', detail: 'far', placements: far, seed: 2 }));
        ctx.add(createTerracottaWarriors({ kind: 'archer', detail: 'near', placements: archers, seed: 3 }));
        ctx.add(createTerracottaWarriors({ kind: 'officer', detail: 'near', placements: officers, seed: 4 }));
        ctx.add(createTerracottaHorses({ placements: horses }));
        // four figures in their original colours
        painted.forEach((p, i) => ctx.add(createTerracottaWarriors({ kind: i % 2 ? 'armoured' : 'archer', placements: [p], painted: true, robe: PAINTED_ROBES[i], seed: 20 + i, jitter: 0.4 })));

        ctx.state.count = near.length + far.length + archers.length + officers.length + painted.length;
        if (painted.length) {
          const mid = painted[Math.floor(painted.length / 2)];
          info.hotspots[1].position = [mid.x, 2.8, mid.z + 0.65];
        }
      },
    },
    {
      label: 'Opening the roof: shafts of light',
      run(ctx) {
        if (ctx.lowPower) { ctx.atmo.sun.intensity = 1.5; ctx.atmo.hemi.intensity = 0.8; } // no shadow map: soften the sun instead
        else ctx.atmo.sun.shadow.radius = 2;
        ctx.add(createTerracottaLightShafts({ spots: LIGHT_SPOTS, sunDir: ctx.atmo.sunDir, opacity: 0.09 }));
      },
    },
    {
      label: 'Raising the dust',
      run(ctx) {
        ctx.add(createMist({ size: 170, y: 0.9, layers: 3, spacing: 1.1, color: 0xcdb991, opacity: 0.12, scale: 3.2, speed: 0.005, center: [-4, 0] }));
        ctx.add(createMist({ size: 200, y: 9, layers: 2, spacing: 5, color: 0x8a7658, opacity: 0.07, scale: 2.2, speed: 0.008, seed: 4, center: [-10, 0] }));
        ctx.add(createParticles({
          count: ctx.lowPower ? 220 : 520, box: [86, 20, 58], center: [-2, 9.5, 0], color: 0xffe4b5, size: 0.3, opacity: 0.5,
          velocity: [0.12, -0.06, 0.05], sway: 0.6, twinkle: 0.65, additive: true,
        }));
      },
    },
  ],
};
