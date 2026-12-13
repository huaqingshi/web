// Torii — a Shinto shrine gate (myōjin style: curved top lintel, tie beam, inclined posts).
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';

// Geometry only (so many gates can be instanced — see the Japan scene).
export function toriiGeometry({ width = 5, height = 5.4, color = 0xc8371f, capColor = 0x1c1a1b, baseColor = 0x1c1a1b } = {}) {
  const pb = new PartBuilder();
  const r = height * 0.042, half = width / 2;
  for (const s of [-1, 1]) {
    pb.cyl(r * 0.88, r, height, 10, { pos: [s * half, height / 2, 0], rot: [0, 0, s * 0.035], color });
    pb.cyl(r * 1.25, r * 1.3, height * 0.1, 10, { pos: [s * (half + 0.02), height * 0.05, 0], color: baseColor }); // nemaki
  }
  pb.box(width * 1.22, height * 0.055, r * 1.3, { pos: [0, height * 0.79, 0], color });                 // nuki (tie beam)
  pb.box(r * 1.6, height * 0.12, r * 1.1, { pos: [0, height * 0.88, 0], color });                        // gakuzuka (strut)
  // shimaki + kasagi: the double top lintel, sweeping up at the ends
  const L = width * 0.72, sweep = height * 0.055;
  const lintel = (y0, thick, depth, len, col) => {
    const shape = new THREE.Shape();
    shape.moveTo(-len, y0 + sweep);
    shape.quadraticCurveTo(0, y0 - sweep * 0.4, len, y0 + sweep);
    shape.lineTo(len + thick * 0.35, y0 + sweep + thick);
    shape.quadraticCurveTo(0, y0 + thick - sweep * 0.4, -len - thick * 0.35, y0 + sweep + thick);
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 10 });
    g.translate(0, 0, -depth / 2);
    pb.add(g, { color: col });
  };
  lintel(height * 0.955, height * 0.05, r * 2.2, L * 0.94, color);
  lintel(height * 1.005, height * 0.06, r * 3.0, L, capColor);
  return pb.geometry();
}

export function createTorii(opts = {}) {
  const mesh = new THREE.Mesh(toriiGeometry(opts), paintMaterial({ roughness: 0.6 }));
  mesh.name = 'Torii';
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
