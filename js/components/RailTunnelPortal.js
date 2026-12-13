// RailTunnelPortal — the mouth of a hand-drilled granite tunnel: a rough rock face, a timber frame,
// a dark bore with lantern light deep inside, and the spoil and tools of the men working it.
// The opening faces +X; the roadbed is at y = 0. Stand it against a cliff.
//
//   createRailTunnelPortal({ width: 5.4, height: 6.6, light: true })
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { createGlow } from '../core/atmosphere.js';
import { makeCanvas, canvasTexture, cached } from '../core/textures.js';
import { makeRng } from '../core/rng.js';

function boreTexture() { // looking into the tunnel: black rock, warm light on the floor and far wall
  return cached('rail-tunnel-bore', () => {
    const c = makeCanvas(128), g = c.getContext('2d');
    g.fillStyle = '#060507'; g.fillRect(0, 0, 128, 128);
    const r = g.createRadialGradient(64, 96, 2, 64, 88, 70);
    r.addColorStop(0, 'rgba(255,190,110,1)'); r.addColorStop(0.25, 'rgba(230,120,50,0.75)'); r.addColorStop(0.6, 'rgba(120,45,20,0.3)'); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(0,0,0,0.55)'; // timber sets receding into the dark
    for (const [x, w] of [[30, 5], [93, 5]]) g.fillRect(x, 20, w, 108);
    g.fillRect(30, 20, 68, 5);
    return canvasTexture(c, { wrap: false });
  });
}

export function createRailTunnelPortal({
  width = 5.4, height = 6.6,
  faceWidth = 22, faceHeight = 15,     // size of the rock face around the opening
  rock = 0x6d7280, light = true, seed = 14,
} = {}) {
  const group = new THREE.Group();
  group.name = 'RailTunnelPortal';
  const rng = makeRng(seed);
  const pb = new PartBuilder();
  const hw = width / 2;
  const tone = (k = 1) => new THREE.Color(rock).multiplyScalar(k * rng.range(0.82, 1.12));

  // the face: slabs left, right and above the opening, then loose blocks to break the outline
  pb.box(2.4, faceHeight, (faceWidth - width) / 2, { pos: [-1.5, faceHeight / 2 - 1, -(hw + (faceWidth - width) / 4)], color: tone(0.9) });
  pb.box(2.4, faceHeight, (faceWidth - width) / 2, { pos: [-1.5, faceHeight / 2 - 1, hw + (faceWidth - width) / 4], color: tone(0.9) });
  pb.box(2.4, faceHeight - height, width + 0.4, { pos: [-1.5, height + (faceHeight - height) / 2 - 1, 0], color: tone(0.85) });
  for (let i = 0; i < 9; i++) { // boulders along the top edge and at the corners
    const z = -faceWidth / 2 + (i / 8) * faceWidth, s = rng.range(1.8, 2.8);
    pb.add(new THREE.DodecahedronGeometry(1, 0), { pos: [-1.6 + rng.range(-0.4, 0.4), faceHeight - 1.6 + rng.range(-0.8, 0.5), z], rot: [rng() * 3, rng() * 3, rng() * 3], scale: [s, s * 0.8, s * 1.15], color: tone() });
    pb.add(new THREE.SphereGeometry(1, 7, 4), { pos: [-1.6, faceHeight - 0.2, z], scale: [s * 0.9, 0.45, s], color: 0xe8eef7 });
  }
  for (const k of [-1, 1]) for (let j = 0; j < 3; j++) {
    const s = rng.range(1.7, 2.5);
    pb.add(new THREE.DodecahedronGeometry(1, 0), { pos: [-1.3, 1 + j * (faceHeight - 3) / 2.4, k * (faceWidth / 2 + rng.range(-0.3, 0.6))], rot: [rng() * 3, rng() * 3, rng() * 3], scale: [s, s * 1.1, s], color: tone() });
  }
  for (let i = 0; i < 26; i++) {
    const a = rng() * Math.PI, r = rng.range(hw + 1.2, faceWidth / 2);
    const z = Math.cos(a) * r, y = Math.max(0.4, Math.sin(a) * (height + rng.range(0.5, faceHeight - height - 2)));
    const s = rng.range(1.2, 2.6);
    pb.add(new THREE.DodecahedronGeometry(1, 0), { pos: [-0.5 + rng.range(-0.5, 0.6), y, z], rot: [rng() * 3, rng() * 3, rng() * 3], scale: [s * 0.8, s, s * 1.1], color: tone() });
    if (rng() < 0.5) pb.add(new THREE.SphereGeometry(1, 7, 4), { pos: [-0.3, y + s * 0.8, z], scale: [s * 0.7, 0.35, s * 0.9], color: 0xe8eef7 }); // snow caught on a ledge
  }
  // timber frame
  const wood = 0x5a4332;
  pb.box(0.45, height, 0.45, { pos: [0.2, height / 2, -hw - 0.05], color: wood });
  pb.box(0.45, height, 0.45, { pos: [0.2, height / 2, hw + 0.05], color: wood });
  pb.box(0.5, 0.5, width + 1.4, { pos: [0.2, height + 0.2, 0], color: wood });
  pb.box(0.3, 0.3, 1.9, { pos: [0.2, height - 0.75, -hw + 0.75], rot: [Math.PI / 4, 0, 0], color: wood });
  pb.box(0.3, 0.3, 1.9, { pos: [0.2, height - 0.75, hw - 0.75], rot: [-Math.PI / 4, 0, 0], color: wood });
  pb.box(1.0, 0.3, width + 2, { pos: [0.2, height + 0.6, 0], color: 0xe8eef7 }); // snow on the lintel
  // spoil heap, a hand cart, drill steels and a powder keg
  for (let i = 0; i < 14; i++) {
    const s = rng.range(0.35, 0.9);
    pb.add(new THREE.DodecahedronGeometry(1, 0), { pos: [rng.range(1.5, 5.5), s * 0.4, hw + rng.range(1.4, 4.6)], rot: [rng() * 3, rng() * 3, 0], scale: [s, s * 0.7, s], color: tone(1.05) });
  }
  pb.box(1.7, 0.7, 1.05, { pos: [3.2, 0.95, -hw - 1.6], color: 0x6a4e38 });
  pb.cyl(0.5, 0.5, 0.1, 10, { pos: [3.2, 0.5, -hw - 1.02], rot: [Math.PI / 2, 0, 0], color: 0x3a2f28 });
  pb.cyl(0.5, 0.5, 0.1, 10, { pos: [3.2, 0.5, -hw - 2.18], rot: [Math.PI / 2, 0, 0], color: 0x3a2f28 });
  pb.box(1.5, 0.08, 0.08, { pos: [4.6, 1.05, -hw - 1.25], rot: [0, 0, -0.25], color: 0x6a4e38 });
  pb.box(1.5, 0.08, 0.08, { pos: [4.6, 1.05, -hw - 1.95], rot: [0, 0, -0.25], color: 0x6a4e38 });
  for (let i = 0; i < 4; i++) pb.cyl(0.035, 0.035, 2.2, 5, { pos: [1.2, 1.05, hw + 0.75 + i * 0.12], rot: [0, 0, 0.12 + i * 0.03], color: 0x3c3e44 });
  group.add(pb.build(paintMaterial({ roughness: 1, flatShading: true })));

  // the bore: an unlit picture set a little way in, so the opening always reads as depth
  const bore = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: boreTexture(), fog: false }));
  bore.rotation.y = Math.PI / 2;
  bore.position.set(-0.28, height / 2, 0);
  group.add(bore);

  const halo = createGlow(0xff9a4a, 7, 0.5);
  halo.position.set(0.4, 1.8, 0);
  group.add(halo);
  if (light) {
    const pl = new THREE.PointLight(0xff9440, 70, 30, 2);
    pl.position.set(2.2, 2.4, 0);
    group.add(pl);
    group.userData.update = (t) => { pl.intensity = 70 * (0.86 + 0.14 * Math.sin(t * 7.3) * Math.sin(t * 2.9 + 1)); };
  }
  return group;
}
