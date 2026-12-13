// MarketSigns — every hand-painted sign in the night market, drawn onto ONE texture and shown by ONE mesh.
//
//   createMarketSigns({ boards: [{ id, pos: [x, y, z], yaw, width, height, glow }], banners: [{ id, pos, yaw, height, glow }] })
//
// `id` picks the sign: a key of BOARDS (wide shop boards) or BANNERS (tall cloth strips). To change the
// wording, edit the two lists below — the texture is repainted from them. `glow` (default 1) is how brightly
// the sign is lit: > 1 for a light-box, < 1 for cloth in the shade.
// Chinese, Japanese and Korean are mixed on purpose: this market is a composite of the region.
import * as THREE from 'three';
import { cached, makeCanvas, canvasTexture } from '../core/textures.js';
import { makeRng } from '../core/rng.js';

const FONT = '"KaiTi","STKaiti","Kaiti SC","DFKai-SB","BiauKai","Yu Mincho","Hiragino Mincho ProN","Malgun Gothic","Apple SD Gothic Neo","Noto Serif CJK SC","Songti SC",serif';

// text, small second line, background, ink
export const BOARDS = {
  noodles: ['牛肉麵', '拉麵 · ラーメン', '#efe2c4', '#a51d1a'],
  buns: ['小籠包', '饅頭 · 包子', '#e8b93a', '#2a1a12'],
  eggs: ['茶葉蛋', 'おでん · 關東煮', '#7a2a1e', '#f3e6c8'],
  jajang: ['짜장면', '中華料理 · 炸醬麵', '#1f2a3a', '#f0d27a'],
  tofu: ['臭豆腐', '酥炸 · 麻辣', '#2f5a45', '#f3ecd6'],
  omelette: ['蚵仔煎', '古早味', '#f0e7d2', '#1f4f8a'],
  grill: ['やきとり', '串燒 · 炭火', '#b3221c', '#fff3dc'],
  tanghulu: ['糖葫蘆', '冰糖 · 山楂', '#fbe9c9', '#c2201c'],
  tteok: ['떡볶이', '순대 · 어묵', '#d9482a', '#fff6e0'],
  boba: ['珍珠奶茶', '紅茶 · 綠茶', '#f4efe2', '#6a3d1f'],
  takoyaki: ['たこ焼き', '章魚燒', '#f2c230', '#a51d1a'],
  gate: ['夜市', '', '#a81c1a', '#ffd97a'],
};
export const BANNERS = {
  ramen: ['ラーメン', '#b3221c', '#fff3dc'], beef: ['牛肉麵', '#efe2c4', '#a51d1a'], dumpling: ['水餃', '#1f4f8a', '#fff6e0'],
  bao: ['包子', '#e8b93a', '#2a1a12'], rice: ['滷肉飯', '#f3ecd6', '#7a2a1e'], chicken: ['雞排', '#d9482a', '#fff6e0'],
  douhua: ['豆花', '#f4efe2', '#3a5a45'], shaobing: ['燒餅', '#7a2a1e', '#f0d27a'], hotteok: ['호떡', '#f2c230', '#2a1a12'],
  gimbap: ['김밥', '#2f5a45', '#f3ecd6'], sundae: ['순대', '#f0e7d2', '#b3221c'], yakisoba: ['焼きそば', '#1f2a3a', '#f0d27a'],
  oden: ['おでん', '#fbe9c9', '#1f2a3a'], ice: ['冰', '#dbeaf2', '#b3221c'],
  flour: ['麵粉', '#e9e2cf', '#23406e'], aid: ['中美合作', '#e9e2cf', '#8a1c1a'],     // printed on the flour sacks
};

const SIZE = 1024, BW = 512, BH = 128, NW = 64, NH = 256;
const boardKeys = Object.keys(BOARDS), bannerKeys = Object.keys(BANNERS);
// where each sign sits in the texture, in pixels: [x, y, w, h]
const cellOf = (id) => {
  let i = boardKeys.indexOf(id);
  if (i >= 0) return [(i % 2) * BW, Math.floor(i / 2) * BH, BW, BH];
  i = bannerKeys.indexOf(id);
  if (i >= 0) return [i * NW, SIZE - NH, NW, NH];
  return null;
};

function brush(g, text, cx, cy, px, ink, rng, vertical = false, room = Infinity) {
  const chars = [...text];
  g.font = `900 ${px}px ${FONT}`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const widths = chars.map((ch) => (vertical ? px * 1.04 : Math.max(px * 0.36, g.measureText(ch).width * 1.04)));
  let total = widths.reduce((a, b) => a + b, 0);
  const squeeze = Math.min(1, room / total);
  total *= squeeze;
  let at = -total / 2;
  chars.forEach((ch, i) => {
    const w = widths[i] * squeeze, mid = at + w / 2;
    at += w;
    g.save();
    g.translate(vertical ? cx : cx + mid, vertical ? cy + mid : cy);
    g.rotate((rng() - 0.5) * 0.09);                       // a sign-painter's hand, not a printer's
    const k = (0.94 + rng() * 0.1) * squeeze;
    g.scale(k, k);
    g.fillStyle = 'rgba(0,0,0,.22)'; g.fillText(ch, 2, 3);
    g.fillStyle = ink; g.fillText(ch, 0, (rng() - 0.5) * px * 0.06);
    g.restore();
  });
}

function atlas() {
  return cached('market-signs', () => {
    const c = makeCanvas(SIZE), g = c.getContext('2d'), rng = makeRng(77);
    g.fillStyle = '#000'; g.fillRect(0, 0, SIZE, SIZE);
    const panel = (x, y, w, h, bg, ink) => {
      g.fillStyle = bg; g.fillRect(x, y, w, h);
      const shade = g.createLinearGradient(0, y, 0, y + h);        // lit unevenly, grubbier at the bottom
      shade.addColorStop(0, 'rgba(255,255,255,.12)'); shade.addColorStop(0.5, 'rgba(255,255,255,0)'); shade.addColorStop(1, 'rgba(0,0,0,.22)');
      g.fillStyle = shade; g.fillRect(x, y, w, h);
      g.strokeStyle = 'rgba(0,0,0,.07)'; g.lineWidth = 3;          // brush streaks in the ground coat
      for (let i = 0; i < 6; i++) { const yy = y + rng() * h; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy + (rng() - 0.5) * 6); g.stroke(); }
      g.strokeStyle = ink; g.globalAlpha = 0.75; g.lineWidth = Math.max(2, Math.min(w, h) * 0.035);
      const m = Math.min(w, h) * 0.07;
      g.strokeRect(x + m, y + m, w - 2 * m, h - 2 * m);
      g.globalAlpha = 1;
    };
    for (const id of boardKeys) {
      const [x, y, w, h] = cellOf(id), [text, sub, bg, ink] = BOARDS[id];
      panel(x, y, w, h, bg, ink);
      if (sub) { brush(g, text, x + w * 0.5, y + h * 0.42, h * 0.56, ink, rng, false, w * 0.82); brush(g, sub, x + w * 0.5, y + h * 0.8, h * 0.17, ink, rng, false, w * 0.8); }
      else brush(g, text, x + w * 0.5, y + h * 0.52, h * 0.7, ink, rng, false, w * 0.8);
    }
    for (const id of bannerKeys) {
      const [x, y, w, h] = cellOf(id), [text, bg, ink] = BANNERS[id];
      panel(x, y, w, h, bg, ink);
      brush(g, text, x + w / 2, y + h / 2, Math.min(w * 0.68, (h * 0.8) / [...text].length), ink, rng, true, h * 0.82);
    }
    const tex = canvasTexture(c, { wrap: false });
    tex.anisotropy = 4;
    return tex;
  });
}

export function createMarketSigns({ boards = [], banners = [] } = {}) {
  const pos = [], uv = [], col = [], index = [];
  const quad = (id, p, yaw, w, h, glow = 1, tilt = 0) => {
    const cell = cellOf(id);
    if (!cell) return;
    const [cx, cy, cw, ch] = cell, i = pos.length / 3;
    const rx = Math.cos(yaw) * w / 2, rz = -Math.sin(yaw) * w / 2, nx = Math.sin(yaw), nz = Math.cos(yaw);
    const uy = Math.cos(tilt) * h / 2, ut = Math.sin(tilt) * h / 2;                 // tilt leans the top back
    pos.push(p[0] - rx - nx * -ut, p[1] - uy, p[2] - rz - nz * -ut, p[0] + rx + nx * ut, p[1] - uy, p[2] + rz + nz * ut,
      p[0] - rx - nx * ut, p[1] + uy, p[2] - rz - nz * ut, p[0] + rx - nx * ut, p[1] + uy, p[2] + rz - nz * ut);
    const u0 = (cx + 1.5) / SIZE, u1 = (cx + cw - 1.5) / SIZE, v0 = 1 - (cy + ch - 1.5) / SIZE, v1 = 1 - (cy + 1.5) / SIZE;
    uv.push(u0, v0, u1, v0, u0, v1, u1, v1);
    for (let k = 0; k < 4; k++) col.push(glow, glow * 0.97, glow * 0.92);
    index.push(i, i + 1, i + 2, i + 2, i + 1, i + 3);
  };
  for (const b of boards) quad(b.id, b.pos, b.yaw ?? 0, b.width ?? 2.6, b.height ?? (b.width ?? 2.6) / 4, b.glow ?? 1, b.tilt ?? 0);
  for (const b of banners) quad(b.id, b.pos, b.yaw ?? 0, (b.height ?? 1.5) / 4, b.height ?? 1.5, b.glow ?? 0.7, 0);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(index);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: atlas(), vertexColors: true, side: THREE.DoubleSide, fog: true }));
  mesh.name = 'MarketSigns';
  return mesh;
}
