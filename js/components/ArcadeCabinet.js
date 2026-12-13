// ArcadeCabinet — an upright arcade machine whose screen plays a tiny pixel-art loop
// drawn live onto a canvas (edit drawScreen() to change the "game").
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial, glowMaterial } from '../core/materials.js';
import { makeCanvas, canvasTexture, textTexture } from '../core/textures.js';
import { createGlow } from '../core/atmosphere.js';

// 96 x 72 pixel scene: a lone swordsman running past pagodas under a big moon.
export function drawScreen(g, t, W = 96, H = 72) {
  const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#1a1040'); sky.addColorStop(0.6, '#7a2a6a'); sky.addColorStop(1, '#f08a4a');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.fillStyle = '#ffe9b8'; g.beginPath(); g.arc(68, 24, 13, 0, Math.PI * 2); g.fill();
  // far mountains, then pagodas, scrolling at different speeds
  for (let x = 0; x < W; x++) {
    const h = 14 + Math.sin((x + t * 4) * 0.09) * 6 + Math.sin((x + t * 4) * 0.23) * 3;
    px(x, H - 22 - h, 1, h + 22, '#3a1c5a');
  }
  for (let i = 0; i < 4; i++) {
    const x = ((i * 40 - t * 12) % 160 + 160) % 160 - 30;
    for (let k = 0; k < 3; k++) { px(x + k * 2, H - 30 - k * 8, 14 - k * 4, 8, '#1c0f33'); px(x - 2 + k * 2, H - 31 - k * 8, 18 - k * 4, 2, '#12091f'); }
  }
  px(0, H - 14, W, 14, '#0d0716');
  for (let i = 0; i < 12; i++) px(((i * 9 - t * 40) % 108 + 108) % 108 - 6, H - 12, 4, 1, '#3d2a5c');
  // the runner
  const f = Math.floor(t * 9) % 4, bx = 30, by = H - 14 - 14 - (f % 2);
  px(bx + 2, by, 4, 4, '#f4d9b0'); px(bx + 1, by - 1, 6, 2, '#10101c');           // head + hair
  px(bx, by + 4, 8, 6, '#e0492f'); px(bx + 8, by + 5, 7, 1, '#dfe6f0');            // robe + sword
  px(bx + (f < 2 ? 0 : 3), by + 10, 3, 4, '#10101c'); px(bx + (f < 2 ? 5 : 2), by + 10, 3, 3, '#10101c');
  px(bx - 3 - (f % 2), by + 5, 3, 1, '#e0492f');                                   // scarf
  // HUD
  g.fillStyle = '#ffe9b8'; g.font = '8px monospace'; g.textBaseline = 'top';
  g.fillText('1P ' + String(Math.floor(t * 37) % 100000).padStart(5, '0'), 3, 2);
  if (Math.floor(t * 2) % 2) g.fillText('INSERT COIN', 22, H - 10);
}

export function createArcadeCabinet({
  color = 0x1b1f3a, accent = 0xff3d81, trim = 0x35e0d0, title = '歴史 ARCADE', height = 1.9, draw = drawScreen, glow = true,
} = {}) {
  const group = new THREE.Group();
  group.name = 'ArcadeCabinet';
  const W = 0.8;

  // side profile (z forward, y up), extruded across the width
  const profile = [[-0.42, 0], [0.36, 0], [0.36, 0.78], [0.52, 0.86], [0.52, 0.94], [0.18, 1.02], [0.08, 1.55], [0.3, 1.62], [0.3, 1.9], [-0.42, 1.9]];
  const shape = new THREE.Shape(profile.map(([z, y]) => new THREE.Vector2(z, y)));
  const body = new THREE.ExtrudeGeometry(shape, { depth: W, bevelEnabled: false });
  body.rotateY(-Math.PI / 2);
  body.translate(W / 2, 0, 0);

  const pb = new PartBuilder();
  pb.add(body, { color });
  for (const s of [-1, 1]) { // side stripes
    pb.box(0.012, 1.5, 0.08, { pos: [s * (W / 2 + 0.004), 0.95, -0.05], rot: [0.32, 0, 0], color: accent });
    pb.box(0.012, 1.5, 0.04, { pos: [s * (W / 2 + 0.004), 0.95, -0.17], rot: [0.32, 0, 0], color: trim });
  }
  pb.box(0.5, 0.12, 0.02, { pos: [0, 0.45, 0.365], color: 0x0c0d18 });                   // coin door
  pb.box(0.06, 0.03, 0.03, { pos: [0, 0.47, 0.375], color: accent });
  pb.cyl(0.012, 0.012, 0.12, 6, { pos: [-0.17, 1.04, 0.36], rot: [0.23, 0, 0], color: 0x9a9aa8 });   // joystick
  pb.sphere(0.035, { pos: [-0.17, 1.1, 0.373], color: 0xe0352f });
  [[0.02, accent], [0.12, trim], [0.22, 0xffd23f]].forEach(([x, c], i) => pb.cyl(0.026, 0.026, 0.02, 10, { pos: [x, 1.005 - i * 0.004, 0.36 + (i % 2) * 0.04], rot: [0.23, 0, 0], color: c }));
  group.add(pb.build(paintMaterial({ roughness: 0.55, metalness: 0.1 })));

  // screen
  const canvas = makeCanvas(96, 72), g = canvas.getContext('2d');
  draw(g, 0);
  const tex = canvasTexture(canvas, { wrap: false, filter: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.48), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.5, 1.5, 1.5), fog: false }));
  screen.position.set(0, 1.285, 0.143);
  screen.rotation.x = -Math.atan2(0.1, 0.53);
  group.add(screen);

  // marquee
  const mtex = textTexture(title, { width: 256, height: 80, font: '700 40px "Yu Mincho","Noto Serif SC","SimSun",serif', color: '#fff', background: '#' + new THREE.Color(accent).getHexString(), glow: '#fff' });
  const marquee = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.24), new THREE.MeshBasicMaterial({ map: mtex, color: new THREE.Color(1.6, 1.6, 1.6), fog: false }));
  marquee.position.set(0, 1.76, 0.302);
  group.add(marquee);

  if (glow) {
    const halo = createGlow(accent, 2.6, 0.55); halo.position.set(0, 1.5, 0.5);
    const halo2 = createGlow(trim, 1.8, 0.4); halo2.position.set(0, 1.25, 0.45);
    group.add(halo, halo2);
  }
  group.scale.setScalar(height / 1.9);

  let last = -1;
  group.userData.update = (t) => {
    if (t - last < 1 / 12) return; // 12 fps is plenty for pixel art
    last = t;
    draw(g, t);
    tex.needsUpdate = true;
  };
  return group;
}
