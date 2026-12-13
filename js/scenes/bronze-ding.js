// THE GREAT DING — late Shang, c. 1200 BCE. Night in an ancestral hall at Anyang.
//
// Anatomy of a scene file (every scene on the site follows this shape):
//   info        text shown on the page: title, summary and the numbered points of interest
//   atmosphere  ALL the mood settings: tone, fog, sky, light, colour grade
//   camera      where the visitor starts and how far they can roam
//   steps       the build list — one entry per component, which also drives the loading bar
//
// Scale: 1 unit ≈ 0.5 m. The great vessel stands at the origin on a low earthen dais.
import { createMist, createParticles, createPlume, createGlow } from '../core/atmosphere.js';
import { PartBuilder } from '../core/geo.js';
import { woodMaterial } from '../core/materials.js';
import { createFire } from '../components/Fire.js';
import { createBronzeDing, createBronzeEnvironment } from '../components/BronzeDing.js';
import { createAltarHall } from '../components/AltarHall.js';
import { createRitualVessel, createRitualBrazier, createOracleBones } from '../components/RitualVessels.js';

const DAIS = [5.2, 0.34, 4.2];           // the block the ding stands on: width, height, depth
const TABLE = { x: 0, z: 3.9, w: 3.8, h: 0.46, d: 1.05 }; // offering table in front of it
const BONES = { x: 4.5, z: 1.5, turn: 1.15 };              // oracle-bone stand
// Fire basins: [x, z, light intensity, light reach, casts shadows]
const BRAZIERS = [
  [-4.5, 2.7, 30, 30, true],
  [4.9, -3.3, 24, 30, true],
  [-16.5, -9.5, 22, 24, false],
  [17.5, -9.5, 18, 24, false],
];

const info = {
  title: 'The Great Ding',
  cn: '后母戊鼎',
  era: 'Shang dynasty · c. 1200 BCE',
  place: 'Yin (Anyang), the last Shang capital',
  summary: 'Firelight in an ancestral hall at the last Shang capital. The four-legged cauldron is modelled on the Houmuwu ding, cast around 1200 BCE to serve the cult of a dead queen. For the Shang elite, bronze was above all the metal of ritual and war: vessels like this held the meat, grain and millet ale offered to the ancestors.',
  hotspots: [
    {
      title: 'The heaviest ancient bronze', cn: '后母戊鼎', position: [0, 3.4, 0],
      text: 'The Houmuwu ding stands 1.33 m high and weighs 832.84 kg — the heaviest bronze vessel to survive from the ancient world. Villagers unearthed it at Anyang in 1939. The three characters cast inside dedicate it to “Mother Wu”, most likely a consort of King Wu Ding honoured by her son; the first graph was long read si (司母戊) and is now usually read hou (后), “queen”.',
      view: { position: [4.6, 3.2, 4.4], target: [0, 1.8, 0] },
    },
    {
      title: 'Cast in piece-moulds', cn: '塊範法', position: [1.2, 1.2, 0.9],
      text: 'Shang founders did not hammer bronze or use lost wax: they cast vessels in ceramic moulds assembled in sections around a clay core, with the decoration cut into the mould. The raised ribs at the corners sit where mould sections met. A vessel of this size needed about a tonne of molten copper–tin–lead alloy poured from many crucibles in one operation — work for a large, closely supervised workshop.',
      view: { position: [3.3, 1.5, 2.9], target: [0.9, 1.25, 0.6] },
    },
    {
      title: 'The taotie mask', cn: '饕餮紋', position: [0, 2.2, 0.9],
      text: 'Two staring eyes, horns and jaws: a symmetrical animal face, formed by two dragons meeting nose to nose over a ground of squared spirals (leiwen). It is the signature motif of Shang bronzes. The name taotie, “glutton”, was attached to it many centuries later, and what the mask meant to the Shang themselves is still debated.',
      view: { position: [-0.5, 2.3, 3.6], target: [0, 1.9, 0.6] },
    },
    {
      title: 'Feeding the ancestors', cn: '祭祖', position: [TABLE.x, 1.5, TABLE.z],
      text: 'Ding held cooked meat; slender gu beakers and three-legged jue cups held millet ale. Shang kings believed their dead ancestors could send or avert harvests, illness and defeat, and could intercede with the high god Di, so they fed them on a strict schedule with food, drink, animals and, at Anyang, human victims. Possessing the vessels, and the right to perform the rites, was itself a claim to rule.',
      view: { position: [2.6, 1.9, 7.2], target: [0, 0.8, 3.4] },
    },
    {
      title: 'Oracle bones', cn: '甲骨文', position: [BONES.x, 1.2, BONES.z],
      text: 'Before a sacrifice, a hunt or a campaign, diviners applied heat to hollows drilled in turtle plastrons and ox shoulder blades and read the cracks as the ancestors’ answer. The question, and sometimes the outcome, was then carved into the bone. More than 100,000 inscribed fragments from Anyang, dating from about 1250 to 1046 BCE, are the earliest substantial body of Chinese writing — and the direct ancestor of the modern script.',
      view: { position: [6.4, 1.9, 3.6], target: [4.3, 0.5, 1.3] },
    },
  ],
};

export default {
  id: 'bronze-ding',
  info,

  atmosphere: {
    exposure: 1.12,
    fog: { color: 0x070a13, density: 0.03 },
    sky: { top: 0x02040a, horizon: 0x13203f, bottom: 0x04060b, sunColor: 0xbfd0ff, sunGlow: 0.55, stars: 0.7, curve: 0.45, hazeAmount: 0.3 },
    hemi: { sky: 0x3a55a0, ground: 0x1d120b, intensity: 0.55 },
    // the "sun" here is the moon, slanting in low through the open colonnade
    sun: { color: 0x8fb0ff, intensity: 1.7, position: [-17, 9, 27], target: [0, 0, 2], shadowSize: 34, shadowMap: 2048, bias: -0.0004, normalBias: 0.05 },
    grade: { color: '#ff9440', opacity: 0.07 },
  },

  camera: {
    position: [5.7, 2.1, 6.1], target: [0, 1.95, 0], fov: 40, near: 0.1, far: 400,
    minDistance: 2.4, maxDistance: 8.8, minPolar: 0.95, maxPolar: Math.PI / 2 - 0.03, autoRotate: 0.1,
    from: [8.3, 3.1, 2.6],
  },

  // what you hear (see js/core/audio.js): bronze chime-bells and a clay flute, a deep bell now and then; the braziers
  sound: {
    music: { root: 45, scale: 'yu', tempo: 44, pad: 'air', lead: 'bianzhong', answer: 'xun', density: 0.45, bell: 'bonsho', bellEvery: 16 },
    ambience: { fire: 0.45 },
    steps: 'stone',
  },

  steps: [
    {
      label: 'Ramming earth, raising timber',
      run(ctx) {
        ctx.add(createAltarHall({ dais: DAIS, lowPower: ctx.lowPower }));
      },
    },
    {
      label: 'Lighting the fire basins',
      run(ctx) {
        const env = ctx.state.env = createBronzeEnvironment(ctx.renderer);
        BRAZIERS.forEach(([x, z, intensity, reach, shadow], i) => {
          const b = createRitualBrazier({ intensity, distance: reach, envMap: env, smoke: i < 2 });
          b.position.set(x, 0, z);
          b.rotation.y = i * 1.3;
          const light = b.userData.light;
          if (light && shadow && !ctx.lowPower) { // shadows are rendered once, so two shadow-casting fires cost nothing per frame
            light.castShadow = true;
            light.shadow.mapSize.set(1024, 1024);
            light.shadow.camera.near = 0.3; light.shadow.camera.far = 34;
            light.shadow.bias = -0.004; light.shadow.normalBias = 0.03; light.shadow.radius = 5;
          }
          ctx.add(b);
        });
        // watch-fires out in the courtyard, seen through the colonnade (no lights: glow only)
        for (const [x, z] of [[-11, 31], [13, 38]]) {
          const f = createFire({ size: 0.8, light: false, smoke: false });
          f.children.forEach((c) => { if (c.isMesh) c.visible = false; }); // far away: just the glow and the sparks
          f.position.set(x, -1.1, z);
          ctx.add(f);
        }
      },
    },
    {
      label: 'Pouring bronze: the great ding',
      run(ctx) {
        const ding = createBronzeDing({ patina: 0.5, envMap: ctx.state.env });
        ding.position.y = DAIS[1];
        ctx.add(ding);
        // a thread of steam from the offering inside
        const steam = createPlume({ count: 34, color: 0x9aa0b4, size: 2.4, opacity: 0.1, rise: 5.5, spread: 0.9, rate: 0.09, wind: [0.5, 0, 0.2], seed: 12 });
        steam.position.set(0, DAIS[1] + ding.userData.rimY - 0.1, 0);
        ctx.add(steam);
        info.hotspots[0].position = [0, DAIS[1] + ding.userData.top + 0.45, 0];
      },
    },
    {
      label: 'Setting out the offerings',
      run(ctx) {
        const env = ctx.state.env;
        // low offering table
        const pb = new PartBuilder();
        pb.box(TABLE.w, 0.09, TABLE.d, { pos: [0, TABLE.h, 0], color: 0x9a5a3c, tile: 1.4 });
        for (const sx of [-1, 1]) pb.box(0.12, TABLE.h, TABLE.d * 0.9, { pos: [sx * (TABLE.w / 2 - 0.25), TABLE.h / 2, 0], color: 0x6e3f2a, tile: 1.4 });
        const table = pb.build(woodMaterial(0x7a4a32, { roughness: 0.6 }));
        table.position.set(TABLE.x, 0, TABLE.z);
        ctx.add(table);
        const top = TABLE.h + 0.045;
        const put = (kind, x, y, z, scale = 1, turn = 0, patina = 0.45) => {
          const v = createRitualVessel(kind, { scale, patina, envMap: env });
          v.position.set(x, y, z); v.rotation.y = turn;
          ctx.add(v);
          return v;
        };
        // wine vessels on the table…
        put('zun', TABLE.x, top, TABLE.z, 1.25, 0.4);
        put('gu', TABLE.x - 0.75, top, TABLE.z + 0.1, 1.2, 1);
        put('gu', TABLE.x + 0.78, top, TABLE.z - 0.05, 1.2, 2);
        put('jue', TABLE.x - 1.35, top, TABLE.z - 0.12, 1.25, 0.5, 0.3);
        put('jue', TABLE.x + 1.4, top, TABLE.z + 0.15, 1.25, 2.4, 0.6);
        // …food vessels on the floor beside it
        put('ding', TABLE.x - 2.9, 0, TABLE.z - 0.3, 1.7, 0.3, 0.55);
        put('ding', TABLE.x + 2.95, 0, TABLE.z - 0.1, 1.45, 1.4, 0.35);
        put('gui', TABLE.x + 3.9, 0, TABLE.z + 0.9, 1.5, 0.2, 0.6);

        const bones = createOracleBones();
        bones.position.set(BONES.x, 0, BONES.z);
        bones.rotation.y = BONES.turn;
        ctx.add(bones);
      },
    },
    {
      label: 'Smoke, embers and moonlight',
      run(ctx) {
        // blue haze lying on the floor where the moonlight comes in, warm dust in the firelight
        ctx.add(createMist({ size: 70, y: 0.35, layers: 2, spacing: 0.7, color: 0x6f88c4, opacity: 0.1, scale: 2.2, speed: 0.01, center: [0, 6] }));
        ctx.add(createMist({ size: 46, y: 5.2, layers: 2, spacing: 1.4, color: 0xa0704a, opacity: 0.07, scale: 1.8, speed: 0.014, seed: 5 }));
        ctx.add(createParticles({
          count: ctx.lowPower ? 90 : 220, box: [22, 7, 18], center: [0, 3.6, 0], color: 0xffc58a, size: 0.07, opacity: 0.6,
          velocity: [0.05, 0.06, 0.03], sway: 0.25, twinkle: 0.7, additive: true,
        }));
        // soft warm pools so the far ends of the hall do not fall to pure black
        for (const [x, z] of BRAZIERS.slice(2)) {
          const g = createGlow(0xff7a30, 13, 0.16);
          g.position.set(x, 2.2, z);
          ctx.add(g);
        }
      },
    },
  ],
};
