// Hall — a timber-frame East Asian building: stone platform, red columns, lattice windows,
// bracket band and a sweeping tiled hip roof. Covers palace halls, temples, tea houses and
// (with open: true) pavilions. Set tiers: 2 for a double-eaved hall.
import * as THREE from 'three';
import { PartBuilder, roofGeometry, roofHipCurves } from '../core/geo.js';
import { paintMaterial, roofMaterial, windowMaterial } from '../core/materials.js';

export function createHall({
  width = 14, depth = 9, height = 4.6, base = 1, eave = 2.2, roofHeight = 3.6, tiers = 1, shrink = 0.72,
  roofColor = 0x3d4a52, columnColor = 0x8e2c20, wallColor = 0xcbbb9c, beamColor = 0x2c5a55, baseColor = 0x9c978c,
  lit = true, open = false, steps = true, lift = 0.9, sag = 1.7,
} = {}) {
  const group = new THREE.Group();
  group.name = 'Hall';
  const pb = new PartBuilder();   // painted body
  const win = new PartBuilder();  // glowing windows
  const roofs = [];
  const ridgeColor = new THREE.Color(roofColor).multiplyScalar(0.7);

  // platform + steps
  if (base > 0) {
    pb.box(width + 3.4, base * 0.45, depth + 3.4, { pos: [0, base * 0.225, 0], color: new THREE.Color(baseColor).multiplyScalar(0.85) });
    pb.box(width + 2.2, base, depth + 2.2, { pos: [0, base / 2, 0], color: baseColor });
    if (steps) for (let i = 0; i < 3; i++) {
      pb.box(Math.min(width * 0.4, 5), (base * (3 - i)) / 3, 0.7, { pos: [0, (base * (3 - i)) / 6, depth / 2 + 1.1 + 0.35 + i * 0.7], color: baseColor });
    }
  }

  let y = base, w = width, d = depth, h = height, ev = eave, rh = roofHeight;
  for (let t = 0; t < tiers; t++) {
    // columns
    const r = Math.max(0.14, Math.min(0.28, h * 0.05));
    const nx = Math.max(2, Math.round(w / 3)) + 1, nz = Math.max(2, Math.round(d / 3)) + 1;
    const cx = w / 2 - 0.3, cz = d / 2 - 0.3;
    for (let i = 0; i < nx; i++) for (const s of [-1, 1]) pb.cyl(r * 0.9, r, h, 8, { pos: [-cx + (2 * cx * i) / (nx - 1), y + h / 2, s * cz], color: columnColor });
    for (let i = 1; i < nz - 1; i++) for (const s of [-1, 1]) pb.cyl(r * 0.9, r, h, 8, { pos: [s * cx, y + h / 2, -cz + (2 * cz * i) / (nz - 1)], color: columnColor });

    // walls + windows (skipped for an open pavilion)
    if (!open) {
      const ww = w - 1.5, wd = d - 1.5;
      pb.box(ww, h, wd, { pos: [0, y + h / 2, 0], color: wallColor });
      pb.box(ww + 0.06, h * 0.22, wd + 0.06, { pos: [0, y + h * 0.11, 0], color: new THREE.Color(columnColor).multiplyScalar(0.55) }); // dado
      const bays = nx - 1, bw = (2 * cx) / bays;
      for (let i = 0; i < bays; i++) for (const s of [-1, 1]) {
        const x = -cx + bw * (i + 0.5);
        const door = t === 0 && s === 1 && i === Math.floor(bays / 2) && bays % 2 === 1;
        const ph = door ? h * 0.78 : h * 0.46;
        win.add(new THREE.PlaneGeometry(bw * 0.62, ph), { pos: [x, y + (door ? ph / 2 + 0.05 : h * 0.56), s * (wd / 2 + 0.04)], rot: [0, s > 0 ? 0 : Math.PI, 0] });
      }
      for (const s of [-1, 1]) win.add(new THREE.PlaneGeometry(wd * 0.34, h * 0.42), { pos: [s * (ww / 2 + 0.04), y + h * 0.56, 0], rot: [0, s * Math.PI / 2, 0] });
    }

    // beams + bracket band
    pb.box(w + 0.3, 0.42, d + 0.3, { pos: [0, y + h + 0.21, 0], color: beamColor });
    pb.box(w + 1.3, 0.34, d + 1.3, { pos: [0, y + h + 0.59, 0], color: new THREE.Color(columnColor).multiplyScalar(0.8) });
    pb.box(w + ev * 1.3, 0.12, d + ev * 1.3, { pos: [0, y + h + 0.8, 0], color: 0x2a1c16 }); // eave soffit

    // roof
    const ry = y + h + 0.82;
    const params = { width: w + ev * 2, depth: d + ev * 2, height: rh, lift: lift * (ev / 2.2), sag, tile: 2.2 };
    const roof = new THREE.Mesh(roofGeometry(params), null);
    roof.position.y = ry;
    roofs.push(roof);
    for (const pts of roofHipCurves(params)) {
      const curve = new THREE.CatmullRomCurve3(pts);
      pb.add(new THREE.TubeGeometry(curve, 8, 0.15 * Math.max(0.6, w / 14), 5), { pos: [0, ry + 0.05, 0], color: ridgeColor });
      const tip = pts[0];
      pb.box(0.22, 0.5, 0.22, { pos: [tip.x * 0.985, ry + tip.y + 0.25, tip.z * 0.985], color: ridgeColor });
    }
    const last = t === tiers - 1;
    if (last) {
      const ridgeLen = Math.max(0, w - d);
      if (ridgeLen > 0.5) {
        pb.box(ridgeLen + 0.9, 0.5, 0.42, { pos: [0, ry + rh + 0.12, 0], color: ridgeColor });
        for (const s of [-1, 1]) pb.box(0.4, 1.0, 0.44, { pos: [s * (ridgeLen / 2 + 0.4), ry + rh + 0.45, 0], rot: [0, 0, -s * 0.25], color: ridgeColor });
      } else {
        pb.sphere(0.36 * Math.max(0.7, w / 10), { pos: [0, ry + rh + 0.2, 0], color: 0xc9a13b });
      }
      group.userData.top = ry + rh;
    }
    // next tier sits on this roof
    y = ry + rh * 0.42;
    w *= shrink; d *= shrink; h *= 0.6; ev *= 0.85; rh *= 0.85;
  }

  const body = pb.build(paintMaterial());
  group.add(body);
  const roofMat = roofMaterial(roofColor);
  for (const r of roofs) { r.material = roofMat; r.castShadow = true; r.receiveShadow = true; group.add(r); }
  if (!win.empty) group.add(win.build(windowMaterial(lit), { shadows: false }));
  return group;
}
