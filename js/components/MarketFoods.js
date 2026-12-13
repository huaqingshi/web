// MarketFoods — what is cooking on each stall's counter: pots, steamers, grills, skewers, bowls.
//
//   createMarketFoods({ stalls, lowPower })
//
// Each stall's `kind` chooses a recipe from KITS below ('noodles', 'steamers', 'grill', 'tanghulu', 'eggs',
// 'tteok', 'boba', 'jajang', 'tofu', 'omelette', 'takoyaki'). A recipe is a small function that places
// primitive shapes in the stall's own coordinates (see MarketStall.js), so adding a dish means adding a recipe.
// Draw calls: one mesh for all solid food and cookware, one for everything that glows (coals, flames),
// one instanced mesh for the candied-fruit balls, plus one small particle cloud per steam or smoke plume.
//   returned group.userData.spots[kind] → world position of that stall's centrepiece (for labels and lights)
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { createPlume, createParticles } from '../core/atmosphere.js';
import { makeRng } from '../core/rng.js';
import { COUNTER, stallFrame, stallPoint } from './MarketStall.js';

const T = COUNTER, STEEL = 0xa9b0b5, IRON = 0x232326, BAMBOO = 0xc9a468, STICK = 0xd8c08a, BOWL = 0xf1ece0;

// --- small shared shapes ----------------------------------------------------------------------------
const burner = (k, x, z) => {
  k.pb.box(0.44, 0.1, 0.44, { pos: [x, T + 0.05, z], color: IRON });
  k.glow.cyl(0.15, 0.17, 0.035, 10, { pos: [x, T + 0.115, z], color: 0x3f6fff });
  k.glow.cyl(0.1, 0.12, 0.04, 8, { pos: [x, T + 0.12, z], color: 0xff8a2a });
};
const pot = (k, x, z, r, h, y = T + 0.12, color = STEEL, liquid = 0xb88a4a) => {
  k.pb.cyl(r, r * 0.94, h, 14, { pos: [x, y + h / 2, z], color });
  k.pb.cyl(r * 1.04, r * 1.04, 0.025, 14, { pos: [x, y + h, z], color: 0xc9ced2 });
  k.pb.cyl(r * 0.93, r * 0.93, 0.012, 14, { pos: [x, y + h + 0.012, z], color: liquid });
  for (const sx of [-1, 1]) k.pb.box(0.09, 0.025, 0.05, { pos: [x + sx * (r + 0.04), y + h * 0.82, z], color: IRON });
};
const bowl = (k, x, z, fill, y = T, r = 0.12) => {
  k.pb.cyl(r, r * 0.55, r * 0.6, 10, { pos: [x, y + r * 0.3, z], color: BOWL });
  if (fill !== undefined) k.pb.cyl(r * 0.9, r * 0.9, 0.012, 10, { pos: [x, y + r * 0.6, z], color: fill });
};
const tray = (k, x, z, w, d, color = 0x8f969c, y = T) => k.pb.box(w, 0.025, d, { pos: [x, y + 0.012, z], color });
const blob = (k, x, y, z, s, color, seg = 6) => k.pb.sphere(1, { pos: [x, y, z], scale: s, color }, seg, 5);

// --- recipes ---------------------------------------------------------------------------------------
const KITS = {
  // beef noodle soup / ramen: stockpot, strainers, stacked bowls, noodle nests
  noodles(k) {
    burner(k, -0.9, 0.75); pot(k, -0.9, 0.75, 0.34, 0.46);
    for (const a of [0.5, 2.2]) {
      const x = -0.9 + Math.cos(a) * 0.24, z = 0.75 + Math.sin(a) * 0.24;
      k.pb.cyl(0.085, 0.07, 0.13, 8, { pos: [x, T + 0.56, z], color: 0x80868c });
      k.pb.box(0.03, 0.02, 0.34, { pos: [x + Math.cos(a) * 0.2, T + 0.66, z + Math.sin(a) * 0.2], rot: [0.35, -a + Math.PI / 2, 0], color: 0x6b4a32 });
    }
    k.steam.push({ at: [-0.9, T + 0.62, 0.75], size: 1.25, main: true });
    burner(k, -0.22, 0.68); pot(k, -0.22, 0.68, 0.23, 0.3, T + 0.12, STEEL, 0x7a3a1e);
    k.steam.push({ at: [-0.22, T + 0.46, 0.68], size: 0.8 });
    for (let i = 0; i < 6; i++) k.pb.cyl(0.125, 0.07, 0.07, 10, { pos: [0.42, T + 0.035 + i * 0.034, 0.58], color: i % 2 ? BOWL : 0xdfe6ee });
    for (let i = 0; i < 4; i++) k.pb.cyl(0.125, 0.07, 0.07, 10, { pos: [0.72, T + 0.035 + i * 0.034, 0.56], color: BOWL });
    tray(k, 1.12, 0.6, 0.6, 0.4, 0x8a6a4a);
    for (let i = 0; i < 6; i++) blob(k, 0.92 + (i % 3) * 0.2, T + 0.05, 0.5 + Math.floor(i / 3) * 0.19, [0.085, 0.04, 0.085], i % 2 ? 0xe9d48e : 0xe0c878);
    // two bowls ready to go: broth, noodles, beef, scallion
    for (const [x, z] of [[0.35, 0.98], [0.78, 1.0]]) {
      bowl(k, x, z, 0x7a3a1e, T, 0.14);
      blob(k, x - 0.02, T + 0.09, z, [0.075, 0.022, 0.07], 0xe9d48e);
      k.pb.box(0.05, 0.025, 0.04, { pos: [x + 0.05, T + 0.1, z + 0.03], rot: [0, 0.5, 0], color: 0x5a2e1c });
      k.pb.box(0.045, 0.025, 0.04, { pos: [x + 0.04, T + 0.1, z - 0.04], rot: [0, -0.3, 0], color: 0x6b3a22 });
      k.pb.cyl(0.03, 0.03, 0.012, 6, { pos: [x - 0.05, T + 0.105, z + 0.04], color: 0x5f9a3e });
    }
    k.pb.cyl(0.05, 0.05, 0.14, 8, { pos: [1.3, T + 0.07, 1.0], color: 0x80868c });
    for (let i = 0; i < 5; i++) k.pb.box(0.008, 0.2, 0.008, { pos: [1.28 + (i % 3) * 0.02, T + 0.17, 0.99 + (i % 2) * 0.02], rot: [0, 0, (i - 2) * 0.05], color: STICK });
    k.spot = [-0.9, T + 0.5, 0.75];
  },
  // steamed buns and soup dumplings: the bamboo tower
  steamers(k) {
    burner(k, -0.9, 0.75);
    k.pb.cyl(0.37, 0.3, 0.14, 14, { pos: [-0.9, T + 0.17, 0.75], color: STEEL });
    const tier = (x, z, y, r) => { k.pb.cyl(r, r, 0.115, 14, { pos: [x, y + 0.058, z], color: BAMBOO }); k.pb.cyl(r * 1.02, r * 1.02, 0.028, 14, { pos: [x, y + 0.1, z], color: 0x8b6a3c }); };
    for (let i = 0; i < 6; i++) tier(-0.9, 0.75, T + 0.24 + i * 0.118, 0.33);
    k.pb.cyl(0.1, 0.34, 0.1, 14, { pos: [-0.9, T + 0.24 + 6 * 0.118 + 0.05, 0.75], color: 0xb8935a });
    k.pb.sphere(0.035, { pos: [-0.9, T + 1.06, 0.75], color: 0x6b4a32 }, 6, 5);
    k.steam.push({ at: [-0.9, T + 1.0, 0.75], size: 1.3, main: true }, { at: [-0.62, T + 0.5, 0.9], size: 0.7 });
    // an open stack: white buns showing
    for (let i = 0; i < 2; i++) tier(-0.08, 0.72, T + i * 0.118, 0.3);
    k.pb.cyl(0.28, 0.28, 0.01, 12, { pos: [-0.08, T + 0.2, 0.72], color: 0xe6dcc0 });
    for (let i = 0; i < 7; i++) {
      const a = (i / 6) * 6.283, r = i === 6 ? 0 : 0.17;
      blob(k, -0.08 + Math.cos(a) * r, T + 0.25, 0.72 + Math.sin(a) * r, [0.075, 0.06, 0.075], 0xf8f3e6);
    }
    k.steam.push({ at: [-0.08, T + 0.3, 0.72], size: 0.85, main: true });
    // a tray of mantou, paper bags, tongs
    tray(k, 0.85, 0.72, 0.75, 0.5);
    for (let i = 0; i < 12; i++) blob(k, 0.58 + (i % 4) * 0.18, T + 0.07, 0.56 + Math.floor(i / 4) * 0.16, [0.075, 0.055, 0.06], i % 5 ? 0xf6f0e0 : 0xe9d9b0);
    k.pb.box(0.22, 0.12, 0.3, { pos: [1.38, T + 0.06, 0.95], color: 0xc9b48a });
    k.pb.box(0.02, 0.015, 0.3, { pos: [0.4, T + 0.035, 1.02], rot: [0, 0.5, 0], color: STEEL });
    k.spot = [-0.9, T + 0.6, 0.75];
  },
  // yakitori / chuan'r over charcoal
  grill(k, rng) {
    k.pb.box(1.9, 0.16, 0.32, { pos: [0, T + 0.16, 0.75], color: IRON });
    for (const sx of [-0.85, 0.85]) for (const sz of [0.63, 0.87]) k.pb.box(0.04, 0.08, 0.04, { pos: [sx, T + 0.04, sz], color: IRON });
    for (let i = 0; i < 14; i++) k.glow.box(0.125, 0.02, 0.11 + rng() * 0.1, { pos: [-0.84 + i * 0.129, T + 0.235, 0.75 + (rng() - 0.5) * 0.04], color: rng.pick([0xff5a14, 0xffa028, 0xd93a0c, 0xffc040]) });
    for (let i = 0; i < 13; i++) {
      const x = -0.78 + i * 0.13, glazed = i % 3 !== 1;
      k.pb.box(0.012, 0.012, 0.46, { pos: [x, T + 0.275, 0.79], color: STICK });
      for (let j = 0; j < 4; j++) k.pb.box(0.052, 0.036, 0.05, { pos: [x, T + 0.285, 0.64 + j * 0.062], rot: [0, rng() * 0.4, 0], color: j % 2 && !glazed ? 0x86b04a : rng.pick(glazed ? [0x8a4a22, 0xa5602a, 0x7a3a1a] : [0xc98a6a, 0xb5704a]) });
    }
    tray(k, 1.28, 0.6, 0.42, 0.36);
    for (let i = 0; i < 7; i++) { k.pb.box(0.01, 0.01, 0.34, { pos: [1.14 + i * 0.047, T + 0.04, 0.6], color: STICK }); k.pb.box(0.04, 0.03, 0.2, { pos: [1.14 + i * 0.047, T + 0.045, 0.55], color: 0xc98a7a }); }
    k.pb.cyl(0.085, 0.075, 0.13, 9, { pos: [-1.3, T + 0.065, 0.58], color: 0x3a1c10 });
    k.pb.box(0.02, 0.2, 0.02, { pos: [-1.27, T + 0.2, 0.58], rot: [0, 0, -0.3], color: 0x8a6a4a });
    k.pb.cyl(0.14, 0.14, 0.01, 12, { pos: [-1.22, T + 0.01, 1.0], color: 0xe9e2cf });        // paper fan
    k.pb.box(0.025, 0.012, 0.18, { pos: [-1.22, T + 0.01, 1.2], color: 0x8a6a4a });
    k.steam.push({ at: [-0.3, T + 0.35, 0.75], size: 1.5, smoke: true, main: true }, { at: [0.45, T + 0.35, 0.75], size: 1.3, smoke: true });
    k.embers = [0, T + 0.8, 0.75];
    k.spot = [0, T + 0.3, 0.75];
  },
  // tanghulu: candied hawthorn on sticks, stuck into a straw post
  tanghulu(k, rng) {
    const px = 1.05, pz = 0.62;
    k.pb.cyl(0.03, 0.035, 0.55, 6, { pos: [px, T + 0.27, pz], color: 0x6b4a32 });
    k.pb.cyl(0.13, 0.12, 0.75, 9, { pos: [px, T + 0.9, pz], color: 0xd9c07a });
    for (let i = 0; i < 3; i++) k.pb.cyl(0.135, 0.135, 0.025, 9, { pos: [px, T + 0.62 + i * 0.28, pz], color: 0xa8894a });
    for (let i = 0; i < 20; i++) {
      const a = i * 2.4, up = 0.55 + (i % 3) * 0.12, y0 = T + 0.6 + (i / 20) * 0.62, dir = new THREE.Vector3(Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up));
      const base = new THREE.Vector3(px + dir.x * 0.1, y0, pz + dir.z * 0.1), tip = base.clone().addScaledVector(dir, 0.56), mid = base.clone().lerp(tip, 0.5);
      const g = new THREE.CylinderGeometry(0.006, 0.006, 0.56, 4);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)); g.translate(mid.x, mid.y, mid.z);
      k.pb.add(g, { color: STICK });
      for (let j = 0; j < 5; j++) k.balls.push(base.clone().addScaledVector(dir, 0.16 + j * 0.088).toArray());
    }
    tray(k, -0.5, 0.75, 1.3, 0.55, 0xd8d2c4);
    for (let i = 0; i < 7; i++) {
      const x = -1.0 + i * 0.17;
      k.pb.box(0.01, 0.01, 0.5, { pos: [x, T + 0.045, 0.78], color: STICK });
      for (let j = 0; j < 5; j++) k.balls.push([x, T + 0.075, 0.58 + j * 0.088]);
    }
    burner(k, 0.42, 0.72);
    k.pb.cyl(0.2, 0.12, 0.1, 12, { pos: [0.42, T + 0.17, 0.72], color: IRON });
    k.glow.cyl(0.18, 0.18, 0.01, 12, { pos: [0.42, T + 0.215, 0.72], color: 0x9a5a12 });       // bubbling sugar
    k.steam.push({ at: [0.42, T + 0.3, 0.72], size: 0.6 });
    k.spot = [px, T + 1.0, pz];
  },
  // tea eggs in a cooker, oden simmering in a divided pan
  eggs(k, rng) {
    pot(k, -1.0, 0.75, 0.3, 0.3, T, 0x2c2c30, 0x24160e);
    for (let i = 0; i < 10; i++) { const a = i * 2.1, r = 0.06 + (i % 3) * 0.085; blob(k, -1.0 + Math.cos(a) * r, T + 0.325, 0.75 + Math.sin(a) * r, [0.05, 0.05, 0.062], i % 3 ? 0x6b4a2e : 0x8a6a48); }
    k.steam.push({ at: [-1.0, T + 0.4, 0.75], size: 0.9, main: true });
    k.pb.box(1.5, 0.15, 0.62, { pos: [0.5, T + 0.075, 0.75], color: STEEL });
    k.pb.box(1.42, 0.01, 0.54, { pos: [0.5, T + 0.15, 0.75], color: 0xb98a3a });
    for (const x of [0.02, 0.5, 0.98]) k.pb.box(0.012, 0.03, 0.54, { pos: [x, T + 0.16, 0.75], color: 0xc9ced2 });
    for (let i = 0; i < 4; i++) k.pb.cyl(0.062, 0.062, 0.05, 9, { pos: [-0.12 + (i % 2) * 0.01, T + 0.17, 0.55 + i * 0.13], color: 0xeadfb6 });                 // daikon
    for (let i = 0; i < 4; i++) k.pb.cyl(0.03, 0.03, 0.14, 7, { pos: [0.26, T + 0.17, 0.56 + i * 0.12], rot: [0, 0, Math.PI / 2], color: i % 2 ? 0xd9a868 : 0xc98f52 });   // chikuwa
    for (let i = 0; i < 3; i++) k.pb.cone(0.07, 0.03, 3, { pos: [0.66, T + 0.17, 0.58 + i * 0.16], rot: [0, i, 0], color: 0x6a6a66 });                            // konnyaku
    for (let i = 0; i < 3; i++) k.pb.box(0.1, 0.035, 0.1, { pos: [0.84, T + 0.17, 0.58 + i * 0.16], rot: [0, 0.3 * i, 0], color: 0xc9902e });                     // fried tofu
    for (let i = 0; i < 5; i++) {                                                                                                                                // fish balls on sticks
      const x = 1.08 + (i % 2) * 0.1, z = 0.52 + i * 0.105;
      k.pb.box(0.008, 0.3, 0.008, { pos: [x, T + 0.3, z], rot: [0.2, 0, 0.15], color: STICK });
      for (let j = 0; j < 3; j++) blob(k, x - j * 0.008, T + 0.19 + j * 0.06, z + j * 0.012, [0.03, 0.03, 0.03], j % 2 ? 0xe9d9b8 : 0xd9b070, 5);
    }
    k.steam.push({ at: [0.5, T + 0.2, 0.75], size: 1.2, main: true });
    k.spot = [0.2, T + 0.3, 0.75];
  },
  // tteokbokki and fish-cake skewers
  tteok(k, rng) {
    k.pb.box(1.3, 0.1, 0.64, { pos: [-0.65, T + 0.05, 0.75], color: IRON });
    k.pb.box(1.22, 0.01, 0.56, { pos: [-0.65, T + 0.1, 0.75], color: 0xc2341a });
    for (let i = 0; i < 26; i++) k.pb.cyl(0.024, 0.024, 0.1, 6, { pos: [-1.18 + rng() * 1.06, T + 0.115, 0.52 + rng() * 0.46], rot: [Math.PI / 2, 0, rng() * 3], color: rng() > 0.3 ? 0xeebfa6 : 0xd9906e });
    for (let i = 0; i < 6; i++) k.pb.box(0.09, 0.012, 0.07, { pos: [-1.1 + rng() * 0.9, T + 0.125, 0.55 + rng() * 0.4], rot: [0, rng() * 3, 0], color: 0xd9a060 });
    k.steam.push({ at: [-0.65, T + 0.2, 0.75], size: 1.1, main: true });
    k.pb.box(0.6, 0.24, 0.56, { pos: [0.6, T + 0.12, 0.75], color: STEEL });
    k.pb.box(0.54, 0.01, 0.5, { pos: [0.6, T + 0.235, 0.75], color: 0xc9a868 });
    for (let i = 0; i < 9; i++) {
      const x = 0.42 + (i % 3) * 0.17, z = 0.6 + Math.floor(i / 3) * 0.15;
      k.pb.box(0.01, 0.4, 0.01, { pos: [x, T + 0.4, z], rot: [0.12, 0, (i % 3 - 1) * 0.12], color: STICK });
      for (let j = 0; j < 3; j++) k.pb.box(0.085, 0.045, 0.022, { pos: [x + (j % 2 ? 0.014 : -0.014), T + 0.27 + j * 0.05, z], rot: [0, 0, j % 2 ? 0.5 : -0.5], color: 0xd9b070 });
    }
    k.steam.push({ at: [0.6, T + 0.3, 0.75], size: 0.9 });
    for (let i = 0; i < 4; i++) k.pb.cyl(0.05, 0.04, 0.09, 8, { pos: [1.2 + (i % 2) * 0.12, T + 0.045, 0.55 + Math.floor(i / 2) * 0.13], color: 0xf1ece0 });   // paper cups for broth
    k.spot = [-0.65, T + 0.25, 0.75];
  },
  // pearl milk tea
  boba(k) {
    for (const x of [-1.15, -0.68]) {
      k.pb.cyl(0.2, 0.2, 0.46, 14, { pos: [x, T + 0.3, 0.62], color: STEEL });
      k.pb.cyl(0.21, 0.21, 0.03, 14, { pos: [x, T + 0.545, 0.62], color: 0xc9ced2 });
      k.pb.cyl(0.21, 0.21, 0.07, 14, { pos: [x, T + 0.035, 0.62], color: IRON });
      k.pb.box(0.03, 0.03, 0.09, { pos: [x, T + 0.16, 0.85], color: IRON });
    }
    k.pb.box(0.44, 0.48, 0.42, { pos: [0.02, T + 0.24, 0.6], color: 0xd8d2c4 });
    k.pb.box(0.3, 0.05, 0.02, { pos: [0.02, T + 0.2, 0.815], color: IRON });
    k.glow.box(0.05, 0.03, 0.01, { pos: [0.16, T + 0.4, 0.815], color: 0x35e06a });
    for (let i = 0; i < 7; i++) {
      const x = 0.45 + i * 0.15, tea = [0xc9a070, 0xb5834e, 0xd9c090, 0x8fa860][i % 4];
      k.pb.cyl(0.05, 0.04, 0.035, 8, { pos: [x, T + 0.018, 1.0], color: 0x1a1210 });
      k.pb.cyl(0.056, 0.05, 0.115, 8, { pos: [x, T + 0.093, 1.0], color: tea });
      k.pb.cyl(0.058, 0.058, 0.008, 8, { pos: [x, T + 0.154, 1.0], color: 0xf1ece0 });
      k.pb.box(0.012, 0.13, 0.012, { pos: [x + 0.01, T + 0.2, 1.0], rot: [0, 0, 0.12], color: [0xd9482a, 0x2f62b0, 0x2f8a56][i % 3] });
    }
    pot(k, 0.85, 0.58, 0.16, 0.16, T, 0x2c2c30, 0x140d0a);       // the pearls, kept warm in syrup
    k.pb.cyl(0.045, 0.04, 0.2, 8, { pos: [1.3, T + 0.1, 0.6], color: STEEL });
    k.spot = [0.8, T + 0.2, 0.95];
  },
  // jajangmyeon: wheat noodles under black-bean sauce, from a wok
  jajang(k) {
    burner(k, -0.85, 0.75);
    k.pb.add(new THREE.SphereGeometry(0.37, 12, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), { pos: [-0.85, T + 0.46, 0.75], color: 0x1b1b1e });
    k.pb.cyl(0.3, 0.3, 0.012, 12, { pos: [-0.85, T + 0.36, 0.75], color: 0x24130c });
    k.pb.box(0.04, 0.03, 0.3, { pos: [-0.85, T + 0.45, 1.2], color: 0x6b4a32 });
    k.steam.push({ at: [-0.85, T + 0.45, 0.75], size: 1.2, main: true });
    k.pb.box(0.62, 0.04, 0.44, { pos: [-0.12, T + 0.02, 0.62], color: 0xb08d57 });      // floured board, noodles cut and waiting
    for (let i = 0; i < 4; i++) blob(k, -0.3 + (i % 2) * 0.3, T + 0.07, 0.52 + Math.floor(i / 2) * 0.19, [0.1, 0.035, 0.08], 0xefe3b8);
    for (const [x, z] of [[0.45, 0.98], [0.82, 1.0], [1.18, 0.98]]) {
      bowl(k, x, z, 0xefe3b8, T, 0.14);
      blob(k, x + 0.01, T + 0.1, z, [0.085, 0.025, 0.075], 0x24130c);
      for (let j = 0; j < 3; j++) k.pb.box(0.06, 0.008, 0.008, { pos: [x - 0.02, T + 0.125, z - 0.02 + j * 0.02], rot: [0, 0.4, 0], color: 0x7ab04a });
    }
    k.pb.cyl(0.11, 0.09, 0.02, 10, { pos: [0.6, T + 0.01, 0.6], color: BOWL });
    for (let j = 0; j < 5; j++) k.pb.cyl(0.03, 0.03, 0.012, 6, { pos: [0.54 + j * 0.03, T + 0.03, 0.58 + (j % 2) * 0.04], color: 0xe8c020 });     // yellow pickled radish
    for (let i = 0; i < 5; i++) k.pb.cyl(0.125, 0.07, 0.07, 10, { pos: [1.15, T + 0.035 + i * 0.034, 0.58], color: BOWL });
    k.spot = [0.82, T + 0.2, 1.0];
  },
  // deep-fried stinky tofu with pickled cabbage
  tofu(k, rng) {
    burner(k, -0.75, 0.75);
    k.pb.box(0.72, 0.24, 0.52, { pos: [-0.75, T + 0.22, 0.75], color: STEEL });
    k.pb.box(0.66, 0.01, 0.46, { pos: [-0.75, T + 0.33, 0.75], color: 0xc98a1e });
    for (let i = 0; i < 10; i++) k.pb.box(0.085, 0.05, 0.085, { pos: [-1.0 + (i % 5) * 0.125, T + 0.345, 0.64 + Math.floor(i / 5) * 0.2], rot: [0, rng() * 0.6, 0], color: rng.pick([0xc9902e, 0xb97a22, 0xd9a840]) });
    k.steam.push({ at: [-0.75, T + 0.4, 0.75], size: 1.1, main: true });
    tray(k, 0.1, 0.72, 0.5, 0.4);
    for (let i = 0; i < 9; i++) k.pb.box(0.085, 0.05, 0.085, { pos: [-0.04 + (i % 3) * 0.13, T + 0.05, 0.6 + Math.floor(i / 3) * 0.12], color: 0xb97a22 });
    for (const [x, z] of [[0.7, 0.95], [1.1, 0.95]]) {
      k.pb.cyl(0.14, 0.11, 0.03, 10, { pos: [x, T + 0.015, z], color: BOWL });
      for (let j = 0; j < 4; j++) k.pb.box(0.07, 0.045, 0.07, { pos: [x - 0.05 + (j % 2) * 0.08, T + 0.05, z - 0.04 + Math.floor(j / 2) * 0.08], color: 0xc9902e });
      blob(k, x + 0.02, T + 0.085, z, [0.07, 0.03, 0.06], 0xbfc98f);
    }
    pot(k, 0.95, 0.55, 0.15, 0.14, T, 0xd8d2c4, 0xa8301c);
    k.spot = [-0.75, T + 0.4, 0.75];
  },
  // oyster omelette on a flat griddle
  omelette(k) {
    burner(k, -0.6, 0.75); burner(k, 0.1, 0.75);
    k.pb.box(1.5, 0.05, 0.72, { pos: [-0.25, T + 0.145, 0.75], color: 0x1b1b1e });
    for (const [x, z, c] of [[-0.75, 0.72, 0xe9d28a], [-0.3, 0.8, 0xf0dc9a], [0.18, 0.7, 0xe2c878]]) {
      k.pb.cyl(0.17, 0.17, 0.02, 12, { pos: [x, T + 0.18, z], color: c });
      for (let j = 0; j < 5; j++) blob(k, x + Math.cos(j * 1.3) * 0.09, T + 0.195, z + Math.sin(j * 1.3) * 0.09, [0.025, 0.012, 0.02], j % 2 ? 0x8f8a80 : 0x5f9a3e, 5);
    }
    k.pb.cyl(0.1, 0.1, 0.008, 10, { pos: [0.18, T + 0.195, 0.7], color: 0xc2341a });
    k.pb.box(0.09, 0.008, 0.26, { pos: [-0.5, T + 0.18, 1.0], rot: [0, 0.6, 0], color: STEEL });
    k.steam.push({ at: [-0.3, T + 0.25, 0.75], size: 1.1, main: true });
    bowl(k, 0.85, 0.6, 0xe8c040, T, 0.15);
    bowl(k, 1.2, 0.62, 0x9a958c, T, 0.13);
    for (let i = 0; i < 5; i++) k.pb.cyl(0.13, 0.1, 0.014, 10, { pos: [1.0, T + 0.007 + i * 0.012, 1.0], color: BOWL });
    k.spot = [-0.3, T + 0.25, 0.75];
  },
  // takoyaki: a cast-iron pan of batter balls
  takoyaki(k) {
    burner(k, -0.5, 0.75); burner(k, 0.05, 0.75);
    k.pb.box(1.2, 0.07, 0.62, { pos: [-0.25, T + 0.155, 0.75], color: 0x1b1b1e });
    for (let i = 0; i < 32; i++) blob(k, -0.76 + (i % 8) * 0.146, T + 0.2, 0.55 + Math.floor(i / 8) * 0.135, [0.05, 0.04, 0.05], [0xb5722e, 0xc98a3a, 0xa5602a, 0xe6c880][(i * 7) % 4], 6);
    k.steam.push({ at: [-0.25, T + 0.25, 0.75], size: 1.0, main: true });
    for (const x of [0.7, 1.1]) {
      k.pb.box(0.3, 0.03, 0.14, { pos: [x, T + 0.015, 0.95], color: 0xd9c090 });
      for (let j = 0; j < 4; j++) { blob(k, x - 0.105 + j * 0.07, T + 0.06, 0.95, [0.034, 0.03, 0.034], 0x8a4a22, 6); k.pb.cyl(0.02, 0.02, 0.006, 5, { pos: [x - 0.105 + j * 0.07, T + 0.09, 0.95], color: 0x5f9a3e }); }
    }
    k.pb.cyl(0.04, 0.05, 0.18, 7, { pos: [1.3, T + 0.09, 0.6], color: 0x7a3a1e });
    k.pb.cyl(0.04, 0.05, 0.18, 7, { pos: [1.18, T + 0.09, 0.58], color: 0xf1ece0 });
    k.spot = [-0.25, T + 0.25, 0.75];
  },
};

export function createMarketFoods({ stalls = [], lowPower = false, seed = 5 } = {}) {
  const group = new THREE.Group();
  group.name = 'MarketFoods';
  const rng = makeRng(seed), solid = new PartBuilder(), glow = new PartBuilder();
  const balls = [], spots = {}, plumes = [], embers = [];
  for (const s of stalls) {
    const kit = KITS[s.kind];
    if (!kit) continue;
    const k = { pb: new PartBuilder(), glow: new PartBuilder(), steam: [], balls: [], spot: null, embers: null };
    kit(k, rng);
    const f = stallFrame(s);
    for (const [from, to] of [[k.pb, solid], [k.glow, glow]]) {
      if (from.empty) continue;
      const g = from.geometry();
      g.rotateY(f.yaw); g.translate(f.x, 0, f.z);
      to.add(g);
    }
    for (const b of k.balls) balls.push(stallPoint(s, b[0], b[1], b[2]));
    for (const p of k.steam) if (!lowPower || p.main) plumes.push({ ...p, at: stallPoint(s, ...p.at) });
    if (k.embers) embers.push(stallPoint(s, ...k.embers));
    if (k.spot) spots[s.kind] = stallPoint(s, ...k.spot);
  }
  if (!solid.empty) { const m = solid.build(paintMaterial({ roughness: 0.55 }), { shadows: false }); m.name = 'FoodAndCookware'; group.add(m); }
  if (!glow.empty) { const m = glow.build(new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.7, 1.5, 1.3), fog: true }), { shadows: false }); m.name = 'CoalsAndFlames'; group.add(m); }

  if (balls.length) {
    const mat = new THREE.MeshStandardMaterial({ color: 0xd2161a, roughness: 0.18, metalness: 0, emissive: 0x4a0606 });
    const fruit = new THREE.InstancedMesh(new THREE.SphereGeometry(0.043, 7, 5), mat, balls.length);
    const m = new THREE.Matrix4();
    balls.forEach((b, i) => { m.makeTranslation(b[0], b[1], b[2]); fruit.setMatrixAt(i, m); });
    fruit.instanceMatrix.needsUpdate = true;
    fruit.name = 'CandiedFruit';
    fruit.computeBoundingSphere();
    group.add(fruit);
  }
  plumes.forEach((p, i) => {
    const plume = createPlume(p.smoke
      ? { count: lowPower ? 14 : 26, color: 0xb9b0ac, size: 0.75 * p.size, opacity: 0.2, rise: 3.4, spread: 0.5, rate: 0.2, wind: [0.5, 0, 0.25], seed: 40 + i }
      : { count: lowPower ? 10 : 18, color: 0xfff0e0, size: 0.6 * p.size, opacity: 0.24, rise: 1.5 * p.size, spread: 0.26 * p.size, rate: 0.3, wind: [0.2, 0, 0.1], seed: 40 + i });
    plume.position.set(...p.at);
    group.add(plume);
  });
  for (const e of embers) {
    group.add(createParticles({ count: lowPower ? 14 : 30, box: [0.5, 1.7, 1.9], center: e, color: 0xffa040, size: 0.045, opacity: 0.9, velocity: [0.05, 0.55, 0.03], sway: 0.07, twinkle: 0.8, additive: true, seed: 9 }));
  }
  group.userData.spots = spots;
  return group;
}

// --- flour sacks -------------------------------------------------------------------------------------
// A stack of cloth flour sacks, two of them stood upright so their printing can be read.
//   createFlourSacks({ x, z, yaw })  → mesh; mesh.userData.labels = [{ pos, yaw, height }] where the scene
//   can put printed labels (see MarketSigns.js: banner ids 'flour' and 'aid').
export function createFlourSacks({ x = 0, z = 0, yaw = 0, color = 0xe6dfcc } = {}) {
  const pb = new PartBuilder(), c = Math.cos(yaw), s = Math.sin(yaw);
  const at = (lx, ly, lz) => [x + lx * c + lz * s, ly, z - lx * s + lz * c];
  const sack = (lx, ly, lz, rot, size = [0.78, 0.22, 0.46], tint = 1) => {
    const g = new THREE.SphereGeometry(0.5, 8, 6);
    g.scale(size[0] * 1.12, size[1] * 1.3, size[2] * 1.15);
    pb.add(g, { pos: at(lx, ly, lz), rot: [rot[0], yaw + rot[1], rot[2]], color: new THREE.Color(color).multiplyScalar(tint) });
  };
  // a flat pile…
  sack(-0.45, 0.12, -0.25, [0, 0.1, 0]); sack(0.4, 0.12, -0.3, [0, -0.15, 0], undefined, 0.95);
  sack(-0.05, 0.34, -0.28, [0, 0.3, 0], undefined, 0.9); sack(0.1, 0.56, -0.3, [0, -0.1, 0]);
  // …and two leaning upright at the front
  sack(-0.36, 0.45, 0.2, [0, 0, 0], [0.52, 0.9, 0.24]);
  sack(0.3, 0.45, 0.25, [0, 0, 0], [0.52, 0.9, 0.24], 0.96);
  pb.box(1.5, 0.1, 1.0, { pos: at(0, 0.02, -0.1), rot: [0, yaw, 0], color: 0x7a6248 });      // pallet
  const mesh = pb.build(paintMaterial({ roughness: 0.95 }), { shadows: false });
  mesh.name = 'FlourSacks';
  mesh.userData.labels = [
    { id: 'flour', pos: at(-0.36, 0.47, 0.36), yaw, height: 0.6 },
    { id: 'aid', pos: at(0.3, 0.47, 0.415), yaw, height: 0.62 },
  ];
  return mesh;
}
