// EdoEncampment — a domain's shore defence in 1853: an enclosure of cloth screens (jinmaku 陣幕)
// stretched between poles and marked with a crest, tall banners, spear racks, a few guards,
// a small earthwork with cannon facing the sea, and watch fires burning down at dawn.
// The open side and the guns face +Z.
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { makeCanvas, canvasTexture, cached } from '../core/textures.js';
import { makeRng } from '../core/rng.js';
import { createBanner } from './Banner.js';
import { createFire } from './Fire.js';

// Curtain cloth: pale ground, dark bands, and a simple crest (a ring with two bars) once per repeat.
function curtainTexture(cloth, ink) {
  return cached(`edo:jinmaku:${cloth}:${ink}`, () => {
    const c = makeCanvas(256, 128), g = c.getContext('2d');
    g.fillStyle = cloth; g.fillRect(0, 0, 256, 128);
    for (let x = 0; x < 256; x += 51.2) { g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(x, 0, 2, 128); }  // seams between the cloth widths
    g.fillStyle = ink; g.fillRect(0, 0, 256, 13); g.fillRect(0, 108, 256, 9);
    g.strokeStyle = ink; g.lineWidth = 7;
    g.beginPath(); g.arc(128, 61, 27, 0, Math.PI * 2); g.stroke();
    g.fillRect(109, 49, 38, 8); g.fillRect(109, 65, 38, 8);
    return canvasTexture(c);
  });
}

export function createEdoEncampment({
  width = 30, depth = 15, height = 2.4, cloth = '#ece5d3', ink = '#1c1e2a',
  banners = 5, bannerColors = ['#ece5d3', '#a8281e', '#26304f'], cannons = 3, guards = 9,
  fires = 2, fireLights = true, seed = 6,
} = {}) {
  const group = new THREE.Group();
  group.name = 'EdoEncampment';
  const rng = makeRng(seed);
  const pb = new PartBuilder(), cur = new PartBuilder();
  const POLE = 0x3a2a1e, EARTH = 0x7d6c52, BRONZE = 0x6a5a3a, hw = width / 2, hd = depth / 2;

  // --- curtain walls: back, two sides, and short wings at the front ---------
  const wall = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0);
    const g = new THREE.PlaneGeometry(len, height, Math.max(2, Math.round(len / 1.3)), 1);
    const uv = g.attributes.uv, p = g.attributes.position;
    for (let i = 0; i < uv.count; i++) {
      uv.setX(i, uv.getX(i) * (len / 6));
      p.setZ(i, Math.sin((p.getX(i) / len) * Math.PI * Math.round(len / 2.6)) * 0.12 * (p.getY(i) < 0 ? 1 : 0.2)); // the cloth bellies between poles
    }
    cur.add(g, { pos: [(x0 + x1) / 2, height / 2 + 0.25, (z0 + z1) / 2], rot: [0, ry, 0] });
    const n = Math.max(1, Math.round(len / 2.6));
    for (let i = 0; i <= n; i++) pb.cyl(0.05, 0.06, height + 0.6, 5, { pos: [x0 + ((x1 - x0) * i) / n, (height + 0.6) / 2, z0 + ((z1 - z0) * i) / n], color: POLE });
  };
  wall(-hw, -hd, hw, -hd);
  wall(-hw, hd, -hw, -hd);
  wall(hw, -hd, hw, hd);
  wall(-hw, hd, -hw * 0.45, hd);
  wall(hw * 0.45, hd, hw, hd);
  const curtain = new THREE.Mesh(cur.geometry(), new THREE.MeshLambertMaterial({ map: curtainTexture(cloth, ink), side: THREE.DoubleSide }));
  curtain.castShadow = curtain.receiveShadow = true;
  group.add(curtain);

  // --- earthwork and cannon on the seaward side -------------------------------
  const gz = hd + 6;
  for (let i = 0; i <= cannons; i++) {
    const x = -hw + (i / cannons) * width;
    pb.box(width / cannons - 2.6, 1.0, 1.8, { pos: [x, 0.5, gz + 1.2], color: EARTH });
    pb.box(width / cannons - 3.2, 0.5, 1.2, { pos: [x, 1.2, gz + 1.2], color: 0x8a7758 });
  }
  for (let i = 0; i < cannons; i++) {
    const x = -hw + ((i + 0.5) / cannons) * width;
    pb.box(0.9, 0.4, 1.9, { pos: [x, 0.6, gz], color: 0x4a3626 });                                           // carriage
    for (const s of [-1, 1]) pb.cyl(0.5, 0.5, 0.12, 10, { pos: [x + s * 0.55, 0.5, gz + 0.2], rot: [0, 0, Math.PI / 2], color: 0x3a2a1e });
    pb.cyl(0.14, 0.2, 2.3, 8, { pos: [x, 0.98, gz + 0.5], rot: [Math.PI / 2 - 0.08, 0, 0], color: BRONZE });  // barrel
  }
  // --- spear rack, stools, chest ------------------------------------------------
  pb.box(5, 0.08, 0.08, { pos: [-hw * 0.5, 1.3, -hd + 1.4], color: POLE });
  for (const dx of [-2.4, 2.4]) pb.cyl(0.05, 0.05, 1.3, 4, { pos: [-hw * 0.5 + dx, 0.65, -hd + 1.4], color: POLE });
  for (let i = 0; i < 9; i++) {
    pb.cyl(0.025, 0.03, 3.4, 4, { pos: [-hw * 0.5 - 2.2 + i * 0.55, 1.7, -hd + 1.15], rot: [0.14, 0, 0], color: 0x2a2018 });
    pb.cone(0.05, 0.3, 4, { pos: [-hw * 0.5 - 2.2 + i * 0.55, 3.5, -hd + 0.9], color: 0xb8bcc4 });
  }
  pb.box(1.5, 0.7, 0.8, { pos: [hw * 0.5, 0.35, -hd + 1.6], color: 0x3a2a22 });
  // --- guards: robe, head, flat war hat (jingasa) -------------------------------
  for (let i = 0; i < guards; i++) {
    const front = i < guards * 0.6;
    const x = front ? rng.range(-hw, hw) : rng.range(-hw * 0.7, hw * 0.7), z = front ? gz - rng.range(1.2, 3.2) : rng.range(-hd * 0.5, hd * 0.6);
    pb.cyl(0.2, 0.3, 1.3, 6, { pos: [x, 0.65, z], color: rng.pick([0x232a44, 0x1c1c22, 0x3a3240, 0x2c3a4a]) });
    pb.sphere(0.17, { pos: [x, 1.45, z], color: 0xc9a27e }, 6, 4);
    pb.cone(0.36, 0.16, 8, { pos: [x, 1.66, z], color: 0x16161a });
    if (rng() < 0.5) pb.cyl(0.022, 0.022, 2.6, 4, { pos: [x + 0.3, 1.3, z], color: 0x2a2018 }); // spear in hand
  }
  group.add(pb.build(paintMaterial({ roughness: 0.9 })));

  // --- banners along the back, fires inside -------------------------------------
  for (let i = 0; i < banners; i++) {
    const col = bannerColors[i % bannerColors.length];
    const b = createBanner({ color: col, trim: col === bannerColors[0] ? ink : '#e3d9c0', vertical: true, height: 6.2 + (i % 2) * 0.8, width: 0.95, length: 3.6 });
    b.position.set(-hw + 1.5 + (i / Math.max(1, banners - 1)) * (width - 3), 0, -hd - 0.6);
    b.rotation.y = -Math.PI / 2 + rng.range(-0.25, 0.25);
    group.add(b);
  }
  for (let i = 0; i < fires; i++) {
    const f = createFire({ size: 0.8, light: fireLights, intensity: 26, distance: 28, smoke: true, smokeColor: 0xb8b0b0, wind: [2.5, 0, -1.5] });
    f.position.set((i - (fires - 1) / 2) * width * 0.42, 0.1, hd * 0.2);
    group.add(f);
  }
  return group;
}
