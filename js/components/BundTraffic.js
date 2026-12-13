// BundTraffic — trams and motor cars gliding along the waterfront road at night: dark boxes
// with lit windows and headlights. 3 draw calls for all vehicles.
//   lanes: [{ z, dir: 1 | -1, kind: 'tram' | 'car', count, speed }]   (they drive along X and wrap round)
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { glowTexture } from '../core/textures.js';
import { makeRng } from '../core/rng.js';

function tramGeometry() {
  const pb = new PartBuilder(), GREEN = 0x1c3a2c, CREAM = 0x5a543f, LIT = 0xffd990, ROOF = 0x15161a;
  pb.box(9, 1.1, 2.2, { pos: [0, 0.95, 0], color: GREEN });
  pb.box(9, 1.2, 2.2, { pos: [0, 2.1, 0], color: CREAM });
  pb.box(8.2, 0.8, 2.26, { pos: [0, 2.15, 0], color: LIT });   // the lit window band
  pb.box(9.04, 0.8, 1.8, { pos: [0, 2.15, 0], color: LIT });      // ...and the end windows
  pb.box(9.3, 0.22, 2.4, { pos: [0, 2.8, 0], color: ROOF });
  pb.box(7.5, 0.4, 1.9, { pos: [0, 0.3, 0], color: ROOF });
  pb.cyl(0.03, 0.03, 3.4, 4, { pos: [-1.2, 4.1, 0], rot: [0, 0, 0.75], color: ROOF }); // trolley pole
  return pb.geometry();
}
function carGeometry() {
  const pb = new PartBuilder(), BODY = 0x121318;
  pb.box(4.2, 0.9, 1.7, { pos: [0, 0.75, 0], color: BODY });
  pb.box(2.1, 0.8, 1.55, { pos: [-0.4, 1.55, 0], color: 0x0c0d10 });
  pb.box(2.14, 0.42, 1.4, { pos: [-0.4, 1.6, 0], color: 0x3a3420 }); // faintly lit cabin
  pb.box(1.5, 0.3, 1.5, { pos: [1.5, 1.2, 0], color: BODY });
  return pb.geometry();
}

export function createBundTraffic({
  lanes = [], y = 2.5, range = [-200, 200], headlight = 0xffe2a8, seed = 12,
} = {}) {
  const group = new THREE.Group();
  group.name = 'BundTraffic';
  const rng = makeRng(seed), span = range[1] - range[0];
  const all = [];
  for (const lane of lanes) {
    const { z, dir = 1, kind = 'car', count = 3, speed = kind === 'tram' ? 5 : 9 } = lane;
    for (let i = 0; i < count; i++) all.push({ kind, z, dir, speed: speed * rng.range(0.85, 1.2), offset: ((i + rng.range(0.1, 0.9)) / count) * span });
  }
  const trams = all.filter((v) => v.kind === 'tram'), cars = all.filter((v) => v.kind !== 'tram');
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: true });
  const meshes = [[trams, tramGeometry()], [cars, carGeometry()]].filter(([list]) => list.length).map(([list, geo]) => {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    im.frustumCulled = false;
    group.add(im);
    return [list, im];
  });

  const lampPos = new Float32Array(all.length * 3);
  const lampGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(lampPos, 3));
  const lamps = new THREE.Points(lampGeo, new THREE.PointsMaterial({
    map: glowTexture(), color: headlight, size: 5, sizeAttenuation: true, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, fog: true,
  }));
  lamps.frustumCulled = false;
  lamps.renderOrder = 14;
  group.add(lamps);

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  const place = (t) => {
    let k = 0;
    for (const [list, im] of meshes) {
      list.forEach((v, i) => {
        const along = (((v.offset + t * v.speed) % span) + span) % span;
        const x = v.dir > 0 ? range[0] + along : range[1] - along;
        q.setFromAxisAngle(up, v.dir > 0 ? 0 : Math.PI);
        im.setMatrixAt(i, m.compose(p.set(x, y, v.z), q, one));
        const front = (v.kind === 'tram' ? 4.7 : 2.3) * v.dir;
        lampPos[k * 3] = x + front; lampPos[k * 3 + 1] = y + (v.kind === 'tram' ? 1.2 : 0.9); lampPos[k * 3 + 2] = v.z;
        k++;
      });
      im.instanceMatrix.needsUpdate = true;
    }
    lampGeo.attributes.position.needsUpdate = true;
  };
  place(0);
  group.userData.update = (t) => place(t);
  return group;
}
