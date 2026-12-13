// BrickPagoda — a square Tang brick pagoda.
//   style 'tower' : tall separate storeys that step inward, corbelled brick eaves, an arched
//                   doorway on every face (the Giant Wild Goose Pagoda, 大雁塔)
//   style 'dense' : one tall first storey under many close-set eaves with a gently curved
//                   outline (the Small Wild Goose Pagoda, 小雁塔)
// The model's origin is at ground level, centre of the base. userData.top = height of the finial.
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { masonryMaterial } from '../core/materials.js';

export function createBrickPagoda({
  style = 'tower', tiers = style === 'dense' ? 15 : 7, width = 4.2, height = 11, taper = style === 'dense' ? 0.5 : 0.56,
  color = 0xd2ae7c, trim = 0xb89464, door = 0x1c1512, platform = 0.7, platformColor = 0xb8af9c,
} = {}) {
  const group = new THREE.Group();
  group.name = 'BrickPagoda';
  const pb = new PartBuilder();
  const tile = width * 0.42;

  if (platform > 0) {
    pb.box(width * 2.3, platform * 0.5, width * 2.3, { pos: [0, platform * 0.25, 0], color: new THREE.Color(platformColor).multiplyScalar(0.85), tile });
    pb.box(width * 1.9, platform, width * 1.9, { pos: [0, platform / 2, 0], color: platformColor, tile });
    pb.box(width * 0.5, platform * 0.5, width * 0.5, { pos: [0, platform * 0.25, width * 1.05], color: platformColor, tile });
  }

  // storey heights: a tall first storey, then steadily shorter
  const dense = style === 'dense';
  const shares = [];
  for (let i = 0; i < tiers; i++) shares.push(dense ? (i === 0 ? 4.2 : 1 - (i / tiers) * 0.45) : 1.5 - (i / tiers) * 0.75);
  const total = shares.reduce((a, b) => a + b, 0);
  const cap = height * (dense ? 0.05 : 0.07);
  const usable = height - cap;

  let y = platform;
  const widthAt = (k) => width * (dense ? 1 - (1 - taper) * Math.pow(k, 1.9) : 1 - (1 - taper) * k);
  for (let i = 0; i < tiers; i++) {
    const h = (usable * shares[i]) / total;
    const w = widthAt(i / tiers), wNext = widthAt((i + 1) / tiers);
    const eave = Math.min(h * 0.34, dense ? 0.22 : 0.42);     // thickness of the corbelled eave
    const bodyH = h - eave;
    pb.box(w, bodyH, w, { pos: [0, y + bodyH / 2, 0], color, tile });
    // shallow pilaster strips on the storey faces (the brick imitates a timber frame)
    if (!dense) {
      const bays = Math.max(3, 9 - i);
      for (let b = 0; b <= bays; b++) {
        const u = -w / 2 + (w * b) / bays;
        for (const s of [-1, 1]) {
          pb.box(0.07, bodyH * 0.92, 0.05, { pos: [u, y + bodyH / 2, s * (w / 2 + 0.02)], color: trim });
          pb.box(0.05, bodyH * 0.92, 0.07, { pos: [s * (w / 2 + 0.02), y + bodyH / 2, u], color: trim });
        }
      }
    }
    // arched doorway on each face
    const dw = Math.min(w * 0.16, 0.5) * (dense && i > 0 ? 0.7 : 1), dh = bodyH * (dense && i === 0 ? 0.3 : 0.52);
    for (let f = 0; f < 4; f++) {
      const a = (f * Math.PI) / 2, sx = Math.sin(a), sz = Math.cos(a), off = w / 2 + 0.015;
      pb.box(dw, dh, 0.06, { pos: [sx * off, y + dh / 2 + bodyH * 0.04, sz * off], rot: [0, a, 0], color: door });
      pb.add(new THREE.CylinderGeometry(dw / 2, dw / 2, 0.06, 10), { pos: [sx * off, y + dh + bodyH * 0.04, sz * off], rot: [Math.PI / 2, 0, -a], color: door });
    }
    // corbelled eave: courses step out, then back in
    const steps = dense ? 3 : 5, out = dense ? 0.3 : 0.5;
    for (let s = 0; s < steps; s++) {
      const k = s / (steps - 1);
      const grow = k < 0.6 ? k / 0.6 : 1 - (k - 0.6) / 0.4 * 0.75;
      const ew = w + out * grow * (0.6 + 0.4 * (w / width));
      pb.box(ew, eave / steps + 0.004, ew, { pos: [0, y + bodyH + (eave * (s + 0.5)) / steps, 0], color: s % 2 ? trim : color, tile });
    }
    y += h;
    if (i === tiers - 1) {
      // pyramid cap and finial
      pb.add(new THREE.ConeGeometry(wNext * 0.78, cap * 1.1, 4), { pos: [0, y + cap * 0.55, 0], rot: [0, Math.PI / 4, 0], color: trim });
      pb.cyl(0.05, 0.1, cap * 0.9, 6, { pos: [0, y + cap * 1.3, 0], color: 0x6c6a5e });
      pb.sphere(cap * 0.2, { pos: [0, y + cap * 1.1, 0], color: 0x8a876f }, 8, 6);
      pb.sphere(cap * 0.12, { pos: [0, y + cap * 1.8, 0], color: 0xc9a13b }, 8, 6);
    }
  }

  const mesh = pb.build(masonryMaterial({ color: 0xd8c4a0, mortar: 0x8a7557, rows: 10, cols: 4, side: THREE.FrontSide }));
  group.add(mesh);
  group.userData.top = y + cap * 1.9;
  return group;
}
