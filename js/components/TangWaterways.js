// TangWaterways — the still water of the city: ponds, canals and the moat, baked into one mesh
// that catches the sky and the low sun.
//   ponds  : [{ x, z, w, d, seed, island }]      irregular lakes (Qujiang Pond, palace ponds)
//   canals : [{ points: [[x, z], ...], width }]   straight-run canals
//   moat   : { width, depth, offset, size }       a rectangular ring outside the walls (y is lower)
import * as THREE from 'three';
import { mergeColored } from '../core/geo.js';
import { fbm2 } from '../core/rng.js';

// outline of an irregular pond as a THREE.Shape (x → X, y → Z)
export function pondShape({ w = 20, d = 30, seed = 3, wobble = 0.28, bend = 0.18, segments = 44 } = {}) {
  const shape = new THREE.Shape();
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const r = 1 - wobble + wobble * 2 * fbm2(Math.cos(a) * 1.4 + 5, Math.sin(a) * 1.4 + 5, { octaves: 3, seed });
    const px = Math.cos(a) * (w / 2) * r + Math.sin(a * 1.0) * Math.sin(a) * w * bend - w * bend * 0.5;
    const pz = Math.sin(a) * (d / 2) * r;
    if (i === 0) shape.moveTo(px, pz); else shape.lineTo(px, pz);
  }
  return shape;
}

export function createTangWaterways({
  ponds = [], canals = [], moat = null, color = 0x7c98a0, bank = 0x8a7a55, y = 0.07,
} = {}) {
  const water = [], banks = [];
  const flat = (shape, x, z, level, inset = 0) => {
    const g = new THREE.ShapeGeometry(shape, 10);
    g.rotateX(Math.PI / 2);          // shape (x, y) → world (x, 0, y), but facing down…
    g.scale(1 - inset, 1, 1 - inset);
    g.translate(x, level, z);
    // …so flip the winding to face the sky
    const idx = g.index.array;
    for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; }
    g.deleteAttribute('normal');
    g.computeVertexNormals();
    return g;
  };
  const quad = (x0, z0, x1, z1, width, level) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const g = new THREE.PlaneGeometry(len + width, width);
    g.rotateX(-Math.PI / 2);
    g.rotateY(-Math.atan2(z1 - z0, x1 - x0));
    g.translate((x0 + x1) / 2, level, (z0 + z1) / 2);
    return g;
  };

  for (const p of ponds) {
    const shape = pondShape(p);
    banks.push(flat(shape, p.x, p.z, (p.y ?? y) - 0.02, -0.07));
    water.push(flat(shape, p.x, p.z, p.y ?? y));
  }
  for (const c of canals) {
    const w = c.width ?? 0.9, lvl = c.y ?? y;
    for (let i = 0; i < c.points.length - 1; i++) {
      const [x0, z0] = c.points[i], [x1, z1] = c.points[i + 1];
      banks.push(quad(x0, z0, x1, z1, w + 0.5, lvl - 0.02));
      water.push(quad(x0, z0, x1, z1, w, lvl));
    }
  }
  if (moat) {
    const { size: [w, d], offset = 4, width = 2.4, level = -0.16 } = moat;
    const hx = w / 2 + offset, hz = d / 2 + offset;
    for (const [x0, z0, x1, z1] of [[-hx, -hz, hx, -hz], [-hx, hz, hx, hz], [-hx, -hz, -hx, hz], [hx, -hz, hx, hz]]) {
      if (moat.skipNorthEast && z0 === -hz && z1 === -hz) { // the palace interrupts the north moat
        water.push(quad(x0, z0, moat.skipNorthEast[0], z1, width, level));
        water.push(quad(moat.skipNorthEast[1], z0, x1, z1, width, level));
      } else water.push(quad(x0, z0, x1, z1, width, level));
    }
  }

  const group = new THREE.Group();
  group.name = 'TangWaterways';
  if (banks.length) {
    const b = new THREE.Mesh(mergeColored(banks), new THREE.MeshLambertMaterial({ color: bank }));
    b.receiveShadow = true;
    group.add(b);
  }
  if (water.length) {
    const mat = new THREE.MeshStandardMaterial({
      color, roughness: 0.08, metalness: 0.1, emissive: new THREE.Color(color), emissiveIntensity: 0.32,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    const m = new THREE.Mesh(mergeColored(water), mat);
    m.receiveShadow = true;
    group.add(m);
  }
  return group;
}
