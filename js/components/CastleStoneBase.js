// CastleStoneBase — a dry-stone castle base (ishigaki): a block whose sides lean outward at the
// foot and curve up to vertical at the top, the "fan slope" of Japanese castles.
// The same shape serves for the keep's base, the walled terraces and the moat revetment.
//
//   width, depth : size of the flat top (X and Z)
//   height       : from foot to top; the object's origin is at the foot, centre of the base
//   batter       : how far the foot spreads beyond the top on every side
//   power        : curve of the slope (1 = straight, larger = more concave)
//   cap          : false to leave the top open (when a building covers it); otherwise the top is
//                  packed earth/grass, coloured by capColor
import * as THREE from 'three';
import { cached, makeCanvas, canvasTexture } from '../core/textures.js';
import { earthMaterial } from '../core/materials.js';
import { makeRng } from '../core/rng.js';

// Irregular courses of fitted stones, tileable.
export function stoneWallTexture({ color = 0xa39e92, gap = 0x3b3a38, rows = 7, seed = 7 } = {}) {
  return cached(`castle-stone:${color}:${gap}:${rows}:${seed}`, () => {
    const S = 256, c = makeCanvas(S), g = c.getContext('2d'), rng = makeRng(seed);
    const base = new THREE.Color(color);
    g.fillStyle = '#' + new THREE.Color(gap).getHexString();
    g.fillRect(0, 0, S, S);
    const rh = S / rows;
    const stone = (x, y, w, h, k) => {
      const col = base.clone().multiplyScalar(k);
      col.r *= 1 + (rng() - 0.5) * 0.06; col.b *= 1 + (rng() - 0.5) * 0.08;
      g.fillStyle = '#' + col.getHexString();
      const r = Math.min(5, w / 3, h / 3);
      g.beginPath();
      g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
      g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(x + 2, y + 1.5, w - 4, 2);      // lit upper edge
      g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x + 2, y + h - 3.5, w - 4, 2);        // shaded lower edge
    };
    for (let r = 0; r < rows; r++) {
      const widths = [];
      let sum = 0;
      while (sum < S) { const w = rng.range(24, 60); widths.push(w); sum += w; }
      const k = S / sum, shift = rng() * 40;
      let x = 0;
      for (const w0 of widths) {
        const w = w0 * k, tone = rng.range(0.76, 1.12), px = (x + shift) % S;
        stone(px + 1.5, r * rh + 1.5, w - 3, rh - 3, tone);
        if (px + w > S) stone(px - S + 1.5, r * rh + 1.5, w - 3, rh - 3, tone); // wrap round the seam
        x += w;
      }
    }
    return canvasTexture(c);
  });
}

export function stoneBaseGeometry({ width = 20, depth = 16, height = 8, batter = null, power = 2.2, rows = 8, tile = 5, cap = true } = {}) {
  const spread = batter ?? height * 0.42;
  const hw = width / 2, hd = depth / 2;
  const pos = [], uv = [], col = [], idx = [];
  const corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
  let uOff = 0;
  for (let k = 0; k < 4; k++) {
    const a = corners[k], b = corners[(k + 1) % 4];
    const edge = k % 2 === 0 ? width : depth;
    const first = pos.length / 3;
    for (let j = 0; j <= rows; j++) {
      const t = j / rows, off = spread * Math.pow(1 - t, power), y = height * t;
      const shade = 0.74 + 0.26 * Math.pow(t, 0.7); // damp and darker at the foot
      pos.push(a[0] * (hw + off), y, a[1] * (hd + off), b[0] * (hw + off), y, b[1] * (hd + off));
      const len = edge + off * 2;
      uv.push((uOff + edge / 2 - len / 2) / tile, y / tile, (uOff + edge / 2 + len / 2) / tile, y / tile);
      col.push(shade, shade, shade, shade, shade, shade);
      if (j < rows) { const p = first + j * 2; idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); }
    }
    uOff += edge;
  }
  const sideCount = idx.length;
  if (cap) {
    const p = pos.length / 3;
    pos.push(-hw, height, hd, hw, height, hd, hw, height, -hd, -hw, height, -hd);
    uv.push(0, 0, width / 6, 0, width / 6, depth / 6, 0, depth / 6);
    col.push(1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1);
    idx.push(p, p + 1, p + 2, p, p + 2, p + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.addGroup(0, sideCount, 0);
  if (cap) g.addGroup(sideCount, 6, 1);
  g.computeVertexNormals();
  return g;
}

export function stoneMaterial(opts = {}) {
  const map = stoneWallTexture(opts);
  return new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.9, vertexColors: true, roughness: 1, metalness: 0 });
}

export function createStoneBase({ capColor = 0x8f9463, stone = 0xa39e92, ...shape } = {}) {
  const geo = stoneBaseGeometry(shape);
  const mats = [stoneMaterial({ color: stone })];
  if (shape.cap !== false) mats.push(earthMaterial(capColor));
  const mesh = new THREE.Mesh(geo, mats);
  mesh.name = 'CastleStoneBase';
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.userData.top = shape.height ?? 8;
  return mesh;
}

// A straight flight of stone steps climbing toward -Z: the foot is at the origin (z = 0, y = 0),
// the top at z = -run, y = rise.
export function createStoneStairs({ width = 8, rise = 6, run = 9, steps = 14, stone = 0xa39e92 } = {}) {
  const geos = [];
  const c = new THREE.Color();
  for (let i = 0; i < steps; i++) {
    const h = (rise * (i + 1)) / steps, d = run / steps;
    const g = new THREE.BoxGeometry(width, h, d + 0.02).toNonIndexed();
    g.translate(0, h / 2, -(i + 0.5) * d);
    const n = g.attributes.position.count, col = new Float32Array(n * 3);
    c.set(stone).multiplyScalar(0.82 + ((i * 5) % 4) * 0.05);
    for (let k = 0; k < n; k++) { col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geos.push(g);
  }
  // low side walls
  for (const s of [-1, 1]) {
    const g = new THREE.BoxGeometry(0.9, rise + 0.8, run).toNonIndexed();
    g.translate(s * (width / 2 + 0.45), (rise + 0.8) / 2 - 0.4, -run / 2);
    const n = g.attributes.position.count, col = new Float32Array(n * 3);
    c.set(stone).multiplyScalar(0.8);
    for (let k = 0; k < n; k++) { col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geos.push(g);
  }
  const pos = [], colr = [], nor = [];
  for (const g of geos) { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); colr.push(...g.attributes.color.array); g.dispose(); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
  mesh.name = 'CastleStoneStairs';
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
