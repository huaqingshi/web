// TreasureShip — a great "treasure ship" (寶船, baochuan) of Zheng He's fleet, 1405–1433.
// A broad Fujian-style hull with a high stern castle, nine staggered masts carrying battened
// lug sails, a big stern rudder, banners, lanterns and a crew. Bow points toward +X; the
// waterline is at y = 0. Roughly one unit per metre for the more cautious modern estimates.
//
//   const ship = createTreasureShip({ length: 64 });
//   ship.userData.spots → named places on the ship (for labels / camera targets)
//
// The inner group rocks on the same waves as Water.js; sails, banners and spray animate.
import * as THREE from 'three';
import { PartBuilder, roofGeometry } from '../core/geo.js';
import { paintMaterial, woodMaterial, windowMaterial } from '../core/materials.js';
import { createPlume } from '../core/atmosphere.js';
import { makeRng } from '../core/rng.js';
import { waveHeightAt } from './Water.js';
import { createBanner } from './Banner.js';
import { junkHullGeometry, junkHullMaterial } from './JunkHull.js';
import { createJunkSail } from './JunkSail.js';
import { createCityLights } from './CityLights.js';

// mast plan, bow → stern: [position along the hull t, sideways offset (share of half-beam), height, rake toward the bow]
const MASTS = [
  [0.93, -0.3, 13, 0.2], [0.82, 0.26, 19, 0.12], [0.7, 0, 26, 0.06], [0.56, 0, 31, 0.02], [0.42, 0, 28, -0.02],
  [0.3, 0, 22, -0.05], [0.19, 0.22, 17, -0.09], [0.07, -0.42, 12, -0.14], [0.07, 0.42, 12, -0.14],
];

export function createTreasureShip({
  length = 64, beam = 18, masts = 9, sailColor = '#b9704a', waveHeight = 0.9,
  crew = 56, banners = true, lanterns = true, spray = true, light = true, seed = 7,
} = {}) {
  const group = new THREE.Group();
  group.name = 'TreasureShip';
  const ship = new THREE.Group();   // everything that rocks with the swell
  group.add(ship);
  const rng = makeRng(seed);
  const k = length / 64;            // scale factor for details

  // --- hull ------------------------------------------------------------------------------
  const hull = junkHullGeometry({ length, beam, freeboard: 4.4 * k, draft: 3.4 * k, bulwark: 1.1 * k, bowSheer: 4 * k, sternSheer: 6.5 * k });
  const hullMesh = new THREE.Mesh(hull.geometry, junkHullMaterial());
  hullMesh.castShadow = hullMesh.receiveShadow = true;
  const deckMesh = new THREE.Mesh(hull.deck, woodMaterial(0x9a7a52, { vertexColors: false }));
  deckMesh.receiveShadow = true;
  ship.add(hullMesh, deckMesh);
  const X = hull.xAt, D = hull.deckAt, B = hull.deckHalfAt;

  // --- superstructure (one painted mesh) + lit windows -------------------------------------
  const pb = new PartBuilder(), win = new PartBuilder();
  const WOOD = 0x6e4a30, DARK = 0x3d2a1e, RED = 0x9c3122, OCHRE = 0xc8983e, PLANK = 0x8a6844, WHITE = 0xd9cfb8;
  const lamps = [];
  const railing = (x0, x1, half, y, { ends = [true, true], post = 1.6 } = {}) => { // a balustrade round a deck edge
    const h = 0.95 * k, len = x1 - x0;
    for (const s of [-1, 1]) {
      pb.box(len, 0.12 * k, 0.12 * k, { pos: [(x0 + x1) / 2, y + h, s * half], color: RED });
      pb.box(len, 0.08 * k, 0.08 * k, { pos: [(x0 + x1) / 2, y + h * 0.5, s * half], color: RED });
      for (let x = x0; x <= x1 + 0.01; x += len / Math.max(1, Math.round(len / (post * k)))) pb.box(0.14 * k, h, 0.14 * k, { pos: [x, y + h / 2, s * half], color: DARK });
    }
    [x0, x1].forEach((x, i) => {
      if (!ends[i]) return;
      pb.box(0.12 * k, 0.12 * k, half * 2, { pos: [x, y + h, 0], color: RED });
      pb.box(0.08 * k, 0.08 * k, half * 2, { pos: [x, y + h * 0.5, 0], color: RED });
    });
  };
  // a cabin tier: a box with a plank deck on top, a red sill and a row of lit windows on each side
  const tier = (t0, t1, top, halfW, { windows = true, color = WOOD } = {}) => {
    const x0 = X(t0), x1 = X(t1), bottom = D(t1) - 0.4 * k, h = top - bottom;
    pb.box(x1 - x0, h, halfW * 2, { pos: [(x0 + x1) / 2, bottom + h / 2, 0], color });
    pb.box(x1 - x0 + 0.5 * k, 0.22 * k, halfW * 2 + 0.7 * k, { pos: [(x0 + x1) / 2, top + 0.02, 0], color: PLANK });
    pb.box(x1 - x0 + 0.1, 0.3 * k, halfW * 2 + 0.12, { pos: [(x0 + x1) / 2, top - 2.5 * k, 0], color: RED });
    if (windows) {
      const n = Math.max(2, Math.round((x1 - x0) / (2.1 * k)));
      for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
        const x = x0 + ((x1 - x0) * (i + 0.5)) / n;
        win.add(new THREE.PlaneGeometry(1.15 * k, 1.25 * k), { pos: [x, top - 1.55 * k, s * (halfW + 0.04)], rot: [0, s > 0 ? 0 : Math.PI, 0] });
        pb.box(1.45 * k, 0.12 * k, 0.1, { pos: [x, top - 0.82 * k, s * (halfW + 0.03)], color: DARK });
      }
    }
    return top + 0.13 * k;
  };

  // stern castle: three tiers stepping up toward the stern
  const sternHalf = Math.min(B(0.02), B(0.28)) * 0.93;
  const y1 = tier(0.0, 0.3, D(0.04) + 1.1 * k, sternHalf);
  const y2 = tier(-0.012, 0.19, y1 + 3.1 * k, sternHalf * 0.9);
  const y3 = tier(-0.022, 0.095, y2 + 2.9 * k, sternHalf * 0.74);
  railing(X(0.19) + 0.3, X(0.3) - 0.2, sternHalf - 0.2, y1, { ends: [false, true] });
  railing(X(0.095) + 0.3, X(0.19) - 0.2, sternHalf * 0.9 - 0.2, y2, { ends: [false, true] });
  railing(X(-0.022) + 0.2, X(0.095) - 0.2, sternHalf * 0.74 - 0.2, y3);
  // stern windows and a carved, painted transom
  const sx = X(-0.022) - 0.05;
  const sw = sternHalf * 0.74;
  for (const yy of [y3 - 1.55 * k, y2 - 1.55 * k]) {
    for (let i = -2; i <= 2; i++) win.add(new THREE.PlaneGeometry(1.2 * k, 1.25 * k), { pos: [sx, yy, (i * sw) / 2.7], rot: [0, -Math.PI / 2, 0] });
    pb.box(0.16, 0.3 * k, sw * 2 + 0.1, { pos: [sx + 0.02, yy - 0.95 * k, 0], color: RED });
    pb.box(0.16, 0.14 * k, sw * 2 + 0.1, { pos: [sx + 0.02, yy + 0.78 * k, 0], color: DARK });
  }
  // below the windows: a framed, painted panel (sun disc between cloud scrolls), then plain planking
  const py = y1 - 1.5 * k;
  pb.box(0.2, 2.5 * k, sw * 1.9, { pos: [sx, py, 0], color: OCHRE });
  pb.box(0.24, 2.0 * k, sw * 1.72, { pos: [sx - 0.01, py, 0], color: 0x2f5d6a });
  pb.cyl(0.8 * k, 0.8 * k, 0.3, 14, { pos: [sx - 0.02, py, 0], rot: [0, 0, Math.PI / 2], color: 0xb0261c });
  for (const s of [-1, 1]) {
    pb.cyl(0.45 * k, 0.45 * k, 0.3, 10, { pos: [sx - 0.02, py - 0.2 * k, s * sw * 0.5], rot: [0, 0, Math.PI / 2], color: 0xe3c98a });
    pb.cyl(0.32 * k, 0.32 * k, 0.3, 10, { pos: [sx - 0.02, py + 0.25 * k, s * sw * 0.66], rot: [0, 0, Math.PI / 2], color: 0xe3c98a });
    pb.box(0.3, y3 - D(0.095), 0.3 * k, { pos: [sx + 0.05, (y3 + D(0.095)) / 2, s * (sw - 0.1)], color: DARK });
  }
  for (let y = D(0.095) + 0.2 * k; y < py - 1.5 * k; y += 0.7 * k) pb.box(0.12, 0.07 * k, sw * 2, { pos: [sx + 0.03, y, 0], color: DARK });
  // steering cabin with a tiled roof on the top tier, and the admiral's canopy
  const cabin = { x: X(0.035), w: 4.6 * k, d: sternHalf * 0.9 };
  pb.box(cabin.w, 2.1 * k, cabin.d, { pos: [cabin.x, y3 + 1.05 * k, 0], color: RED });
  for (const s of [-1, 1]) win.add(new THREE.PlaneGeometry(1.1 * k, 1.0 * k), { pos: [cabin.x + s * 1.1 * k, y3 + 1.15 * k, cabin.d / 2 + 0.04], rot: [0, 0, 0] }).add(new THREE.PlaneGeometry(1.1 * k, 1.0 * k), { pos: [cabin.x + s * 1.1 * k, y3 + 1.15 * k, -cabin.d / 2 - 0.04], rot: [0, Math.PI, 0] });
  pb.add(roofGeometry({ width: cabin.w + 2.2 * k, depth: cabin.d + 2 * k, height: 1.5 * k, lift: 0.45 * k, sag: 1.5, segU: 6, segV: 3, tile: 2 }), { pos: [cabin.x, y3 + 2.12 * k, 0], color: 0x3e4a44 });
  pb.box(cabin.w * 0.6, 0.25 * k, 0.3 * k, { pos: [cabin.x, y3 + 3.66 * k, 0], color: DARK });

  // forecastle
  const fHalf = B(0.9) * 0.94;
  const yf = tier(0.86, 0.995, D(0.97) + 0.9 * k, fHalf, { windows: false });
  railing(X(0.86) + 0.2, X(0.995) - 0.2, fHalf - 0.15, yf);
  pb.cyl(0.55 * k, 0.55 * k, fHalf * 1.2, 8, { pos: [X(0.9), yf + 0.75 * k, 0], rot: [Math.PI / 2, 0, 0], color: DARK });       // windlass
  for (const s of [-1, 1]) { // wooden grapnel anchors slung at the bow
    const ax = X(0.975), az = s * (hull.halfBeamAt(0.975) + 0.35 * k), ay = D(0.975) - 1.2 * k;
    pb.box(0.28 * k, 4.2 * k, 0.28 * k, { pos: [ax, ay, az], rot: [0, 0, 0.25], color: DARK });
    pb.box(2.6 * k, 0.26 * k, 0.26 * k, { pos: [ax + 0.5 * k, ay - 1.9 * k, az], rot: [0, 0, 0.5], color: DARK });
    pb.box(2.6 * k, 0.26 * k, 0.26 * k, { pos: [ax + 0.5 * k, ay - 1.9 * k, az], rot: [0, 0, -0.35], color: DARK });
  }

  // waist: hatches, a deckhouse, the ship's boat, water casks
  for (const t of [0.36, 0.49, 0.63, 0.76]) {
    pb.box(3.6 * k, 0.45 * k, 4.6 * k, { pos: [X(t), D(t) + 0.22 * k, 0], color: DARK });
    pb.box(3.2 * k, 0.12 * k, 4.2 * k, { pos: [X(t), D(t) + 0.5 * k, 0], color: PLANK });
  }
  for (const s of [-1, 1]) {
    pb.box(7 * k, 0.9 * k, 1.5 * k, { pos: [X(0.5), D(0.5) + 0.7 * k, s * (B(0.5) - 2 * k)], color: WHITE });                   // ship's boats, keel up
    pb.box(6.4 * k, 0.3 * k, 0.5 * k, { pos: [X(0.5), D(0.5) + 1.25 * k, s * (B(0.5) - 2 * k)], color: DARK });
    for (let i = 0; i < 4; i++) pb.cyl(0.42 * k, 0.42 * k, 1.1 * k, 8, { pos: [X(0.655) + i * 1.0 * k, D(0.66) + 0.55 * k, s * (B(0.66) - 1.2 * k)], color: 0x5a3d28 });
  }
  // bulwark cap rail stanchions amidships
  for (let t = 0.32; t < 0.85; t += 0.035) for (const s of [-1, 1]) pb.box(0.16 * k, 0.5 * k, 0.16 * k, { pos: [X(t), hull.railAt(t) + 0.2 * k, s * (hull.halfBeamAt(t) - 0.12)], color: DARK });

  // rudder: a great blade slung under the stern, hoisted or lowered with tackles
  pb.box(4.6 * k, 8.4 * k, 0.42 * k, { pos: [X(0) - 1.7 * k, 0.4 * k, 0], color: DARK });
  pb.box(0.55 * k, 12 * k, 0.55 * k, { pos: [X(0) - 0.25 * k, 3.4 * k, 0], color: WOOD });
  for (const y of [-2, 0.4, 2.8]) pb.box(4.7 * k, 0.2 * k, 0.5 * k, { pos: [X(0) - 1.7 * k, y * k, 0], color: 0x1c1410 });

  // --- masts, sails and rigging ------------------------------------------------------------
  const rig = [];                      // line segments for sheets and halyards
  const plan = MASTS.slice(0, Math.min(masts, MASTS.length));
  const v = new THREE.Vector3();
  const mastTops = [];
  plan.forEach(([t, off, height, rake], i) => {
    const h = height * k, base = new THREE.Vector3(X(t), D(t), off * B(t));
    if (t < 0.3) base.y = t < 0.1 ? y3 : t < 0.2 ? y2 : y1;       // stern masts stand on the castle decks
    if (t > 0.86) base.y = yf;
    const dir = new THREE.Vector3(Math.sin(rake), Math.cos(rake), 0);
    const r = Math.max(0.2, h * 0.016) * 1.1;
    pb.cyl(r * 0.45, r, h, 8, { pos: [base.x + dir.x * h / 2, base.y + dir.y * h / 2, base.z], rot: [0, 0, -rake], color: 0x5a2c1e });
    pb.cyl(r * 1.25, r * 1.25, 0.5 * k, 8, { pos: [base.x, base.y + 0.25 * k, base.z], color: DARK });
    const top = base.clone().addScaledVector(dir, h);
    pb.sphere(r * 0.6, { pos: [top.x, top.y, top.z], color: OCHRE }, 6, 5);
    mastTops.push(top);

    // the sail hangs on the lee side of the mast, squared off to a wind from astern
    const sw = h * 0.6, sh = h * 0.7, n = Math.max(5, Math.min(10, Math.round(sh / (2.3 * k))));
    const sail = createJunkSail({ width: sw, height: sh, battens: n, color: sailColor, curve: 0.11, seed: i + 2, peak: 0.3 + (i % 3) * 0.03 });
    const foot = base.clone().addScaledVector(dir, h * 0.15);
    sail.position.copy(foot).add(new THREE.Vector3(0.35 * k, 0, 0));
    sail.rotation.set(0, Math.PI / 2 - 0.5 + (i % 2 ? 0.1 : -0.06), 0);
    sail.rotation.z = rake * 0.4;
    ship.add(sail);
    sail.updateMatrix();
    // sheets: from each batten end on the leech down to one block on deck, astern of the sail
    const leech = sail.userData.leech.map((p) => p.clone().applyMatrix4(sail.matrix));
    const block = new THREE.Vector3(leech[0].x - h * 0.42, 0, leech[0].z * 0.75);
    const tb = (block.x / length) + 0.5;
    block.y = (tb < 0.3 ? (tb < 0.1 ? y3 : tb < 0.2 ? y2 : y1) : D(Math.max(0, Math.min(1, tb)))) + 0.6 * k;
    const gather = block.clone().lerp(leech[Math.floor(leech.length / 2)], 0.42);
    leech.forEach((p, j) => { if (j) rig.push(p, gather); });
    rig.push(gather, block);
    // halyard: masthead to the yard
    rig.push(top.clone(), sail.userData.head.clone().applyMatrix4(sail.matrix));
    // a pennant streaming from the masthead (static: the banners do the waving)
    const pen = new THREE.BufferGeometry();
    const pl = (2.6 + (i % 3) * 0.6) * k, pc = i % 2 ? 0xd9a520 : 0xb0261c;
    pen.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, pl, -0.25 * k, 0.5 * k, 0, -0.8 * k, 0, 0, 0, 0, 0, -0.8 * k, 0, pl, -0.25 * k, 0.5 * k], 3));
    pb.add(pen, { pos: [top.x, top.y + 0.9 * k, top.z], rot: [0, 0.25, 0], color: pc });
    pb.box(0.06 * k, 1.2 * k, 0.06 * k, { pos: [top.x, top.y + 0.6 * k, top.z], color: DARK });
  });

  const body = pb.build(paintMaterial({ roughness: 0.85, side: THREE.DoubleSide }));
  ship.add(body);
  ship.add(win.build(windowMaterial(true), { shadows: false }));
  const lineGeo = new THREE.BufferGeometry().setFromPoints(rig);
  const lines = new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: 0x241a14, transparent: true, opacity: 0.75 }));
  lines.name = 'Rigging';
  ship.add(lines);

  // --- crew ----------------------------------------------------------------------------------
  if (crew > 0) {
    const fig = new PartBuilder();
    fig.box(0.42, 0.95, 0.3, { pos: [0, 1.0, 0], color: 0xffffff });
    fig.box(0.36, 0.55, 0.26, { pos: [0, 0.28, 0], color: 0x9a9a9a });
    fig.sphere(0.17, { pos: [0, 1.62, 0], color: 0xd9b090 }, 6, 4);
    fig.cone(0.3, 0.16, 6, { pos: [0, 1.8, 0], color: 0xb89a5a });
    const sailors = new THREE.InstancedMesh(fig.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }), crew);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
    const tunics = [0x2f4f7a, 0xd9d2c0, 0x7a2a22, 0x4a5a3a, 0x30303a];
    for (let i = 0; i < crew; i++) {
      const where = rng();
      let x, y, z;
      if (where < 0.62) { const t = rng.range(0.32, 0.85); x = X(t); y = D(t); z = rng.sign() * rng.range(0.45, 0.92) * (B(t) - 0.5); }
      else if (where < 0.76) { const t = rng.range(0.2, 0.29); x = X(t); y = y1; z = rng.range(-0.8, 0.8) * sternHalf; }
      else if (where < 0.86) { const t = rng.range(0.105, 0.18); x = X(t); y = y2; z = rng.range(-0.8, 0.8) * sternHalf * 0.85; }
      else if (where < 0.92) { x = X(0.035) + rng.sign() * 3.3 * k; y = y3; z = rng.range(-0.7, 0.7) * sternHalf * 0.6; }
      else { const t = rng.range(0.88, 0.98); x = X(t); y = yf; z = rng.range(-0.7, 0.7) * fHalf; }
      q.setFromAxisAngle(up, rng() * Math.PI * 2);
      const s = k * rng.range(0.95, 1.1);
      m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s, s));
      sailors.setMatrixAt(i, m);
      sailors.setColorAt(i, c.set(rng.pick(tunics)).multiplyScalar(1.25));
    }
    sailors.name = 'Crew';
    sailors.castShadow = true;
    sailors.frustumCulled = false;
    ship.add(sailors);
  }

  // --- banners, lanterns, light --------------------------------------------------------------
  if (banners) {
    const flags = [
      { glyph: '明', color: '#b8261c', trim: '#e3b450', pos: [X(-0.02), y3, sternHalf * 0.55], h: 9, len: 4.6, w: 3.2 },
      { glyph: '令', color: '#d9a520', trim: '#7a1f16', pos: [X(-0.02), y3, -sternHalf * 0.55], h: 8, len: 3.8, w: 2.8 },
      { glyph: '帥', color: '#b8261c', trim: '#e3b450', pos: [X(0.99), yf, 0], h: 6.5, len: 3.2, w: 2.3 },
    ];
    for (const f of flags) {
      const b = createBanner({ glyph: f.glyph, color: f.color, trim: f.trim, height: f.h * k, length: f.len * k, width: f.w * k });
      b.position.set(...f.pos);
      b.rotation.y = 0.35;         // streaming forward: the wind is from astern
      ship.add(b);
    }
  }
  if (lanterns) {
    for (const s of [-1, 1]) {
      lamps.push([X(-0.02), y3 + 2.2 * k, s * sternHalf * 0.7], [X(0.095), y2 + 1.8 * k, s * sternHalf * 0.85], [X(0.19), y1 + 1.8 * k, s * sternHalf * 0.9],
        [X(0.3), y1 + 1.6 * k, s * sternHalf * 0.9], [X(0.87), yf + 1.7 * k, s * fHalf * 0.9], [X(0.5), D(0.5) + 2.6 * k, s * (B(0.5) - 0.4)]);
    }
    lamps.push([X(-0.03), y2 + 0.5 * k, 0]);
    const lpb = new PartBuilder();
    for (const p of lamps) { lpb.sphere(0.28 * k, { pos: p, scale: [1, 1.25, 1] }, 6, 5); }
    ship.add(new THREE.Mesh(lpb.geometry(), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.75, 0.3) })));
    const glow = createCityLights(lamps, { color: 0xffa24a, size: 5.5 * k, opacity: 0.8, twinkle: 0.18 });
    ship.add(glow);
  }
  if (light) {
    const pl = new THREE.PointLight(0xffa050, 120 * k, 34 * k, 2);
    pl.position.set(X(0.2), y1 + 3 * k, 0);
    ship.add(pl);
  }

  // --- bow wave -------------------------------------------------------------------------------
  if (spray) {
    for (const s of [-1, 1]) {
      const foam = createPlume({ count: 34, color: 0xfff1e0, size: 3.2 * k, opacity: 0.4, rise: 2.6 * k, spread: 3.5 * k, rate: 0.5, wind: [-11 * k, 0, s * 4.5 * k], seed: 5 + s });
      foam.position.set(X(0.985), 0.3, s * hull.halfBeamAt(0.985) * 0.9);
      group.add(foam);
    }
  }

  // --- rock on the swell (reads the same waves as Water.js) ---------------------------------
  group.userData.update = (t) => {
    const cos = Math.cos(group.rotation.y), sin = Math.sin(group.rotation.y);
    const at = (lx) => waveHeightAt(group.position.x + lx * cos, group.position.z - lx * sin, t, waveHeight);
    const bow = at(length * 0.35), stern = at(-length * 0.35), mid = at(0);
    ship.position.y = (bow + stern + mid) / 3 * 0.45;
    ship.rotation.z = ((bow - stern) / (length * 0.7)) * 0.5 + Math.sin(t * 0.33) * 0.006;
    ship.rotation.x = Math.sin(t * 0.52 + 1.3) * 0.018 + Math.sin(t * 0.21) * 0.008;
  };

  group.userData.spots = {
    bow: new THREE.Vector3(X(0.96), D(0.96) + 3 * k, 0),
    stern: new THREE.Vector3(X(0.05), y3 + 5 * k, 0),
    mainMast: mastTops[Math.min(3, mastTops.length - 1)].clone(),
    rudder: new THREE.Vector3(X(0) - 2 * k, 3 * k, 0),
    deck: new THREE.Vector3(X(0.5), D(0.5) + 2 * k, 0),
  };
  group.userData.length = length;
  return group;
}
