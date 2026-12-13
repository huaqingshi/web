// NeonSign — a glowing sign board with CJK (or any) text, vertical or horizontal.
// The lettering is painted to a canvas at load time: a coloured halo with a hot, pale core.
//   createNeonSign({ text: '遊戯', color: '#ff3d81', vertical: true, charSize: 0.55, mount: 'left' })
// The sign reads from both sides (+Z and -Z). `mount` adds bracket arms reaching toward that wall.
// `lightbox: true` paints a lit panel with dark lettering instead of neon tubes on a dark board.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeCanvas, canvasTexture } from '../core/textures.js';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { createGlow } from '../core/atmosphere.js';

export const NEON_FONT = '"Yu Gothic","Meiryo","Microsoft JhengHei","Microsoft YaHei","Malgun Gothic","Apple SD Gothic Neo","Hiragino Sans","PingFang SC","Noto Sans CJK JP",sans-serif';

function paintSign({ text, color, vertical, frame, font, lightbox, ink }) {
  const chars = [...text];
  const cell = 128, pad = 26;
  const w = vertical ? cell + pad * 2 : Math.round(cell * chars.length * 0.98) + pad * 2;
  const h = vertical ? cell * chars.length + pad * 2 : cell + pad * 2;
  const c = makeCanvas(w, h), g = c.getContext('2d');
  const pale = '#' + new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.72).getHexString();
  g.font = `700 ${Math.round(cell * 0.8)}px ${font}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const draw = () => {
    if (vertical) chars.forEach((ch, i) => g.fillText(ch, w / 2, pad + cell * (i + 0.52)));
    else g.fillText(text, w / 2, h / 2 + 4, w - pad * 2);
  };
  if (lightbox) {
    const bg = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, Math.max(w, h) * 0.7);
    bg.addColorStop(0, pale); bg.addColorStop(1, color);
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = ink; draw();
    g.strokeStyle = ink; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
    return { canvas: c, w, h, cell };
  }
  g.shadowColor = color; g.shadowBlur = 26; g.fillStyle = color;
  draw(); draw();
  g.shadowBlur = 8; g.fillStyle = pale;
  draw();
  if (frame) {
    g.shadowBlur = 18; g.strokeStyle = color; g.lineWidth = 7;
    const r = 20, x0 = 10, y0 = 10, x1 = w - 10, y1 = h - 10;
    g.beginPath();
    g.moveTo(x0 + r, y0); g.arcTo(x1, y0, x1, y1, r); g.arcTo(x1, y1, x0, y1, r); g.arcTo(x0, y1, x0, y0, r); g.arcTo(x0, y0, x1, y0, r);
    g.closePath(); g.stroke();
    g.shadowBlur = 0; g.strokeStyle = pale; g.lineWidth = 2; g.stroke();
  }
  return { canvas: c, w, h, cell };
}

export function createNeonSign({
  text = '遊戯', color = '#ff3d81', vertical = true, charSize = 0.55, backing = 0x0c0c16, frame = true,
  lightbox = false, ink = '#3a0d0d',
  flicker = 0,        // 0 = steady; 0..1 = how often the tube stutters
  glow = 0.4,         // halo sprite opacity (0 to disable)
  mount = null,       // 'left' | 'right' : add wall brackets reaching toward -X / +X
  font = NEON_FONT, brightness = lightbox ? 1.25 : 1.7, seed = 1,
} = {}) {
  const group = new THREE.Group();
  group.name = 'NeonSign';
  const p = paintSign({ text, color, vertical, frame, font, lightbox, ink });
  const w = (p.w / p.cell) * charSize, h = (p.h / p.cell) * charSize;
  const thick = lightbox ? 0.16 : 0.1;

  // lettering: a front and a back face in one mesh
  const front = new THREE.PlaneGeometry(w, h); front.translate(0, 0, thick / 2 + 0.006);
  const back = new THREE.PlaneGeometry(w, h); back.rotateY(Math.PI); back.translate(0, 0, -thick / 2 - 0.006);
  const tex = canvasTexture(p.canvas, { wrap: false });
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: !lightbox, depthWrite: lightbox, fog: true, color: new THREE.Color(brightness, brightness, brightness) });
  const face = new THREE.Mesh(mergeGeometries([front, back], false), mat);
  face.name = 'NeonSignFace';

  // board + brackets
  const pb = new PartBuilder();
  pb.box(w + 0.05, h + 0.05, thick, { color: backing });
  if (mount) {
    const s = mount === 'left' ? -1 : 1, arm = 0.45;
    for (const y of [h * 0.36, -h * 0.36]) pb.box(arm, 0.05, 0.05, { pos: [s * (w / 2 + arm / 2), y, 0], color: 0x15151c });
  }
  group.add(pb.build(paintMaterial({ roughness: 0.6, metalness: 0.3 }), { shadows: false }), face);

  let halo = null;
  if (glow > 0) {
    halo = createGlow(color, Math.max(w, h) * 1.9, glow);
    group.add(halo);
  }
  if (flicker > 0) {
    const haloBase = halo ? halo.material.opacity : 0;
    group.userData.update = (t) => {
      const s = Math.sin(t * 23 + seed * 7.1) + Math.sin(t * 37.3 + seed * 3.3) + Math.sin(t * 5.1 + seed);
      const k = s > 2.9 - flicker * 1.6 ? 0.3 : 1;
      mat.color.setScalar(brightness * k);
      if (halo) halo.material.opacity = haloBase * k;
    };
  }
  group.userData.size = { w, h };
  return group;
}
