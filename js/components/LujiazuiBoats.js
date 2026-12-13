// LujiazuiBoats — evening traffic on the Huangpu: sightseeing boats outlined in coloured LEDs
// and long, low sand barges, all sliding along the river (X axis) and wrapping round at the ends.
// 5 draw calls for the whole fleet (2 hull shapes, 2 sets of lights, 1 glow on the water).
//   createLujiazuiBoats({ boats: [{ kind: 'cruise' | 'barge', x, z, dir: 1 | -1, speed, color, scale }], range: [x0, x1] })
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { glowTexture } from '../core/textures.js';

function cruiseParts() {
  const hull = new PartBuilder(), lights = new PartBuilder(), W = new THREE.Color(1.5, 1.5, 1.5), WARM = new THREE.Color(1.5, 1.15, 0.7);
  hull.box(12, 1.1, 2.8, { pos: [0, 0.35, 0], color: 0x1a2236 });
  hull.box(2.4, 1.1, 2.0, { pos: [6.4, 0.35, 0], rot: [0, Math.PI / 4, 0], scale: [1, 1, 0.99], color: 0x1a2236 });        // bow
  hull.box(10, 0.9, 2.5, { pos: [-0.4, 1.35, 0], color: 0xd8d4c8 });
  hull.box(7.4, 0.85, 2.2, { pos: [-1.0, 2.22, 0], color: 0xd0ccc0 });
  hull.box(8.2, 0.1, 2.6, { pos: [-1.0, 2.7, 0], color: 0x2a3040 });
  hull.box(1.0, 0.9, 0.8, { pos: [-3.2, 3.2, 0], color: 0x3a3040 });                                                   // funnel
  for (const s of [-1, 1]) {
    lights.box(9.6, 0.36, 0.04, { pos: [-0.4, 1.42, s * 1.27], color: WARM });                                           // saloon windows
    lights.box(7.0, 0.34, 0.04, { pos: [-1.0, 2.28, s * 1.12], color: WARM });
    lights.box(12.2, 0.08, 0.05, { pos: [0, 0.92, s * 1.42], color: W });                                                 // LED outline — tinted per boat
    lights.box(8.3, 0.08, 0.05, { pos: [-1.0, 2.78, s * 1.31], color: W });
  }
  lights.box(0.06, 0.08, 2.6, { pos: [3.1, 2.78, 0], color: W });
  lights.box(0.06, 0.08, 2.6, { pos: [-5.1, 2.78, 0], color: W });
  lights.box(0.1, 1.6, 0.1, { pos: [1.5, 3.5, 0], color: W });                                                           // mast
  return [hull.geometry(), lights.geometry()];
}
function bargeParts() {
  const hull = new PartBuilder(), lights = new PartBuilder();
  hull.box(17, 0.9, 3.2, { pos: [0, 0.2, 0], color: 0x15181f });
  hull.box(2.6, 0.9, 2.3, { pos: [8.6, 0.2, 0], rot: [0, Math.PI / 4, 0], color: 0x15181f });
  for (let i = 0; i < 3; i++) hull.cone(1.5, 1.1, 5, { pos: [4.5 - i * 3.6, 1.1, 0], scale: [1.3, 1, 0.9], color: 0x5a5040 }); // heaps of sand
  hull.box(2.4, 1.7, 2.4, { pos: [-6.6, 1.5, 0], color: 0x3a4450 });                                                   // wheelhouse
  hull.box(2.8, 0.12, 2.8, { pos: [-6.6, 2.4, 0], color: 0x20242c });
  lights.box(0.05, 0.5, 1.6, { pos: [-5.38, 1.8, 0], color: new THREE.Color(1.5, 1.1, 0.6) });
  for (const s of [-1, 1]) lights.box(1.4, 0.5, 0.05, { pos: [-6.6, 1.8, s * 1.22], color: new THREE.Color(1.4, 1.0, 0.55) });
  lights.box(0.18, 0.18, 0.18, { pos: [8.2, 1.0, 0.9], color: new THREE.Color(0.2, 1.6, 0.4) });                         // starboard green
  lights.box(0.18, 0.18, 0.18, { pos: [8.2, 1.0, -0.9], color: new THREE.Color(1.8, 0.15, 0.1) });                       // port red
  lights.box(0.16, 0.16, 0.16, { pos: [-6.6, 3.6, 0], color: new THREE.Color(1.6, 1.6, 1.6) });
  lights.box(0.05, 1.1, 0.05, { pos: [-6.6, 3.0, 0], color: new THREE.Color(0.2, 0.2, 0.22) });
  return [hull.geometry(), lights.geometry()];
}

export function createLujiazuiBoats({ boats = [], range = [-320, 320], level = 0 } = {}) {
  const group = new THREE.Group();
  group.name = 'LujiazuiBoats';
  const hullMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const lightMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: true });
  const kinds = { cruise: cruiseParts, barge: bargeParts }, sets = [], span = range[1] - range[0];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();

  for (const kind of Object.keys(kinds)) {
    const list = boats.filter((b) => (b.kind ?? 'cruise') === kind);
    if (!list.length) continue;
    const [hg, lg] = kinds[kind]();
    const hulls = new THREE.InstancedMesh(hg, hullMat, list.length), lamps = new THREE.InstancedMesh(lg, lightMat, list.length);
    list.forEach((b, i) => { hulls.setColorAt(i, c.set(0xffffff)); lamps.setColorAt(i, c.set(kind === 'cruise' ? b.color ?? 0xff8ad0 : 0xffffff)); });
    hulls.frustumCulled = lamps.frustumCulled = false;
    group.add(hulls, lamps);
    sets.push({ list, hulls, lamps });
  }
  // a soft smear of each boat's light on the water
  const lit = boats.filter((b) => (b.kind ?? 'cruise') === 'cruise');
  const smear = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({
    map: glowTexture(), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, fog: true,
  }), Math.max(1, lit.length));
  smear.count = lit.length;
  lit.forEach((b, i) => smear.setColorAt(i, c.set(b.color ?? 0xff8ad0)));
  smear.frustumCulled = false;
  smear.renderOrder = 5;
  group.add(smear);

  const xOf = (b, t) => range[0] + ((((b.x - range[0] + (b.dir ?? 1) * (b.speed ?? 4) * t) % span) + span) % span);
  group.userData.update = (t) => {
    for (const set of sets) {
      set.list.forEach((b, i) => {
        const k = b.scale ?? 1;
        q.setFromAxisAngle(up, (b.dir ?? 1) > 0 ? 0 : Math.PI);
        p.set(xOf(b, t), level + 0.1 + Math.sin(t * 0.9 + i * 2.1) * 0.05, b.z);
        m.compose(p, q, s.set(k, k, k));
        set.hulls.setMatrixAt(i, m); set.lamps.setMatrixAt(i, m);
      });
      set.hulls.instanceMatrix.needsUpdate = set.lamps.instanceMatrix.needsUpdate = true;
    }
    q.identity();
    lit.forEach((b, i) => { const k = b.scale ?? 1; m.compose(p.set(xOf(b, t), level + 0.3, b.z + 3.5 * k), q, s.set(17 * k, 1, 11 * k)); smear.setMatrixAt(i, m); });
    smear.instanceMatrix.needsUpdate = true;
  };
  group.userData.update(0);
  return group;
}
