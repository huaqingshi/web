// THE TEA TABLE — a low table in a quiet room at dusk, set with dishes from across East Asia.
// The opening scene for the course "Taste of East Asia".
//
// Anatomy (same as every scene on the site):
//   info        text shown on the page: title, summary and the numbered points of interest
//   atmosphere  ALL the mood settings: tone, fog, light, colour grade
//   camera      where the visitor starts and how far they can roam
//   steps       the build list — one entry per component, which also drives the loading bar
//
// SCALE: this scene is built at ten times life size — 1 unit = 10 cm — so the table is 10 units long
// and a teacup about 0.65 across. (Small scenes behave better that way: steam, dust and zoom all stay smooth.)
// The table stands at the origin; the paper window is in the back wall (-Z), and the last sunlight
// slants in through it from behind-left, so everything on the table is rim-lit.
import * as THREE from 'three';
import { createParticles, createPlume, createGlow } from '../core/atmosphere.js';
import { createTeaEnvironment, setTeaEnvironment } from '../components/TeaParts.js';
import { createTeaRoom } from '../components/TeaRoom.js';
import { createTeaShoji, createTeaLightShafts } from '../components/TeaShoji.js';
import { createTeaScroll } from '../components/TeaScroll.js';
import { createTeaIncense } from '../components/TeaIncense.js';
import { createTeaAndon } from '../components/TeaAndon.js';
import { createTeaIkebana } from '../components/TeaIkebana.js';
import { createTableLow, createTableCushion } from '../components/TableLow.js';
import { createTeaPot, createTeaCup, createTeaGaiwan, createTeaTray, createTeaMatchaBowl, createTeaWhisk } from '../components/TeaSet.js';
import { createFoodSteamer } from '../components/FoodSteamer.js';
import { createFoodNoodleBowl } from '../components/FoodNoodleBowl.js';
import { createFoodRiceBowl, createFoodKimchiDish, createFoodSoyDish, createFoodChopsticks, createFoodSakeSet } from '../components/FoodDishes.js';

const ROOM = { size: 44, height: 22 };
const WINDOW = { x0: -15, x1: 3, y0: 1.2, y1: 15 };      // the opening in the back wall
const ALCOVE = { x0: 7.5, x1: 19.5, depth: 3.6 };
const SUN = [-14, 13, -30];                               // where the evening sun sits, relative to the table
const TABLE = { width: 10, depth: 6.6, height: 3.3 };
const T = TABLE.height;

// Where everything stands on the table: [x, z, turn]. Move a line to move the dish.
const SETTING = {
  tray: [-2.75, -1.35, 0.06],
  pot: [-3.7, -1.55, -0.5],
  gaiwan: [-2.2, -2.0, 0],
  cups: [[-2.75, -0.55], [-1.6, -0.95], [-3.75, -0.4]],
  steamer: [1.25, -1.55, 0.3],
  sake: [4.0, -2.35, 0.4],
  noodles: [3.2, 1.25, 0.25],
  rice: [0.35, 1.55, 0],
  chopsticks: [0.4, 2.75, 0.04],
  kimchi: [-1.05, 0.55, 0],
  soy: [1.55, 0.35, 0],
  matcha: [-3.65, 1.75, 0],
  whisk: [-2.5, 2.3, 0],
};

const info = {
  title: 'The Tea Table',
  cn: '茶席',
  era: 'Many centuries on one table',
  place: 'A tea room at dusk',
  summary: 'A low table at dusk, set with things eaten and drunk across East Asia: tea, rice, noodles, steamed buns, soy sauce and kimchi, with chopsticks to share them. Nothing here is simply “traditional” — each dish has a history of farming, religion, trade and empire, and this course follows those histories from the first rice paddies to instant ramen.',
  hotspots: [
    {
      title: 'Tea: from medicine to world commodity', cn: '茶', position: [-3.7, T + 1.6, -1.55],
      text: 'Tea drinking spread across China during the Tang dynasty (618–907); around the 760s Lu Yu’s Classic of Tea (茶經) treated it as an art worth a whole book. Whisked powdered tea, fashionable in Song China, travelled to Japan with Buddhist monks and later shaped the tea ceremony (chanoyu), while steeping loose leaves in small pots like this Yixing-style one became the norm in Ming China. From the 1600s tea was also a global commodity that tied East Asia to European empires.',
      view: { position: [-0.2, T + 3.6, 3.4], target: [-3.0, T + 0.4, -1.3] },
    },
    {
      title: 'Rice: the grain that means “a meal”', cn: '飯 · ご飯 · 밥', position: [0.35, T + 1.4, 1.55],
      text: 'Rice was domesticated in the Yangzi valley many thousands of years ago and later carried to the Korean peninsula and the Japanese islands. Flooded paddies demand shared water control and heavy labour, and repay it with high yields — a foundation for dense populations and for states that taxed in grain. The everyday word for cooked rice (fan, gohan, bap) also simply means “a meal”, though in north China millet and wheat long mattered more.',
      view: { position: [2.6, T + 3.4, 6.2], target: [0.3, T + 0.3, 1.5] },
    },
    {
      title: 'Noodles, wheat and the invention of ramen', cn: '麵 · ラーメン', position: [3.2, T + 1.7, 1.25],
      text: 'Wheat and the art of milling it reached China from the west; by Han times (206 BCE–220 CE) people were eating boiled dough foods, and noodle shops were common in Song-dynasty cities. Ramen is a much later chapter: a Chinese-style wheat noodle soup that took root in Japan in the late nineteenth and early twentieth centuries, became a staple amid postwar shortages and imported American wheat, and went global after instant noodles appeared in 1958.',
      view: { position: [6.6, T + 3.6, 5.6], target: [3.1, T + 0.4, 1.1] },
    },
    {
      title: 'Soy and the taste of fermentation', cn: '醬 · 味噌 · 된장', position: [1.55, T + 0.9, 0.35],
      text: 'Soybeans were domesticated in north China, and fermenting them with salt and moulds produced a family of seasonings: Chinese jiang and soy sauce, Japanese miso and shoyu, Korean doenjang and ganjang. Fermentation kept protein through the winter and supplied the savoury depth that the chemist Ikeda Kikunae named umami in 1908. Tofu, securely documented in China from about the tenth century, spread with Buddhist vegetarian cooking.',
      view: { position: [3.6, T + 2.8, 4.0], target: [1.4, T + 0.15, 0.3] },
    },
    {
      title: 'Chili, kimchi and the Columbian exchange', cn: '김치 · 辣椒', position: [-1.05, T + 1.0, 0.55],
      text: 'The red in this kimchi is a newcomer. Chili peppers are native to the Americas and reached East Asia only after 1500, probably along Iberian and regional sea routes in the sixteenth and seventeenth centuries. Koreans had pickled vegetables for centuries, but chili-red cabbage kimchi became common only in the eighteenth and nineteenth centuries, and Sichuan’s famous heat is similarly recent. “Traditional” cuisines are full of such global borrowings.',
      view: { position: [-0.2, T + 2.8, 4.6], target: [-1.0, T + 0.2, 0.5] },
    },
  ],
};

const on = (obj, [x, z, turn = 0], y = T) => { obj.position.set(x, y, z); obj.rotation.y = turn; return obj; };
const steam = (at, opts = {}) => { const p = createPlume({ count: 18, color: 0xfff0dc, size: 1.0, opacity: 0.2, rise: 3.0, spread: 0.45, rate: 0.16, wind: [0.3, 0, 0.12], ...opts }); p.position.copy(at); return p; };

export default {
  id: 'tea-table',
  info,

  atmosphere: {
    exposure: 1.05,
    fog: { color: 0x2a1f26, density: 0.007 },
    sky: false,                                   // an interior: the "sky" is the paper window
    hemi: { sky: 0x6676c0, ground: 0x5a4030, intensity: 0.75 },     // cool dusk fill from above, warm bounce from the mats
    ambient: { color: 0xffc8a0, intensity: 0.3 },                    // a little lamplight everywhere, so nothing goes black
    sun: { color: 0xffae78, intensity: 3.4, position: SUN, shadowSize: 25, shadowMap: 3072, bias: -0.0005, normalBias: 0.03 },
    grade: { color: '#ff9a5a', opacity: 0.07 },
    // glow: only the hottest things bleed light — the lamp, the low sun on the paper, glints on glaze and lacquer.
    // A high threshold keeps the lamp from washing out the corner of the room.
    bloom: { strength: 0.5, threshold: 0.8, knee: 0.14, radius: 1.15, saturation: 1.08 },
  },

  camera: {
    position: [3.8, 9.6, 16.5], target: [0.9, 4.1, -1.6], fov: 40, near: 0.1, far: 300,
    minDistance: 4, maxDistance: 20, minPolar: 0.45, maxPolar: 1.5, pan: false, autoRotate: 0.1,
  },

  // first-person walk mode: where you start and what you face (see js/core/walk.js)
  walk: { start: [4.5, 2, 8.5], look: [0.6, 3.6, -1], eye: 6.5, speed: 5, fov: 55, probes: [0.2, 0.42, 0.48, 0.62, 0.85] }, // kneeling height in the room; the table is in your way, as it should be

  // what you hear (see js/core/audio.js): the scholar's zither, slow and low, with a soft flute; a quiet room
  sound: {
    music: { root: 48, scale: 'gong', tempo: 40, pad: 'air', lead: 'guqin', answer: 'xiao', density: 0.5 },
    ambience: { birds: 0.15, chimes: 0.25 },
    steps: 'soft',
  },

  steps: [
    {
      label: 'Building the room',
      run(ctx) {
        // what the glazes and the tea reflect (skipped on low-power machines: it is the slowest thing to prepare)
        setTeaEnvironment(ctx.lowPower ? null : createTeaEnvironment(ctx.renderer));
        ctx.add(createTeaRoom({ ...ROOM, window: WINDOW, alcove: ALCOVE }));
        if (ctx.atmo.sun) ctx.atmo.sun.shadow.radius = 6;          // soften the long evening shadows
        if (ctx.atmo.sun && ctx.lowPower) ctx.atmo.sun.intensity *= 0.5;   // no shadows on low-power devices, so the walls cannot hold the sun back
      },
    },
    {
      label: 'Papering the window',
      run(ctx) {
        const half = ROOM.size / 2, w = WINDOW.x1 - WINDOW.x0;
        const shoji = createTeaShoji({ width: w, height: WINDOW.y1 - WINDOW.y0, panels: 4 });
        shoji.position.set((WINDOW.x0 + WINDOW.x1) / 2, WINDOW.y0, -half + 0.2);
        ctx.add(shoji);
        ctx.add(createTeaLightShafts({ window: { ...WINDOW, y0: WINDOW.y0 + 2.8, z: -half + 0.5 }, direction: SUN.map((v) => -v), length: 34, opacity: 0.17 }));
        const bloom = createGlow(0xffb070, 30, 0.16);
        bloom.position.set(-8, 6, -half + 1);
        ctx.add(bloom);
      },
    },
    {
      label: 'Hanging the scroll',
      run(ctx) {
        const half = ROOM.size / 2, cx = (ALCOVE.x0 + ALCOVE.x1) / 2;
        const scroll = createTeaScroll({ glyph: '味' });
        scroll.position.set(cx + 1.2, 13.6, -half + 0.1);
        ctx.add(scroll);
        const branch = createTeaIkebana();
        branch.position.set(ALCOVE.x0 + 2.6, 0.42, -half + 1.9);
        branch.rotation.y = -0.5;
        ctx.add(branch);
        const lamp = createTeaAndon({ light: true, intensity: 520 });
        lamp.position.set(10.4, 0, 0.4);
        lamp.rotation.y = 0.3;
        ctx.add(lamp);
        // a stick of incense burning in the alcove
        const incense = createTeaIncense({ count: ctx.lowPower ? 12 : 22 });
        incense.position.set(ALCOVE.x0 + 5.0, 0.42, -half + 2.5);
        ctx.add(incense);
      },
    },
    {
      label: 'Setting the table',
      run(ctx) {
        ctx.add(createTableLow(TABLE));
        ctx.add(on(createTableCushion(), [0.4, 7.4, 0.08], 0));
        ctx.add(on(createTableCushion({ color: 0x8a3232 }), [-8.6, 0.3, -0.12], 0));
        ctx.add(on(createTableCushion(), [-0.6, -7.2, 0.05], 0));
      },
    },
    {
      label: 'Warming the pot',
      run(ctx) {
        const tray = on(createTeaTray(), SETTING.tray);
        ctx.add(tray);
        const y = T + tray.userData.top;
        ctx.add(on(createTeaPot(), SETTING.pot, y));
        ctx.add(on(createTeaGaiwan(), SETTING.gaiwan, y));
        SETTING.cups.forEach((c, i) => ctx.add(on(createTeaCup(), [...c, i], y)));
        ctx.add(on(createTeaMatchaBowl(), SETTING.matcha));
        ctx.add(on(createTeaWhisk(), SETTING.whisk));
        ctx.add(steam(new THREE.Vector3(SETTING.gaiwan[0], y + 0.5, SETTING.gaiwan[1]), { count: 14, size: 0.8, rise: 2.4 }));
        ctx.add(steam(new THREE.Vector3(SETTING.cups[0][0], y + 0.3, SETTING.cups[0][1]), { count: 10, size: 0.55, rise: 1.6, opacity: 0.16, seed: 8 }));
        info.hotspots[0].position = [SETTING.pot[0], y + 1.5, SETTING.pot[1]];
      },
    },
    {
      label: 'Steaming the buns',
      run(ctx) {
        const steamer = on(createFoodSteamer({ kind: 'bao', lid: 'ajar' }), SETTING.steamer);
        const bowl = on(createFoodNoodleBowl(), SETTING.noodles);
        const rice = on(createFoodRiceBowl(), SETTING.rice);
        for (const o of [steamer, bowl, rice]) { ctx.add(o); o.updateMatrixWorld(true); }
        ctx.add(on(createFoodKimchiDish(), SETTING.kimchi));
        ctx.add(on(createFoodSoyDish(), SETTING.soy));
        ctx.add(on(createFoodChopsticks(), SETTING.chopsticks));
        ctx.add(on(createFoodSakeSet(), SETTING.sake));
        ctx.add(steam(steamer.localToWorld(steamer.userData.steam.clone()), { count: 26, size: 1.4, rise: 4.2, spread: 0.9, opacity: 0.22, seed: 5 }));
        ctx.add(steam(bowl.localToWorld(bowl.userData.steam.clone()), { count: 20, size: 1.1, rise: 3.2, spread: 0.6, seed: 6 }));
        ctx.add(steam(rice.localToWorld(rice.userData.steam.clone()), { count: 10, size: 0.7, rise: 1.8, opacity: 0.14, seed: 7 }));
      },
    },
    {
      label: 'Letting the dust drift',
      run(ctx) {
        // motes caught in the window light
        ctx.add(createParticles({ count: ctx.lowPower ? 90 : 200, box: [22, 12, 24], center: [1, 7, -6], color: 0xffd9a8, size: 0.13, opacity: 0.7, velocity: [0.06, 0.03, 0.04], sway: 0.7, twinkle: 0.6, additive: true, seed: 3 }));
      },
    },
  ],
};
