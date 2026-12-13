// BundNeon — a neon shop sign of 1930s Shanghai: glowing characters on a dark board,
// with a coloured halo and an occasional flicker. Vertical by default.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { textTexture } from '../core/textures.js';
import { createGlow } from '../core/atmosphere.js';

export function createBundNeon({
  text = '大飯店', color = 0xff4a3a, height = 10, vertical = true, board = 0x0c0d12, flicker = true, seed = Math.random() * 10,
} = {}) {
  const group = new THREE.Group();
  group.name = 'BundNeon';
  const n = [...text].length, cell = 96;
  const css = '#' + new THREE.Color(color).getHexString();
  const core = '#' + new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.65).getHexString();
  const tex = textTexture(text, {
    width: vertical ? cell : cell * n, height: vertical ? cell * n : cell,
    font: '700 70px "Noto Serif SC","Songti SC","SimSun","Microsoft YaHei",serif', color: core, glow: css, vertical, padding: 6,
  });
  const w = vertical ? height / n : height, h = vertical ? height : height / n;
  const back = new THREE.Mesh(new THREE.BoxGeometry(w * 1.08, h * 1.03, 0.25), new THREE.MeshBasicMaterial({ color: board }));
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, color: new THREE.Color(1.5, 1.5, 1.5) });
  // both faces of the sign in one mesh (one draw call instead of two)
  const faces = mergeGeometries([new THREE.PlaneGeometry(w, h).translate(0, 0, 0.14), new THREE.PlaneGeometry(w, h).rotateY(Math.PI).translate(0, 0, -0.14)]);
  const front = new THREE.Mesh(faces, mat);
  const halo = createGlow(color, Math.max(w, h) * 1.5, 0.4);
  halo.position.z = 0.4;
  group.add(back, front, halo);

  if (flicker) {
    group.userData.update = (t) => {
      const k = Math.sin(t * 0.7 + seed * 3) > 0.985 || Math.sin(t * 13 + seed) * Math.sin(t * 0.31 + seed * 2) > 0.96 ? 0.35 : 1;
      mat.opacity = k;
      halo.material.opacity = 0.4 * k;
    };
  }
  group.userData.color = color;
  return group;
}
