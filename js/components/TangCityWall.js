// TangCityWall — the rammed-earth outer wall of Chang'an with its gate towers.
// One rectangle of wall, a gate platform + timber tower for every entry in `gates`,
// and small corner towers. All roofs are merged into a single mesh.
//   gates: [{ side: 'N' | 'S' | 'E' | 'W', at: position along that wall, doors: 3 | 5, size: 1 }]
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PartBuilder, roofGeometry } from '../core/geo.js';
import { roofMaterial } from '../core/materials.js';
import { mottledTexture } from '../core/textures.js';

export function createTangCityWall({
  width = 300, depth = 270, height = 3.2, thickness = 2.6, gates = [],
  color = 0xf2e2c0, earth = 0xcdb083, timber = 0x8e2c20, plaster = 0xe3d6b8, roofColor = 0x4b5258,
} = {}) {
  const group = new THREE.Group();
  group.name = 'TangCityWall';
  const pb = new PartBuilder();
  const roofs = [];
  const hw = width / 2, hd = depth / 2, tile = 9;
  const dark = new THREE.Color(color).multiplyScalar(0.8);

  // the four runs of wall (slightly battered look: a wider footing below)
  for (const s of [-1, 1]) {
    pb.box(width + thickness, height, thickness, { pos: [0, height / 2, s * hd], color, tile });
    pb.box(width + thickness + 1, height * 0.35, thickness + 1, { pos: [0, height * 0.175, s * hd], color: dark, tile });
    pb.box(thickness, height, depth + thickness, { pos: [s * hw, height / 2, 0], color, tile });
    pb.box(thickness + 1, height * 0.35, depth + thickness + 1, { pos: [s * hw, height * 0.175, 0], color: dark, tile });
  }

  const addRoof = (w, d, h, x, y, z, turn) => {
    const g = roofGeometry({ width: w, depth: d, height: h, lift: 0.45, sag: 1.7, segU: 6, segV: 4, tile: 2.4 });
    if (turn) g.rotateY(Math.PI / 2);
    g.translate(x, y, z);
    roofs.push(g);
  };

  // gates
  const placed = [];
  for (const gate of gates) {
    const k = gate.size ?? 1, doors = gate.doors ?? 3;
    const gw = (doors * 2.1 + 4) * k, gd = thickness + 3.2, gh = height + 1.1 * k;
    const ns = gate.side === 'N' || gate.side === 'S';
    const sign = gate.side === 'S' || gate.side === 'E' ? 1 : -1;
    const x = ns ? gate.at : sign * hw, z = ns ? sign * hd : gate.at;
    const rot = ns ? 0 : Math.PI / 2;
    pb.box(gw, gh, gd, { pos: [x, gh / 2, z], rot: [0, rot, 0], color: new THREE.Color(color).multiplyScalar(0.94), tile });
    // doorways: dark recesses on both faces
    for (let i = 0; i < doors; i++) {
      const u = (i - (doors - 1) / 2) * 2.1 * k;
      for (const f of [-1, 1]) {
        const off = f * (gd / 2 + 0.02);
        pb.box(1.25 * k, gh * 0.62, 0.12, {
          pos: ns ? [x + u, gh * 0.31, z + off] : [x + off, gh * 0.31, z + u], rot: [0, rot, 0], color: 0x1a1412,
        });
      }
    }
    // timber tower on top
    const tw = gw * 0.82, td = gd * 0.62, th = 1.9 * k;
    pb.box(tw, th, td, { pos: [x, gh + th / 2, z], rot: [0, rot, 0], color: plaster });
    pb.box(tw + 0.2, th * 0.3, td + 0.2, { pos: [x, gh + th * 0.15, z], rot: [0, rot, 0], color: timber });
    const cols = Math.max(4, doors + 3);
    for (let i = 0; i < cols; i++) for (const f of [-1, 1]) {
      const u = -tw / 2 + (tw * i) / (cols - 1), o = f * td / 2;
      pb.cyl(0.11 * k, 0.12 * k, th, 6, { pos: ns ? [x + u, gh + th / 2, z + o] : [x + o, gh + th / 2, z + u], color: timber });
    }
    pb.box(tw + 0.6, 0.28, td + 0.6, { pos: [x, gh + th + 0.14, z], rot: [0, rot, 0], color: 0x2c5a55 });
    addRoof(tw + 2.6 * k, td + 2.6 * k, 1.7 * k, x, gh + th + 0.28, z, !ns);
    placed.push({ ...gate, position: new THREE.Vector3(x, gh + th + 2, z) });
  }

  // corner towers
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * hw, z = sz * hd;
    pb.box(thickness + 2.4, height + 0.8, thickness + 2.4, { pos: [x, (height + 0.8) / 2, z], color, tile });
    pb.box(2.6, 1.5, 2.6, { pos: [x, height + 0.8 + 0.75, z], color: plaster });
    pb.box(2.8, 0.4, 2.8, { pos: [x, height + 0.8 + 0.2, z], color: timber });
    addRoof(5, 5, 1.5, x, height + 0.8 + 1.5, z, false);
  }

  const wall = pb.build(new THREE.MeshStandardMaterial({ map: mottledTexture({ color: earth, contrast: 0.2, scale: 4 }), vertexColors: true, roughness: 1 }));
  group.add(wall);
  const roof = new THREE.Mesh(mergeGeometries(roofs, false), roofMaterial(roofColor));
  roof.castShadow = roof.receiveShadow = true;
  group.add(roof);
  group.userData.gates = placed;
  return group;
}
