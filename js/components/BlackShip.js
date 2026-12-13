// BlackShip — a mid-19th-century side-wheel steam frigate, like the "black ships" (黒船)
// Commodore Perry brought to Edo Bay in 1853. Bow points toward +X.
import * as THREE from 'three';
import { PartBuilder, hullGeometry } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { createPlume, createGlow } from '../core/atmosphere.js';
import { waveHeightAt } from './Water.js';

export function createBlackShip({ length = 44, beam = 8, smoke = true, lights = true, waveHeight = 0.6, flag = true } = {}) {
  const group = new THREE.Group();
  group.name = 'BlackShip';
  const ship = new THREE.Group(); // inner group does the rocking
  group.add(ship);

  const hull = hullGeometry({
    length, beam, depth: 5, bowTaper: 0.42, sternTaper: 0.2, sternFull: 0.55, bowSheer: 1.5, sternSheer: 1.1,
    colorAt: (v) => (v < 0.34 ? 0x4a2019 : v > 0.72 && v < 0.82 ? 0xd8d2c4 : 0x16161a), deckColor: 0x5c4834,
  });
  const hullMesh = new THREE.Mesh(hull.geometry, paintMaterial({ roughness: 0.7, side: THREE.DoubleSide }));
  hullMesh.position.y = 2.6; // freeboard: deck sits this far above the waterline amidships
  hullMesh.castShadow = hullMesh.receiveShadow = true;
  ship.add(hullMesh);
  const deckY = (t) => 2.6 + hull.deckAt(t);

  const pb = new PartBuilder();
  const BLACK = 0x16161a, WOOD = 0x6b4a32, CREAM = 0xd9cfb8;
  // bulwarks + deckhouse
  pb.box(length * 0.22, 1.5, beam * 0.42, { pos: [-length * 0.06, deckY(0.44) + 0.75, 0], color: 0x3a2c24 });
  pb.box(length * 0.1, 1.2, beam * 0.5, { pos: [-length * 0.36, deckY(0.14) + 0.6, 0], color: 0x3a2c24 });
  // funnel
  pb.cyl(0.95, 1.05, 9, 12, { pos: [length * 0.02, deckY(0.52) + 4.5, 0], color: BLACK });
  pb.cyl(1.05, 1.05, 0.4, 12, { pos: [length * 0.02, deckY(0.52) + 8.9, 0], color: 0x2a2a30 });
  // paddle boxes
  for (const s of [-1, 1]) {
    const g = new THREE.CylinderGeometry(3.3, 3.3, 1.5, 18, 1, false, 0, Math.PI);
    pb.add(g, { pos: [length * 0.02, 1.9, s * (beam / 2 + 0.55)], rot: [Math.PI / 2, 0, Math.PI / 2], color: BLACK });
    pb.box(6.6, 0.25, 1.6, { pos: [length * 0.02, 1.9, s * (beam / 2 + 0.55)], color: 0x3a2c24 });
    for (let k = 0; k < 5; k++) pb.box(0.14, 3.1, 0.1, { pos: [length * 0.02, 1.9, s * (beam / 2 + 1.32)], rot: [0, 0, (k * Math.PI) / 5 - Math.PI / 2 + 0.31], color: 0xb8922f });
  }
  // masts, yards, furled sails, bowsprit
  const masts = [[0.8, 21], [0.36, 24], [0.14, 18]];
  const rig = [];
  for (const [t, h] of masts) {
    const x = hull.xAt(t), y = deckY(t);
    pb.cyl(0.14, 0.3, h, 7, { pos: [x, y + h / 2, 0], color: WOOD });
    [[0.5, 0.36], [0.72, 0.27], [0.9, 0.18]].forEach(([f, w]) => {
      pb.cyl(0.09, 0.09, length * w, 5, { pos: [x, y + h * f, 0], rot: [Math.PI / 2, 0, 0], color: WOOD });
      pb.cyl(0.24, 0.24, length * w * 0.86, 6, { pos: [x, y + h * f + 0.26, 0], rot: [Math.PI / 2, 0, 0], color: CREAM });
    });
    for (const s of [-1, 1]) rig.push(x, y + h * 0.9, 0, x - 1.5, y + 0.2, s * hull.halfBeamAt(t) * 0.95, x, y + h * 0.9, 0, x + 1.5, y + 0.2, s * hull.halfBeamAt(t) * 0.95);
  }
  const bow = hull.xAt(1), by = deckY(1);
  pb.cyl(0.1, 0.2, 9, 6, { pos: [bow + 3.4, by + 1.1, 0], rot: [0, 0, -Math.PI / 2 + 0.26], color: WOOD });
  // stays between mastheads, bow and stern
  const tops = masts.map(([t, h]) => [hull.xAt(t), deckY(t) + h * 0.98]);
  rig.push(bow + 7.6, by + 2.2, 0, tops[0][0], tops[0][1], 0, tops[0][0], tops[0][1], 0, tops[1][0], tops[1][1], 0, tops[1][0], tops[1][1], 0, tops[2][0], tops[2][1], 0, tops[2][0], tops[2][1], 0, hull.xAt(0), deckY(0) + 1, 0);
  rig.push(bow + 5, by + 1.6, 0, tops[0][0], tops[0][1] * 0.72, 0);
  ship.add(pb.build(paintMaterial({ roughness: 0.75 })));
  const lines = new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(rig, 3)),
    new THREE.LineBasicMaterial({ color: 0x1a1614, transparent: true, opacity: 0.75 }),
  );
  ship.add(lines);

  if (flag) { // ensign at the stern
    const c = document.createElement('canvas'); c.width = 64; c.height = 40;
    const g = c.getContext('2d');
    for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#f2ede2' : '#b2332d'; g.fillRect(0, (i * 40) / 13, 64, 40 / 13 + 0.5); }
    g.fillStyle = '#27365f'; g.fillRect(0, 0, 27, 21.5);
    g.fillStyle = '#f2ede2'; for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) g.fillRect(3 + x * 4, 3 + y * 5, 1.5, 1.5);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const fg = new THREE.PlaneGeometry(3.4, 2.1, 8, 1);
    const fm = new THREE.Mesh(fg, new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide }));
    fm.position.set(hull.xAt(0) - 1.9, deckY(0) + 5.6, 0);
    const base = fg.attributes.position.array.slice();
    fm.userData.update = (t) => {
      const p = fg.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = base[i * 3]; p.setZ(i, Math.sin(x * 2.2 - t * 5) * 0.16 * (1.7 - x) * 0.5); }
      p.needsUpdate = true;
    };
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 7, 5), new THREE.MeshLambertMaterial({ color: WOOD }));
    pole.position.set(hull.xAt(0) - 0.1, deckY(0) + 3.4, 0);
    ship.add(fm, pole);
  }
  if (lights) {
    for (const [t, y] of [[0.14, 1.6], [0.46, 1.9], [0.8, 1.2]]) {
      const h = createGlow(0xffc070, 3.2, 0.7);
      h.position.set(hull.xAt(t), deckY(t) + y, 0);
      ship.add(h);
    }
  }
  if (smoke) {
    const plume = createPlume({ count: 90, color: 0x2a2a30, size: 9, opacity: 0.42, rise: 20, spread: 2.4, rate: 0.06, wind: [-26, 2, 6] });
    plume.position.set(length * 0.02, deckY(0.52) + 9.2, 0);
    ship.add(plume);
  }

  // rock gently on the water (reads the same waves as Water.js)
  const seed = Math.random() * 10;
  group.userData.update = (t) => {
    const x = group.position.x, z = group.position.z;
    ship.position.y = waveHeightAt(x, z, t, waveHeight) * 0.5;
    ship.rotation.x = Math.sin(t * 0.7 + seed) * 0.022;
    ship.rotation.z = Math.sin(t * 0.5 + seed * 2) * 0.012;
  };
  return group;
}
