// DmzConferenceRow — the row of low conference huts that sit astride the Military Demarcation Line
// at Panmunjom, with the concrete kerb that marks the line between them: raked gravel on the
// southern side, sand on the northern.
//
//   createDmzConferenceRow({ huts: ['grey', 'blue', 'blue', 'blue', 'grey'], spacing: 11 })
//
// The row runs along X and is centred on the origin; the line itself is z = 0, +Z is south.
//   huts     one entry per hut, 'blue' (UN Command) or 'grey' (Korean People's Army)
//   length / width / height : size of one hut       lit : index of the hut with its lights on (-1 = none)
//   apron    how far the gravel and the sand reach to either side of the line
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { cached, makeCanvas, canvasTexture } from '../core/textures.js';
import { makeRng } from '../core/rng.js';

// A fine speckle that is multiplied over the gravel and the sand.
function speckleTexture() {
  return cached('dmz-speckle', () => {
    const s = 128, c = makeCanvas(s), g = c.getContext('2d'), rng = makeRng(8);
    g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 2600; i++) {
      const v = 150 + Math.floor(rng() * 105);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(rng() * s, rng() * s, 1 + rng() * 1.6, 1 + rng() * 1.6);
    }
    return canvasTexture(c);
  });
}

export function createDmzConferenceRow({
  huts = ['grey', 'blue', 'blue', 'blue', 'grey'], spacing = 11, length = 17, width = 5.6, height = 3.3,
  blue = 0x4d9fe8, blueRoof = 0x3b7fc4, grey = 0xc6ccd0, greyRoof = 0x959ca3,
  gravel = 0xa3a29c, sand = 0xe6c98c, kerb = 0xc2bfb4, apron = 17, lit = 2,
} = {}) {
  const group = new THREE.Group();
  group.name = 'DmzConferenceRow';
  const pb = new PartBuilder(), glow = new PartBuilder();
  const n = huts.length, x0 = -((n - 1) * spacing) / 2, base = 0.4, top = base + height;
  const GLASS = 0x1d2a36, FRAME = 0xf0f0ec, CONCRETE = 0xa9a79f;

  huts.forEach((kind, i) => {
    const x = x0 + i * spacing, wall = kind === 'blue' ? blue : grey, roof = kind === 'blue' ? blueRoof : greyRoof;
    pb.box(width + 0.4, base, length + 0.4, { pos: [x, base / 2, 0], color: CONCRETE });
    pb.box(width, height, length, { pos: [x, base + height / 2, 0], color: wall });
    // shallow gable roof: an eave slab and a low triangular prism with its ridge along the hut
    pb.box(width + 1.0, 0.16, length + 1.0, { pos: [x, top + 0.08, 0], color: FRAME });
    const rise = 0.8, sx = (width / 2 + 0.42) / 0.866, sy = rise / 1.5;
    const prism = new THREE.CylinderGeometry(1, 1, length + 0.9, 3).toNonIndexed();
    prism.computeVertexNormals();                                             // flat faces, so each slope takes the light evenly
    pb.add(prism, { pos: [x, top + 0.16 + sy * 0.5, 0], rot: [-Math.PI / 2, 0, 0], scale: [sx, 1, sy], color: roof });
    // windows down both long sides
    const wins = 5, isLit = i === lit;
    for (let w = 0; w < wins; w++) {
      const z = ((w + 0.5) / wins - 0.5) * (length - 2.2);
      for (const s of [-1, 1]) {
        pb.box(0.08, 1.45, 1.9, { pos: [x + s * (width / 2 + 0.02), base + 1.95, z], color: FRAME });
        (isLit ? glow : pb).box(0.1, 1.15, 1.6, { pos: [x + s * (width / 2 + 0.04), base + 1.95, z], color: isLit ? new THREE.Color(1.1, 0.6, 0.2) : GLASS });
      }
    }
    // a door, a step and a small canopy at each end
    for (const s of [-1, 1]) {
      const z = s * (length / 2);
      pb.box(1.25, 2.2, 0.1, { pos: [x, base + 1.1, z + s * 0.04], color: FRAME });
      pb.box(0.6, 0.7, 0.12, { pos: [x, base + 1.6, z + s * 0.06], color: GLASS });
      pb.box(2.2, 0.2, 1.0, { pos: [x, 0.1, z + s * 0.7], color: CONCRETE });
      pb.box(2.0, 0.2, 0.7, { pos: [x, 0.3, z + s * 0.55], color: CONCRETE });
      pb.box(2.1, 0.1, 1.1, { pos: [x, base + 2.5, z + s * 0.5], color: roof });
    }
    // air-conditioning units and a conduit on the west wall
    pb.box(0.5, 0.7, 0.9, { pos: [x - width / 2 - 0.28, base + 0.5, length * 0.38], color: 0x8f9499 });
    pb.box(0.5, 0.7, 0.9, { pos: [x - width / 2 - 0.28, base + 0.5, -length * 0.38], color: 0x8f9499 });
  });

  // the kerb: a low concrete slab on the line, between the huts and a little beyond them
  for (let i = -1; i < n; i++) {
    const a = i < 0 ? x0 - width / 2 - 6 : x0 + i * spacing + width / 2;
    const b = i === n - 1 ? a + 6 : x0 + (i + 1) * spacing - width / 2;
    pb.box(b - a, 0.16, 0.5, { pos: [(a + b) / 2, 0.08, 0], color: kerb });
  }
  const mesh = pb.build(paintMaterial({ roughness: 0.8 }));
  group.add(mesh);
  if (!glow.empty) group.add(new THREE.Mesh(glow.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: true })));

  // gravel to the south, sand to the north
  const span = (n - 1) * spacing + width + 14, tex = speckleTexture();
  const ground = (color, z) => {
    const map = tex.clone(); map.needsUpdate = true; map.repeat.set(span / 5, apron / 5);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(span, apron), new THREE.MeshStandardMaterial({ color, map, roughness: 1 }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(0, 0.03, z);
    m.receiveShadow = true;
    group.add(m);
  };
  ground(gravel, apron / 2);
  ground(sand, -apron / 2);
  return group;
}
