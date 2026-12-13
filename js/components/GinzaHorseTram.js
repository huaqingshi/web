// GinzaHorseTram — a horse-drawn tramcar of the 1880s: a small clerestory-roofed car with open
// end platforms and lamp-lit windows, a driver and a conductor, drawn by two trotting horses.
// It rolls along one track and reappears at the start when it reaches the end.
//   x       : the centre line of its track         dir : -1 runs toward -Z, +1 toward +Z
//   z0 / z1 : the two ends of the run (z0 > z1)    speed : metres a second     start : 0..1 along the run
//   color / cream : paint of the lower panels and the window band
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { figureGeometry, setGaitAttribute, addGait, gaitTime } from './GinzaFigures.js';

const GAUGE = 1.372;

function carGeometry(color, cream) {
  const pb = new PartBuilder(), IRON = 0x1b1a18, ROOF = 0x3a3832, WOOD = 0x4a3524;
  const L = 4.6, W = 2.0, F = 0.72;                                   // body length, width, floor height
  pb.box(W - 0.3, 0.22, L + 1.7, { pos: [0, F - 0.12, 0], color: IRON });                              // underframe
  pb.box(W, 0.1, L + 1.8, { pos: [0, F, 0], color: WOOD });                                           // floor and platforms
  for (const s of [-1, 1]) {
    pb.box(0.06, 0.82, L, { pos: [s * W / 2, F + 0.46, 0], color });                                  // lower side panels
    pb.box(0.06, 0.24, L, { pos: [s * W / 2, F + 1.74, 0], color: cream });                           // letter board
    for (let i = 0; i <= 6; i++) pb.box(0.07, 0.78, 0.07, { pos: [s * W / 2, F + 1.24, -L / 2 + (i * L) / 6], color: cream }); // window posts
    pb.box(W, 0.9, 0.05, { pos: [0, F + 0.5, s * (L / 2 + 0.86)], color });                           // dash panels
    pb.box(W, 1.82, 0.06, { pos: [0, F + 0.95, s * L / 2], color: cream });                           // end bulkheads
    pb.box(0.62, 1.6, 0.08, { pos: [0, F + 0.85, s * L / 2], color: WOOD });                          //   with a door
    for (const e of [-1, 1]) pb.cyl(0.025, 0.025, 1.9, 5, { pos: [e * (W / 2 - 0.05), F + 0.95, s * (L / 2 + 0.84)], color: IRON }); // platform stanchions
    pb.box(0.34, 0.05, 0.5, { pos: [s * (W / 2 + 0.16), F - 0.3, L / 2 + 0.45], color: IRON });       // steps
    pb.box(0.34, 0.05, 0.5, { pos: [s * (W / 2 + 0.16), F - 0.3, -L / 2 - 0.45], color: IRON });
    for (const e of [-1, 1]) pb.cyl(0.36, 0.36, 0.09, 10, { pos: [s * GAUGE / 2, 0.36, e * 1.0], rot: [0, 0, Math.PI / 2], color: IRON }); // wheels
  }
  pb.box(W + 0.24, 0.09, L + 1.95, { pos: [0, F + 1.92, 0], color: ROOF });                           // roof
  pb.box(1.0, 0.2, L - 0.2, { pos: [0, F + 2.06, 0], color: cream });                                 // clerestory
  pb.box(1.16, 0.06, L, { pos: [0, F + 2.18, 0], color: ROOF });
  pb.add(figureGeometry('western', { coat: 0x1c2233, hat: 0x1c2233 }), { pos: [0.3, F + 0.05, L / 2 + 0.45] });      // driver, reins in hand
  pb.add(figureGeometry('western', { coat: 0x1c2233, hat: 0x1c2233 }), { pos: [-0.4, F + 0.05, -L / 2 - 0.45], rot: [0, Math.PI, 0] }); // conductor
  pb.box(0.05, 0.05, 2.6, { pos: [0, 0.82, L / 2 + 2.1], color: WOOD });                              // draw pole
  for (const hx of [-0.4, 0.4]) for (const s of [-1, 1]) pb.box(0.025, 0.025, 2.0, { pos: [hx + s * 0.27, 1.1, 4.1], rot: [0.1, 0, 0], color: 0x1a1612 }); // traces
  return pb.geometry();
}

function windowGeometry() {
  const pb = new PartBuilder(), L = 4.6, W = 2.0, F = 0.72;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) pb.box(0.03, 0.7, L / 6 - 0.1, { pos: [s * (W / 2 - 0.01), F + 1.24, -L / 2 + ((i + 0.5) * L) / 6] });
    for (const e of [-1, 1]) pb.box(0.5, 0.6, 0.03, { pos: [e * 0.64, F + 1.32, s * (L / 2 + 0.01)] });
  }
  pb.box(0.16, 0.2, 0.12, { pos: [0, 1.5, L / 2 + 0.92] });                                           // head lamp on the dash
  return pb.geometry();
}

function horseGeometry(coat, dark) {
  const pb = new PartBuilder();
  pb.box(0.46, 0.56, 1.45, { pos: [0, 1.22, 0], color: coat });                                       // barrel
  pb.sphere(0.3, { pos: [0, 1.24, -0.62], scale: [0.86, 1, 1], color: coat }, 6, 4);                  // quarters
  pb.sphere(0.28, { pos: [0, 1.22, 0.62], scale: [0.86, 1.05, 1], color: coat }, 6, 4);               // chest
  pb.box(0.24, 0.8, 0.36, { pos: [0, 1.72, 0.9], rot: [0.62, 0, 0], color: coat });                   // neck
  pb.box(0.2, 0.25, 0.56, { pos: [0, 2.02, 1.3], rot: [0.55, 0, 0], color: coat });                   // head
  pb.box(0.05, 0.62, 0.12, { pos: [0, 1.98, 0.74], rot: [0.62, 0, 0], color: dark });                 // mane
  for (const s of [-1, 1]) pb.cone(0.04, 0.12, 4, { pos: [s * 0.07, 2.2, 1.12], color: dark });       // ears
  pb.cyl(0.035, 0.07, 0.72, 5, { pos: [0, 1.05, -0.92], rot: [-0.25, 0, 0], color: dark });           // tail
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    pb.cyl(0.075, 0.05, 0.98, 5, { pos: [sx * 0.15, 0.49, sz * 0.55], color: coat });                 // legs
    pb.cyl(0.058, 0.062, 0.1, 5, { pos: [sx * 0.15, 0.05, sz * 0.55], color: dark });
  }
  pb.add(new THREE.TorusGeometry(0.3, 0.05, 4, 10), { pos: [0, 1.36, 0.72], rot: [0.5, 0, 0], color: 0x1a1612 }); // collar
  const g = pb.geometry();
  // trot: diagonal pairs of legs swing together
  return setGaitAttribute(g, (x, y, z) => (y < 0.95 ? (0.95 - y) * 0.42 * Math.sign(x) * Math.sign(z) : 0));
}

export function createHorseTram({ x = -1.9, dir = -1, z0 = 95, z1 = -190, speed = 2.7, start = 0.4, y = 0.02, color = 0x1f4a3a, cream = 0xe2d6b4 } = {}) {
  const group = new THREE.Group();
  group.name = 'HorseTram';
  const car = new THREE.Mesh(carGeometry(color, cream), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  const glass = new THREE.Mesh(windowGeometry(), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.2, 0.62) }));
  const horseMat = addGait(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), { speed: 10 });
  const pair = mergeGeometries([horseGeometry(0x5a3a24, 0x1c1410).translate(-0.4, 0, 0), horseGeometry(0x3a2a20, 0x120e0c).translate(0.4, 0, 0)], false);
  const horses = new THREE.Mesh(pair, horseMat);
  horses.position.z = 4.6 / 2 + 2.3;
  group.add(car, glass, horses);
  group.rotation.y = dir > 0 ? 0 : Math.PI;
  let z = z0 + (z1 - z0) * (dir > 0 ? 1 - start : start);
  group.position.set(x, y, z);
  group.userData.update = (t, dt) => {
    gaitTime.value = t;
    z += dir * speed * dt;
    if (z > z0) z = z1; else if (z < z1) z = z0;
    group.position.z = z;
    horses.position.y = Math.abs(Math.sin(t * 10)) * 0.035;
    car.rotation.z = Math.sin(t * 2.3) * 0.006;                       // a slight roll on the rails
  };
  return group;
}
