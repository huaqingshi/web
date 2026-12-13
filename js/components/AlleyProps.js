// AlleyProps — the small things that make a back street feel lived in. Each is its own function:
//   createAlleyBicycle()      a parked city bike with a front basket
//   createAlleyCrates()       a stack of plastic bottle crates
//   createAlleyStool()        a round plastic stool
//   createAlleyTrash()        knotted rubbish bags
//   createAlleyPlant()        a potted shrub by a doorway
//   createAlleyCat()          a cat sitting very still, tail flicking
//   createAlleyUtilityPole()  a concrete pole with a street lamp and a transformer
//   createAlleyCables()       sagging overhead wires between any pairs of points
//   createAlleyLanternString() a string of glowing paper lanterns between two points
import * as THREE from 'three';
import { makeRng } from '../core/rng.js';
import { makeCanvas, canvasTexture, cached, glowTexture } from '../core/textures.js';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial, glowMaterial } from '../core/materials.js';
import { createGlow } from '../core/atmosphere.js';
import { NEON_FONT } from './NeonSign.js';

const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();

// A thin cylinder between two points — frames, rods, wires.
export function strut(pb, a, b, r, color, seg = 6) {
  _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = _d.length();
  _e.setFromQuaternion(_q.setFromUnitVectors(_up, _d.normalize()));
  pb.cyl(r, r, len, seg, { pos: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], rot: [_e.x, _e.y, _e.z], color });
  return pb;
}

const metal = () => paintMaterial({ roughness: 0.4, metalness: 0.55 });
const plastic = () => paintMaterial({ roughness: 0.45, metalness: 0.05 });

// --- Bicycle (length along X, about 1.75 m) -------------------------------------------
export function createAlleyBicycle({ color = 0x2f6f8a, basket = true } = {}) {
  const pb = new PartBuilder();
  const R = 0.33, rear = [-0.52, R, 0], front = [0.56, R, 0];
  const bb = [-0.06, 0.3, 0], seat = [-0.22, 0.84, 0], headTop = [0.37, 0.9, 0], headLow = [0.41, 0.7, 0];
  for (const c of [rear, front]) {
    pb.add(new THREE.TorusGeometry(R, 0.022, 6, 22), { pos: c, color: 0x101014 });
    pb.add(new THREE.TorusGeometry(R - 0.03, 0.008, 4, 22), { pos: c, color: 0x9a9aa2 });
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI; strut(pb, [c[0] - Math.cos(a) * R, c[1] - Math.sin(a) * R, 0], [c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R, 0], 0.004, 0x8a8a92, 4); }
    pb.add(new THREE.TorusGeometry(R + 0.035, 0.012, 4, 12, Math.PI * 0.8), { pos: c, rot: [0, 0, c === rear ? 0.6 : 0.15], color }); // mudguard
  }
  strut(pb, bb, seat, 0.018, color); strut(pb, seat, headTop, 0.016, color); strut(pb, bb, headLow, 0.02, color);
  strut(pb, rear, bb, 0.012, color); strut(pb, rear, seat, 0.011, color); strut(pb, headTop, headLow, 0.02, color);
  strut(pb, headLow, front, 0.014, 0x9a9aa2); strut(pb, headTop, [0.34, 1.03, 0], 0.012, 0x9a9aa2);
  strut(pb, [0.3, 1.04, -0.27], [0.3, 1.04, 0.27], 0.011, 0x9a9aa2);
  for (const s of [-1, 1]) pb.cyl(0.016, 0.016, 0.1, 6, { pos: [0.3, 1.04, s * 0.24], rot: [Math.PI / 2, 0, 0], color: 0x101014 });
  pb.box(0.26, 0.05, 0.15, { pos: [-0.25, 0.9, 0], color: 0x14110f });                           // saddle
  pb.box(0.36, 0.02, 0.14, { pos: [-0.56, 0.71, 0], color: 0x8a8a92 });                          // rack
  strut(pb, [-0.56, 0.7, 0.06], rear, 0.006, 0x8a8a92, 4); strut(pb, [-0.56, 0.7, -0.06], rear, 0.006, 0x8a8a92, 4);
  pb.cyl(0.09, 0.09, 0.012, 10, { pos: bb, rot: [Math.PI / 2, 0, 0], color: 0x8a8a92 });          // chainring
  strut(pb, bb, [0.02, 0.16, 0.09], 0.008, 0x8a8a92, 4); strut(pb, bb, [-0.14, 0.44, -0.09], 0.008, 0x8a8a92, 4);
  strut(pb, [-0.3, 0.3, 0.07], [-0.42, 0.01, 0.2], 0.009, 0x8a8a92, 4);                            // kickstand
  if (basket) {
    const bx = 0.66, by = 0.8;
    for (let i = 0; i <= 4; i++) { const z = -0.16 + i * 0.08; strut(pb, [bx - 0.13, by + 0.1, z], [bx - 0.11, by - 0.1, z], 0.004, 0x8f8f96, 4); strut(pb, [bx + 0.15, by + 0.1, z], [bx + 0.12, by - 0.1, z], 0.004, 0x8f8f96, 4); strut(pb, [bx - 0.11, by - 0.1, z], [bx + 0.12, by - 0.1, z], 0.004, 0x8f8f96, 4); }
    for (const [x0, x1] of [[bx - 0.13, bx + 0.15]]) for (const z of [-0.17, 0.17]) { strut(pb, [x0, by + 0.1, z], [x1, by + 0.1, z], 0.007, 0x8f8f96, 4); strut(pb, [x0 + 0.02, by, z], [x1 - 0.02, by, z], 0.004, 0x8f8f96, 4); }
    for (const x of [bx - 0.13, bx + 0.15]) strut(pb, [x, by + 0.1, -0.17], [x, by + 0.1, 0.17], 0.007, 0x8f8f96, 4);
  }
  const bike = pb.build(metal(), { shadows: false });
  bike.name = 'AlleyBicycle';
  const g = new THREE.Group();
  bike.rotation.x = 0.13; // leaning on its stand
  g.add(bike);
  return g;
}

// --- Bottle crates ----------------------------------------------------------------------
export function createAlleyCrates({ count = 4, colors = [0xc8a21e, 0xb3262e, 0x1f5aa0], seed = 2 } = {}) {
  const rng = makeRng(seed), pb = new PartBuilder();
  const W = 0.46, H = 0.3, D = 0.34;
  const spots = [[0, 0], [0, 1], [W + 0.04, 0], [0, 2], [W + 0.04, 1], [-(W + 0.05), 0]];
  for (let i = 0; i < Math.min(count, spots.length); i++) {
    const [x, lvl] = spots[i], col = rng.pick(colors), ry = rng.range(-0.12, 0.12), y = lvl * H;
    pb.box(W, H, D, { pos: [x, y + H / 2, 0], rot: [0, ry, 0], color: col });
    pb.box(W - 0.05, 0.02, D - 0.05, { pos: [x, y + H + 0.001, 0], rot: [0, ry, 0], color: 0x15151a });
    for (const s of [-1, 1]) pb.box(0.16, 0.05, 0.012, { pos: [x + Math.sin(ry) * s * D / 2, y + H * 0.72, s * (D / 2 + 0.002) * Math.cos(ry)], rot: [0, ry, 0], color: 0x15151a });
  }
  const m = pb.build(plastic(), { shadows: false });
  m.name = 'AlleyCrates';
  return m;
}

// --- Plastic stool ------------------------------------------------------------------------
export function createAlleyStool({ color = 0x2a6fc0 } = {}) {
  const pb = new PartBuilder();
  pb.cyl(0.16, 0.15, 0.04, 12, { pos: [0, 0.43, 0], color });
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.78; strut(pb, [Math.cos(a) * 0.12, 0.42, Math.sin(a) * 0.12], [Math.cos(a) * 0.18, 0, Math.sin(a) * 0.18], 0.018, color, 5); }
  pb.add(new THREE.TorusGeometry(0.15, 0.01, 4, 12), { pos: [0, 0.16, 0], rot: [Math.PI / 2, 0, 0], color });
  const m = pb.build(plastic(), { shadows: false });
  m.name = 'AlleyStool';
  return m;
}

// --- Rubbish bags ------------------------------------------------------------------------------
export function createAlleyTrash({ count = 3, seed = 4 } = {}) {
  const rng = makeRng(seed), pb = new PartBuilder();
  for (let i = 0; i < count; i++) {
    const r = rng.range(0.2, 0.3), x = i * 0.36 + rng.range(-0.05, 0.05), z = rng.range(-0.12, 0.12);
    const geo = new THREE.IcosahedronGeometry(r, 1), p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) { const n = 1 + (Math.sin(p.getX(k) * 31 + i) * Math.cos(p.getZ(k) * 27 + p.getY(k) * 19)) * 0.12; p.setXYZ(k, p.getX(k) * n, Math.max(-r * 0.8, p.getY(k) * n * 0.85), p.getZ(k) * n); }
    geo.computeVertexNormals();
    const col = rng.pick([0x1a2440, 0x11131a, 0x2a2f3a]);
    pb.add(geo, { pos: [x, r * 0.7, z], color: col });
    pb.cone(0.05, 0.1, 5, { pos: [x, r * 1.52, z], color: col });
  }
  const m = pb.build(paintMaterial({ roughness: 0.3, metalness: 0.1, flatShading: true }), { shadows: false });
  m.name = 'AlleyTrash';
  return m;
}

// --- Potted plant ----------------------------------------------------------------------------------
export function createAlleyPlant({ height = 0.9, pot = 0x7a4a34, leaf = 0x1f4a2e, seed = 6 } = {}) {
  const rng = makeRng(seed), pb = new PartBuilder();
  pb.cyl(0.17, 0.12, 0.26, 10, { pos: [0, 0.13, 0], color: pot });
  pb.cyl(0.185, 0.185, 0.04, 10, { pos: [0, 0.27, 0], color: pot });
  for (let i = 0; i < 9; i++) {
    const a = rng() * Math.PI * 2, r = rng.range(0, 0.16), y = 0.34 + rng() * (height - 0.4);
    pb.add(new THREE.IcosahedronGeometry(rng.range(0.1, 0.18), 0), { pos: [Math.cos(a) * r, y, Math.sin(a) * r], scale: [1, rng.range(0.7, 1.2), 1], color: new THREE.Color(leaf).multiplyScalar(rng.range(0.7, 1.4)) });
  }
  const m = pb.build(paintMaterial({ roughness: 0.8, flatShading: true }), { shadows: false });
  m.name = 'AlleyPlant';
  return m;
}

// --- Cat -------------------------------------------------------------------------------------------------
export function createAlleyCat({ color = 0x0d0d12, eyes = 0xd8ff6a, scale = 1 } = {}) {
  const group = new THREE.Group();
  group.name = 'AlleyCat';
  const pb = new PartBuilder();
  pb.sphere(0.13, { pos: [0, 0.13, -0.02], scale: [1, 1.05, 1.15], color });            // haunches
  pb.sphere(0.1, { pos: [0, 0.25, 0.05], scale: [0.95, 1.3, 0.9], color });              // chest
  pb.sphere(0.082, { pos: [0, 0.42, 0.08], scale: [1.05, 0.95, 1], color });             // head
  for (const s of [-1, 1]) {
    pb.cone(0.032, 0.07, 4, { pos: [s * 0.048, 0.5, 0.07], rot: [0, 0, -s * 0.2], color });
    pb.cyl(0.022, 0.026, 0.2, 5, { pos: [s * 0.045, 0.1, 0.12], color });                // front legs
  }
  group.add(pb.build(paintMaterial({ roughness: 0.9 }), { shadows: false }));
  const eb = new PartBuilder();                                                          // both eyes in one mesh
  for (const s of [-1, 1]) eb.sphere(0.011, { pos: [s * 0.032, 0.435, 0.153], color: 0xffffff }, 6, 4);
  const eyeMesh = eb.build(glowMaterial(eyes, 1.6, { vertexColors: true }), { shadows: false });
  eyeMesh.userData.noReflect = true;
  group.add(eyeMesh);
  // tail: a little chain of segments that curls and flicks
  const tailMat = paintMaterial({ roughness: 0.9 });
  const segs = [];
  let parent = new THREE.Group();
  parent.position.set(0.06, 0.04, -0.13);
  group.add(parent);
  for (let i = 0; i < 3; i++) {                                                          // three joints are enough for a curl and a flick
    const tb = new PartBuilder();
    tb.cyl(0.018 - i * 0.003, 0.021 - i * 0.003, 0.15, 5, { pos: [0.075, 0, 0], rot: [0, 0, Math.PI / 2], color });
    const seg = new THREE.Group();
    seg.add(tb.build(tailMat, { shadows: false }));
    seg.position.x = i === 0 ? 0 : 0.14;
    parent.add(seg); segs.push(seg); parent = seg;
  }
  group.userData.update = (t) => {
    const flick = Math.max(0, Math.sin(t * 0.9)) ** 6;
    segs.forEach((s, i) => { s.rotation.y = -(0.72 + Math.sin(t * 1.3 + i * 1.2) * 0.14 + flick * Math.sin(t * 9 + i * 2) * 0.28 * (i / 2)); });
  };
  group.scale.setScalar(scale);
  return group;
}

// --- Passer-by with an umbrella -----------------------------------------------------------------------------
// A dark figure who walks from `from` to `to` ([x, z] on the ground), stands a while, turns and walks back.
// One draw call; the legs are hidden by a long coat, so a bob and a sway are all the animation it needs.
export function createAlleyPasserby({ from = [1.5, -22], to = [1.5, -7], speed = 0.8, pause = 4, coat = 0x1c2030, umbrella = 0xa8283c, height = 1.7, offset = 0 } = {}) {
  const group = new THREE.Group();
  group.name = 'AlleyPasserby';
  const pb = new PartBuilder();
  pb.cyl(0.15, 0.23, 0.95, 8, { pos: [0, 0.83, 0], color: coat });                               // long coat
  pb.sphere(0.2, { pos: [0, 1.3, 0], scale: [1.05, 0.5, 0.75], color: coat }, 8, 6);             // shoulders
  pb.sphere(0.105, { pos: [0, 1.52, 0.01], color: 0x2a2420 }, 8, 6);                             // head
  for (const s of [-1, 1]) {
    pb.cyl(0.05, 0.045, 0.4, 6, { pos: [s * 0.08, 0.2, 0], color: 0x0c0c12 });
    pb.box(0.09, 0.06, 0.22, { pos: [s * 0.08, 0.03, 0.05], color: 0x08080c });
  }
  pb.cyl(0.035, 0.035, 0.5, 5, { pos: [0.2, 1.2, 0.1], rot: [0.5, 0, 0], color: coat });        // the arm holding the umbrella
  pb.cyl(0.01, 0.01, 0.95, 5, { pos: [0.2, 1.62, 0.16], color: 0x9a9aa8 });
  pb.cone(0.62, 0.2, 10, { pos: [0.2, 2.05, 0.16], color: umbrella });
  const body = pb.build(paintMaterial({ roughness: 0.7 }), { shadows: false });
  body.scale.setScalar(height / 1.7);
  group.add(body);

  const dx = to[0] - from[0], dz = to[1] - from[1], leg = Math.hypot(dx, dz) / speed, cycle = 2 * (leg + pause);
  const heading = Math.atan2(dx, dz);
  const ease = (v) => v * v * (3 - 2 * v);
  group.userData.update = (t) => {
    const c = (t + offset) % cycle;
    let u = 0, turn = 0, moving = true;
    if (c < leg) u = c / leg;                                                                     // out
    else if (c < leg + pause) { u = 1; moving = false; turn = ease(Math.min(1, Math.max(0, (c - leg - pause * 0.55) / (pause * 0.4)))); }
    else if (c < 2 * leg + pause) { u = 1 - (c - leg - pause) / leg; turn = 1; }                  // back
    else { u = 0; moving = false; turn = 1 - ease(Math.min(1, Math.max(0, (c - 2 * leg - pause - pause * 0.55) / (pause * 0.4)))); }
    group.position.set(from[0] + dx * u, 0, from[1] + dz * u);
    group.rotation.y = heading + turn * Math.PI;
    const step = t * speed * 3.8;
    body.position.y = moving ? Math.abs(Math.sin(step)) * 0.035 : 0;
    body.rotation.z = moving ? Math.sin(step) * 0.03 : 0;
  };
  group.userData.update(0);
  return group;
}

// --- Utility pole with a street lamp -----------------------------------------------------------------------
// userData.lamp = local position of the lamp (add a real light there if you want one);
// userData.top  = local position of the cross-arm, for attaching cables.
export function createAlleyUtilityPole({ height = 7.6, lampHeight = 4.9, lampSide = -1, lampColor = 0xffb05a } = {}) {
  const group = new THREE.Group();
  group.name = 'AlleyUtilityPole';
  const pb = new PartBuilder();
  pb.cyl(0.085, 0.12, height, 8, { pos: [0, height / 2, 0], color: 0x45464c });
  pb.box(0.08, 0.08, 1.5, { pos: [0, height - 0.35, 0], color: 0x2a2b30 });
  pb.box(0.08, 0.08, 1.1, { pos: [0, height - 1.0, 0], color: 0x2a2b30 });
  for (const z of [-0.65, -0.25, 0.25, 0.65]) pb.cyl(0.03, 0.04, 0.12, 6, { pos: [0, height - 0.25, z], color: 0x8a8f96 });
  pb.cyl(0.21, 0.21, 0.62, 10, { pos: [0.3 * -lampSide, height - 1.9, 0], color: 0x3a3d44 });       // transformer
  pb.box(0.3, 0.05, 0.05, { pos: [0.15 * -lampSide, height - 1.9, 0], color: 0x2a2b30 });
  for (let i = 0; i < 5; i++) pb.box(0.2, 0.02, 0.04, { pos: [0, 1.5 + i * 0.4, 0], rot: [0, i % 2 ? 0.5 : -0.5, 0], color: 0x2a2b30 }); // climbing pegs
  pb.box(0.012, 0.42, 0.3, { pos: [0.1, 1.9, 0], color: 0xd8d2c0 });                                // notice plate
  strut(pb, [0, lampHeight - 0.35, 0], [lampSide * 0.95, lampHeight + 0.08, 0], 0.022, 0x2a2b30);
  pb.box(0.46, 0.07, 0.2, { pos: [lampSide * 1.05, lampHeight + 0.06, 0], color: 0x2a2b30 });
  group.add(pb.build(paintMaterial({ roughness: 0.7, metalness: 0.2 }), { shadows: false }));
  const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.03, 0.14), glowMaterial(lampColor, 2.2));
  bulb.position.set(lampSide * 1.05, lampHeight + 0.01, 0);
  const halo = createGlow(lampColor, 3.2, 0.55);
  halo.position.set(lampSide * 1.05, lampHeight - 0.05, 0);
  group.add(bulb, halo);
  group.userData.lamp = new THREE.Vector3(lampSide * 1.05, lampHeight - 0.25, 0);
  group.userData.top = new THREE.Vector3(0, height - 0.3, 0);
  return group;
}

// --- Overhead cables ---------------------------------------------------------------------------------------
// spans: [[from, to, sag], …] with points as [x, y, z]
export function createAlleyCables({ spans = [], color = 0x05050a, segments = 10 } = {}) {
  const pts = [];
  for (const [a, b, sag = 0.4] of spans) {
    let prev = null;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * sag * t * (1 - t), a[2] + (b[2] - a[2]) * t];
      if (prev) pts.push(...prev, ...p);
      prev = p;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color, fog: true }));
  lines.name = 'AlleyCables';
  return lines;
}

// --- String of paper lanterns ------------------------------------------------------------------------------------
function lanternTexture(color, glyph) {
  return cached(`alley-lantern:${color}:${glyph}`, () => {
    const c = makeCanvas(128), g = c.getContext('2d');
    const base = new THREE.Color(color), hot = base.clone().lerp(new THREE.Color(0xffe2a0), 0.6);
    const grad = g.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#' + base.clone().multiplyScalar(0.55).getHexString()); grad.addColorStop(0.55, '#' + hot.getHexString()); grad.addColorStop(1, '#' + base.clone().multiplyScalar(0.7).getHexString());
    g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(60,0,0,.22)';
    for (let y = 6; y < 128; y += 9) g.fillRect(0, y, 128, 1.5);
    if (glyph) {
      g.fillStyle = 'rgba(20,6,6,.9)'; g.font = `700 44px ${NEON_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.save(); g.scale(0.5, 1); g.fillText(glyph, 64, 66); g.fillText(glyph, 192, 66); g.restore();
    }
    return canvasTexture(c);
  });
}

export function createAlleyLanternString({
  from = [-3, 3.6, 0], to = [3, 3.6, 0], count = 5, sag = 0.3, size = 0.2,
  color = 0xd8371f, glow = 0xff7a3a, glyph = '', halo = 0.5,
} = {}) {
  const group = new THREE.Group();
  group.name = 'AlleyLanternString';
  const at = (t) => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - 4 * sag * t * (1 - t), from[2] + (to[2] - from[2]) * t];
  const frame = new PartBuilder(), paper = new PartBuilder(), halos = [];
  const N = 12;
  for (let i = 0; i < N; i++) strut(frame, at(i / N), at((i + 1) / N), 0.008, 0x0a0a0e, 4);
  for (let i = 0; i < count; i++) {
    const p = at((i + 0.5) / count), drop = 0.07, cy = p[1] - drop - size * 1.15;
    strut(frame, p, [p[0], p[1] - drop, p[2]], 0.005, 0x0a0a0e, 4);
    frame.cyl(size * 0.5, size * 0.5, size * 0.16, 8, { pos: [p[0], cy + size * 1.08, p[2]], color: 0x14110f });
    frame.cyl(size * 0.45, size * 0.45, size * 0.16, 8, { pos: [p[0], cy - size * 1.08, p[2]], color: 0x14110f });
    paper.sphere(size, { pos: [p[0], cy, p[2]], scale: [1, 1.15, 1] }, 12, 8);
    halos.push(p[0], cy, p[2]);
  }
  group.add(frame.build(paintMaterial({ roughness: 0.8 }), { shadows: false }));
  group.add(paper.build(new THREE.MeshBasicMaterial({ map: lanternTexture(color, glyph), color: new THREE.Color(1.5, 1.5, 1.5), vertexColors: true, fog: true }), { shadows: false }));
  if (halo > 0) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(halos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: glowTexture(), color: glow, size: size * 7.5, sizeAttenuation: true, transparent: true, opacity: halo, depthWrite: false, blending: THREE.AdditiveBlending, fog: true }));
    pts.renderOrder = 15;
    pts.userData.reflect = true;
    group.add(pts);
  }
  return group;
}
