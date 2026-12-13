// THE MAKER'S DESK — the final project of "East Asia through Video Games".
// A desk at night, rain on the window, a small game half built on the monitor. Five points of interest
// walk through the work: research, design document, prototype (with AI tools), playtest, reflection.
// Everything on the screen, in the sketchbook and on the pin board is drawn in code and is an invented example.
//
//   info        the words on the card and the points of interest (edit freely)
//   atmosphere  ALL the mood settings: tone, fog, light, glow, colour grade
//   camera      where the visitor starts and how far they can roam
//   steps       the build list — one entry per group of components, which also drives the loading bar
//
// Layout, in units of 10 cm. The desk top is at y = H; the desk runs x -9…9, z -4…4; the wall is at z = WALL.
import * as THREE from 'three';
import { createParticles, createPlume } from '../core/atmosphere.js';
import { createMakerRoom, createMakerWindowView, createMakerFairyLights, createMakerDesk, createMakerStool, createMakerCorkBoard } from '../components/MakerRoom.js';
import { createMakerMonitor } from '../components/MakerMonitor.js';
import {
  createMakerKeyboard, createMakerMouse, createMakerSketchbook, createMakerStickyNotes, createMakerBookStack,
  createMakerMug, createMakerLamp, createMakerGamepad, createMakerSheet, createMakerPlant, createMakerCat,
} from '../components/MakerProps.js';

const H = 7.4, WALL = -4.6;
const WINDOW = { x: 8, y: 9.6, width: 12, height: 9.4 };
const BOARD = [-5.2, 17.5];                       // centre of the pin board on the wall
const AT = {                                      // where things stand on the desk: [x, z, turn]
  monitor: [0, -2.2, 0], keyboard: [0.3, 1.0, 0.03], mouse: [4.0, 1.1, -0.08],
  books: [-6.0, -2.5, 0.06], lamp: [-8.3, -0.6, -0.6], sketchbook: [-5.0, 2.1, 0.1],
  mug: [5.5, -1.3, 0.7], sheet: [6.6, 1.8, -0.16], gamepad: [6.9, 2.45, 0.4],
};
const place = (obj, [x, z, turn = 0], y = H) => { obj.position.set(x, y, z); obj.rotation.y = turn; return obj; };

const info = {
  title: 'The Maker’s Desk',
  cn: '動手做',
  era: 'Your final project',
  place: 'A desk, late at night',
  summary: 'The course ends at a desk like this one, where you make a small game about East Asia’s past. Nobody expects a studio production. The point is to find out what happens to history when you have to turn it into rules. The work runs from the library to a playtest and back again; the five points of interest follow it round the desk.',
  hotspots: [
    {
      title: 'Start in the sources', cn: '史料', position: [AT.books[0], H + 4.1, AT.books[1] + 0.4],
      text: 'A game about the past begins as research. In this course you choose a topic, read what historians have written about it, and look for primary sources you can build on. Notes come before mechanics: you cannot decide what a merchant, a monk or a soldier can do in your game until you know what they could do in their world. Keep track of where each idea came from. You will need it at the end.',
      view: { position: [-0.8, H + 2.3, 7.4], target: [-5.2, H + 1.9, -2.2] },
    },
    {
      title: 'The design document', cn: '設計', position: [AT.sketchbook[0], H + 0.9, AT.sketchbook[1]],
      text: 'Next the plan goes on paper: what the player does, what they are trying to achieve, and what the game argues about the past. The sketchbook pairs each mechanic with a claim — prices that jump after a flood say something about how markets worked. It also lists what is being left out. Every game simplifies; a good design document does it on purpose and says so.',
      view: { position: [-3.4, H + 6.6, 8.0], target: [-4.4, H + 0.1, 1.7] },
    },
    {
      title: 'Prototype, with AI as an assistant', cn: '試作', position: [AT.monitor[0], H + 6.3, AT.monitor[1]],
      text: 'Then you build a rough version that runs. In this course you can use AI tools to help: to draft code, sketch placeholder art or explain an error message. Treat them as an eager assistant who has not done the reading. A model can draw a market stall in seconds and get the century wrong with complete confidence. You check its work against your sources, you decide what goes in, and you say how you used it.',
      view: { position: [1.8, H + 4.6, 8.6], target: [0.5, H + 3.3, -2] },
    },
    {
      title: 'Playtest', cn: '試玩', position: [AT.gamepad[0], H + 1.1, AT.gamepad[1]],
      text: 'A game is not finished until someone else has played it. Hand over the controller, say nothing, and watch. Where do they get stuck? What do they think the game is telling them about the past? Players rarely take away the lesson the designer intended, and that gap is the most useful evidence you will collect. Write it down, fix what you can, and test again.',
      view: { position: [8.4, H + 5.2, 8.0], target: [5.8, H + 0.2, 1.0] },
    },
    {
      title: 'Reflect', cn: '反思', position: [BOARD[0], BOARD[1] + 0.4, WALL + 0.3],
      text: 'The last step is to look at your own game the way you have learned to look at commercial ones. What does it claim? What did it flatten or leave out, and who is missing from it? What would a historian object to? Making a game shows you how many decisions hide inside every game about history. Once you have had to make them yourself, you will not play the same way again.',
      view: { position: [-2.6, BOARD[1] - 1.2, 9.5], target: [BOARD[0] + 0.9, BOARD[1] - 0.2, WALL] },
    },
  ],
};

export default {
  id: 'maker-desk',
  info,

  atmosphere: {
    exposure: 1.08,
    fog: { color: 0x0c0d1a, density: 0.004 },
    sky: false,                                                    // an interior
    hemi: { sky: 0x5266a8, ground: 0x2a1c18, intensity: 0.62 },     // cool light from the window
    ambient: { color: 0xffb880, intensity: 0.07 },
    // the "sun" here is the desk lamp's pool of light: warm, from the upper left, with soft static shadows
    sun: { color: 0xffd2a0, intensity: 1.25, position: [-7.5, 13.5, 4.5], target: [-2, H, 0.5], shadowSize: 13, shadowMap: 2048, bias: -0.0004, normalBias: 0.03 },
    bloom: { strength: 0.8, threshold: 0.7, knee: 0.2, radius: 1 },
    grade: { color: '#ffb070', opacity: 0.05 },
  },

  camera: {
    position: [10.5, 15, 22], target: [0.8, 11.5, -1.6], fov: 40, near: 0.2, far: 300,
    minDistance: 4, maxDistance: 34, minPolar: 0.5, maxPolar: 1.52, pan: false,
  },

  // first-person walk mode: where you start and what you face (see js/core/walk.js)
  walk: { start: [1, 9.5, 2.6], look: [0, 12, -2.2], eye: 1.3 }, // on the desk top, among the notes

  // what you hear (see js/core/audio.js): a quiet piano for working late; rain on the window, the computer, the keyboard
  sound: {
    music: { root: 53, scale: 'gong', tempo: 72, pad: 'warm', lead: 'piano', density: 0.55 },
    ambience: { rain: 0.35, hum: 0.15, keys: 0.4 },
    steps: 'wood',
  },

  steps: [
    {
      label: 'Drawing the curtains back',
      run(ctx) {
        ctx.add(createMakerRoom({ back: WALL, window: WINDOW }));
        if (ctx.atmo.sun) ctx.atmo.sun.shadow.radius = 4;
        const view = createMakerWindowView({ width: WINDOW.width, height: WINDOW.height, rain: ctx.lowPower ? 110 : 260 });
        view.position.set(WINDOW.x, WINDOW.y + WINDOW.height / 2, WALL);
        ctx.add(view);
        const x0 = WINDOW.x - WINDOW.width / 2, x1 = WINDOW.x + WINDOW.width / 2, top = WINDOW.y + WINDOW.height;
        ctx.add(createMakerFairyLights({ from: [x0 - 0.3, top + 0.5, WALL + 0.3], to: [x1 + 0.3, top + 0.5, WALL + 0.3], count: ctx.lowPower ? 9 : 16 }));
      },
    },
    {
      label: 'Clearing the desk',
      run(ctx) {
        ctx.add(createMakerDesk({ height: H }));
        ctx.add(place(createMakerStool(), [1.2, 7.8], 0));
        const board = createMakerCorkBoard();
        board.position.set(BOARD[0], BOARD[1], WALL + 0.13);
        ctx.add(board);
      },
    },
    {
      label: 'Switching on the monitor',
      run(ctx) {
        const monitor = place(createMakerMonitor({ fps: ctx.lowPower ? 5 : 10 }), AT.monitor);
        ctx.add(monitor);
        ctx.add(place(createMakerKeyboard(), AT.keyboard));
        ctx.add(place(createMakerMouse(), AT.mouse));
        if (!ctx.lowPower) {                                         // the screen's own cool light on the desk
          const glow = new THREE.PointLight(0x7aa8ff, 16, 15, 2);
          glow.position.set(AT.monitor[0], H + 3.2, AT.monitor[1] + 1.6);
          ctx.scene.add(glow);
          ctx.onUpdate((t) => { glow.intensity = 16 * (0.9 + 0.1 * Math.sin(t * 3.1) * Math.sin(t * 1.3)); });
        }
      },
    },
    {
      label: 'Stacking the reading',
      run(ctx) {
        ctx.add(place(createMakerBookStack(), AT.books));
        ctx.add(place(createMakerSketchbook({ width: 5.2, depth: 3.4 }), AT.sketchbook));
        const lamp = place(createMakerLamp(), AT.lamp);
        lamp.traverse((o) => { o.castShadow = false; });             // the lamp is the light: it should not shade itself
        ctx.add(lamp);
        lamp.updateMatrixWorld(true);
        const bulb = new THREE.PointLight(0xffc888, 46, 20, 2);
        bulb.position.copy(lamp.localToWorld(lamp.userData.bulb.clone()));
        ctx.scene.add(bulb);
      },
    },
    {
      label: 'Laying out the playtest',
      run(ctx) {
        ctx.add(place(createMakerSheet({ lines: [{ text: 'starts without help', done: true }, { text: 'reads the signs', done: true }, { text: 'finds the ferry', done: false }, { text: 'says what it means', done: false }] }), AT.sheet));
        ctx.add(place(createMakerGamepad(), AT.gamepad, H + 0.02));
        const mug = place(createMakerMug(), AT.mug);
        ctx.add(mug);
        const steam = createPlume({ count: ctx.lowPower ? 8 : 16, color: 0xfff0dc, size: 0.9, opacity: 0.2, rise: 2.6, spread: 0.4, rate: 0.16, wind: [0.25, 0, 0.1], seed: 4 });
        steam.position.copy(mug.position).add(mug.userData.steam);
        ctx.add(steam);
        const wallX = (BOARD[0] + 4.8 + 0.22 + WINDOW.x - WINDOW.width / 2 - 0.35) / 2, up = [Math.PI / 2, 0, 0];
        ctx.add(createMakerStickyNotes({
          notes: [
            { text: 'playtest\nFriday!', color: 0, pos: [wallX, BOARD[1] + 1.5, WALL + 0.03], rot: [up[0], 0.06, 0] },
            { text: 'why this\nmechanic?', color: 1, pos: [wallX + 0.05, BOARD[1] + 0.3, WALL + 0.035], rot: [up[0], -0.08, 0] },
            { text: 'save\noften', color: 3, pos: [wallX - 0.04, BOARD[1] - 0.9, WALL + 0.03], rot: [up[0], 0.04, 0] },
            { text: 'bug:\nbridge', color: 2, pos: [2.9, H + 0.012, 2.9], rot: [0, 0.25, 0] },
          ],
        }));
      },
    },
    {
      label: 'Letting the cat in',
      run(ctx) {
        const sill = WINDOW.y;
        const cat = createMakerCat({ scale: 0.82 });
        cat.position.set(WINDOW.x + 2.2, sill, WALL + 0.7);
        cat.rotation.y = -0.25;
        ctx.add(cat);
        const plant = createMakerPlant();
        plant.position.set(WINDOW.x - 4.3, sill, WALL + 0.75);
        plant.castShadow = false;
        ctx.add(plant);
        if (ctx.lowPower) return;
        // motes drifting through the lamplight
        ctx.add(createParticles({ count: 90, box: [18, 8, 10], center: [-1, H + 4.5, 1], color: 0xffd9a8, size: 0.09, opacity: 0.5, velocity: [0.04, -0.02, 0.03], sway: 0.5, twinkle: 0.6, additive: true, seed: 6 }));
      },
    },
  ],
};
