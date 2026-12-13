// LujiazuiSkyline — everything on the Pudong bank except the four landmarks:
//   createLujiazuiSkyline()      the district: ~70 generic glass towers, two media façades, the river
//                                embankment and a field of small lights (street lamps, aircraft beacons).
//                                3 draw calls. userData.streaks = lights for BundReflections.
//   createConstructionSite()     a tower still going up, with its crane and work lights (1–2 draw calls)
//   createOldWharf()             brick godowns and a dock crane — what the bank looked like before 1990 (1 draw call)
// All of it uses the shared shader in LujiazuiGlass.js: no textures, no real lights.
import * as THREE from 'three';
import { makeRng } from '../core/rng.js';
import { createGlow } from '../core/atmosphere.js';
import { GlassBuilder, glassMaterial, rect, ngon, GLASS, LED, SOLID, LINE, SCREEN } from './LujiazuiGlass.js';

const TINTS = [0x9fc4ff, 0x8fdcea, 0xbfd0ff, 0xffd9a8, 0xc9b8ff, 0xa8f0d8, 0xe8f0ff, 0x88b0f0];
const TRIMS = [0x66d0ff, 0xff5ab8, 0xffc060, 0x7dffcf, 0xb890ff, 0xffffff];

/** Small round lights drawn as points: steady lamps and blinking beacons. One draw call. */
function lightField(list) {
  const n = list.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), aux = new Float32Array(n * 2), c = new THREE.Color();
  list.forEach((l, i) => { pos.set(l.p, i * 3); c.set(l.color); col.set([c.r, c.g, c.b], i * 3); aux.set([l.size ?? 1, l.blink ?? 0], i * 2); });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aAux', new THREE.BufferAttribute(aux, 2));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uScale: { value: 600 } },
    vertexShader: /* glsl */`
      attribute vec3 aColor; attribute vec2 aAux; uniform float uScale; uniform float uTime;
      varying vec3 vColor; varying float vOn;
      void main() {
        vColor = aColor;
        vOn = aAux.y > 0.0 ? step(0.62, fract(uTime * 0.6 + aAux.y)) : 0.85 + 0.15 * sin(uTime * 3.0 + position.x * 1.7);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aAux.x * uScale / -mv.z, 1.6, 22.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vColor; varying float vOn;
      void main() {
        float d = length(gl_PointCoord - 0.5), a = smoothstep(0.5, 0.05, d);
        gl_FragColor = vec4(vColor * a * a * vOn * 1.7, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(geo, mat);
  points.name = 'CityLights';
  points.frustumCulled = false;
  points.userData.update = (t, dt, ctx) => {
    mat.uniforms.uTime.value = t;
    if (ctx?.camera && ctx?.renderer) mat.uniforms.uScale.value = ctx.renderer.domElement.height / (2 * Math.tan((ctx.camera.fov * Math.PI) / 360));
  };
  return points;
}

export function createLujiazuiSkyline({
  material = glassMaterial(),
  area = [-330, 330, -36, -330],   // x0, x1, z nearest the river, z farthest
  shoreZ = -10, ground = 1.6,
  count = 70,
  centre = [45, -125],             // towers are tallest round here
  keepOut = [],                    // [[x, z, radius], ...] — where the landmarks stand
  screens = [],                    // [{ x, z, width, depth, height, color }] media façades facing the river
  beacons = [],                    // [[x, y, z], ...] extra red aircraft lights (landmark tops)
  lights = 240,                    // street-level lights sprinkled through the district
  seed = 5,
} = {}) {
  const group = new THREE.Group();
  group.name = 'LujiazuiSkyline';
  const rng = makeRng(seed), gb = new GlassBuilder(), dots = [], streaks = [], placed = [];
  const [x0, x1, zn, zf] = area;

  // --- generic towers ------------------------------------------------------------------------
  for (let tries = 0, made = 0; made < count && tries < count * 30; tries++) {
    const x = rng.range(x0, x1), z = rng.range(zf, zn), w = rng.range(6, 11.5), d = rng.range(6, 10);
    if (keepOut.some(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) < kr + w * 0.6)) continue;
    if (screens.some((s) => Math.abs(x - s.x) < (s.width + w) * 0.6 && Math.abs(z - s.z) < (s.depth ?? 8) + d)) continue;
    if (placed.some((p) => Math.abs(x - p.x) < (w + p.w) * 0.56 && Math.abs(z - p.z) < (d + p.d) * 0.56)) continue;
    const far = Math.min(1, Math.hypot(x - centre[0], (z - centre[1]) * 1.15) / 210);
    let h = (62 - 46 * Math.pow(far, 0.8)) * rng.range(0.55, 1.12);
    if (z > zn - 22) h = Math.min(h, rng.range(9, 26));                     // the riverfront stays lower
    const tint = rng.pick(TINTS), trim = rng.pick(TRIMS), lit = rng.range(0.1, 0.42), sd = rng(), style = rng.int(0, 5), crown = rng.int(0, 5);
    gb.origin(x, ground, z);
    const ringAt = (y, k = 1) => (style === 1 ? ngon(0, y, 0, (w / 2) * k, 14, 0, (d / 2) * k) : rect(0, y, 0, w * k, d * k, style === 2 ? Math.min(w, d) * 0.22 : 0));
    if (style === 3) {            // a setback two-thirds of the way up
      gb.loft([ringAt(0), ringAt(h * 0.66)], { color: tint, lit, seed: sd });
      gb.loft([ringAt(h * 0.66, 0.72), ringAt(h, 0.72)], { color: tint, lit: lit * 0.9, seed: sd + 0.1 });
    } else if (style === 4) {     // tapering
      gb.loft([ringAt(0), ringAt(h * 0.5, 0.94), ringAt(h, 0.7)], { color: tint, lit, seed: sd });
    } else gb.loft([ringAt(0), ringAt(h)], { color: tint, lit, seed: sd });
    const k = style === 3 ? 0.72 : style === 4 ? 0.7 : 1;
    if (crown === 0) gb.loft([ringAt(h - 0.35, k * 1.02), ringAt(h + 0.05, k * 1.02)], { color: trim, mode: LINE, lit: 0.85, seed: sd, cap: false });
    else if (crown === 1) gb.loft([ringAt(h, k * 0.8), ringAt(h + rng.range(2, 4.5), k * 0.72)], { color: trim, mode: LED, lit: 0.75, seed: sd });
    else if (crown === 2) { gb.tube([0, h, 0], [0, h + rng.range(6, 13), 0], 0.3, 0.05, { color: trim, mode: LINE, lit: 0.8, seed: sd }, 5); }
    else if (crown === 3 && style !== 1) for (const [sx, sz] of [[1, 1], [-1, 1]]) gb.tube([sx * w * k * 0.5, h * 0.08, sz * d * k * 0.5 + 0.06], [sx * w * k * 0.5, h, sz * d * k * 0.5 + 0.06], 0.13, 0.13, { color: trim, mode: LINE, lit: 0.8, seed: sd }, 4);
    else if (crown === 4) gb.loft([ringAt(h, k * 0.5), ringAt(h + 2.2, k * 0.5)], { color: 0xffe2b0, lit: 0.9, seed: sd });
    placed.push({ x, z, w, d, h });
    made++;
    if (h > 34) dots.push({ p: [x, ground + h + (crown === 2 ? 9 : 1.2), z], color: 0xff2a20, size: 1.5, blink: 0.05 + rng() * 0.9 });
    if (z > zn - 85) streaks.push({ x, z, color: crown < 4 ? trim : tint, width: w * 0.8, length: 36 + h * 1.1, strength: 0.1 + lit * 0.22 });
  }

  // --- media façades on the riverfront --------------------------------------------------------
  for (const s of screens) {
    const w = s.width ?? 16, d = s.depth ?? 8, h = s.height ?? 34, sd = rng();
    gb.origin(s.x, ground, s.z);
    gb.box(0, 0, 0, w, h, d, { color: s.tint ?? 0xa8c8ff, lit: 0.3, seed: sd });
    const zf2 = d / 2 + 0.08, y0 = h * 0.1, y1 = h * 0.97, a = w / 2 - 0.3;
    gb.quad([-a, y0, zf2], [a, y0, zf2], [a, y1, zf2], [-a, y1, zf2], [[0, y0], [2 * a, y0], [2 * a, y1], [0, y1]], gb._style({ color: s.color ?? 0xffc050, mode: SCREEN, lit: 1, seed: sd }));
    streaks.push({ x: s.x, z: s.z + d / 2, color: s.color ?? 0xffc050, width: w * 0.9, length: 90, strength: 0.42 });
  }
  gb.origin();
  const towers = gb.build(material, 'LujiazuiTowers');
  towers.frustumCulled = false;
  group.add(towers);

  // --- the bank itself: dark land, a pale embankment wall and the riverside walk ---------------
  const land = new THREE.Mesh(new THREE.BoxGeometry(1200, ground + 4, 700), new THREE.MeshLambertMaterial({ color: 0x0e1220 }));
  land.position.set(0, (ground - 4) / 2, shoreZ - 350);
  const walk = new THREE.Mesh(new THREE.BoxGeometry(1200, 0.5, 9), new THREE.MeshLambertMaterial({ color: 0x4a4658 }));
  walk.position.set(0, ground + 0.02, shoreZ - 4.5);
  land.matrixAutoUpdate = walk.matrixAutoUpdate = false; land.updateMatrix(); walk.updateMatrix();
  group.add(land, walk);

  // --- small lights ---------------------------------------------------------------------------
  for (let x = x0 - 40; x <= x1 + 40; x += 6.5) dots.push({ p: [x, ground + 1.5, shoreZ - 2], color: 0xffcf96, size: 0.95 });
  for (let i = 0; i < lights; i++) {
    const far = rng() < 0.3, x = rng.range(x0 - 120, x1 + 120), z = far ? rng.range(zf - 240, zf) : rng.range(zf, shoreZ - 8);
    dots.push({ p: [x, ground + rng.range(0.6, far ? 14 : 3.5), z], color: rng.pick([0xffc98a, 0xffe6c0, 0xfff4e0, 0xff7a5a, 0x9fd0ff, 0xffb060]), size: far ? 1.4 : rng.range(0.6, 1.0) });
  }
  for (const b of beacons) dots.push({ p: b, color: 0xff2a20, size: 1.9, blink: 0.05 + rng() * 0.9 });
  group.add(lightField(dots));

  group.userData.streaks = streaks;
  return group;
}

/** A tower under construction: glazed below, bare floors above, a crane and work lights. */
export function createConstructionSite({ material = glassMaterial(), height = 42, width = 11, depth = 10, sparks = true } = {}) {
  const group = new THREE.Group();
  group.name = 'ConstructionSite';
  const gb = new GlassBuilder(), CONC = 0x9aa0ac, STEEL = 0x5a5f6a, YELLOW = 0xf2c230, WORK = 0xffe2a8;
  const glazed = height * 0.5, step = 1.7;
  gb.box(0, 0, 0, width, glazed, depth, { color: 0x8fb0e0, lit: 0.07, seed: 0.4, cap: false });                       // finished floors, still dark
  gb.loft([rect(0, glazed * 0.72, 0, width + 0.3, depth + 0.3), rect(0, glazed + 3.2, 0, width + 0.3, depth + 0.3)], { color: 0x2a7a56, mode: SOLID, lit: 0.34, cap: false }); // green safety netting
  gb.box(0, 0, 0, width * 0.36, height + 5, depth * 0.4, { color: CONC, mode: SOLID, lit: 0.42 });                    // concrete core, ahead of the floors
  for (let y = glazed + 3.2, i = 0; y < height; y += step, i++) {
    gb.box(0, y, 0, width, 0.2, depth, { color: CONC, mode: SOLID, lit: 0.36, capColor: 0x30343c });                  // floor slab
    for (const sx of [-1, -0.33, 0.33, 1]) for (const sz of [-1, 1]) gb.box(sx * (width / 2 - 0.2), y + 0.2, sz * (depth / 2 - 0.2), 0.22, step - 0.2, 0.22, { color: STEEL, mode: SOLID, lit: 0.5, cap: false });
    if (i % 2 === 0) gb.box((i % 4 ? -1 : 1) * width * 0.22, y + step - 0.32, depth / 2 - 0.5, width * 0.3, 0.1, 0.1, { color: WORK, mode: LINE, lit: 1, seed: i * 0.21, cap: false }); // work lights under the slab
  }
  // tower crane beside the building
  const mx = width / 2 + 1.6, top = height + 13, jib = 19, back = 6;
  gb.box(mx, 0, 0, 0.8, top, 0.8, { color: YELLOW, mode: SOLID, lit: 0.5, cap: false });
  for (let y = 2; y < top; y += 2.2) gb.box(mx, y, 0, 0.9, 0.12, 0.9, { color: 0x7a6418, mode: SOLID, lit: 0.5, cap: false });   // lattice rungs
  gb.box(mx, top, 0, 1.3, 1.1, 1.3, { color: 0xf8f0d8, mode: SOLID, lit: 0.7 });                                       // cab
  gb.tube([mx, top + 1.1, 0], [mx, top + 4.6, 0], 0.22, 0.1, { color: YELLOW, mode: SOLID, lit: 0.5 }, 4);              // tower top
  gb.tube([mx - back, top + 0.8, 0], [mx, top + 0.8, 0], 0.3, 0.3, { color: YELLOW, mode: SOLID, lit: 0.5 }, 4);
  gb.tube([mx, top + 0.8, 0], [mx - jib, top + 0.8, 3.5], 0.28, 0.2, { color: YELLOW, mode: SOLID, lit: 0.55 }, 4);     // jib, swung out over the floors
  gb.tube([mx, top + 0.62, 0.02], [mx - jib, top + 0.62, 3.52], 0.09, 0.09, { color: 0xfff0c0, mode: LINE, lit: 1, seed: 0.5 }, 4); // LED line along the jib
  gb.tube([mx, top + 4.6, 0], [mx - jib * 0.62, top + 0.9, 2.2], 0.05, 0.05, { color: STEEL, mode: SOLID, lit: 0.6 }, 3);
  gb.tube([mx, top + 4.6, 0], [mx + back * 0.9, top + 0.9, 0], 0.05, 0.05, { color: STEEL, mode: SOLID, lit: 0.6 }, 3);
  gb.box(mx + back * 0.8, top - 0.5, 0, 1.6, 1.2, 1.1, { color: 0x6a6e78, mode: SOLID, lit: 0.45 });                   // counterweight
  const hx = mx - jib * 0.7, hz = 3.5 * 0.7;
  gb.tube([hx, top + 0.6, hz], [hx, height + 3.4, hz], 0.03, 0.03, { color: STEEL, mode: SOLID, lit: 0.7 }, 3);        // hoist cable
  gb.box(hx, height + 2.2, hz, 2.6, 1.1, 0.5, { color: 0xb0764a, mode: SOLID, lit: 0.5 });                             // a load of formwork on the hook
  gb.box(mx, top + 4.7, 0, 0.26, 0.26, 0.26, { color: 0xff3020, mode: LINE, lit: 1.2, seed: 0.1 });
  gb.box(mx - jib, top + 1.1, 3.5, 0.26, 0.26, 0.26, { color: 0xff3020, mode: LINE, lit: 1.2, seed: 0.6 });
  group.add(gb.build(material, 'ConstructionTower'));
  group.userData.top = top + 5;
  group.userData.jibTip = new THREE.Vector3(mx - jib, top + 0.8, 3.5);

  if (sparks) { // a welder at work high on the frame: a blue-white flash, a second or two at a time
    const arc = createGlow(0xbfe0ff, 4.2, 1);
    arc.position.set(-width * 0.3, height - step * 2 + 0.6, depth / 2 + 0.2);
    group.add(arc);
    arc.userData.update = (t) => {
      const burst = Math.sin(t * 0.55) > 0.1 ? 1 : 0, f = Math.sin(t * 47.0) * Math.sin(t * 31.0 + 1.3);
      arc.material.opacity = burst * Math.max(0, f) * 1.0;
      arc.scale.setScalar(4.2 * (0.6 + Math.max(0, f)));
    };
  }
  return group;
}

/** Brick godowns, a chimney and an old dock crane, kept as riverside heritage. */
export function createOldWharf({ material = glassMaterial(), sheds = 4, seed = 9 } = {}) {
  const rng = makeRng(seed), gb = new GlassBuilder(), BRICK = [0x8f5040, 0x7c4638, 0x9a5c48, 0x6e4034], ROOF = 0x3c3436, IRON = 0x56666c;
  let x = 0;
  for (let i = 0; i < sheds; i++) {
    const w = rng.range(13, 19), d = rng.range(10, 13), h = rng.range(4.2, 6.2), rise = rng.range(1.8, 2.8), cx = x + w / 2, brick = BRICK[i % BRICK.length];
    gb.box(cx, 0, 0, w, h, d, { color: brick, mode: SOLID, lit: 0.42, cap: false });
    // gable roof, ridge along x
    const a = [cx - w / 2 - 0.3, h, d / 2 + 0.4], b = [cx + w / 2 + 0.3, h, d / 2 + 0.4], c = [cx + w / 2 + 0.3, h, -d / 2 - 0.4], e = [cx - w / 2 - 0.3, h, -d / 2 - 0.4];
    const r0 = [cx - w / 2 - 0.3, h + rise, 0], r1 = [cx + w / 2 + 0.3, h + rise, 0], roof = gb._style({ color: ROOF, mode: SOLID, lit: 0.55 }), wall = gb._style({ color: brick, mode: SOLID, lit: 0.36 });
    gb.quad(a, b, r1, r0, null, roof); gb.quad(c, e, r0, r1, null, roof);
    gb.quad(a, r0, r0, e, null, wall); gb.quad(b, c, r1, r1, null, wall);                                               // gable ends
    // a row of dim windows and one lit doorway
    const n = Math.floor(w / 3);
    for (let k = 0; k < n; k++) gb.box(cx - w / 2 + (k + 0.5) * (w / n), h * 0.55, d / 2 + 0.03, 1.0, 1.2, 0.06, { color: 0xffb868, mode: LINE, lit: rng() < 0.45 ? 0.5 : 0.07, seed: rng(), cap: false });
    gb.box(cx + rng.range(-2, 2), 0, d / 2 + 0.03, 2.2, 2.9, 0.06, { color: 0xffc078, mode: LINE, lit: i % 2 ? 0.55 : 0.1, seed: rng(), cap: false });
    x += w + rng.range(1.5, 4);
  }
  const L = x;
  gb.tube([L * 0.42, 0, -9], [L * 0.42, 21, -9], 1.2, 0.8, { color: 0x7c4638, mode: SOLID, lit: 0.45 }, 8);            // factory chimney
  gb.box(L / 2, -1.2, 10.5, L + 10, 1.5, 6, { color: 0x4a4038, mode: SOLID, lit: 0.5, capColor: 0x5a5048 });            // timber wharf
  // dock crane: four legs, a machinery house, a luffing jib
  const kx = L * 0.2, kz = 10.5;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) gb.tube([kx + sx * 2.4, 0.3, kz + sz * 2], [kx + sx * 1.1, 9, kz + sz * 0.9], 0.24, 0.2, { color: IRON, mode: SOLID, lit: 0.5 }, 4);
  gb.box(kx, 9, kz, 3.4, 2.6, 3, { color: 0x6c7c80, mode: SOLID, lit: 0.5 });
  gb.box(kx + 0.4, 9.8, kz + 1.52, 1.2, 0.9, 0.05, { color: 0xffc070, mode: LINE, lit: 0.7, cap: false });
  gb.tube([kx + 1, 11.4, kz], [kx + 12.5, 22, kz + 3], 0.3, 0.14, { color: IRON, mode: SOLID, lit: 0.55 }, 4);
  gb.tube([kx - 1.2, 11.6, kz], [kx - 0.4, 16.5, kz], 0.2, 0.12, { color: IRON, mode: SOLID, lit: 0.5 }, 4);
  gb.tube([kx - 0.4, 16.5, kz], [kx + 12.5, 22, kz + 3], 0.04, 0.04, { color: IRON, mode: SOLID, lit: 0.7 }, 3);
  gb.tube([kx + 12.5, 22, kz + 3], [kx + 12.5, 6, kz + 3], 0.03, 0.03, { color: IRON, mode: SOLID, lit: 0.7 }, 3);
  gb.box(kx + 12.5, 22.1, kz + 3, 0.3, 0.3, 0.3, { color: 0xff3020, mode: LINE, lit: 1.2, seed: 0.3 });
  for (let i = 0; i < 6; i++) gb.tube([8 + i * (L / 6), 0.3, 13.2], [8 + i * (L / 6), 1.0, 13.2], 0.22, 0.16, { color: 0x2a2a2e, mode: SOLID, lit: 0.6 }, 5); // bollards
  const mesh = gb.build(material, 'OldWharf');
  mesh.userData.length = L;
  mesh.userData.craneTop = new THREE.Vector3(kx + 12.5, 22, kz + 3);
  return mesh;
}
