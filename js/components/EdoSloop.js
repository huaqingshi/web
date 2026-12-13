// EdoSloop — a three-masted sailing sloop-of-war of the 1850s (no engine), like the two
// that accompanied Perry's steamers in 1853. Black hull with a white gun strake, sails furled
// at anchor, ensign at the stern. Bow points +X; it rocks on the same waves as Water.js.
import * as THREE from 'three';
import { PartBuilder, hullGeometry } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { makeCanvas, canvasTexture, cached } from '../core/textures.js';
import { waveHeightAt } from './Water.js';

function ensignTexture() {
  return cached('edo:ensign', () => {
    const c = makeCanvas(64, 40), g = c.getContext('2d');
    for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#f2ede2' : '#b2332d'; g.fillRect(0, (i * 40) / 13, 64, 40 / 13 + 0.5); }
    g.fillStyle = '#27365f'; g.fillRect(0, 0, 27, 21.5);
    g.fillStyle = '#f2ede2'; for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) g.fillRect(3 + x * 4, 3 + y * 5, 1.5, 1.5);
    return canvasTexture(c, { wrap: false });
  });
}

export function createEdoSloop({
  length = 38, beam = 8.4, guns = 9, flag = true, waveHeight = 0.5, seed = Math.random() * 10,
} = {}) {
  const group = new THREE.Group();
  group.name = 'EdoSloop';
  const ship = new THREE.Group();
  group.add(ship);
  const FREEBOARD = 2.9, BLACK = 0x101014, WOOD = 0x6b4a32, CREAM = 0xd9cfb8;

  const hull = hullGeometry({
    length, beam, depth: 5, ring: 12, bowTaper: 0.4, sternTaper: 0.22, sternFull: 0.6, bowSheer: 1.5, sternSheer: 1.2,
    colorAt: (v) => (v < 0.3 ? 0x5a3a26 : v > 0.8 && v < 0.9 ? 0xd8d2c4 : BLACK), deckColor: 0x5e4a38,
  });
  const hullMesh = new THREE.Mesh(hull.geometry, paintMaterial({ roughness: 0.93, side: THREE.DoubleSide }));
  hullMesh.position.y = FREEBOARD;
  hullMesh.castShadow = hullMesh.receiveShadow = true;
  ship.add(hullMesh);
  const deckY = (t) => FREEBOARD + hull.deckAt(t);

  const pb = new PartBuilder(), rig = [];
  // gun ports along the white strake
  for (const s of [-1, 1]) for (let i = 0; i < guns; i++) {
    const t = 0.2 + (i / (guns - 1)) * 0.56;
    pb.box(0.7, 0.5, 0.14, { pos: [hull.xAt(t), deckY(t) - 1.0, s * (hull.halfBeamAt(t) * 0.975)], color: 0x0c0c0e });
  }
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { // bulwarks
    const t = 0.1 + (i / 11) * 0.76, t2 = t + 0.76 / 11, x0 = hull.xAt(t), x1 = hull.xAt(t2), z0 = hull.halfBeamAt(t) * 0.97, z1 = hull.halfBeamAt(t2) * 0.97;
    pb.box(Math.hypot(x1 - x0, z1 - z0) + 0.1, 1.0, 0.16, { pos: [(x0 + x1) / 2, (deckY(t) + deckY(t2)) / 2 + 0.45, s * (z0 + z1) / 2], rot: [0, -s * Math.atan2(z1 - z0, x1 - x0), 0], color: BLACK });
  }
  pb.box(length * 0.12, 1.1, beam * 0.5, { pos: [hull.xAt(0.12), deckY(0.12) + 0.55, 0], color: 0x3a2c24 }); // quarterdeck house
  for (const t of [0.4, 0.6]) pb.box(2.6, 0.5, 1.8, { pos: [hull.xAt(t), deckY(t) + 0.25, 0], color: 0x3a2c24 }); // hatches
  // masts with tops, yards and furled sails
  const masts = [[0.8, 25], [0.48, 29], [0.18, 21]];
  for (const [t, h] of masts) {
    const x = hull.xAt(t), y = deckY(t);
    pb.cyl(0.13, 0.32, h, 7, { pos: [x, y + h / 2, 0], color: WOOD });
    pb.box(1.5, 0.14, 2.3, { pos: [x, y + h * 0.42, 0], color: 0x2a211c }); // fighting top
    [[0.4, 0.38], [0.64, 0.3], [0.84, 0.21]].forEach(([f, w]) => {
      pb.cyl(0.085, 0.085, length * w, 5, { pos: [x, y + h * f, 0], rot: [Math.PI / 2, 0, 0], color: WOOD });
      pb.cyl(0.25, 0.25, length * w * 0.84, 6, { pos: [x, y + h * f + 0.27, 0], rot: [Math.PI / 2, 0, 0], color: CREAM });
    });
    for (const s of [-1, 1]) for (const dx of [-1.8, 0, 1.8]) rig.push(x, y + h * 0.42, 0, x + dx, y + 0.2, s * hull.halfBeamAt(t) * 0.96); // shrouds
    for (const s of [-1, 1]) rig.push(x, y + h * 0.84, 0, x - 0.8, y + h * 0.42, s * 1.1);
  }
  const bow = hull.xAt(1), by = deckY(1);
  pb.cyl(0.09, 0.2, 10, 6, { pos: [bow + 3.8, by + 1.2, 0], rot: [0, 0, -Math.PI / 2 + 0.24], color: WOOD }); // bowsprit
  pb.cyl(0.07, 0.07, 6, 5, { pos: [hull.xAt(0.16) - 2.8, deckY(0.18) + 6.2, 0], rot: [0, 0, 1.05], color: WOOD }); // spanker gaff
  const tops = masts.map(([t, h]) => [hull.xAt(t), deckY(t) + h * 0.97]);
  rig.push(bow + 8.5, by + 2.3, 0, tops[0][0], tops[0][1], 0, tops[0][0], tops[0][1], 0, tops[1][0], tops[1][1], 0, tops[1][0], tops[1][1], 0, tops[2][0], tops[2][1], 0, tops[2][0], tops[2][1], 0, hull.xAt(0), deckY(0) + 1, 0);
  rig.push(bow + 5.5, by + 1.7, 0, tops[0][0], tops[0][1] * 0.7, 0, bow + 2, by + 1, 0, tops[0][0], tops[0][1] * 0.45, 0);
  const parts = pb.build(paintMaterial({ roughness: 0.75 }));
  ship.add(parts);
  ship.add(new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(rig, 3)),
    new THREE.LineBasicMaterial({ color: 0x1a1614, transparent: true, opacity: 0.7 }),
  ));

  if (flag) {
    const fg = new THREE.PlaneGeometry(3.6, 2.2, 8, 1);
    const fm = new THREE.Mesh(fg, new THREE.MeshLambertMaterial({ map: ensignTexture(), side: THREE.DoubleSide }));
    fm.position.set(hull.xAt(0) - 2.2, deckY(0) + 7.6, 0);
    const base = fg.attributes.position.array.slice();
    fm.userData.update = (t) => {
      const p = fg.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = base[i * 3]; p.setZ(i, Math.sin(x * 2.2 - t * 4.4 + seed) * 0.16 * (1.8 - x) * 0.5); }
      p.needsUpdate = true;
    };
    ship.add(fm);
  }

  group.userData.update = (t) => {
    const x = group.position.x, z = group.position.z;
    ship.position.y = waveHeightAt(x, z, t, waveHeight) * 0.5;
    ship.rotation.x = Math.sin(t * 0.75 + seed) * 0.03;
    ship.rotation.z = Math.sin(t * 0.52 + seed * 2) * 0.014;
  };
  group.userData.mastTop = FREEBOARD + 29;
  return group;
}
