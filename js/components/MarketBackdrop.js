// MarketBackdrop — the street the night market stands in: damp asphalt, the dark apartment blocks behind
// the stalls with a few lit windows, utility poles and wires, parked scooters and the market gate.
//
//   createMarketGround({ width, length, center })          the road surface (one mesh, shiny in patches)
//   createMarketBackdrop({ length, from, lowPower, gateZ })  buildings, gate, poles, scooters: 3 draw calls
//       (solid things, lit windows, overhead wires)
//       returned group.userData.gate → { z, lanterns: [[x, y, z]…], sign: [x, y, z] } for hanging things on it
// The lane runs along Z between x = -7 and x = +7; the camera looks toward -Z, where the gate is.
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { makeCanvas, canvasTexture } from '../core/textures.js';
import { makeRng, fbm2 } from '../core/rng.js';

let _asphalt = null;       // the road's colour and shine textures, painted once
function asphalt() {
  return _asphalt ?? (_asphalt = (() => {
    const S = 256, c = makeCanvas(S), g = c.getContext('2d'), rng = makeRng(31);
    const img = g.createImageData(S, S), rough = makeCanvas(S), rg = rough.getContext('2d'), rimg = rg.createImageData(S, S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4, n = fbm2(x / 40, y / 40, { octaves: 4, seed: 3, period: S / 40 }), grit = rng();
      const v = 30 + n * 20 + (grit > 0.93 ? 26 : grit < 0.06 ? -10 : 0);
      img.data[i] = v; img.data[i + 1] = v * 0.97; img.data[i + 2] = v * 1.08; img.data[i + 3] = 255;
      // damp patches are smooth (low roughness), dry ones are matt
      const wet = fbm2(x / 64 + 7, y / 64 + 3, { octaves: 3, seed: 9, period: S / 64 });
      const r = 70 + Math.max(0, Math.min(1, (wet - 0.38) * 4)) * 150 + grit * 20;
      rimg.data[i] = rimg.data[i + 1] = rimg.data[i + 2] = r; rimg.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0); rg.putImageData(rimg, 0, 0);
    const out = { map: canvasTexture(c, { repeat: [10, 14] }), rough: canvasTexture(rough, { repeat: [5, 7], srgb: false }) };
    out.map.userData.cached = out.rough.userData.cached = true;      // shared between visits: tell the stage not to dispose them
    return out;
  })());
}

export function createMarketGround({ width = 80, length = 110, center = [0, -4] } = {}) {
  const t = asphalt();
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, length), new THREE.MeshStandardMaterial({ map: t.map, roughnessMap: t.rough, roughness: 1, metalness: 0, color: 0xd8d4e0 }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(center[0], 0, center[1]);
  mesh.name = 'MarketGround';
  return mesh;
}

function scooter(pb, x, z, yaw, color) {
  const k = new PartBuilder();
  for (const wz of [-0.62, 0.62]) k.cyl(0.22, 0.22, 0.1, 10, { pos: [0, 0.22, wz], rot: [0, 0, Math.PI / 2], color: 0x141416 });
  k.box(0.3, 0.1, 0.7, { pos: [0, 0.3, 0.05], color: 0x2a2a2e });
  k.box(0.34, 0.34, 0.62, { pos: [0, 0.52, -0.42], color });
  k.box(0.3, 0.09, 0.66, { pos: [0, 0.75, -0.36], color: 0x1a1a1c });
  k.box(0.3, 0.6, 0.1, { pos: [0, 0.6, 0.48], rot: [-0.25, 0, 0], color });
  k.box(0.07, 0.5, 0.07, { pos: [0, 0.82, 0.6], rot: [-0.3, 0, 0], color: 0x2a2a2e });
  k.box(0.56, 0.05, 0.05, { pos: [0, 1.04, 0.52], color: 0x1a1a1c });
  k.box(0.16, 0.12, 0.06, { pos: [0, 0.92, 0.66], color: 0xd8d8d0 });
  k.box(0.3, 0.26, 0.3, { pos: [0, 0.92, -0.74], color: 0x2a2a2e });
  const g = k.geometry();
  g.rotateZ(0.1); g.rotateY(yaw); g.translate(x, 0, z);      // leaning on its side-stand
  pb.add(g);
}

export function createMarketBackdrop({ from = -34, to = 26, gateZ = -18, lowPower = false, seed = 21 } = {}) {
  const group = new THREE.Group();
  group.name = 'MarketBackdrop';
  const rng = makeRng(seed), pb = new PartBuilder(), win = new PartBuilder(), wires = [];
  const WALL = [0x3d3944, 0x4a434b, 0x36414c, 0x4b3c36, 0x44474d, 0x3a3a48];
  const LIT = [0xffc67a, 0xffb060, 0xffd9a0, 0xbfe2ff, 0xffe8c0, 0x9fd0ff];

  // apartment blocks behind both rows of stalls
  for (const side of [-1, 1]) {
    for (let z = from; z < to;) {
      const w = 5.5 + rng() * 4.5, floors = 1 + Math.floor(rng() * 3), h = 3.6 + floors * 3.1, d = 8, wall = rng.pick(WALL);
      const x = side * (7.7 + d / 2), zc = z + w / 2;
      pb.box(d, h, w - 0.15, { pos: [x, h / 2, zc], color: wall });
      pb.box(d + 0.3, 0.25, w, { pos: [x, h + 0.12, zc], color: 0x2a2a30 });                             // parapet
      pb.box(0.5, 0.12, w - 0.3, { pos: [side * 7.5, 3.55, zc], color: 0x2a2a30 });                       // ledge over the shopfront
      pb.box(0.06, 2.6, w - 1, { pos: [side * 7.66, 1.5, zc], color: 0x5a5d66 });                         // rolled-down shutter
      if (rng() > 0.35) {                                                                                   // rooftop water tank
        const tz = zc + (rng() - 0.5) * (w - 3);
        pb.cyl(0.75, 0.75, 1.5, 10, { pos: [x - side * 1.5, h + 1.4, tz], color: 0x8f969c });
        for (const [ax, az] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) pb.box(0.07, 0.7, 0.07, { pos: [x - side * 1.5 + ax, h + 0.45, tz + az], color: 0x3a3a3e });
      }
      const cols = Math.max(2, Math.floor((w - 1) / 1.9));
      for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
        const wy = 5.2 + f * 3.1, wz = zc - ((cols - 1) * 1.9) / 2 + c * 1.9, lit = rng() < 0.36;
        if (lit) win.box(0.05, 1.25, 1.05, { pos: [side * 7.68, wy, wz], color: new THREE.Color(rng.pick(LIT)).multiplyScalar(0.55 + rng() * 0.5) });
        else pb.box(0.05, 1.25, 1.05, { pos: [side * 7.68, wy, wz], color: 0x1a2028 });
        if (rng() > 0.6) pb.box(0.45, 0.4, 0.7, { pos: [side * 7.45, wy - 0.95, wz + 0.2], color: 0x8a8f96 });   // air conditioner
        if (rng() > 0.7) pb.box(0.5, 0.06, 1.5, { pos: [side * 7.4, wy - 0.7, wz], color: 0x2a2a30 });           // window grille shelf
      }
      z += w;
    }
  }
  // the cross streets that close both ends of the lane
  for (const [z, face] of [[from - 4, 1], [to + 4, -1]]) {
    pb.box(46, 11, 8, { pos: [0, 5.5, z - face * 4], color: 0x34323c });
    for (let i = 0; i < 44; i++) {
      const wx = -19 + (i % 11) * 3.8, wy = 2.2 + Math.floor(i / 11) * 2.6;
      if (rng() < 0.4) win.box(1.3, 1.3, 0.05, { pos: [wx, wy, z + face * 0.03], color: new THREE.Color(rng.pick(LIT)).multiplyScalar(0.45 + rng() * 0.4) });
    }
  }

  // the gate: red posts, two beams, a little tiled roof
  const gate = { z: gateZ, lanterns: [], sign: [0, 4.72, gateZ + 0.2] };
  for (const sx of [-1, 1]) {
    pb.box(0.34, 5.4, 0.34, { pos: [sx * 4.1, 2.7, gateZ], color: 0x9a1c18 });
    pb.box(0.5, 0.5, 0.5, { pos: [sx * 4.1, 0.25, gateZ], color: 0x6a6660 });
  }
  pb.box(9.4, 0.3, 0.3, { pos: [0, 5.25, gateZ], color: 0x9a1c18 });
  pb.box(8.6, 0.24, 0.26, { pos: [0, 4.15, gateZ], color: 0x9a1c18 });
  pb.box(3.9, 0.95, 0.12, { pos: [0, 4.72, gateZ], color: 0x3a1210 });
  pb.box(10.2, 0.14, 1.1, { pos: [0, 5.55, gateZ], color: 0x2f4a48 });
  pb.box(9.6, 0.2, 0.5, { pos: [0, 5.72, gateZ], color: 0x375652 });
  pb.box(9.0, 0.16, 0.16, { pos: [0, 5.9, gateZ], color: 0x1f302e });
  for (let i = 0; i < 6; i++) gate.lanterns.push([-3.1 + i * 1.24 + (i > 2 ? 0 : 0), 4.02, gateZ + 0.05]);

  // utility poles with sagging wires
  const poleZ = [];
  for (let z = from + 4; z <= to; z += 10) poleZ.push(z);
  for (const side of [-1, 1]) {
    poleZ.forEach((z, i) => {
      const x = side * 7.15;
      pb.cyl(0.09, 0.12, 8, 7, { pos: [x, 4, z], color: 0x5a5a5e });
      pb.box(1.5, 0.08, 0.08, { pos: [x, 7.5, z], color: 0x3a3a3e });
      pb.box(1.1, 0.07, 0.07, { pos: [x, 6.9, z], color: 0x3a3a3e });
      if ((i + (side > 0 ? 1 : 0)) % 2 === 0) pb.cyl(0.3, 0.3, 0.8, 9, { pos: [x - side * 0.4, 6.3, z], color: 0x6a6f76 });   // transformer
      if (i) for (const [ox, oy] of [[-0.65, 7.55], [0.65, 7.55], [0.45, 6.95]]) {
        const z0 = poleZ[i - 1], seg = 6;
        for (let s = 0; s < seg; s++) {
          const u0 = s / seg, u1 = (s + 1) / seg, sag = (u) => 0.45 * 4 * u * (1 - u);
          wires.push(x + ox, oy - sag(u0), z0 + (z - z0) * u0, x + ox, oy - sag(u1), z0 + (z - z0) * u1);
        }
      }
    });
  }

  // parked scooters, stacked crates, a dashed line down each side of the lane
  const paint = [0xc4342c, 0x2f62b0, 0xd8d2c4, 0x2a2a2e, 0xd9a22e, 0x3f8a6a];
  const parked = lowPower ? [[-3.2, gateZ + 2.2, 0.3], [3.4, gateZ + 2.6, -0.4]] : [[-3.2, gateZ + 2.2, 0.3], [-2.3, gateZ + 2.4, 0.2], [3.4, gateZ + 2.6, -0.4], [2.5, gateZ + 2.2, -0.2], [6.3, 13.2, 1.5], [-6.4, -16, 1.7]];
  parked.forEach(([x, z, yaw], i) => scooter(pb, x, z, yaw, paint[i % paint.length]));
  for (let i = 0; i < (lowPower ? 5 : 10); i++) {
    const side = i % 2 ? 1 : -1, z = from + 12 + rng() * (to - from - 16), n = 1 + Math.floor(rng() * 3);
    for (let j = 0; j < n; j++) pb.box(0.6, 0.32, 0.42, { pos: [side * (6.9 + rng() * 0.2), 0.16 + j * 0.32, z], rot: [0, rng() * 0.3, 0], color: rng.pick([0x2f62b0, 0xc9a45a, 0x8a6a4a, 0xd9482a]) });
  }
  for (const sx of [-1, 1]) for (let z = from + 2; z < to; z += 3) pb.box(0.12, 0.01, 1.6, { pos: [sx * 3.25, 0.006, z], color: 0x8a7a3a });

  const solid = pb.build(paintMaterial({ roughness: 0.9 }), { shadows: false });
  solid.name = 'StreetAndBuildings';
  group.add(solid);
  const lit = win.build(new THREE.MeshBasicMaterial({ vertexColors: true, fog: true }), { shadows: false });
  lit.name = 'LitWindows';
  group.add(lit);
  const lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)), new THREE.LineBasicMaterial({ color: 0x08080c, fog: true }));
  lines.name = 'OverheadWires';
  group.add(lines);
  group.userData.gate = gate;
  return group;
}
