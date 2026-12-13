// Banner — a pole with a cloth flag that ripples in the wind. Optional painted character.
import * as THREE from 'three';
import { makeCanvas, canvasTexture } from '../core/textures.js';

export function createBanner({ color = '#b8261c', trim = '#e3b450', glyph = '', height = 5, width = 1.6, length = 2.6, vertical = false } = {}) {
  const group = new THREE.Group();
  group.name = 'Banner';
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, height, 6), new THREE.MeshLambertMaterial({ color: 0x3a2a20 }));
  pole.position.y = height / 2;
  pole.castShadow = true;
  group.add(pole);

  const c = makeCanvas(128, 128), g = c.getContext('2d');
  g.fillStyle = color; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = trim; g.lineWidth = 8; g.strokeRect(4, 4, 120, 120);
  if (glyph) { g.fillStyle = trim; g.font = '700 84px "Noto Serif SC","Songti SC","SimSun","Yu Mincho",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(glyph, 64, 68); }
  const [w, h] = vertical ? [width, length] : [length, width];
  const geo = new THREE.PlaneGeometry(w, h, 10, 4);
  geo.translate(w / 2 + 0.05, height - h / 2 - 0.1, 0);
  const cloth = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: canvasTexture(c, { wrap: false }), side: THREE.DoubleSide }));
  cloth.castShadow = true;
  group.add(cloth);

  const base = geo.attributes.position.array.slice();
  const seed = Math.random() * 10;
  cloth.userData.update = (t) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = base[i * 3], y = base[i * 3 + 1];
      const k = x / w; // 0 at the pole, 1 at the free edge
      p.setZ(i, Math.sin(x * 2.4 - t * 5.2 + seed + y) * 0.22 * k + Math.sin(x * 5.1 - t * 8 + seed) * 0.05 * k);
    }
    p.needsUpdate = true;
  };
  return group;
}
