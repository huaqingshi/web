// TeaIncense — a small bronze incense burner with one stick alight and a thin thread of smoke.
//
//   createTeaIncense({ smoke: true, color: 0x6b5a3a })
//
// Scale: 1 unit = 10 cm, like the rest of the tea-table set. The burner sits on y = 0.
// Two draw calls (burner + ember) plus one small particle cloud for the smoke.
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial, glowMaterial } from '../core/materials.js';
import { createPlume } from '../core/atmosphere.js';

export function createTeaIncense({ smoke = true, color = 0x6b5a3a, count = 22 } = {}) {
  const group = new THREE.Group();
  group.name = 'TeaIncense';
  const pb = new PartBuilder();
  for (let i = 0; i < 3; i++) {                                   // three little feet
    const a = (i / 3) * Math.PI * 2;
    pb.cyl(0.05, 0.035, 0.12, 6, { pos: [Math.cos(a) * 0.24, 0.06, Math.sin(a) * 0.24], color });
  }
  pb.cyl(0.36, 0.26, 0.3, 14, { pos: [0, 0.26, 0], color });
  pb.cyl(0.39, 0.39, 0.04, 14, { pos: [0, 0.42, 0], color: 0x8a7648 });
  pb.cyl(0.33, 0.33, 0.02, 14, { pos: [0, 0.43, 0], color: 0xb9b2a6 });                 // ash
  pb.cyl(0.008, 0.008, 1.15, 4, { pos: [0.03, 1.0, 0], rot: [0, 0, -0.05], color: 0x5a3a2a });   // the stick
  const mesh = pb.build(paintMaterial({ roughness: 0.45, metalness: 0.55 }));
  group.add(mesh);
  const tip = new THREE.Vector3(0.06, 1.58, 0);
  const ember = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 5), glowMaterial(0xff6a2a, 2.2));
  ember.position.copy(tip);
  ember.userData.update = (t) => { ember.scale.setScalar(1 + 0.25 * Math.sin(t * 2.3)); };   // the tip breathes
  group.add(ember);
  if (smoke) {
    const thread = createPlume({ count, color: 0xe9e2ea, size: 0.8, opacity: 0.3, rise: 7, spread: 0.2, rate: 0.07, wind: [0.6, 0, 0.2], seed: 14 });
    thread.position.copy(tip);
    group.add(thread);
  }
  return group;
}
