// WarTableMap — the glowing relief map of East Asia that lies on the war table.
//
// Everything is drawn from the data in this file:
//   LAND      coast outlines as [longitude, latitude] points (simplified by hand — edit to reshape a coast)
//   PEAKS     mountain ranges as soft bumps [lon, lat, radius in degrees, height 0–1]
//   REALMS    the invented "factions" that tint the board; each has seed points it grows from
//   CITIES    the miniature cities (the pieces themselves are built in WarTablePieces.js)
//
// The realms are deliberately NOT a historical map: they are game-board colours, and the cities mix
// capitals from different centuries. The scene's text makes a teaching point of exactly that.
//
// createWarTableMap(options) returns a mesh whose userData has:
//   project(lon, lat, lift)  → THREE.Vector3 on the map surface (use it to place pieces and routes)
//   heightAt(x, z)           → surface height at a local position
import * as THREE from 'three';
import { makeCanvas, canvasTexture } from '../core/textures.js';
import { fbm2, smoothstep, clamp } from '../core/rng.js';

export const WAR_MAP_BOUNDS = { lon0: 95, lon1: 148, lat0: 16, lat1: 52 };

// --- coastlines -------------------------------------------------------------------------------------
const LAND = {
  mainland: [
    [95, 52], [141.2, 52], [140.6, 50], [140.1, 48.5], [138.6, 47], [137.1, 45.5], [135.6, 44], [133.6, 43], [132, 43.1],
    [130.7, 42.3], [129.8, 41.5], [129.7, 40.8], [128.3, 40], [127.5, 39.3], [128.4, 38.5], [129.1, 37.5], [129.5, 36.5],
    [129.4, 35.5], [129, 35.1], [128, 34.8], [126.5, 34.4], [126.4, 35.1], [126.6, 35.9], [126.4, 36.8], [126.7, 37.3],
    [126, 37.8], [125, 38], [125.3, 38.8], [125.1, 39.5], [124.4, 40], [123, 39.6], [121.6, 38.9], [121.7, 39.6],
    [122.2, 40.5], [121, 40.9], [119.8, 40], [118, 39.2], [117.7, 38.9], [118, 38.1], [119, 37.3], [120, 37.6],
    [120.8, 37.8], [121.5, 37.5], [122.6, 37.4], [122.4, 36.9], [121, 36.5], [120.3, 36], [119.5, 35.4], [119.2, 34.8],
    [120.3, 33.8], [120.9, 32.7], [121.8, 31.9], [121.9, 31], [121, 30.6], [120.3, 30.3], [121.5, 30], [121.9, 29.6],
    [121.6, 28.5], [120.8, 27.9], [120, 26.7], [119.6, 26], [119, 25.2], [118.2, 24.5], [117, 23.5], [116.6, 23.3],
    [115, 22.7], [114.2, 22.3], [113.5, 22.2], [112.5, 21.8], [111, 21.5], [110.4, 21.2], [110.3, 20.3], [109.8, 21],
    [109.5, 21.6], [108.3, 21.6], [107.4, 21.3], [106.8, 20.7], [105.9, 19.3], [106.5, 17.8], [107.3, 16.8], [108.2, 16], [95, 16],
  ],
  hainan: [[108.7, 19.3], [109.5, 20], [110.7, 20.1], [111, 19.6], [110.5, 18.8], [109.6, 18.2], [108.7, 18.5]],
  taiwan: [[121, 25], [121.9, 25.1], [121.8, 24.5], [121.5, 23.5], [120.9, 22], [120.3, 22.6], [120.1, 23.5], [120.6, 24.4]],
  jeju: [[126.2, 33.3], [126.9, 33.55], [126.95, 33.3], [126.3, 33.2]],
  kyushu: [[130, 33.5], [130.9, 33.9], [131.7, 33.6], [131.9, 32.8], [131.4, 31.4], [130.7, 31], [130.2, 31.3], [130.3, 32.1], [129.7, 32.7], [129.7, 33.3]],
  shikoku: [[132.4, 33.9], [133.5, 34.2], [134.6, 34.2], [134.7, 33.8], [134.2, 33.3], [133, 32.8], [132.5, 33]],
  honshu: [
    [130.9, 34], [131.4, 34.5], [132.6, 35.4], [133.9, 35.5], [135.2, 35.7], [136, 35.7], [136.7, 36.7], [136.7, 37.3],
    [137.3, 37.5], [137, 36.8], [138.2, 37.2], [139, 38], [139.8, 38.9], [140, 39.9], [139.9, 40.6], [140.3, 41.2],
    [141, 41.5], [141.5, 40.6], [141.9, 39.6], [141.6, 38.3], [141, 38.2], [140.9, 37], [140.6, 36.2], [140.8, 35.7],
    [140.3, 35.1], [139.8, 34.9], [139.8, 35.6], [139.6, 35.2], [139.1, 35.1], [138.8, 34.6], [138.5, 35], [138.2, 34.6],
    [137, 34.6], [136.9, 35], [136.9, 34.3], [136.3, 33.4], [135.8, 33.5], [135.1, 33.9], [135.1, 34.3], [135.4, 34.7],
    [134.2, 34.7], [133.2, 34.3], [132.3, 34.3], [131.8, 33.95], [131, 33.95],
  ],
  hokkaido: [[140.1, 41.4], [141.1, 41.8], [141, 42.5], [143.3, 42], [144.3, 43], [145.5, 43.3], [145.3, 44.3], [144.3, 44], [143, 44.5], [141.9, 45.5], [141.7, 44.5], [141.4, 43.3], [140.3, 43.2], [139.8, 42.5], [140.2, 42]],
  sakhalin: [[142, 46], [143.4, 46.5], [143, 47.5], [142.6, 48.5], [143.2, 49.3], [143.3, 51], [143.5, 52], [141.9, 52], [142.2, 50.5], [142.1, 48.8], [141.9, 47.5]],
  okinawa: [[127.65, 26.1], [128.3, 26.85], [128.05, 26.3]],
  luzon: [[120.6, 18.5], [121.9, 18.3], [122.2, 17.3], [122.2, 16], [120.4, 16], [120.4, 17.5]],
};

// --- mountains ----------------------------------------------------------------------------------------
const PEAKS = [
  [97, 32, 7, 1], [100.5, 35.5, 5, 0.8], [101.5, 28.5, 4, 0.9], [104, 26, 4, 0.5], [108, 33.8, 2.4, 0.5],
  [113.4, 37.6, 2.2, 0.4], [98, 47.5, 5, 0.55], [108, 49, 4, 0.3], [121, 48.5, 4, 0.4], [128, 42, 2.3, 0.55],
  [128.6, 37.6, 1.4, 0.42], [137.7, 36.2, 1.5, 0.75], [140.6, 38.8, 1.1, 0.35], [142.8, 43.5, 1.3, 0.4], [131, 32.5, 1, 0.32],
  [133.6, 33.7, 0.8, 0.3], [121, 23.7, 0.9, 0.6], [116.5, 26.5, 3, 0.33], [136, 46, 2.5, 0.4], [118, 36.2, 1, 0.2],
  [106.3, 18.3, 2, 0.35], [111, 26, 2.2, 0.25], [142.6, 49, 1.2, 0.25], [109.7, 19, 0.7, 0.25], [121.2, 17, 0.9, 0.35],
];

// --- invented realms ------------------------------------------------------------------------------------
// tint: colour washed over the land; null = unclaimed parchment
export const WAR_REALMS = [
  { id: 'crimson', tint: '#c0483a', seeds: [[112, 35.5], [116.5, 39], [108.5, 34.5], [117, 36]] },
  { id: 'jade', tint: '#3f9a6c', seeds: [[118.5, 31], [115, 27.5], [120, 28.5], [113.5, 23.5], [110.5, 24.5]] },
  { id: 'gold', tint: '#d0a23c', seeds: [[104, 30.5], [102.5, 25.5], [106.5, 27.5], [100, 31]] },
  { id: 'azure', tint: '#3d78c8', seeds: [[123.5, 42], [126.3, 39.5], [127.3, 36.6], [128.5, 44.5]] },
  { id: 'violet', tint: '#8a5cc4', seeds: [[135.5, 35], [139.5, 36.3], [131, 33], [140.5, 39.5], [133.5, 33.7]] },
  { id: 'steppe', tint: '#b9793a', seeds: [[103, 46], [112, 45], [98, 41], [118, 47.5], [107, 41]] },
  { id: 'none', tint: null, seeds: [[97, 33], [96, 26], [121, 23.7], [109.7, 19.2], [142.7, 43.6], [142.6, 49], [136, 47], [105.5, 20], [121.3, 17], [128, 26.4], [97, 49], [126.6, 33.4], [130, 50]] },
];

// --- cities ---------------------------------------------------------------------------------------------
// kind: walled (courtyard city), castle (tower keep), fortress (hill fort), camp (tents), port (harbour town)
export const WAR_CITIES = [
  { name: '長安', lon: 108.9, lat: 34.3, kind: 'walled', size: 1.25, realm: 'crimson' },
  { name: '洛陽', lon: 112.4, lat: 34.7, kind: 'walled', size: 1, realm: 'crimson' },
  { name: '北京', lon: 116.4, lat: 39.9, kind: 'walled', size: 1.25, realm: 'crimson' },
  { name: '蘭州', lon: 103.8, lat: 36.1, kind: 'fortress', size: 0.85, realm: 'steppe' },
  { name: '南京', lon: 118.8, lat: 32.05, kind: 'walled', size: 1.1, realm: 'jade' },
  { name: '杭州', lon: 120.2, lat: 30.25, kind: 'port', size: 0.95, realm: 'jade' },
  { name: '泉州', lon: 118.6, lat: 24.9, kind: 'port', size: 0.9, realm: 'jade' },
  { name: '廣州', lon: 113.3, lat: 23.1, kind: 'port', size: 1, realm: 'jade' },
  { name: '成都', lon: 104.07, lat: 30.67, kind: 'walled', size: 1.05, realm: 'gold' },
  { name: '升龍', lon: 105.85, lat: 21.03, kind: 'walled', size: 0.9, realm: 'none' },
  { name: '瀋陽', lon: 123.4, lat: 41.8, kind: 'walled', size: 0.95, realm: 'azure' },
  { name: '平壤', lon: 125.75, lat: 39, kind: 'fortress', size: 0.95, realm: 'azure' },
  { name: '漢城', lon: 127, lat: 37.55, kind: 'fortress', size: 1.05, realm: 'azure' },
  { name: '慶州', lon: 129.2, lat: 35.85, kind: 'fortress', size: 0.85, realm: 'azure' },
  { name: '博多', lon: 130.4, lat: 33.6, kind: 'port', size: 0.85, realm: 'violet' },
  { name: '京都', lon: 135.77, lat: 35, kind: 'castle', size: 1.05, realm: 'violet' },
  { name: '江戸', lon: 139.75, lat: 35.68, kind: 'castle', size: 1.15, realm: 'violet' },
  { name: '和林', lon: 102.8, lat: 47.2, kind: 'camp', size: 1.1, realm: 'steppe' },
  { name: '首里', lon: 127.9, lat: 26.4, kind: 'castle', size: 0.7, realm: 'none' },
];

const LABEL_FONT = '"Yu Mincho","Songti SC","SimSun","PMingLiU","Noto Serif CJK TC","MS Mincho",serif';

/**
 * @param {object} o
 * @param {number} o.width     east–west size of the map on the table
 * @param {number} o.depth     north–south size
 * @param {number[]} o.segments grid resolution of the relief [across, down]
 * @param {number} o.relief    height of the tallest mountains
 * @param {boolean} o.labels   paint the city names onto the map
 * @param {number} o.glow      how strongly coasts, grid lines and cities shine by themselves
 */
export function createWarTableMap({ width = 24, depth = 18, segments = [150, 112], relief = 1.5, labels = true, glow = 1, cities = WAR_CITIES, realms = WAR_REALMS } = {}) {
  const B = WAR_MAP_BOUNDS;
  const u = (lon) => (lon - B.lon0) / (B.lon1 - B.lon0);
  const v = (lat) => (B.lat1 - lat) / (B.lat1 - B.lat0);           // 0 at the north edge

  // 1. land mask → height field -----------------------------------------------------------------------
  const GW = 320, GH = 240;
  const maskCanvas = makeCanvas(GW, GH), mg = maskCanvas.getContext('2d', { willReadFrequently: true });
  const trace = (g, pts, W, H) => { g.beginPath(); pts.forEach(([lo, la], i) => (i ? g.lineTo(u(lo) * W, v(la) * H) : g.moveTo(u(lo) * W, v(la) * H))); g.closePath(); };
  mg.fillStyle = '#000'; mg.fillRect(0, 0, GW, GH);
  mg.fillStyle = '#fff';
  for (const pts of Object.values(LAND)) { trace(mg, pts, GW, GH); mg.fill(); }
  const md = mg.getImageData(0, 0, GW, GH).data;
  let mask = new Float32Array(GW * GH);
  for (let i = 0; i < mask.length; i++) mask[i] = md[i * 4] / 255;
  const hard = mask.slice();
  for (let pass = 0; pass < 2; pass++) { // soften the coast so the land rises gently out of the sea
    const out = new Float32Array(mask.length);
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      let s = 0, n = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const xx = clamp(x + dx, 0, GW - 1), yy = clamp(y + dy, 0, GH - 1);
        s += mask[yy * GW + xx]; n++;
      }
      out[y * GW + x] = s / n;
    }
    mask = out;
  }
  const lonSpan = B.lon1 - B.lon0, latSpan = B.lat1 - B.lat0;
  const height = new Float32Array(GW * GH), mountain = new Float32Array(GW * GH);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const lon = B.lon0 + (x / (GW - 1)) * lonSpan, lat = B.lat1 - (y / (GH - 1)) * latSpan;
    let m = 0;
    for (const [plo, pla, r, h] of PEAKS) {
      const d2 = ((lon - plo) ** 2 * 0.7 + (lat - pla) ** 2) / (r * r);
      if (d2 < 4) m += h * Math.exp(-d2 * 1.6);
    }
    const rough = fbm2(x / 14, y / 14, { octaves: 4, seed: 21 });
    const ridges = 1 - Math.abs(fbm2(x / 9, y / 9, { octaves: 3, seed: 5 }) * 2 - 1);
    m = Math.min(1.15, m) * (0.55 + 0.75 * ridges * rough * 1.6);
    const i = y * GW + x;
    const land = smoothstep(0.42, 0.7, mask[i]);
    mountain[i] = m * land;
    height[i] = land * (0.085 + rough * 0.05 + m * relief * 0.72);
  }
  const sample = (arr, fx, fy) => { // bilinear, fx/fy in 0..1
    const x = clamp(fx, 0, 1) * (GW - 1), y = clamp(fy, 0, 1) * (GH - 1);
    const x0 = Math.floor(x), y0 = Math.floor(y), x1 = Math.min(GW - 1, x0 + 1), y1 = Math.min(GH - 1, y0 + 1);
    const tx = x - x0, ty = y - y0;
    return (arr[y0 * GW + x0] * (1 - tx) + arr[y0 * GW + x1] * tx) * (1 - ty) + (arr[y1 * GW + x0] * (1 - tx) + arr[y1 * GW + x1] * tx) * ty;
  };

  // 2. the painted surface -------------------------------------------------------------------------------
  const TW = 1024, TH = 768, HW = TW / 2, HH = TH / 2;
  const paint = makeCanvas(TW, TH), pg = paint.getContext('2d');
  // (a) base colours at half size: sea, parchment land, realm wash, relief shading, realm borders
  const base = makeCanvas(HW, HH), bg = base.getContext('2d');
  const img = bg.createImageData(HW, HH), d = img.data;
  const tints = realms.map((r) => (r.tint ? new THREE.Color(r.tint) : null));
  const seeds = [];
  realms.forEach((r, ri) => r.seeds.forEach(([lo, la]) => seeds.push([u(lo), v(la), ri])));
  const aspect = width / depth;
  const owner = new Int8Array(HW * HH);
  for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) {
    const fx = x / (HW - 1), fy = y / (HH - 1);
    const wob = (fbm2(x / 26, y / 26, { octaves: 3, seed: 9 }) - 0.5) * 0.05, wob2 = (fbm2(x / 26, y / 26, { octaves: 3, seed: 14 }) - 0.5) * 0.05;
    let best = 1e9, bi = 0;
    for (const [sx, sy, ri] of seeds) {
      const dd = ((fx + wob - sx) * aspect) ** 2 + (fy + wob2 - sy) ** 2;
      if (dd < best) { best = dd; bi = ri; }
    }
    owner[y * HW + x] = bi;
  }
  const hAt = (x, y) => sample(height, x / (HW - 1), y / (HH - 1));
  for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) {
    const fx = x / (HW - 1), fy = y / (HH - 1), i = (y * HW + x) * 4;
    const land = sample(hard, fx, fy), m = sample(mountain, fx, fy);
    const n = fbm2(x / 40, y / 40, { octaves: 4, seed: 3 });
    let r, g, b;
    if (land > 0.5) {
      const shade = clamp(1 + (hAt(x - 1, y - 1) - hAt(x + 1, y + 1)) * 2.6, 0.55, 1.35) * (0.9 + n * 0.2);
      r = 205; g = 182; b = 136;                                   // parchment
      const t = tints[owner[y * HW + x]];
      if (t) { const k = 0.42 * (1 - Math.min(1, m * 1.2)); r += (t.r * 255 - r) * k; g += (t.g * 255 - g) * k; b += (t.b * 255 - b) * k; }
      const hi = smoothstep(0.3, 0.9, m);                          // bare rock, then snow
      r += (150 - r) * hi * 0.6; g += (132 - g) * hi * 0.6; b += (112 - b) * hi * 0.6;
      const snow = smoothstep(0.85, 1.25, m) * 0.85;
      r += (238 - r) * snow; g += (236 - g) * snow; b += (228 - b) * snow;
      r *= shade; g *= shade; b *= shade;
      const o = owner[y * HW + x];                                 // realm borders: dark dotted line
      if ((x + 1 < HW && owner[y * HW + x + 1] !== o) || (y + 1 < HH && owner[(y + 1) * HW + x] !== o)) {
        const dash = ((x + y) >> 2) % 2 === 0 ? 0.3 : 0.62;
        r *= dash; g *= dash * 0.85; b *= dash * 0.8;
      }
    } else {
      const deep = 0.75 + n * 0.5;
      r = 14 * deep; g = 38 * deep; b = 62 * deep;                  // night-blue sea
    }
    d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
  }
  bg.putImageData(img, 0, 0);
  pg.imageSmoothingQuality = 'high';
  pg.drawImage(base, 0, 0, TW, TH);

  // (b) crisp ink on top: hex grid on land, graticule at sea, coasts, cities, names
  const landPath = () => { pg.beginPath(); for (const pts of Object.values(LAND)) { pts.forEach(([lo, la], i) => (i ? pg.lineTo(u(lo) * TW, v(la) * TH) : pg.moveTo(u(lo) * TW, v(la) * TH))); pg.closePath(); } };
  const hexR = 21, hexW = Math.sqrt(3) * hexR;
  const hexes = () => {
    pg.beginPath();
    for (let row = -1; row * hexR * 1.5 < TH + hexR; row++) for (let col = -1; col * hexW < TW + hexW; col++) {
      const cx = col * hexW + (row % 2 ? hexW / 2 : 0), cy = row * hexR * 1.5;
      for (let k = 0; k < 3; k++) { // three edges per cell are enough to draw the whole honeycomb once
        const a0 = Math.PI / 6 + (k * Math.PI) / 3, a1 = a0 + Math.PI / 3;
        pg.moveTo(cx + Math.cos(a0) * hexR, cy + Math.sin(a0) * hexR);
        pg.lineTo(cx + Math.cos(a1) * hexR, cy + Math.sin(a1) * hexR);
      }
    }
  };
  pg.save(); landPath(); pg.clip();
  hexes(); pg.strokeStyle = 'rgba(52, 34, 18, 0.34)'; pg.lineWidth = 1.2; pg.stroke();
  pg.restore();
  pg.save(); pg.beginPath(); pg.rect(0, 0, TW, TH); landPath(); pg.clip('evenodd');   // sea only
  pg.strokeStyle = 'rgba(120, 200, 230, 0.2)'; pg.lineWidth = 1;
  for (let lon = 100; lon < B.lon1; lon += 5) { pg.beginPath(); pg.moveTo(u(lon) * TW, 0); pg.lineTo(u(lon) * TW, TH); pg.stroke(); }
  for (let lat = 20; lat < B.lat1; lat += 5) { pg.beginPath(); pg.moveTo(0, v(lat) * TH); pg.lineTo(TW, v(lat) * TH); pg.stroke(); }
  for (let i = 0; i < 3; i++) { landPath(); pg.strokeStyle = `rgba(130, 215, 240, ${0.1 - i * 0.025})`; pg.lineWidth = 16 + i * 14; pg.stroke(); }   // shallows
  pg.restore();
  landPath(); pg.strokeStyle = 'rgba(30, 20, 12, 0.85)'; pg.lineWidth = 2.2; pg.lineJoin = 'round'; pg.stroke();
  for (const c of cities) {
    const x = u(c.lon) * TW, y = v(c.lat) * TH;
    pg.fillStyle = 'rgba(40, 20, 10, 0.5)'; pg.beginPath(); pg.arc(x, y, 9 * c.size, 0, Math.PI * 2); pg.fill();
    if (labels) {
      pg.font = `700 ${Math.round(17 + c.size * 5)}px ${LABEL_FONT}`; pg.textAlign = 'center'; pg.textBaseline = 'top';
      pg.lineWidth = 4; pg.strokeStyle = 'rgba(236, 222, 190, 0.9)'; pg.strokeText(c.name, x, y + 12 * c.size);
      pg.fillStyle = '#2a1408'; pg.fillText(c.name, x, y + 12 * c.size);
    }
  }
  // compass rose in the open sea, bottom right
  pg.save(); pg.translate(TW * 0.86, TH * 0.8); pg.strokeStyle = 'rgba(150, 220, 240, 0.55)'; pg.fillStyle = 'rgba(150, 220, 240, 0.55)'; pg.lineWidth = 1.5;
  pg.beginPath(); pg.arc(0, 0, 44, 0, Math.PI * 2); pg.stroke(); pg.beginPath(); pg.arc(0, 0, 36, 0, Math.PI * 2); pg.stroke();
  for (let k = 0; k < 8; k++) { pg.rotate(Math.PI / 4); pg.beginPath(); pg.moveTo(0, -(k % 2 ? 58 : 30)); pg.lineTo(5, 0); pg.lineTo(-5, 0); pg.closePath(); pg.fill(); }
  pg.font = `700 22px ${LABEL_FONT}`; pg.textAlign = 'center'; pg.textBaseline = 'bottom'; pg.fillText('北', 0, -62);
  pg.restore();
  const map = canvasTexture(paint, { wrap: false });
  map.anisotropy = 8;

  // (c) what shines in the dark: coasts, sea grid, city seals
  const EW = 512, EH = 384, emi = makeCanvas(EW, EH), eg = emi.getContext('2d');
  eg.fillStyle = '#000'; eg.fillRect(0, 0, EW, EH);
  eg.globalAlpha = 0.2; eg.drawImage(paint, 0, 0, EW, EH); eg.globalAlpha = 1;          // the whole board, faintly
  const eLand = () => { eg.beginPath(); for (const pts of Object.values(LAND)) { pts.forEach(([lo, la], i) => (i ? eg.lineTo(u(lo) * EW, v(la) * EH) : eg.moveTo(u(lo) * EW, v(la) * EH))); eg.closePath(); } };
  eg.save(); eg.beginPath(); eg.rect(0, 0, EW, EH); eLand(); eg.clip('evenodd');
  eg.shadowColor = '#58d6ff'; eg.shadowBlur = 9; eLand(); eg.strokeStyle = 'rgba(110, 215, 255, 0.95)'; eg.lineWidth = 2.4; eg.stroke();
  eg.restore();
  for (const c of cities) {
    const x = u(c.lon) * EW, y = v(c.lat) * EH, g = eg.createRadialGradient(x, y, 0, x, y, 13 * c.size);
    g.addColorStop(0, 'rgba(255, 214, 140, 0.95)'); g.addColorStop(0.4, 'rgba(255, 170, 80, 0.4)'); g.addColorStop(1, 'rgba(255, 150, 60, 0)');
    eg.fillStyle = g; eg.fillRect(x - 16, y - 16, 32, 32);
  }
  const emissiveMap = canvasTexture(emi, { wrap: false });

  // 3. the relief mesh ----------------------------------------------------------------------------------------
  const geo = new THREE.PlaneGeometry(width, depth, segments[0], segments[1]);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, sample(height, pos.getX(i) / width + 0.5, pos.getZ(i) / depth + 0.5));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, emissiveMap, emissive: 0xffffff, emissiveIntensity: glow, roughness: 0.78, metalness: 0 }));
  mesh.name = 'WarTableMap';
  mesh.castShadow = false; mesh.receiveShadow = true;

  const heightAt = (x, z) => sample(height, x / width + 0.5, z / depth + 0.5);
  mesh.userData.heightAt = heightAt;
  mesh.userData.project = (lon, lat, lift = 0) => {
    const x = (u(lon) - 0.5) * width, z = (v(lat) - 0.5) * depth;
    return new THREE.Vector3(x, heightAt(x, z) + lift, z);
  };
  mesh.userData.size = { width, depth, relief };
  return mesh;
}
