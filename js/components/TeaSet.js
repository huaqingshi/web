// TeaSet — the tea things, each its own function so they can be moved or restyled separately:
//   createTeaPot()        a small unglazed clay pot in the Yixing (宜興) style
//   createTeaCup()        a porcelain cup of steeped tea
//   createTeaGaiwan()     a lidded bowl on its saucer (蓋碗), lid tipped to let the steam out
//   createTeaTray()       a slatted bamboo tray
//   createTeaMatchaBowl() a dark tea bowl of whisked powdered tea (抹茶)
//   createTeaWhisk()      the split-bamboo whisk (茶筅, chasen)
// All stand on y = 0. Units are 10 cm (the pot is about 1.6 long). Steam is added by the scene.
import * as THREE from 'three';
import { makeRng } from '../core/rng.js';
import { makeCanvas, canvasTexture, cached } from '../core/textures.js';
import { PartBuilder } from '../core/geo.js';
import { woodMaterial } from '../core/materials.js';
import { lathe, rod, ceramic, liquid, liquidDisc } from './TeaParts.js';

export function createTeaPot({ color = 0x7a3b2a } = {}) {
  const pb = new PartBuilder();
  pb.add(lathe([[0, 0], [0.34, 0], [0.42, 0.03], [0.54, 0.16], [0.6, 0.34], [0.57, 0.52], [0.46, 0.66], [0.35, 0.715], [0.33, 0.73], [0.3, 0.73], [0.3, 0.7], [0, 0.7]]), { color });
  pb.add(lathe([[0.315, 0.73], [0.29, 0.785], [0.2, 0.83], [0.08, 0.86], [0, 0.865]], { segments: 28 }), { color });   // lid
  pb.cyl(0.03, 0.045, 0.05, 8, { pos: [0, 0.885, 0], color });
  pb.sphere(0.065, { pos: [0, 0.94, 0], scale: [1, 0.85, 1], color });                                           // knob
  rod(pb, [0.5, 0.3, 0], [0.98, 0.67, 0], 0.105, 0.045, color, 10);                                               // spout
  pb.add(new THREE.TorusGeometry(0.035, 0.014, 5, 10), { pos: [0.985, 0.675, 0], rot: [Math.PI / 2, 0, 0.66], color });
  pb.add(new THREE.TorusGeometry(0.22, 0.042, 8, 18, Math.PI * 1.15), { pos: [-0.55, 0.38, 0], rot: [0, 0, Math.PI / 2 - 0.12], color }); // handle
  const pot = pb.build(ceramic({ roughness: 0.5, env: 0.55 }));
  pot.name = 'TeaPot';
  return pot;
}

export function createTeaCup({ color = 0xe9e4d6, tea = 0x9a4c08, radius = 0.33, height = 0.3, fill = 0.78 } = {}) {
  const r = radius, h = height, group = new THREE.Group();
  group.name = 'TeaCup';
  const pb = new PartBuilder();
  pb.add(lathe([[0, 0.03], [r * 0.4, 0.03], [r * 0.4, 0], [r * 0.52, 0], [r * 0.56, 0.035], [r * 0.82, h * 0.45], [r, h], [r - 0.025, h], [r * 0.8 - 0.025, h * 0.45], [r * 0.45, 0.07], [0, 0.065]], { segments: 28 }), { color });
  group.add(pb.build(ceramic({ roughness: 0.22 })));
  if (tea !== null) group.add(liquidDisc(r * (0.56 + 0.4 * fill) - 0.03, h * fill, liquid(tea, { glow: 0.55, env: 0.35 }), 24));
  return group;
}

export function createTeaGaiwan({ color = 0xeef0ee, trim = 0x2c4f9e, tea = 0x9a6a10 } = {}) {
  const group = new THREE.Group();
  group.name = 'TeaGaiwan';
  const pb = new PartBuilder();
  pb.add(lathe([[0, 0.02], [0.22, 0.02], [0.22, 0], [0.31, 0], [0.34, 0.025], [0.55, 0.09], [0.565, 0.11], [0.54, 0.115], [0.3, 0.055], [0, 0.05]]), { color });                 // saucer
  pb.add(lathe([[0, 0.05], [0.17, 0.05], [0.19, 0.08], [0.3, 0.25], [0.42, 0.46], [0.465, 0.5], [0.445, 0.505], [0.39, 0.45], [0.27, 0.25], [0.16, 0.12], [0, 0.11]]), { color }); // bowl
  pb.add(new THREE.TorusGeometry(0.458, 0.008, 4, 36), { pos: [0, 0.497, 0], rot: [Math.PI / 2, 0, 0], color: trim });
  pb.add(new THREE.TorusGeometry(0.555, 0.008, 4, 36), { pos: [0, 0.108, 0], rot: [Math.PI / 2, 0, 0], color: trim });
  pb.add(new THREE.TorusGeometry(0.3, 0.012, 4, 30), { pos: [0, 0.25, 0], rot: [Math.PI / 2, 0, 0], color: trim });
  const lid = new PartBuilder();   // built flat, then tipped onto the bowl
  lid.add(lathe([[0.39, 0], [0.38, 0.025], [0.27, 0.085], [0.13, 0.115], [0.11, 0.115], [0.1, 0.16], [0.14, 0.185], [0.12, 0.2], [0.07, 0.16], [0, 0.15]], { segments: 30 }), { color });
  lid.add(new THREE.TorusGeometry(0.385, 0.008, 4, 30), { pos: [0, 0.012, 0], rot: [Math.PI / 2, 0, 0], color: trim });
  pb.add(lid.geometry(), { pos: [0.05, 0.445, 0.02], rot: [0.06, 0, 0.2] });
  group.add(pb.build(ceramic({ roughness: 0.18 })));
  group.add(liquidDisc(0.36, 0.4, liquid(tea, { glow: 0.55, env: 0.35 }), 24));
  return group;
}

export function createTeaTray({ width = 4.2, depth = 2.7, height = 0.22, color = 0xc49a5a } = {}) {
  const pb = new PartBuilder();
  const dark = 0x8a8a8a, light = 0xffffff, mid = 0xdcdcdc;   // shades of the material's wood colour
  const n = 9, sw = (width - 0.3) / n;
  for (let i = 0; i < n; i++) pb.box(sw - 0.05, 0.06, depth - 0.24, { pos: [-width / 2 + 0.15 + (i + 0.5) * sw, height - 0.04, 0], color: i % 2 ? light : mid, tile: 1.6 });
  for (const s of [-1, 1]) {
    pb.box(width, height, 0.14, { pos: [0, height / 2, s * (depth / 2 - 0.07)], color: dark, tile: 1.6 });
    pb.box(0.14, height, depth, { pos: [s * (width / 2 - 0.07), height / 2, 0], color: dark, tile: 1.6 });
  }
  pb.box(width - 0.2, 0.03, depth - 0.2, { pos: [0, 0.05, 0], color: 0x1c140e });
  const tray = pb.build(woodMaterial(color, { roughness: 0.55 }));
  tray.name = 'TeaTray';
  tray.userData.top = height;
  return tray;
}

function frothTexture(color) {
  return cached(`tea-froth:${color}`, () => {
    const c = makeCanvas(128), g = c.getContext('2d'), rng = makeRng(31);
    const base = new THREE.Color(color), light = base.clone().lerp(new THREE.Color(0xe6f0b0), 0.5);
    const grad = g.createRadialGradient(56, 60, 6, 64, 64, 64);
    grad.addColorStop(0, '#' + light.getHexString()); grad.addColorStop(1, '#' + base.getHexString());
    g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 420; i++) {
      g.fillStyle = `rgba(235,245,190,${rng.range(0.08, 0.4)})`;
      g.beginPath(); g.arc(rng() * 128, rng() * 128, rng.range(0.6, 2.6), 0, 7); g.fill();
    }
    return canvasTexture(c);
  });
}

export function createTeaMatchaBowl({ color = 0x231d1a, glaze = 0x4a3324, tea = 0x7f9c34 } = {}) {
  const group = new THREE.Group();
  group.name = 'TeaMatchaBowl';
  const profile = [[0, 0.04], [0.2, 0.04], [0.2, 0], [0.29, 0], [0.31, 0.06], [0.5, 0.13], [0.6, 0.3], [0.625, 0.5], [0.605, 0.525], [0.575, 0.5], [0.55, 0.32], [0.45, 0.18], [0, 0.14]];
  const pb = new PartBuilder();
  // a thick, slightly uneven hand-shaped bowl: dark glaze with a russet lip
  const geo = lathe(profile, { segments: 40, colorAt: (j) => (j >= 7 && j <= 9 ? glaze : color) });
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + Math.sin(a * 3 + 1) * 0.018 + Math.sin(a * 7) * 0.008; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  pb.add(geo);
  group.add(pb.build(ceramic({ roughness: 0.42, env: 0.7 })));
  const tex = frothTexture(tea);
  group.add(liquidDisc(0.555, 0.36, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.12 }), 28));
  return group;
}

export function createTeaWhisk({ color = 0xd9c38a, tines = 30 } = {}) {
  const pb = new PartBuilder();
  pb.cyl(0.11, 0.12, 0.4, 12, { pos: [0, 0.2, 0], color });
  pb.cyl(0.125, 0.125, 0.035, 12, { pos: [0, 0.3, 0], color: new THREE.Color(color).multiplyScalar(0.8) });   // the bamboo node
  pb.add(new THREE.TorusGeometry(0.118, 0.014, 5, 16), { pos: [0, 0.42, 0], rot: [Math.PI / 2, 0, 0], color: 0x141210 }); // binding thread
  for (let i = 0; i < tines; i++) {
    const a = (i / tines) * Math.PI * 2, cx = Math.cos(a), cz = Math.sin(a);
    rod(pb, [cx * 0.1, 0.4, cz * 0.1], [cx * 0.26, 0.82, cz * 0.26], 0.012, 0.007, color, 4);
    rod(pb, [cx * 0.26, 0.82, cz * 0.26], [cx * 0.2, 0.98, cz * 0.2], 0.007, 0.004, color, 4);
  }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; rod(pb, [Math.cos(a) * 0.06, 0.4, Math.sin(a) * 0.06], [Math.cos(a) * 0.045, 0.9, Math.sin(a) * 0.045], 0.009, 0.004, color, 4); }
  const whisk = pb.build(ceramic({ roughness: 0.6, env: 0.3 }));
  whisk.name = 'TeaWhisk';
  return whisk;
}
