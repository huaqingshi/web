// GinzaRickshaw — jinrikisha: a two-wheeled chair with a folding hood, a passenger, a paper
// lantern, and a runner between the shafts. All rickshaws together are three draw calls
// (bodies, turning wheels, lanterns); they run up and down the roadway and wrap at the ends.
//   lanes : [{ x, dir }] lines along Z to run on (dir -1 runs toward -Z)
//   count : number of rickshaws        z0 / z1 : the two ends of the run (z0 > z1)
//   speed : [min, max] metres a second
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { makeRng } from '../core/rng.js';
import { figureGeometry, setGaitAttribute, addGait, gaitTime } from './GinzaFigures.js';

const WHEEL_R = 0.62, TRACK = 0.56;

function bodyGeometry() {
  const pb = new PartBuilder(), BLACK = 0x15130f, RED = 0x7a1f1a, WOOD = 0x2a1c12;
  pb.box(0.8, 0.1, 0.62, { pos: [0, 0.86, -0.05], color: BLACK });                                   // seat
  pb.box(0.8, 0.26, 0.6, { pos: [0, 0.7, -0.05], color: RED });
  pb.box(0.8, 0.62, 0.06, { pos: [0, 1.2, -0.36], rot: [-0.12, 0, 0], color: BLACK });               // back
  for (const s of [-1, 1]) pb.box(0.05, 0.3, 0.6, { pos: [s * 0.4, 1.02, -0.05], color: BLACK });     // arm rests
  const hood = new THREE.CylinderGeometry(0.47, 0.47, 0.84, 7, 1, true, Math.PI * 0.38, Math.PI * 0.62);          // folding hood over the passenger's head
  pb.add(hood, { pos: [0, 1.42, -0.06], rot: [0, 0, Math.PI / 2], color: BLACK });
  pb.box(0.7, 0.05, 0.42, { pos: [0, 0.5, 0.42], rot: [0.35, 0, 0], color: WOOD });                  // footboard
  pb.cyl(0.03, 0.03, TRACK * 2, 5, { pos: [0, WHEEL_R, 0], rot: [0, 0, Math.PI / 2], color: BLACK }); // axle
  for (const s of [-1, 1]) pb.box(0.045, 0.045, 2.15, { pos: [s * 0.36, 0.86, 1.32], rot: [-0.1, 0, 0], color: WOOD }); // shafts
  pb.box(0.78, 0.045, 0.045, { pos: [0, 0.965, 2.36], color: WOOD });
  pb.add(figureGeometry('kimono', { robe: 0x5a5f78, coat: 0x2c2f3a, hat: 0x1d1a18 }), { pos: [0, 0.34, -0.02], scale: 0.9 });  // passenger
  pb.add(figureGeometry('worker'), { pos: [0, 0.02, 1.9], rot: [0.2, 0, 0] });                        // runner
  const g = pb.geometry();
  // only the runner's legs move
  return setGaitAttribute(g, (x, y, z) => (z > 1.45 && y < 0.8 && Math.abs(x) > 0.015 ? (0.8 - y) * 0.42 * Math.sign(x) : 0));
}

function wheelGeometry() {
  const pb = new PartBuilder(), BLACK = 0x17140f;
  pb.add(new THREE.TorusGeometry(WHEEL_R, 0.022, 4, 16), { rot: [0, Math.PI / 2, 0], color: BLACK });
  for (let i = 0; i < 4; i++) pb.box(0.018, WHEEL_R * 2, 0.022, { rot: [(i / 4) * Math.PI, 0, 0], color: 0x3a2a1c });
  pb.cyl(0.06, 0.06, 0.1, 6, { rot: [0, 0, Math.PI / 2], color: BLACK });
  return pb.geometry();
}

export function createRickshaws({ lanes = [{ x: -4.6, dir: -1 }, { x: 4.6, dir: 1 }], count = 5, z0 = 90, z1 = -175, speed = [2.5, 3.3], y = 0, seed = 17 } = {}) {
  const group = new THREE.Group();
  group.name = 'Rickshaws';
  const rng = makeRng(seed);
  const cars = [];
  for (let i = 0; i < count; i++) {
    const lane = lanes[i % lanes.length];
    cars.push({ x: lane.x + rng.range(-0.5, 0.5), dir: lane.dir, z: z1 + ((i + rng.range(0.1, 0.9)) / count) * (z0 - z1), v: rng.range(speed[0], speed[1]), roll: rng() * 6 });
  }
  const bodyGeo = bodyGeometry();
  const walk = new Float32Array(count * 2);
  cars.forEach((c, i) => { walk[i * 2] = 1; walk[i * 2 + 1] = rng() * 6.28; });
  bodyGeo.setAttribute('aWalk', new THREE.InstancedBufferAttribute(walk, 2));
  const lambert = () => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
  const bodies = new THREE.InstancedMesh(bodyGeo, addGait(lambert(), { speed: 11, instanced: true }), count);
  const wheels = new THREE.InstancedMesh(wheelGeometry(), lambert(), count * 2);
  const lamps = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.075, 0.075, 0.22, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.5, 0.75) }), count);
  for (const mesh of [bodies, wheels, lamps]) { mesh.frustumCulled = false; group.add(mesh); }

  const m = new THREE.Matrix4(), w = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const place = () => {
    cars.forEach((c, i) => {
      q.setFromAxisAngle(up, c.dir > 0 ? 0 : Math.PI);
      m.compose(p.set(c.x, y, c.z), q, one);
      bodies.setMatrixAt(i, m);
      for (let s = 0; s < 2; s++) {
        w.makeRotationX(c.roll).setPosition((s ? 1 : -1) * TRACK, WHEEL_R, 0);
        wheels.setMatrixAt(i * 2 + s, w.premultiply(m));
      }
      w.makeTranslation(0.36, 0.72, 2.2);
      lamps.setMatrixAt(i, w.premultiply(m));
    });
    bodies.instanceMatrix.needsUpdate = wheels.instanceMatrix.needsUpdate = lamps.instanceMatrix.needsUpdate = true;
  };
  place();
  group.userData.update = (t, dt) => {
    gaitTime.value = t;
    for (const c of cars) {
      c.z += c.dir * c.v * dt;
      c.roll += (c.v * dt) / WHEEL_R;
      if (c.z > z0) c.z = z1; else if (c.z < z1) c.z = z0;
    }
    place();
  };
  return group;
}
