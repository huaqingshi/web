// THE WAR TABLE — East Asia as a strategy game sees it: a glowing relief map in a dark study.
// Second scene for the course "East Asia through Video Games".
//
// Anatomy (same as every scene on the site):
//   info        text shown on the page: title, summary and the numbered points of interest
//   atmosphere  ALL the mood settings: tone, fog, light, glow, colour grade
//   camera      where the visitor starts and how far they can roam
//   steps       the build list — one entry per component, which also drives the loading bar
//
// SCALE: 1 unit = 10 cm. The table top is at height T; the map is 24 x 18 units and lies in the middle.
// Places on the map are given as [longitude, latitude] — see WarTableMap.js for the coastlines, the
// invented realms and the list of cities. This board is NOT a historical map (the text says so).
import * as THREE from 'three';
import { createParticles, flicker } from '../core/atmosphere.js';
import { createWarTableMap, WAR_CITIES } from '../components/WarTableMap.js';
import { createWarTableCities, createWarTableArmies, createWarTableFleets, createWarTableRoutes, createWarTableFog, createWarTableGeneral } from '../components/WarTablePieces.js';
import { createWarTable, createWarRoom, createWarLamp, createWarCandle, createWarDice, createWarCards, createWarBooks, createWarAbacus } from '../components/WarTableRoom.js';

const T = 8;                                   // table height
const MAP = { width: 24, depth: 18, relief: 1.15 };
const LAMP = [2.5, 30, 7];                     // direction the lamp light falls from (relative to the table)

// Lines of light. Edit the [lon, lat] points to redraw a route.
const ROUTES = [
  { points: [[108.9, 34.3], [103.8, 36.1], [100.5, 38.9], [97.5, 40], [95.2, 40.4]], color: 0xffc46a },                      // caravan road west
  { points: [[120.2, 30.25], [119.5, 32.3], [117.2, 34.3], [116.6, 36.5], [117.2, 39], [116.4, 39.9]], color: 0x6fe0ff },   // canal north
  { points: [[121.9, 29.9], [125, 31], [128.5, 32.6], [130.3, 33.75]], color: 0xbfeaff },                                    // east sea lane
  { points: [[118.8, 24.7], [117.5, 22.5], [113.9, 22.1], [112, 19.6], [110.6, 16.3]], color: 0xbfeaff },                    // south sea lane
  { points: [[120.9, 37.95], [123, 37.6], [125.4, 37.55], [126.4, 37.5]], color: 0xbfeaff },                                 // yellow sea crossing
  { points: [[102.8, 47.2], [108, 44], [113, 41.5], [116.2, 40.2]], color: 0xffa860 },                                       // steppe road
  { points: [[104.07, 30.67], [102.3, 29.9], [99.5, 29.5], [96, 30.2]], color: 0xffc46a },                                   // mountain road
  { points: [[130.6, 33.85], [132.4, 34.05], [134, 34.45], [135.2, 34.55], [135.77, 35]], color: 0xd9b8ff },                 // inland sea
];

// Armies: `at` = stands and bobs, `path` = marches back and forth.
const ARMIES = [
  { at: [109.9, 35.3], realm: 'crimson' }, { at: [113.4, 33.6], realm: 'crimson' }, { at: [117.6, 37.6], realm: 'crimson', size: 0.9 },
  { at: [117.6, 31], realm: 'jade' }, { at: [115, 25], realm: 'jade', size: 0.9 }, { at: [111.5, 28.2], realm: 'jade', size: 0.9 },
  { at: [105.4, 31.7], realm: 'gold' }, { at: [103.4, 26.4], realm: 'gold', size: 0.9 },
  { at: [122.3, 42.7], realm: 'azure' }, { at: [126.6, 40.1], realm: 'azure', size: 0.9 }, { at: [127.9, 36.4], realm: 'azure', size: 0.9 },
  { at: [136.7, 35.6], realm: 'violet' }, { at: [139.1, 36.7], realm: 'violet', size: 0.9 },
  { at: [106, 44.6], realm: 'steppe' }, { at: [100.2, 45.4], realm: 'steppe', size: 0.9 },
  { path: [[108, 43.2], [111, 41.4], [113.6, 40.5]], realm: 'steppe', speed: 0.22 },
  { path: [[116.3, 39.2], [114.6, 40.3], [112.6, 40.2]], realm: 'crimson', speed: 0.18, offset: 0.9 },
  { path: [[118.3, 32.7], [117.3, 34.2], [116.1, 35.7]], realm: 'jade', speed: 0.2, offset: 0.3 },
];
const CROSSING = [[128.7, 35], [129.5, 34.35], [130.1, 33.95]];   // the fleet in the "What if?" point of interest
const FLEETS = [
  { path: CROSSING, realm: 'steppe', speed: 0.1, offset: 0 }, { path: CROSSING, realm: 'steppe', speed: 0.1, offset: 0.17, size: 0.85 }, { path: CROSSING, realm: 'steppe', speed: 0.1, offset: 0.34, size: 0.85 },
  { path: ROUTES[2].points, realm: 'jade', speed: 0.2, offset: 0.2 }, { path: ROUTES[2].points, realm: 'violet', speed: 0.2, offset: 1.9 },
  { path: ROUTES[3].points, realm: 'jade', speed: 0.2, offset: 0.8 }, { path: ROUTES[3].points, realm: 'none', speed: 0.17, offset: 2.6 },
  { path: ROUTES[4].points, realm: 'azure', speed: 0.14, offset: 0.4 },
];
const GENERAL = { at: [114.9, 38.5], realm: 'crimson' };

const info = {
  title: 'The War Table',
  cn: '沙盤推演',
  era: 'How games model the past',
  place: 'An invented board',
  summary: 'East Asia as a strategy game sees it: a lamp-lit board of realms, cities, armies and trade routes. Nothing on it is a real historical map — the coloured realms are made up, and the cities mix capitals from different centuries, as games often do. Strategy games inherit the view from above of the nineteenth-century staff officer’s map table (the Prussian Kriegsspiel), and with it a set of assumptions about what history is made of. This scene is about spotting them.',
  hotspots: [
    {
      title: 'Lines on the map', cn: '疆界', position: [-1, T + 2.4, 0.5],
      text: 'A strategy game needs a board, so it gives every hex an owner and every realm a hard edge. The realms on this table are invented, but the habit is real. Historical frontiers were usually zones rather than lines — belts of garrisons, markets, tribute and intermarriage where people could answer to more than one centre at once. When a game paints the map in solid colours, ask whose picture of the world that is. It is usually the court’s.',
      view: { position: [-1.5, T + 13.5, 12.5], target: [-1, T + 0.4, -0.5] },
    },
    {
      title: 'Counting the world', cn: '數', position: [-4.2, T + 1.5, 10.9],
      text: 'Games run on numbers: grain, gold, troops, “loyalty”, “culture”. So did states. Chinese dynasties compiled household registers and land surveys in order to tax and conscript, and the totals they wrote down were tools of rule rather than neutral facts. A resource bar makes the same move. Whatever is counted can be optimised, whatever is not counted tends to vanish from the story — and the dice stand in for everything the model cannot explain.',
      view: { position: [-2.4, T + 5.2, 18.5], target: [-1.6, T + 0.2, 10.4] },
    },
    {
      title: 'Who is missing?', cn: '無名', position: [-7.5, T + 2.6, -5.5],
      text: 'Look at what the pieces are: capitals, armies, fleets. The farmers who fed them, the women who wove the cloth that paid the taxes, the porters, the enslaved and the displaced appear, at most, as a population figure. Famine and epidemic disease, often deadlier than battle, arrive as a random “event” card. The fog at the edge of the board hides more than unexplored land: it covers everyone the designer never drew. Asking who is missing is the first step in reading any game as a source.',
      view: { position: [-12.5, T + 9, 4.5], target: [-7, T + 0.6, -5.5] },
    },
    {
      title: 'The great-man lens', cn: '英雄', position: [-3, T + 2.6, -1.5],
      text: 'You play the ruler or the general, never the village. That choice carries an old argument: that a few decisive leaders make history. East Asia’s own traditions helped write it. Dynastic histories arranged much of the past as annals of emperors and biographies of ministers and commanders, and the novel Romance of the Three Kingdoms turned third-century warlords into heroes that games still borrow. Historians ask how climate, institutions, markets and ordinary people’s choices limited what any leader could do.',
      view: { position: [-1.2, T + 3.2, 3.6], target: [-3, T + 1.1, -1.5] },
    },
    {
      title: 'What if?', cn: '假如', position: [4.5, T + 1.6, 0.6],
      text: 'A fleet is crossing the strait towards Hakata. Mongol-led fleets really did sail against Japan in 1274 and 1281; both invasions failed, and the second was wrecked by a typhoon later remembered as kamikaze, the “divine wind”. A game lets you run the crossing again and watch it succeed. Counterfactual play makes contingency vivid, which is its gift to history students. But the result shows only what the rules allow — so the useful question is not “what happened in my game?” but “what does this game assume?”',
      view: { position: [7.4, T + 4.6, 5.6], target: [4.3, T + 0.3, 0.2] },
    },
  ],
};

const place = (obj, x, y, z, rotY = 0) => { obj.position.set(x, y, z); obj.rotation.y = rotY; return obj; };

export default {
  id: 'strategy-table',
  info,

  atmosphere: {
    exposure: 1.1,
    fog: { color: 0x0b0a10, density: 0.006 },
    sky: false,                                                    // an interior
    hemi: { sky: 0x2c3a5c, ground: 0x2a1a12, intensity: 0.55 },
    ambient: { color: 0xffc890, intensity: 0.1 },
    // the "sun" here is the pendant lamp: one warm light from above with soft, static shadows
    sun: { color: 0xffd6a0, intensity: 2.1, position: LAMP, target: [0, T, 0], shadowSize: 22, shadowMap: 2048, bias: -0.0004, normalBias: 0.03 },
    bloom: { strength: 0.85, threshold: 0.68, knee: 0.2, radius: 1.1 },
    grade: { color: '#ffb060', opacity: 0.06 },
  },

  camera: {
    position: [15, 23.5, 27], target: [0, T + 0.6, 0.5], fov: 40, near: 0.2, far: 400,
    minDistance: 5, maxDistance: 44, minPolar: 0.12, maxPolar: 1.43, pan: false, autoRotate: 0.12,
  },

  // first-person walk mode: where you start and what you face (see js/core/walk.js)
  walk: { start: [6, 10, 6], look: [-4, 9, 1], eye: 1.1, speed: 3.5 }, // a game piece's view, on the map itself

  // what you hear (see js/core/audio.js): war drums, low strings and a cello line, as in a strategy game
  sound: {
    music: { root: 45, scale: 'minor', tempo: 60, pad: 'strings', lead: 'cello', answer: 'xiao', density: 0.5, drum: 'march' },
    ambience: { clock: 0.4 },
    steps: 'wood',
  },

  steps: [
    {
      label: 'Panelling the study',
      run(ctx) {
        ctx.add(createWarRoom({ rich: !ctx.lowPower }));
        if (ctx.atmo.sun) ctx.atmo.sun.shadow.radius = 5;
        const table = createWarTable({ mapWidth: MAP.width, mapDepth: MAP.depth, height: T });
        ctx.add(table);
        const lamp = createWarLamp({ height: 34, drop: 8 });
        ctx.add(lamp);
        // looking down from above, the lamp would hang in front of the map — so it steps out of the way
        ctx.onUpdate(() => { lamp.visible = ctx.camera.position.y < lamp.userData.bulb.y - 0.5; });
      },
    },
    {
      label: 'Surveying the coasts',
      run(ctx) {
        // the board: everything on the map is added to this group, so map positions are local to it
        const board = new THREE.Group();
        board.position.y = T + 0.02;
        const map = createWarTableMap({ ...MAP, segments: ctx.lowPower ? [96, 72] : [150, 112], glow: 0.95 });
        board.add(map);
        ctx.state.board = board;
        ctx.state.project = map.userData.project;
        ctx.state.heightAt = map.userData.heightAt;
      },
    },
    {
      label: 'Raising the cities',
      run(ctx) {
        const { board, project } = ctx.state;
        board.add(createWarTableCities({ cities: WAR_CITIES, project }));
      },
    },
    {
      label: 'Mustering the armies',
      run(ctx) {
        const { board, project, heightAt } = ctx.state;
        const armies = ctx.lowPower ? ARMIES.filter((a, i) => a.path || i % 2 === 0) : ARMIES;
        board.add(createWarTableArmies({ units: armies.map((a) => ({ ...a, size: (a.size ?? 1) * 0.72 })), project, heightAt }));
        board.add(createWarTableFleets({ units: (ctx.lowPower ? FLEETS.filter((f, i) => i < 3 || i % 2) : FLEETS).map((f) => ({ ...f, size: (f.size ?? 1) * 0.8 })), project }));
        const general = createWarTableGeneral({ realm: GENERAL.realm, scale: 0.95 });
        general.position.copy(project(GENERAL.at[0], GENERAL.at[1], 0.02));
        general.rotation.y = 2.5;
        board.add(general);
        ctx.state.general = general;
      },
    },
    {
      label: 'Lighting the trade routes',
      run(ctx) {
        const { board, project, heightAt } = ctx.state;
        board.add(createWarTableRoutes({ routes: ROUTES, project, heightAt }));
        board.add(createWarTableFog({ width: MAP.width, depth: MAP.depth, y: MAP.relief + 0.28 }));
        ctx.add(board);
        board.updateMatrixWorld(true);

        // pin the points of interest to things on the board
        const world = (lon, lat, lift) => board.localToWorld(project(lon, lat, lift));
        const H = info.hotspots;
        const g = world(GENERAL.at[0], GENERAL.at[1], 1.25);
        H[3].position = g.toArray();
        H[3].view = { position: [g.x + 2.6, g.y + 1.2, g.z + 4.4], target: [g.x, g.y - 0.5, g.z] };
        const f = world(CROSSING[1][0], CROSSING[1][1], 0.6);
        H[4].position = f.toArray();
        H[4].view = { position: [f.x + 2.2, f.y + 3.6, f.z + 5.6], target: [f.x - 0.2, f.y - 0.4, f.z - 0.3] };
        const edge = world(103, 44.5, 1.0);                              // under the fog, out on the steppe
        H[2].position = edge.toArray();
        H[2].view = { position: [edge.x - 1.5, edge.y + 7.5, edge.z + 10.5], target: [edge.x + 1.5, edge.y - 0.8, edge.z + 0.5] };
        const mid = world(112.5, 31.5, 0.9);                              // where three realms meet
        H[0].position = mid.toArray();
        H[0].view = { position: [mid.x + 0.5, mid.y + 10, mid.z + 10.5], target: [mid.x, mid.y - 0.7, mid.z - 0.5] };
      },
    },
    {
      label: 'Dealing the cards',
      run(ctx) {
        const front = MAP.depth / 2 + 1.9, sideX = MAP.width / 2 + 2;
        ctx.add(place(createWarAbacus(), -4.2, T, front, 0.06));
        ctx.add(place(createWarCards(), 1.2, T, front + 0.05));
        ctx.add(place(createWarBooks(), -10.6, T, front, 0.22));
        for (const [x, z, turn, tip] of [[9.4, front + 0.1, 0.3, 0], [10.3, front - 0.45, 1.1, 1], [9.95, front + 0.75, 2.2, 2]]) ctx.add(place(createWarDice({ tip }), x, T + 0.275, z, turn));
        // spare tokens waiting at the side
        const spare = createWarTableArmies({ units: [{ at: [0, 0], realm: 'azure' }, { at: [0, 0], realm: 'gold' }, { at: [0, 0], realm: 'violet' }], project: () => new THREE.Vector3(), bob: 0 });
        const m = new THREE.Matrix4();
        [[0, 0], [0.55, 0.35], [-0.2, 0.7]].forEach(([x, z], i) => spare.setMatrixAt(i, m.makeRotationY(i * 1.3).setPosition(x, 0, z)));
        spare.userData.update = null;
        ctx.add(place(spare, sideX - 0.2, T, 4.5));

        // two candles; each gets a real light (only one on low-power machines)
        const candles = [place(createWarCandle(), -sideX + 0.1, T, front - 2.6), place(createWarCandle({ height: 1.1 }), sideX, T, -front + 3.4)];
        candles.forEach((c, i) => {
          ctx.add(c);
          if (ctx.lowPower && i > 0) return;
          const light = new THREE.PointLight(0xffa040, 34, 26, 2);
          light.position.copy(c.position).add(c.userData.flame);
          ctx.scene.add(light);
          ctx.onUpdate(flicker(light, { amount: 0.12, speed: 8, seed: 3 + i * 5 }));
        });
        const count = info.hotspots[1];
        count.position = [-4.2, T + 0.9, front];
        count.view = { position: [-3.0, T + 6.6, front + 9.4], target: [-3.4, T + 0.3, front - 0.8] };
      },
    },
    {
      label: 'Letting the dust settle',
      run(ctx) {
        if (ctx.lowPower) return;
        // motes drifting through the lamplight above the table
        ctx.add(createParticles({ count: 160, box: [30, 14, 24], center: [0, T + 8, 0], color: 0xffd9a8, size: 0.12, opacity: 0.55, velocity: [0.05, -0.03, 0.04], sway: 0.6, twinkle: 0.6, additive: true, seed: 6 }));
      },
    },
  ],
};
