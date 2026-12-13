// RitualVessels — the smaller bronzes that stood beside a great ding, a fire basin, and a stand of
// oracle bones. All shapes are turned on a lathe (THREE.LatheGeometry) from a hand-written profile.
//
//   createRitualVessel('ding' | 'gu' | 'jue' | 'zun' | 'gui', { scale, patina, envMap })
//   createRitualBrazier({ fire, light, intensity, envMap })   bronze fire basin on three legs
//   createOracleBones({ count })                              turtle plastrons + ox scapulae on a low stand
//
// Scale: 1 unit ≈ 0.5 m (a gu beaker is about 0.55 units tall).
import * as THREE from 'three';
import { makeCanvas, canvasTexture, cached } from '../core/textures.js';
import { makeRng } from '../core/rng.js';
import { PartBuilder } from '../core/geo.js';
import { woodMaterial } from '../core/materials.js';
import { createPlume } from '../core/atmosphere.js';
import { createFire } from './Fire.js';
import { bronzeMaterial } from './BronzeDing.js';

const V = (x, y) => new THREE.Vector2(x, y);
const lathe = (pts, seg = 20) => new THREE.LatheGeometry(pts.map(([x, y]) => V(x, y)), seg);

// Profiles are [radius, height] pairs from the foot upward, then back down the inside.
const PROFILES = {
  // gu 觚 — tall trumpet-mouthed wine beaker
  gu: [[0, 0.02], [0.105, 0.02], [0.11, 0], [0.1, 0.03], [0.07, 0.13], [0.052, 0.2], [0.05, 0.27], [0.058, 0.34], [0.085, 0.44], [0.135, 0.54], [0.15, 0.56], [0.14, 0.55], [0.07, 0.42], [0.04, 0.3], [0, 0.29]],
  // zun 尊 — broad-shouldered wine jar with a flaring mouth
  zun: [[0, 0.02], [0.13, 0.02], [0.14, 0], [0.135, 0.07], [0.12, 0.1], [0.19, 0.17], [0.21, 0.25], [0.19, 0.33], [0.13, 0.4], [0.12, 0.46], [0.16, 0.56], [0.2, 0.62], [0.19, 0.61], [0.1, 0.46], [0.16, 0.26], [0.1, 0.14], [0, 0.13]],
  // gui 簋 — deep food bowl on a ring foot
  gui: [[0, 0.03], [0.14, 0.03], [0.15, 0], [0.14, 0.07], [0.12, 0.09], [0.19, 0.14], [0.225, 0.22], [0.22, 0.3], [0.235, 0.33], [0.22, 0.325], [0.2, 0.24], [0.15, 0.14], [0, 0.12]],
  // bowl of a round ding 鼎
  ding: [[0, 0.3], [0.1, 0.305], [0.2, 0.34], [0.26, 0.41], [0.28, 0.5], [0.275, 0.6], [0.3, 0.62], [0.28, 0.615], [0.25, 0.52], [0.2, 0.4], [0.1, 0.345], [0, 0.34]],
  // cup of a jue 爵
  jue: [[0, 0.22], [0.045, 0.225], [0.075, 0.26], [0.08, 0.34], [0.085, 0.42], [0.1, 0.46], [0.09, 0.455], [0.068, 0.36], [0.04, 0.26], [0, 0.25]],
  brazier: [[0, 0.62], [0.3, 0.62], [0.52, 0.7], [0.66, 0.84], [0.7, 0.98], [0.76, 1.0], [0.7, 1.02], [0.6, 0.96], [0.48, 0.82], [0.3, 0.74], [0, 0.72]],
};

/** Geometry for one vessel (a single merged BufferGeometry). */
export function ritualVesselGeometry(kind = 'gu') {
  const pb = new PartBuilder();
  if (kind === 'ding') {
    pb.add(lathe(PROFILES.ding, 22));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      pb.cyl(0.05, 0.036, 0.36, 8, { pos: [Math.cos(a) * 0.19, 0.18, Math.sin(a) * 0.19] });
    }
    for (const s of [-1, 1]) { // two upright loop handles on the rim
      pb.add(new THREE.TorusGeometry(0.07, 0.02, 6, 12, Math.PI), { pos: [s * 0.285, 0.615, 0], rot: [0, Math.PI / 2, 0] });
      pb.box(0.04, 0.03, 0.18, { pos: [s * 0.285, 0.62, 0] });
    }
  } else if (kind === 'jue') {
    const cup = lathe(PROFILES.jue, 14);
    cup.scale(1.75, 1, 0.9); // drawn out into a spout at one end and a pointed tail at the other
    pb.add(cup);
    for (let i = 0; i < 3; i++) { // three splayed blade legs
      const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
      pb.add(new THREE.ConeGeometry(0.022, 0.3, 4), { pos: [Math.cos(a) * 0.085, 0.12, Math.sin(a) * 0.07], rot: [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3 + Math.PI] });
    }
    for (const s of [-1, 1]) { // the two capped posts by the spout
      pb.cyl(0.011, 0.011, 0.1, 6, { pos: [0.07, 0.5, s * 0.075] });
      pb.cone(0.024, 0.035, 6, { pos: [0.07, 0.56, s * 0.075] });
    }
    pb.add(new THREE.TorusGeometry(0.045, 0.012, 5, 8, Math.PI), { pos: [0, 0.33, 0.075], rot: [0, 0, -Math.PI / 2] });
  } else {
    pb.add(lathe(PROFILES[kind] ?? PROFILES.gu, 22));
    if (kind === 'gui') for (const s of [-1, 1]) {
      pb.add(new THREE.TorusGeometry(0.07, 0.02, 6, 10, Math.PI), { pos: [s * 0.215, 0.2, 0], rot: [0, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2] });
    }
  }
  return pb.geometry();
}

export function createRitualVessel(kind = 'gu', { scale = 1, patina = 0.5, envMap = null } = {}) {
  const mesh = new THREE.Mesh(ritualVesselGeometry(kind), bronzeMaterial({ patina, envMap, band: true }));
  mesh.name = `RitualVessel:${kind}`;
  mesh.scale.setScalar(scale);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** Bronze fire basin on three legs. The fire (and its flickering light) is the shared Fire component. */
// flame layers: [colour, particle size, opacity, rise, spread, rate, y]
const FLAME_LAYERS = [
  [0xff4a10, 0.8, 0.5, 2.3, 0.8, 0.85, 0.02],
  [0xff8a26, 0.6, 0.55, 1.7, 0.6, 1.1, 0.04],
  [0xffd070, 0.4, 0.6, 1.1, 0.4, 1.4, 0.06],
];

export function createRitualBrazier({ fire = true, light = true, intensity = 40, distance = 30, size = 1, patina = 0.25, envMap = null, smoke = true, lightColor = 0xff9a4e } = {}) {
  const group = new THREE.Group();
  group.name = 'RitualBrazier';
  const pb = new PartBuilder();
  pb.add(lathe(PROFILES.brazier, 20));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    pb.cyl(0.07, 0.05, 0.74, 8, { pos: [Math.cos(a) * 0.36, 0.36, Math.sin(a) * 0.36], rot: [Math.sin(a) * 0.16, 0, -Math.cos(a) * 0.16] });
  }
  const basin = pb.build(bronzeMaterial({ patina, envMap, band: true }));
  basin.castShadow = false; // its own fire sits just above the rim: a shadow from it would black out the floor
  group.add(basin);
  // bed of glowing charcoal
  const coals = new THREE.Mesh(new THREE.CircleGeometry(0.58, 14), new THREE.MeshBasicMaterial({ map: coalTexture(), color: new THREE.Color(2.2, 1.5, 1.0), fog: false }));
  coals.rotation.x = -Math.PI / 2; coals.position.y = 0.9;
  group.add(coals);
  group.scale.setScalar(size);
  if (fire) {
    const f = createFire({ size: 0.62, light, intensity, distance, smoke, smokeColor: 0x3a3436, wind: [0.5, 0, 0.25] });
    f.position.y = 0.86;
    // Seen this close, the stock cone flames look too solid: swap them for soft additive particles.
    f.children.forEach((c) => { if (c.isMesh && c.geometry.type === 'ConeGeometry') c.visible = false; });
    for (const [color, sz, opacity, rise, spread, rate, y] of FLAME_LAYERS) {
      const p = createPlume({ count: 64, color, size: sz, opacity, rise, spread, rate, wind: [0.06, 0, 0.03], additive: true, seed: 3 + rise * 10 });
      p.position.y = y;
      f.add(p);
    }
    group.add(f);
    group.userData.fire = f;
    const pl = group.userData.light = f.children.find((c) => c.isPointLight) ?? null;
    if (pl) pl.color.set(lightColor);
  }
  return group;
}

function coalTexture() {
  return cached('ritual:coals', () => {
    const c = makeCanvas(128), g = c.getContext('2d'), rng = makeRng(4);
    g.fillStyle = '#1a0b06'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 150; i++) {
      const x = rng() * 128, y = rng() * 128, r = 3 + rng() * 7, k = rng();
      g.fillStyle = k > 0.6 ? `rgba(255,${150 + rng() * 90 | 0},60,.9)` : k > 0.25 ? 'rgba(200,60,16,.85)' : 'rgba(20,10,8,.9)';
      g.beginPath(); g.ellipse(x, y, r, r * 0.7, rng() * 3, 0, 7); g.fill();
    }
    return canvasTexture(c);
  });
}

// --- oracle bones -------------------------------------------------------------------
// Bone texture: sutures, columns of small incised graphs, and the row of scorched hollows with
// their 卜-shaped cracks that the diviner read.
function boneTexture() {
  return cached('ritual:bone', () => {
    const s = 256, c = makeCanvas(s), g = c.getContext('2d'), rng = makeRng(21);
    g.fillStyle = '#e6dcb4'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) { // mottling
      g.fillStyle = rng() > 0.5 ? 'rgba(120,92,52,.06)' : 'rgba(255,246,222,.07)';
      g.beginPath(); g.arc(rng() * s, rng() * s, 2 + rng() * 14, 0, 7); g.fill();
    }
    g.strokeStyle = 'rgba(88,64,36,.55)'; g.lineWidth = 1.4; // sutures of the plastron
    g.beginPath(); g.moveTo(s / 2, 0);
    for (let y = 0; y <= s; y += 6) g.lineTo(s / 2 + Math.sin(y * 0.9) * 1.6, y);
    g.stroke();
    for (const y of [0.2, 0.38, 0.62, 0.8]) {
      g.beginPath(); g.moveTo(0, y * s);
      for (let x = 0; x <= s; x += 6) g.lineTo(x, y * s + Math.sin(x * 0.2) * 4 * (x < s / 2 ? 1 : -1) + Math.abs(x - s / 2) * 0.06);
      g.stroke();
    }
    g.strokeStyle = 'rgba(50,32,18,.8)'; g.lineWidth = 1.3; // inscriptions: short scratched strokes in columns
    for (let col = 0; col < 7; col++) {
      const x0 = 22 + col * 33 + (col > 3 ? 8 : 0);
      for (let row = 0; row < 9; row++) {
        if (rng() < 0.3) continue;
        const cx = x0 + rng() * 3, cy = 24 + row * 24;
        for (let k = 0; k < 4; k++) {
          g.beginPath();
          const ax = cx + (rng() - 0.5) * 12, ay = cy + (rng() - 0.5) * 14;
          g.moveTo(ax, ay); g.lineTo(ax + (rng() - 0.5) * 13, ay + (rng() - 0.5) * 13); g.stroke();
        }
      }
    }
    for (let i = 0; i < 10; i++) { // scorch marks and 卜 cracks
      const x = (i % 2 ? 0.66 : 0.34) * s + (rng() - 0.5) * 30, y = 30 + Math.floor(i / 2) * 46 + rng() * 10;
      const rg = g.createRadialGradient(x, y, 1, x, y, 11);
      rg.addColorStop(0, 'rgba(40,24,14,.75)'); rg.addColorStop(1, 'rgba(60,40,20,0)');
      g.fillStyle = rg; g.fillRect(x - 12, y - 12, 24, 24);
      g.strokeStyle = 'rgba(30,20,12,.9)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x, y + 14); g.moveTo(x, y); g.lineTo(x + (i % 2 ? -1 : 1) * 15, y - 5 + rng() * 6); g.stroke();
    }
    return canvasTexture(c);
  });
}

function slab(outline, thickness = 0.012) { // outline in 0..1 texture space → thin extruded plate lying flat
  const shape = new THREE.Shape(outline.map(([x, y]) => V(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 4 });
  g.translate(-0.5, -0.5, 0);
  g.rotateX(-Math.PI / 2);
  return g;
}
// turtle plastron: a waisted shield
const PLASTRON = [[0.5, 0], [0.66, 0.02], [0.78, 0.09], [0.84, 0.2], [0.86, 0.3], [0.95, 0.36], [0.96, 0.58], [0.87, 0.64], [0.86, 0.8], [0.78, 0.92], [0.64, 0.99], [0.5, 1], [0.36, 0.99], [0.22, 0.92], [0.14, 0.8], [0.13, 0.64], [0.04, 0.58], [0.05, 0.36], [0.14, 0.3], [0.16, 0.2], [0.22, 0.09], [0.34, 0.02]];
// ox shoulder blade: a long fan with a narrow socket end
const SCAPULA = [[0.36, 0], [0.64, 0], [0.68, 0.07], [0.62, 0.16], [0.68, 0.5], [0.84, 0.9], [0.8, 0.97], [0.5, 1], [0.2, 0.97], [0.16, 0.9], [0.32, 0.5], [0.38, 0.16], [0.32, 0.07]];

export function createOracleBones({ count = 7, seed = 5 } = {}) {
  const group = new THREE.Group();
  group.name = 'OracleBones';
  const rng = makeRng(seed);
  // low timber stand
  const pb = new PartBuilder();
  const w = 2.3, d = 1.1, h = 0.42;
  pb.box(w, 0.08, d, { pos: [0, h, 0], color: 0xffe2c0, tile: 1.2 });
  for (const sx of [-1, 1]) pb.box(0.1, h, d * 0.86, { pos: [sx * (w / 2 - 0.16), h / 2, 0], color: 0x6e5238, tile: 1.2 });
  pb.box(w * 0.8, 0.07, 0.07, { pos: [0, h * 0.4, 0], color: 0x6e5238 });
  group.add(pb.build(woodMaterial(0x8a6238)));
  // bones laid out on top
  const bones = new PartBuilder();
  for (let i = 0; i < count; i++) {
    const plastron = i % 3 !== 2;
    const sz = plastron ? [0.36 + rng() * 0.06, 1, 0.48 + rng() * 0.08] : [0.42, 1, 0.74 + rng() * 0.1];
    const x = -w / 2 + 0.3 + (i / Math.max(1, count - 1)) * (w - 0.6), z = (i % 2 ? 0.2 : -0.2) + (rng() - 0.5) * 0.1;
    bones.add(slab(plastron ? PLASTRON : SCAPULA), { pos: [x, h + 0.045 + (i % 2) * 0.014, z], rot: [0, (rng() - 0.5) * 0.9, 0], scale: sz });
  }
  const mesh = bones.build(new THREE.MeshStandardMaterial({ map: boneTexture(), roughness: 0.6, color: 0xfff4dc }));
  group.add(mesh);
  group.userData.top = h + 0.1;
  return group;
}
