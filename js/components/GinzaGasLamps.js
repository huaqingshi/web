// GinzaGasLamps — cast-iron gas street lamps, and the lamplighter who lights them at dusk.
// All lamps together are four draw calls: iron posts, glass lanterns, soft halos, and pools
// of light on the pavement. Each lamp can be lit or dark, and fades up when lit.
//
//   const lamps = createGasLamps({ lamps: [[x, z], ...], dark: [0, 1] });   // indices still unlit
//   lamps.userData.setLit(i, true)       light (or put out) one lamp
//   lamps.userData.level[i]              0..1 brightness, for driving a real light from the scene
//
//   createLamplighter({ lamps, x, from, to, order: [i, ...] })
//     a man with a lighting pole who walks along Z from `from` to `to` at lamp-post line `x`,
//     stopping at each lamp listed in `order` to light it.
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { glowTexture } from '../core/textures.js';
import { figureGeometry, addGait, gaitTime } from './GinzaFigures.js';

function postGeometry(h, iron) {
  const pb = new PartBuilder(), hi = new THREE.Color(iron).multiplyScalar(1.5);
  pb.cyl(0.15, 0.2, 0.5, 8, { pos: [0, 0.25, 0], color: iron });
  pb.cyl(0.1, 0.13, 0.5, 8, { pos: [0, 0.75, 0], color: hi });
  pb.cyl(0.05, 0.075, h - 1.55, 6, { pos: [0, 1 + (h - 1.55) / 2, 0], color: iron });
  pb.cyl(0.09, 0.06, 0.12, 6, { pos: [0, h - 0.5, 0], color: hi });
  pb.box(0.72, 0.04, 0.04, { pos: [0, h - 0.72, 0], color: iron });                // the bar the lamplighter's ladder rests on
  pb.cyl(0.17, 0.05, 0.1, 4, { pos: [0, h - 0.4, 0], rot: [0, Math.PI / 4, 0], color: iron });
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pb.box(0.022, 0.5, 0.022, { pos: [sx * 0.15, h - 0.1, sz * 0.15], rot: [sz * -0.2, 0, sx * 0.2], color: iron }); // cage
  pb.cyl(0.05, 0.3, 0.16, 4, { pos: [0, h + 0.22, 0], rot: [0, Math.PI / 4, 0], color: iron });   // cap
  pb.sphere(0.045, { pos: [0, h + 0.34, 0], color: hi }, 5, 4);
  return pb.geometry();
}

export function createGasLamps({
  lamps = [], dark = [], height = 4.2, y = 0.18, iron = 0x1c2622, glow = 0xffc878, off = 0x2a3440,
  haloSize = 6.5, pool = 13, poolStrength = 0.9, fade = 1.4,
} = {}) {
  const group = new THREE.Group();
  group.name = 'GasLamps';
  const n = lamps.length;
  const level = new Float32Array(n).fill(1), goal = new Float32Array(n).fill(1);
  for (const i of dark) { level[i] = 0; goal[i] = 0; }

  const posts = new THREE.InstancedMesh(postGeometry(height, iron), new THREE.MeshLambertMaterial({ vertexColors: true }), n);
  const glassGeo = new THREE.CylinderGeometry(0.25, 0.14, 0.46, 4).rotateY(Math.PI / 4);
  const glass = new THREE.InstancedMesh(glassGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), n);
  const poolGeo = new THREE.PlaneGeometry(pool, pool).rotateX(-Math.PI / 2);
  const pools = new THREE.InstancedMesh(poolGeo, new THREE.MeshBasicMaterial({
    map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true,
  }), n);
  const m = new THREE.Matrix4(), halo = new Float32Array(n * 3), haloCol = new Float32Array(n * 3);
  lamps.forEach(([x, z], i) => {
    posts.setMatrixAt(i, m.makeTranslation(x, y, z));
    glass.setMatrixAt(i, m.makeTranslation(x, y + height - 0.08, z));
    pools.setMatrixAt(i, m.makeTranslation(x, y + 0.05, z));
    halo.set([x, y + height - 0.05, z], i * 3);
  });
  const haloGeo = new THREE.BufferGeometry();
  haloGeo.setAttribute('position', new THREE.BufferAttribute(halo, 3));
  haloGeo.setAttribute('color', new THREE.BufferAttribute(haloCol, 3));
  const haloMat = new THREE.PointsMaterial({
    map: glowTexture(), size: haloSize, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: 0.85,
    depthWrite: false, blending: THREE.AdditiveBlending, fog: true,
  });
  const halos = new THREE.Points(haloGeo, haloMat);
  halos.renderOrder = 16; pools.renderOrder = 4;
  for (const o of [posts, glass, pools, halos]) { o.frustumCulled = false; group.add(o); }

  const cOn = new THREE.Color(glow), cOff = new THREE.Color(off), c = new THREE.Color();
  const paint = (i) => {
    const k = level[i];
    glass.setColorAt(i, c.copy(cOff).lerp(c.clone().setRGB(cOn.r * 2.3, cOn.g * 2.0, cOn.b * 1.6), k));
    pools.setColorAt(i, c.copy(cOn).multiplyScalar(k * poolStrength));
    haloCol.set([cOn.r * k, cOn.g * k, cOn.b * k], i * 3);
  };
  const flush = () => { glass.instanceColor.needsUpdate = true; pools.instanceColor.needsUpdate = true; haloGeo.attributes.color.needsUpdate = true; };
  for (let i = 0; i < n; i++) paint(i);
  flush();

  group.userData.level = level;
  group.userData.positions = lamps;
  group.userData.height = height + y;
  group.userData.setLit = (i, on = true) => { goal[i] = on ? 1 : 0; };
  group.userData.update = (t, dt) => {
    let changed = false;
    for (let i = 0; i < n; i++) {
      if (level[i] === goal[i]) continue;
      const step = dt / fade;
      level[i] = goal[i] > level[i] ? Math.min(goal[i], level[i] + step) : Math.max(goal[i], level[i] - step);
      paint(i); changed = true;
    }
    if (changed) flush();
    haloMat.opacity = 0.8 + 0.05 * Math.sin(t * 5.3) + 0.03 * Math.sin(t * 11.7 + 1);   // the gas flame is never quite steady
  };
  return group;
}

export function createLamplighter({ lamps, x = -8.4, from = -20, to = 80, order = [], speed = 1.5, pause = 3.2, side = 1, y = 0.18 } = {}) {
  const group = new THREE.Group();
  group.name = 'Lamplighter';
  const walking = addGait(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), { speed: 8 });
  const still = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const man = new THREE.Mesh(figureGeometry('worker', { coat: 0x2a3a5c, hat: 0x26282c }), walking);
  const pb = new PartBuilder();
  pb.cyl(0.018, 0.018, 3.5, 5, { pos: [0, 1.75, 0], color: 0x5a4630 });
  const pole = pb.build(new THREE.MeshLambertMaterial({ vertexColors: true }), { shadows: false });
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.6, 0.7) }));
  flame.position.y = 3.5;
  pole.add(flame);
  group.add(man, pole);
  const dir = Math.sign(to - from) || 1, pos = lamps.userData.positions, reach = -side * dir;   // which way (local x) the post lies
  const stops = order.map((i) => ({ i, z: pos[i][1] }));
  let z = from, next = 0, wait = 0, done = false;
  group.position.set(x + side * 0.55, y, z);
  group.rotation.y = dir > 0 ? 0 : Math.PI;
  const carry = () => { pole.position.set(0.22, 0.45, 0.2); pole.rotation.set(-0.5, 0, 0); man.material = walking; };
  carry();
  group.userData.update = (t, dt) => {
    gaitTime.value = t;
    if (done) return;
    if (wait > 0) {                                    // standing at a lamp, pole raised to the burner
      wait -= dt;
      if (wait <= pause * 0.45) lamps.userData.setLit(stops[next - 1].i, true);
      if (wait <= 0) carry();
      return;
    }
    z += dir * speed * dt;
    group.position.z = z;
    group.position.y = y + Math.abs(Math.sin(t * 8)) * 0.02;
    if (next < stops.length && (stops[next].z - z) * dir <= 0.1) {
      next++; wait = pause;
      man.material = still;
      pole.position.set(reach * 0.2, lamps.userData.height - y - 3.55, 0.1);
      pole.rotation.set(0, 0, -reach * 0.1);
      group.position.y = y;
    }
    if ((to - z) * dir <= 0) { done = true; group.visible = false; }
  };
  return group;
}
