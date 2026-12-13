// THE ARCADE ALLEY — a rainy night in the 1990s, somewhere between Tokyo, Taipei, Hong Kong and Seoul.
// A composite back street (not a real place) for the course "East Asia through Video Games".
//
// Anatomy (same as every scene on the site):
//   info        text shown on the page: title, summary and the numbered points of interest
//   atmosphere  ALL the mood settings: tone, fog, sky, light, colour grade
//   camera      where the visitor starts and how far they can roam
//   steps       the build list — one entry per component, which also drives the loading bar
//
// Layout, in metres. The visitor stands in a small court (x -4.6…2.6, z -1…13) and looks north (-Z).
// The arcade fills the left half of the far side; a narrow lane (x 0…2.6) runs on past it into the fog.
// Building fronts are "cutaway" walls: they hide when the camera passes behind them.
import * as THREE from 'three';
import { createMist, createParticles, createPlume, createGlow, flicker } from '../core/atmosphere.js';
import { createArcadeCabinet } from '../components/ArcadeCabinet.js';
import { createPaperLantern } from '../components/Lanterns.js';
import { createAlleyFacade } from '../components/AlleyBuildings.js';
import { createAlleyGround, createReflections } from '../components/AlleyGround.js';
import { createAlleyArcadeBay } from '../components/AlleyArcadeBay.js';
import { drawThreeKingdoms, drawVersus, drawNaval, drawYourGame } from '../components/AlleyArcadeScreens.js';
import { createNeonSign } from '../components/NeonSign.js';
import { createVendingMachine } from '../components/VendingMachine.js';
import {
  createAlleyBicycle, createAlleyCrates, createAlleyStool, createAlleyTrash, createAlleyPlant, createAlleyCat,
  createAlleyUtilityPole, createAlleyCables, createAlleyLanternString, createAlleyPasserby,
} from '../components/AlleyProps.js';

const X_LEFT = -4.6, X_RIGHT = 2.6, X_LANE = 0, Z_ARCADE = -1, Z_BACK = 13, Z_END = -25;
const BAY = { width: X_LANE - X_LEFT, depth: 2.7, height: 2.9 };

// The machines, left to right. `draw` is the pixel-art loop on the screen (see AlleyArcadeScreens.js);
// leave it out for the default running swordsman.
const CABINETS = [
  { title: '三国志', color: 0x2a1418, accent: 0xc8321c, trim: 0xffd23f, draw: drawThreeKingdoms },
  { title: '侍', color: 0x1b1f3a, accent: 0xc81e66, trim: 0x35e0d0 },
  { title: '格闘王', color: 0x1a1a22, accent: 0xb86c00, trim: 0xff3d81, draw: drawVersus },
  { title: '太平洋', color: 0x14243a, accent: 0x1a56c4, trim: 0xffd23f, draw: drawNaval },
  { title: 'YOUR GAME', color: 0x202028, accent: 0x0c8478, trim: 0xff3d81, draw: drawYourGame },
];

// Neon and light boxes. `wall` names the building front the sign hangs on (it hides with that wall).
const SIGNS = [
  { text: 'ゲームセンター', color: '#ff3d81', vertical: false, charSize: 0.5, at: [-2.3, 3.78, -0.9], wall: 'arcade', glow: 0.3 },
  { text: '遊戯', color: '#ff3d81', charSize: 0.6, at: [0.62, 5.7, -0.7], mount: 'left', wall: 'laneLeft1' },
  { text: 'ゲーム', color: '#35e0d0', charSize: 0.5, at: [-3.82, 5.3, 3.2], mount: 'left', wall: 'left', flicker: 0.5, seed: 3 },
  { text: '電玩', color: '#ffb02e', charSize: 0.55, at: [1.82, 4.6, -2.8], mount: 'right', wall: 'right2' },
  { text: '오락실', color: '#5dff9a', charSize: 0.45, at: [0.6, 4.3, -6.6], mount: 'left', wall: 'laneLeft1', glow: 0 },
  { text: '三国志', color: '#ff5a3a', charSize: 0.5, at: [1.85, 5.7, -9.8], mount: 'right', wall: 'right3', flicker: 0.3, seed: 8, glow: 0 },
  { text: '侍', color: '#b388ff', charSize: 0.9, at: [0.75, 6.6, -13.2], mount: 'left', wall: 'laneLeft2', glow: 0 },
  { text: '酒場', color: '#35e0d0', charSize: 0.5, at: [1.9, 4.1, -16.5], mount: 'right', wall: 'right3', glow: 0, flicker: 0.7, seed: 5 },
  { text: '歴史', color: '#ff4fa0', vertical: false, charSize: 1.3, at: [1.3, 7.3, Z_END + 0.15], wall: 'end', glow: 0.5 },
  { text: '拉麵', color: '#ffd27a', lightbox: true, ink: '#6a1010', charSize: 0.4, at: [-4.0, 3.35, 7.4], mount: 'left', wall: 'left', glow: 0 },
  { text: '新作入荷', color: '#ffe9a8', lightbox: true, ink: '#14306a', charSize: 0.27, at: [0.62, 0.66, 0.7], rotY: 0.45, glow: 0.22 },
];

const info = {
  title: 'The Arcade Alley',
  cn: '電玩小巷',
  era: 'A night out · c. 1990s',
  place: 'A composite East Asian back street',
  summary: 'A rainy back alley in the 1990s — part Tokyo, part Taipei, part Seoul — where coin-operated machines glow under an awning. This course treats video games the way historians treat films or novels: as sources that carry ideas about East Asia’s past, and as a medium you will learn to design in yourself.',
  hotspots: [
    {
      title: 'Arcades across East Asia', cn: '街機 · ゲームセンター · 오락실', position: [-2.3, 2.3, -1.4],
      text: 'In the 1980s and 1990s coin-operated arcades were a shared urban youth culture: “game centres” in Japan, 電玩 or 街機 halls in Taiwan, Hong Kong and mainland China, 오락실 in South Korea, later joined by the PC bang. The same machines and hit titles crossed borders, even as parents and governments worried about what young people were doing there.',
      view: { position: [-1.5, 1.75, 4.4], target: [-2.3, 1.35, -2.2] },
    },
    {
      title: 'History as a game world', cn: '三國志 · 戦国', position: [-4.1, 2.1, -3],
      text: 'Many of the region’s best-known games are set in its past: the Three Kingdoms of third-century China, Japan’s Warring States (Sengoku) era, the Second World War in Asia and the Pacific. Koei’s strategy series Nobunaga’s Ambition (1983) and Romance of the Three Kingdoms (1985) turned both periods into long-running franchises. Games simplify and dramatise, but for millions of players they are a first encounter with this history — which makes them powerful carriers of historical memory.',
      view: { position: [-3.3, 1.5, 0.3], target: [-4.0, 1.2, -3.2] },
    },
    {
      title: 'From player to maker', cn: '自己做遊戲', position: [-0.5, 2.1, -3],
      text: 'The last cabinet is empty because it is yours. The course ends with a final project in which you design your own history game: choosing a moment, deciding what the player can and cannot do, and defending those choices with evidence. Building a game is one of the best ways to see that every game makes an argument about the past.',
      view: { position: [-1.3, 1.5, 0.3], target: [-0.5, 1.2, -3.2] },
    },
    {
      title: 'Reading games as sources', cn: '史料', position: [1.3, 4.6, -7],
      text: 'Historians read a game the way they read a film, a textbook or a monument. Who made it, when, and for which audience? What does it include, leave out, or turn into fun? The signs down this lane mix Japanese, Chinese and Korean because games — like the history they depict — are remembered differently across the region.',
      view: { position: [0.8, 1.7, 2.8], target: [1.3, 3.3, -9] },
    },
  ],
};

const place = (obj, [x, y, z], rotY = 0) => { obj.position.set(x, y, z); obj.rotation.y = rotY; return obj; };

export default {
  id: 'arcade-alley',
  info,

  atmosphere: {
    exposure: 1.12,
    fog: { color: 0x150f2c, density: 0.032 },
    sky: { top: 0x06050f, horizon: 0x2a1846, bottom: 0x0a0716, sunGlow: 0, stars: 0 },
    hemi: { sky: 0x4a4a9a, ground: 0x241436, intensity: 0.55 },
    sun: false,                                   // night: all light comes from neon, screens and lamps
    bloom: { strength: 0.8, threshold: 0.76, knee: 0.22, radius: 1.2 },   // glow pass: only the tubes, screens and lantern cores
    grade: { color: '#6a3cff', opacity: 0.06 },
  },

  camera: {
    position: [0.5, 1.85, 9.8], target: [-1.4, 1.75, -1.2], fov: 50, near: 0.1, far: 220,
    from: [1.0, 2.7, 12.5], introDuration: 3,
    minDistance: 2.2, maxDistance: 13, minPolar: 0.75, maxPolar: Math.PI / 2 + 0.1,
  },

  // what you hear (see js/core/audio.js): arcade-machine arpeggios over a warm synth; rain, neon hum and the machines down the alley
  sound: {
    music: { root: 45, scale: 'dorian', tempo: 104, pad: 'warm', lead: 'chip', style: 'arp', density: 0.6 },
    ambience: { rain: 0.4, hum: 0.4, arcade: 0.5 },
    steps: 'stone',
  },

  steps: [
    {
      label: 'Soaking the pavement',
      run(ctx) {
        ctx.state.glowing = [];   // everything that should be mirrored in the wet ground
        ctx.state.walls = {};
        ctx.add(createAlleyGround({ width: 44, depth: 64, center: [0, -6] }));
        ctx.add(createMist({ size: 46, y: 0.4, layers: 1, color: 0x6a4a9c, opacity: 0.28, scale: 2.2, speed: 0.02, center: [0, -4] }));
      },
    },
    {
      label: 'Stacking the shopfronts',
      run(ctx) {
        const W = ctx.state.walls, L = Math.PI / 2, R = -Math.PI / 2;
        const wall = (name, opts, pos, rotY) => { W[name] = place(createAlleyFacade(opts), pos, rotY); };
        wall('left', { width: Z_BACK - Z_ARCADE, height: 11, floors: 3, bays: 5, wall: 0x4f5560, style: 'tile', ground: 'shops', seed: 3 }, [X_LEFT, 0, (Z_BACK + Z_ARCADE) / 2], L);
        wall('arcade', { width: BAY.width, height: 7.2, floors: 2, bays: 3, wall: 0x5c4f58, style: 'tile', ground: null, lit: 0.5, seed: 5 }, [(X_LEFT + X_LANE) / 2, BAY.height, Z_ARCADE], 0);
        wall('laneLeft1', { width: 10, height: 10.1, floors: 3, bays: 4, wall: 0x5c4f58, style: 'tile', ground: 'doors', seed: 7 }, [X_LANE, 0, Z_ARCADE - 5], L);
        wall('laneLeft2', { width: 14, height: 12.6, floors: 4, bays: 5, wall: 0x3f4a55, style: 'concrete', ground: 'shutters', seed: 9 }, [X_LANE, 0, Z_ARCADE - 17], L);
        wall('right1', { width: 10, height: 10, floors: 3, bays: 4, wall: 0x5a5348, style: 'plaster', ground: 'shutters', seed: 11 }, [X_RIGHT, 0, 8], R);
        wall('right2', { width: 12, height: 13, floors: 4, bays: 4, wall: 0x46505c, style: 'tile', ground: 'shops', seed: 13 }, [X_RIGHT, 0, -3], R);
        wall('right3', { width: 16, height: 10.6, floors: 3, bays: 6, wall: 0x55504c, style: 'concrete', ground: 'shutters', seed: 15 }, [X_RIGHT, 0, -17], R);
        wall('end', { width: 9, height: 12, floors: 3, bays: 3, wall: 0x4a4458, style: 'tile', ground: 'shops', lit: 0.5, seed: 17 }, [1.3, 0, Z_END], 0);
        wall('back', { width: X_RIGHT - X_LEFT, height: 10.4, floors: 3, bays: 3, wall: 0x4c5058, style: 'plaster', ground: 'shutters', seed: 19 }, [(X_LEFT + X_RIGHT) / 2, 0, Z_BACK], Math.PI);
        // the walls are added to the scene in the last step, once everything hanging on them is attached
      },
    },
    {
      label: 'Switching on the arcade',
      run(ctx) {
        const bay = place(createAlleyArcadeBay({ ...BAY, slots: CABINETS.length }), [(X_LEFT + X_LANE) / 2, 0, Z_ARCADE]);
        ctx.add(bay);
        bay.updateMatrixWorld(true);
        const slots = bay.userData.slots.map((s) => bay.localToWorld(s.clone()));
        CABINETS.forEach((opts, i) => {
          const cab = createArcadeCabinet({ height: 1.75, glow: false, ...opts });
          cab.position.copy(slots[i]);
          cab.rotation.y = (i - (CABINETS.length - 1) / 2) * -0.035;
          ctx.add(cab);
          ctx.state.glowing.push(cab);
        });
        // one shared bloom for the whole row instead of two sprites per machine
        const bloomA = createGlow(0xff3d81, 6.5, 0.3); bloomA.position.set(-2.9, 1.7, -1.6);
        const bloomB = createGlow(0x35e0d0, 5, 0.22); bloomB.position.set(-1.2, 1.4, -1.5);
        ctx.add(bloomA); ctx.add(bloomB);
        ctx.state.glowing.push(bloomA, bloomB);
        // pin the points of interest to the machines
        const first = slots[0], last = slots[slots.length - 1];
        info.hotspots[1].position = [first.x, 2.05, first.z];
        info.hotspots[1].view = { position: [first.x + 0.9, 1.5, first.z + 3.2], target: [first.x, 1.15, first.z] };
        info.hotspots[2].position = [last.x, 2.05, last.z];
        info.hotspots[2].view = { position: [last.x - 0.9, 1.5, last.z + 3.2], target: [last.x, 1.15, last.z] };
      },
    },
    {
      label: 'Bending the neon',
      run(ctx) {
        for (const { at, wall, rotY = 0, ...opts } of SIGNS) {
          const sign = place(createNeonSign(opts), at, rotY);
          ctx.state.glowing.push(sign);
          if (wall) ctx.state.walls[wall].attach(sign); else ctx.add(sign);
        }
        // red lanterns strung across the court and the lane
        for (const o of [
          { from: [X_LEFT + 0.1, 4.1, 4.8], to: [X_RIGHT - 0.1, 4.1, 2.4], count: 6, sag: 0.45, size: 0.2 },
          { from: [X_LANE + 0.1, 3.8, -4.2], to: [X_RIGHT - 0.1, 3.8, -5.4], count: 3, sag: 0.2, size: 0.17 },
        ]) {
          const string = createAlleyLanternString(o);
          ctx.add(string);
          ctx.state.glowing.push(string);
        }
        const noodle = place(createPaperLantern({ size: 0.26, cord: 0.35 }), [X_LEFT + 0.55, 2.35, 8.6]);
        ctx.state.walls.left.attach(noodle);
        ctx.state.glowing.push(noodle);
      },
    },
    {
      label: 'Parking the bicycle',
      run(ctx) {
        const { walls, glowing } = ctx.state;
        const vending = place(createVendingMachine(), [X_RIGHT - 0.42, 0, 4.3], -Math.PI / 2);
        const cat = place(createAlleyCat(), [X_RIGHT - 0.5, 1.89, 4.5], -Math.PI / 2 + 0.5);
        const crates = place(createAlleyCrates({ count: 5 }), [X_RIGHT - 0.35, 0, 3.05], -Math.PI / 2);
        for (const o of [vending, cat, crates]) walls.right1.attach(o);
        glowing.push(vending);

        const pole = place(createAlleyUtilityPole({ height: 7.6 }), [X_RIGHT - 0.4, 0, 1.3]);
        ctx.add(pole);
        glowing.push(pole);
        ctx.state.lamp = pole.localToWorld(pole.userData.lamp.clone());
        const top = [pole.position.x, 7.3, pole.position.z];
        ctx.add(createAlleyCables({
          spans: [
            [[top[0], 7.3, top[2] - 0.6], [X_LEFT, 8.3, -0.6], 0.7], [[top[0], 7.25, top[2] - 0.25], [X_LEFT, 8.0, -0.4], 0.9],
            [[top[0], 7.3, top[2] + 0.6], [X_LEFT, 6.6, 7.5], 0.6], [[top[0], 6.6, top[2]], [X_LEFT, 7.4, 3.0], 0.8],
            [[top[0], 7.3, top[2] - 0.6], [X_RIGHT - 0.1, 7.6, -13], 0.9], [[top[0], 7.25, top[2] - 0.25], [X_LANE + 0.1, 7.8, -11], 1.0],
            [[X_LANE + 0.1, 6.2, -3], [X_RIGHT - 0.1, 5.6, -7.5], 0.35], [[X_LANE + 0.1, 5.2, -12], [X_RIGHT - 0.1, 6.0, -15], 0.3],
            [[top[0], 7.3, top[2] + 0.6], [X_RIGHT - 0.1, 7.0, 12], 0.7],
          ],
        }));

        const bike = place(createAlleyBicycle(), [X_LEFT + 0.55, 0, 4.3], Math.PI / 2 + 0.12);
        const stool = place(createAlleyStool(), [X_LEFT + 0.8, 0, 6.6]);
        const plant = place(createAlleyPlant(), [X_LEFT + 0.35, 0, -0.45]);
        for (const o of [bike, stool, plant]) walls.left.attach(o);
        const trash = place(createAlleyTrash(), [X_LANE + 0.4, 0, -2.3], Math.PI / 2);
        walls.laneLeft1.attach(trash);
        ctx.add(place(createAlleyStool({ color: 0xb3262e }), [-0.2, 0, 0.9]));
      },
    },
    {
      label: 'Letting it rain',
      run(ctx) {
        const { walls, glowing, lamp } = ctx.state;
        for (const w of Object.values(walls)) ctx.add(w);
        // on weak machines only the near half of the alley is mirrored in the wet ground
        const p = new THREE.Vector3();
        ctx.add(createReflections(ctx.lowPower ? glowing.filter((o) => o.getWorldPosition(p).z > -9) : glowing, { halos: !ctx.lowPower }));

        // the only three real lights: arcade pink, sodium street lamp, cyan from the lane
        const arcade = new THREE.PointLight(0xff6fb0, 30, 14, 2); arcade.position.set(-2.3, 2.5, -1.9);
        const street = new THREE.PointLight(0xffa850, 36, 18, 2); street.position.copy(lamp);
        const lane = new THREE.PointLight(0x35e0d0, 26, 16, 2); lane.position.set(1.3, 3.6, -6.4);
        ctx.scene.add(arcade, street, lane);
        ctx.onUpdate(flicker(arcade, { amount: 0.07, speed: 11, seed: 2 }));

        // someone with an umbrella, walking the lane and stopping to read the signs
        ctx.add(createAlleyPasserby({ from: [1.55, -22.5], to: [1.35, -6.4] }));

        ctx.add(createParticles({ count: ctx.lowPower ? 700 : 1500, box: [16, 10, 26], center: [-0.6, 5, -1], color: 0xaab4e8, size: 0.5, opacity: 0.42, velocity: [0.4, -13, 0.2], sway: 0.02, stretch: 3, seed: 4 }));
        if (!ctx.lowPower) ctx.add(createParticles({ count: 240, box: [12, 0.06, 22], center: [-0.9, 0.04, 0.5], color: 0xcfd8ff, size: 0.1, opacity: 0.7, velocity: [0, 0, 0], sway: 0, twinkle: 1, additive: true, seed: 9 }));
        // steam from a street grate in the lane, and from the noodle shop's kitchen duct
        ctx.add(place(createPlume({ count: 36, color: 0xc9b6ea, size: 2.2, opacity: 0.3, rise: 3.4, spread: 0.6, rate: 0.22, wind: [0.3, 0, 0.5], seed: 5 }), [1.4, 0.05, -3.6]));
        if (!ctx.lowPower) ctx.add(place(createPlume({ count: 28, color: 0xe8d0c0, size: 1.8, opacity: 0.26, rise: 2.8, spread: 0.45, rate: 0.26, wind: [0.5, 0, -0.2], seed: 6 }), [X_LEFT + 0.4, 2.7, 7.9]));
      },
    },
  ],
};
