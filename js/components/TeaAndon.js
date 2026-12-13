// TeaAndon — a paper floor lamp (行灯): a timber frame round a glowing paper shade.
//   createTeaAndon({ height: 6.2, width: 2.5, light: true, intensity: 520 })
// Stands on y = 0. Units are 10 cm. With light: true it carries the scene's warm key light,
// which wavers very slightly like a flame behind paper.
import * as THREE from 'three';
import { makeCanvas, canvasTexture, cached } from '../core/textures.js';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { createGlow, flicker } from '../core/atmosphere.js';

function shadeTexture(color) {
  return cached(`tea-andon:${color}`, () => {
    const c = makeCanvas(128, 256), g = c.getContext('2d');
    const base = new THREE.Color(color);
    g.fillStyle = '#' + base.clone().multiplyScalar(0.5).getHexString(); g.fillRect(0, 0, 128, 256);
    const hot = g.createRadialGradient(64, 150, 6, 64, 140, 150);
    hot.addColorStop(0, '#fff6d8'); hot.addColorStop(0.3, '#' + base.clone().lerp(new THREE.Color(0xffffff), 0.3).getHexString()); hot.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = hot; g.fillRect(0, 0, 128, 256);
    g.fillStyle = 'rgba(60,30,10,.18)';
    for (let y = 0; y < 256; y += 64) g.fillRect(0, y - 1, 128, 3);
    g.fillRect(62, 0, 3, 256);
    return canvasTexture(c, { wrap: false });
  });
}

export function createTeaAndon({
  height = 6.2, width = 2.5, wood = 0x2a1c14, glow = 0xffb469,
  light = true, intensity = 520, distance = 70, halo = 0.4,
} = {}) {
  const group = new THREE.Group();
  group.name = 'TeaAndon';
  const w = width, legs = height * 0.16, top = height * 0.86, hw = w / 2;
  const shade = new THREE.Mesh(
    new THREE.BoxGeometry(w - 0.14, top - legs - 0.1, w - 0.14),
    new THREE.MeshBasicMaterial({ map: shadeTexture(glow), color: new THREE.Color(1.5, 1.5, 1.5), fog: true }),
  );
  shade.position.y = (top + legs) / 2;
  shade.name = 'AndonShade';

  const pb = new PartBuilder();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) pb.box(0.16, top, 0.16, { pos: [sx * hw, top / 2, sz * hw], color: wood });
  for (const y of [legs, top - 0.08, (legs + top) / 2]) for (const s of [-1, 1]) {
    pb.box(w, 0.12, 0.12, { pos: [0, y, s * hw], color: wood });
    pb.box(0.12, 0.12, w, { pos: [s * hw, y, 0], color: wood });
  }
  pb.box(w + 0.1, 0.07, w + 0.1, { pos: [0, legs - 0.1, 0], color: wood });                              // floor of the lamp
  for (const s of [-1, 1]) pb.box(0.1, height - top + 0.1, 0.1, { pos: [s * hw * 0.55, (height + top) / 2, 0], color: wood });
  pb.box(w * 0.75, 0.12, 0.14, { pos: [0, height, 0], color: wood });                                    // carrying handle
  group.add(shade, pb.build(paintMaterial({ roughness: 0.6 })));

  const bloom = halo > 0 ? createGlow(glow, w * 5.5, halo) : null;
  if (bloom) { bloom.position.y = (top + legs) / 2; group.add(bloom); }
  if (light) {
    const lamp = new THREE.PointLight(glow, intensity, distance, 2);
    lamp.position.y = (top + legs) / 2 + 0.3;
    group.add(lamp);
    group.userData.update = flicker(lamp, { amount: 0.05, speed: 3.2, glow: bloom, seed: 4 });
    group.userData.light = lamp;
  }
  return group;
}
