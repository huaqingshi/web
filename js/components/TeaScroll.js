// TeaScroll — a hanging scroll with one brushed character, mounted on silk, for the display alcove.
//   createTeaScroll({ glyph: '味', width: 3.6, height: 11 })
// Hangs from its top: the origin is the nail, the scroll faces +Z. Units are 10 cm.
import * as THREE from 'three';
import { makeRng } from '../core/rng.js';
import { makeCanvas, canvasTexture } from '../core/textures.js';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';

export const BRUSH_FONT = '"KaiTi","STKaiti","Kaiti SC","DFKai-SB","BiauKai","Yu Mincho","Hiragino Mincho ProN","Songti SC","SimSun",serif';

function scrollTexture({ glyph, width, height, paper, silk, ink, seal, font }) {
  const k = 64, W = Math.round(width * k), H = Math.round(height * k), c = makeCanvas(W, H), g = c.getContext('2d'), rng = makeRng(12);
  g.fillStyle = silk; g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 10) for (let x = (y / 10) % 2 ? 0 : 8; x < W; x += 16) { g.fillStyle = 'rgba(255,240,200,.07)'; g.fillRect(x, y, 6, 4); }   // brocade
  g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, 0, W, H * 0.16); g.fillRect(0, H * 0.88, W, H * 0.12);
  const px = W * 0.13, py = H * 0.2, pw = W - px * 2, ph = H * 0.64;
  g.fillStyle = '#b08a3a'; g.fillRect(px - 5, py - 12, pw + 10, ph + 24);       // gold strips
  g.fillStyle = paper; g.fillRect(px, py, pw, ph);
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(120,90,50,${rng.range(0.02, 0.06)})`; g.fillRect(px + rng() * pw, py + rng() * ph, rng.range(1, 6), 1); }
  g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `${Math.round(pw * 0.82)}px ${font}`;
  g.fillText(glyph, W / 2, py + ph * 0.42);
  g.fillStyle = seal; g.fillRect(px + pw * 0.68, py + ph * 0.8, pw * 0.16, pw * 0.16);  // the artist's seal
  g.fillStyle = paper; g.fillRect(px + pw * 0.71, py + ph * 0.8 + pw * 0.035, pw * 0.1, pw * 0.02); g.fillRect(px + pw * 0.71, py + ph * 0.8 + pw * 0.1, pw * 0.1, pw * 0.02);
  return canvasTexture(c, { wrap: false });
}

export function createTeaScroll({
  glyph = '味', width = 3.6, height = 11, paper = '#e9dfc6', silk = '#5b6a72', ink = '#161210', seal = '#b3261e', font = BRUSH_FONT,
} = {}) {
  const group = new THREE.Group();
  group.name = 'TeaScroll';
  const sheet = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshStandardMaterial({ map: scrollTexture({ glyph, width, height, paper, silk, ink, seal, font }), roughness: 0.9 }),
  );
  sheet.position.set(0, -0.9 - height / 2, 0.06);
  sheet.receiveShadow = true;
  const pb = new PartBuilder();
  pb.cyl(0.07, 0.07, width + 0.1, 8, { pos: [0, -0.9, 0.06], rot: [0, 0, Math.PI / 2], color: 0x2a1c14 });            // top stave
  pb.cyl(0.14, 0.14, width + 0.5, 10, { pos: [0, -0.9 - height, 0.1], rot: [0, 0, Math.PI / 2], color: 0x3a2618 });   // bottom roller
  for (const s of [-1, 1]) {
    pb.cyl(0.17, 0.17, 0.12, 10, { pos: [s * (width / 2 + 0.25), -0.9 - height, 0.1], rot: [0, 0, Math.PI / 2], color: 0xd9cfb4 });
    const len = Math.hypot(width * 0.3, 0.9);
    pb.box(0.03, len, 0.03, { pos: [s * width * 0.15, -0.45, 0.04], rot: [0, 0, s * Math.atan2(width * 0.3, 0.9)], color: 0x2a1c14 });  // cord
  }
  pb.cyl(0.05, 0.05, 0.16, 6, { pos: [0, 0, 0.05], rot: [Math.PI / 2, 0, 0], color: 0x1a1512 });                       // nail
  group.add(sheet, pb.build(paintMaterial({ roughness: 0.7 })));
  group.userData.size = { width, height: height + 0.9 };
  return group;
}
