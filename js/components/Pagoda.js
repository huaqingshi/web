// Pagoda — a multi-storey timber tower with a pyramidal roof on every level and a bronze spire.
import * as THREE from 'three';
import { PartBuilder, roofGeometry, roofHipCurves } from '../core/geo.js';
import { paintMaterial, roofMaterial, windowMaterial } from '../core/materials.js';

export function createPagoda({
  tiers = 5, width = 7, tierHeight = 3, taper = 0.86, eave = 1.7, base = 1.2,
  roofColor = 0x38454d, bodyColor = 0x8e2c20, trimColor = 0xd8c7a3, baseColor = 0x9c978c, lit = true,
} = {}) {
  const group = new THREE.Group();
  group.name = 'Pagoda';
  const pb = new PartBuilder(), win = new PartBuilder(), roofs = [];
  const ridge = new THREE.Color(roofColor).multiplyScalar(0.7);

  pb.box(width + 3, base, width + 3, { pos: [0, base / 2, 0], color: baseColor });
  pb.box(width * 0.4, base * 0.5, 1.4, { pos: [0, base * 0.25, width / 2 + 2], color: baseColor });

  let y = base, w = width, h = tierHeight, ev = eave;
  for (let t = 0; t < tiers; t++) {
    pb.box(w, h, w, { pos: [0, y + h / 2, 0], color: bodyColor });
    pb.box(w + 0.5, 0.25, w + 0.5, { pos: [0, y + 0.12, 0], color: trimColor });           // balcony floor
    for (const s of [-1, 1]) for (const q of [-1, 1]) pb.cyl(0.14, 0.16, h, 6, { pos: [s * w / 2, y + h / 2, q * w / 2], color: 0x5a1c16 });
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      win.add(new THREE.PlaneGeometry(w * 0.34, h * 0.5), { pos: [Math.sin(a) * (w / 2 + 0.04), y + h * 0.5, Math.cos(a) * (w / 2 + 0.04)], rot: [0, a, 0] });
    }
    pb.box(w + 0.8, 0.3, w + 0.8, { pos: [0, y + h + 0.15, 0], color: 0x2c5a55 });
    const ry = y + h + 0.3;
    const top = t === tiers - 1;
    const params = { width: w + ev * 2, depth: w + ev * 2, height: top ? h * 0.95 : h * 0.55, ridge: 0, lift: 0.55 * (ev / 1.7), sag: 1.8, tile: 1.8 };
    const roof = new THREE.Mesh(roofGeometry(params), null);
    roof.position.y = ry;
    roofs.push(roof);
    for (const pts of roofHipCurves(params)) pb.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 6, 0.1, 4), { pos: [0, ry + 0.04, 0], color: ridge });
    if (top) {
      const sy = ry + params.height;
      pb.cyl(0.1, 0.16, h * 1.5, 6, { pos: [0, sy + h * 0.7, 0], color: 0xb8923a });
      for (let i = 0; i < 5; i++) pb.cyl(0.42 - i * 0.05, 0.42 - i * 0.05, 0.1, 10, { pos: [0, sy + 0.5 + i * 0.42, 0], color: 0xc9a13b });
      pb.sphere(0.2, { pos: [0, sy + h * 1.5, 0], color: 0xe0b84a });
      group.userData.top = sy + h * 1.5;
    }
    y = ry + params.height * (top ? 1 : 0.5);
    w *= taper; h *= 0.94; ev *= 0.93;
  }

  group.add(pb.build(paintMaterial()));
  const rm = roofMaterial(roofColor);
  for (const r of roofs) { r.material = rm; r.castShadow = r.receiveShadow = true; group.add(r); }
  group.add(win.build(windowMaterial(lit), { shadows: false }));
  return group;
}
