// AltarHall — a late-Shang ancestral hall seen from the inside: a rammed-earth (hangtu 夯土) platform,
// rammed-earth walls on three sides, rows of timber columns on boulder footings, an open timber
// roof frame and a thatched hip roof. The long front is an open colonnade facing the night.
//
// Scale: 1 unit ≈ 0.5 m. The floor is y = 0; the ground outside is y = -platform.
//   const hall = createAltarHall({ width: 50, depth: 26 });
//   hall.userData.columns → [[x, z], …]   (for placing things between the columns)
import * as THREE from 'three';
import { makeCanvas, canvasTexture, cached, mottledTexture } from '../core/textures.js';
import { makeRng, fbm2, noise2 } from '../core/rng.js';
import { PartBuilder, roofGeometry } from '../core/geo.js';
import { woodMaterial } from '../core/materials.js';

// Rammed earth: thin horizontal layers, each pounded hard, darker along every seam.
export function rammedEarthTexture({ color = 0xa58862, layers = 9, seed = 4 } = {}) {
  return cached(`altar:hangtu:${color}:${layers}:${seed}`, () => {
    const s = 256, c = makeCanvas(s), g = c.getContext('2d'), img = g.createImageData(s, s);
    const base = new THREE.Color(color).convertLinearToSRGB(), rng = makeRng(seed);
    const lh = s / layers;
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const wob = (noise2((x / s) * 3, (y / s) * 2, seed, 3) - 0.5) * 16;
      const ly = ((y + wob) % lh + lh) % lh / lh;                       // 0 at the top of a layer
      const row = Math.floor((y + wob) / lh);
      const seam = (Math.exp(-ly * 9) * 0.2 + Math.exp(-(1 - ly) * 14) * 0.08) * (0.35 + noise2((x / s) * 5, row * 1.7, seed + 5, 5));
      const tone = (noise2(row * 3.7, 0.5, seed + 2, 0) - 0.5) * 0.18;
      const n = fbm2((x / s) * 8, (y / s) * 8, { octaves: 4, seed, period: 8 });
      const k = 1 - seam + tone + (n - 0.5) * 0.34 + (rng() - 0.5) * 0.08;
      const i = (y * s + x) * 4;
      img.data[i] = Math.min(255, base.r * 255 * k); img.data[i + 1] = Math.min(255, base.g * 255 * k); img.data[i + 2] = Math.min(255, base.b * 255 * k);
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    for (let i = 0; i < 46; i++) { // pebbles and pock-marks
      g.fillStyle = rng() > 0.5 ? 'rgba(40,28,18,.35)' : 'rgba(230,214,180,.3)';
      g.beginPath(); g.ellipse(rng() * s, rng() * s, 1 + rng() * 2.4, 1 + rng() * 1.4, 0, 0, 7); g.fill();
    }
    return canvasTexture(c);
  });
}

// Thatch: long straw streaks running down the slope, laid in overlapping courses.
export function thatchTexture({ color = 0x7d6a45, seed = 8 } = {}) {
  return cached(`altar:thatch:${color}:${seed}`, () => {
    const s = 256, c = makeCanvas(s), g = c.getContext('2d'), img = g.createImageData(s, s);
    const base = new THREE.Color(color).convertLinearToSRGB();
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const st = noise2((x / s) * 64, (y / s) * 3, seed, 0), fine = noise2((x / s) * 128, (y / s) * 10, seed + 1, 0);
      const course = ((y / s) * 4) % 1;
      const k = 0.62 + st * 0.5 + fine * 0.2 - Math.exp(-course * 7) * 0.35;
      const i = (y * s + x) * 4;
      img.data[i] = Math.min(255, base.r * 255 * k); img.data[i + 1] = Math.min(255, base.g * 255 * k); img.data[i + 2] = Math.min(255, base.b * 255 * k);
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return canvasTexture(c);
  });
}

export function createAltarHall({
  width = 50, depth = 26,          // inside footprint (X, Z)
  columnHeight = 8, bay = 8, nave = 8,   // column spacing along X; Z of the two inner column rows
  roofHeight = 6.6, overhang = 3.5, platform = 1.1,
  dais = [5.2, 0.34, 4.2],         // low earthen block the great vessel stands on (false to omit)
  earth = 0xa58862, timber = 0x6a3f2a, thatch = 0x7d6a45,
  lowPower = false,
} = {}) {
  const group = new THREE.Group();
  group.name = 'AltarHall';
  const H = columnHeight, hw = width / 2, hd = depth / 2;
  const a = hw + overhang, b = hd + overhang;              // eave half-extents
  const eaveY = H + 0.5, wallTop = eaveY + (roofHeight * overhang) / b;

  // --- earth: platform, walls, dais -------------------------------------------------
  const earthMat = new THREE.MeshStandardMaterial({ map: rammedEarthTexture({ color: earth }), vertexColors: true, roughness: 1 });
  earthMat.bumpMap = earthMat.map; earthMat.bumpScale = 1.2;
  const pb = new PartBuilder();
  const T = 3.2, wt = 1.2; // texture tile size; wall thickness
  pb.box(width + wt * 2 + 4, platform, depth + wt + 6, { pos: [0, -platform / 2 - 0.004, 1.9], tile: T, color: 0xd9cdb8 });
  pb.box(width + wt * 2, wallTop, wt, { pos: [0, wallTop / 2, -hd - wt / 2], tile: T });                     // back wall
  for (const s of [-1, 1]) pb.box(wt, wallTop, depth + wt, { pos: [s * (hw + wt / 2), wallTop / 2, -wt / 2], tile: T }); // end walls
  for (let i = 0; i < 2; i++) { // two broad steps down to the courtyard
    const h = platform - ((i + 1) * platform) / 3;
    pb.box(16, h, 1.1, { pos: [0, -platform + h / 2, hd + 6.05 + i * 1.1], tile: T, color: 0xcfc2aa });
  }
  if (dais) pb.box(dais[0], dais[1], dais[2], { pos: [0, dais[1] / 2, 0], tile: T * 0.6, color: 0xe6d8bd });
  const earthMesh = pb.build(earthMat);
  group.add(earthMesh);

  // trodden floor + the ground outside
  const floorTex = mottledTexture({ color: 0x8f7556, contrast: 0.3, scale: 6, seed: 31 });
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, bumpMap: floorTex, bumpScale: 0.8, vertexColors: true, roughness: 0.82 });
  const fl = new PartBuilder();
  const quad = (w, d, x, y, z, color) => {
    const g = new THREE.PlaneGeometry(w, d);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 7, (uv.getY(i) * d) / 7);
    g.rotateX(-Math.PI / 2);
    fl.add(g, { pos: [x, y, z], color });
  };
  quad(width + 4 + wt * 2, depth + 6 + wt, 0, 0, 1.9, 0xffffff);
  if (dais) quad(dais[0], dais[2], 0, dais[1] + 0.003, 0, 0xfff0d8);
  quad(420, 420, 0, -platform, 0, 0x6f665e);
  const floor = fl.build(floorMat);
  floor.castShadow = false;
  group.add(floor);

  // --- timber: columns on boulder footings -------------------------------------------
  const xs = [];
  for (let x = bay / 2; x < hw - 1; x += bay) xs.push(-x, x);
  const columns = [];
  for (const x of xs) for (const z of [-nave, nave, hd]) columns.push([x, z]);
  const colGeo = new THREE.CylinderGeometry(0.3, 0.37, H, lowPower ? 8 : 12);
  colGeo.translate(0, H / 2, 0);
  const wood = woodMaterial(timber, { roughness: 0.72 });
  const cols = new THREE.InstancedMesh(colGeo, wood, columns.length);
  const footGeo = new THREE.SphereGeometry(0.62, 10, 6);
  footGeo.scale(1, 0.3, 1);
  const feet = new THREE.InstancedMesh(footGeo, new THREE.MeshStandardMaterial({ color: 0x6d675f, roughness: 0.9 }), columns.length);
  const m = new THREE.Matrix4(), rng = makeRng(17), tint = new THREE.Color();
  columns.forEach(([x, z], i) => {
    m.makeRotationY(rng() * 6.28).setPosition(x, 0, z);
    cols.setMatrixAt(i, m); feet.setMatrixAt(i, m);
    cols.setColorAt(i, tint.setScalar(0.82 + rng() * 0.3));
  });
  cols.castShadow = cols.receiveShadow = true; feet.receiveShadow = true;
  group.add(cols, feet);

  // --- timber: roof frame (one merged mesh) ----------------------------------------------
  const tb = new PartBuilder();
  const c1 = 0xffffff, c2 = 0xd8c4b0;
  const roofY = (x, z) => eaveY + roofHeight * Math.min(1, Math.min(a - Math.abs(x), b - Math.abs(z)) / b); // underside of the thatch
  for (const z of [-nave, nave, hd]) tb.box(width, 0.46, 0.42, { pos: [0, H + 0.23, z], color: c1, tile: 2 });     // plates along the rows
  tb.box(width, 0.46, 0.42, { pos: [0, H + 0.23, -hd + 0.25], color: c1, tile: 2 });
  for (const x of [...xs, -hw + 0.3, hw - 0.3]) {
    tb.box(0.4, 0.5, depth, { pos: [x, H + 0.7, 0], color: c2, tile: 2 });                                        // tie beams across the hall
    if (Math.abs(x) < hw - 1) {
      for (const z of [-nave, 0, nave]) {                                                                         // posts up to the purlins
        const top = roofY(x, z) - 0.5;
        tb.box(0.3, top - (H + 0.95), 0.3, { pos: [x, (top + H + 0.95) / 2, z], color: c1, tile: 2 });
      }
      tb.box(0.28, 0.28, depth * 0.36, { pos: [x, H + 0.95 + (roofY(x, nave) - H - 1.45) * 0.55, 0], color: c2, tile: 2 }); // collar
    }
  }
  const ridgeHalf = a - b;
  for (const z of [-nave, 0, nave]) {                                                                             // purlins + ridge pole
    const half = Math.min(hw, ridgeHalf + Math.abs(z) + 0.6);
    tb.cyl(0.19, 0.19, half * 2, 8, { pos: [0, roofY(0, z) - 0.36, z], rot: [0, 0, Math.PI / 2], color: c1, tile: 2 });
  }
  // rafters under the thatch, on all four slopes
  const slope = Math.atan2(roofHeight, b), step = lowPower ? 3.2 : 1.6;
  for (let x = -a + step; x < a - step / 2; x += step) {
    const run = Math.min(b, a - Math.abs(x)), len = run / Math.cos(slope);
    for (const s of [-1, 1]) {
      tb.box(0.16, 0.2, len, { pos: [x, eaveY + (roofHeight * run) / b / 2 - 0.14, s * (b - run / 2)], rot: [s * slope, 0, 0], color: c2 });
    }
  }
  for (let z = -b + step; z < b - step / 2; z += step) {
    const run = b - Math.abs(z), len = run / Math.cos(slope);
    for (const s of [-1, 1]) {
      tb.box(len, 0.2, 0.16, { pos: [s * (a - run / 2), eaveY + (roofHeight * run) / b / 2 - 0.14, z], rot: [0, 0, -s * slope], color: c2 });
    }
  }
  const frame = tb.build(wood);
  group.add(frame);

  // --- thatch ---------------------------------------------------------------------------
  const tTex = thatchTexture({ color: thatch });
  const roof = new THREE.Mesh(
    roofGeometry({ width: a * 2, depth: b * 2, height: roofHeight, lift: 0, sag: 1, segU: 2, segV: 1, tile: 3.4 }),
    new THREE.MeshStandardMaterial({ map: tTex, bumpMap: tTex, bumpScale: 1.5, roughness: 1, side: THREE.DoubleSide }),
  );
  roof.position.y = eaveY;
  roof.castShadow = true; roof.receiveShadow = false;
  group.add(roof);

  group.userData.columns = columns;
  group.userData.size = { width, depth, columnHeight: H, eaveY, wallTop };
  return group;
}
