// ShrineToriiTunnel — dozens of vermilion gates packed along a path (as at Fushimi Inari),
// drawn as ONE InstancedMesh, plus small hanging lights inside the tunnel.
//   sample: pathSampler() from ShrineSteps.js
//   spans:  [[from, to], ...] stretches of the path (0..1) covered by gates
import * as THREE from 'three';
import { toriiGeometry } from './Torii.js';
import { paintMaterial } from '../core/materials.js';
import { glowTexture } from '../core/textures.js';
import { makeRng } from '../core/rng.js';

export function createShrineToriiTunnel({
  sample, spans = [[0.16, 0.46], [0.54, 0.86]], spacing = 1.55, width = 3.9, height = 4.4,
  color = 0xd23a1c, lightEvery = 5, lightColor = 0xffb060, seed = 11,
  selfGlow = 0.55,  // how much the paint keeps its colour in the dark (0 = none)
  poolSize = 13, poolOpacity = 0.2, // soft warm haze around each hanging light (0 = off)
} = {}) {
  const group = new THREE.Group();
  group.name = 'ShrineToriiTunnel';
  const rng = makeRng(seed);

  const places = [];
  for (const [a, b] of spans) {
    const count = Math.max(2, Math.round(((b - a) * sample.total) / spacing));
    for (let i = 0; i < count; i++) places.push(sample(a + ((b - a) * i) / (count - 1)));
  }

  const gates = new THREE.InstancedMesh(toriiGeometry({ width, height, color }), paintMaterial({ roughness: 0.55, emissive: new THREE.Color(color).multiplyScalar(0.3), emissiveIntensity: selfGlow }), places.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  const lights = [];
  places.forEach((s, i) => {
    const k = rng.range(0.93, 1.09);
    q.setFromAxisAngle(up, s.yaw + rng.range(-0.035, 0.035));
    m.compose(new THREE.Vector3(s.p.x, s.p.y - 0.12, s.p.z), q, new THREE.Vector3(k, k * rng.range(0.97, 1.05), k));
    gates.setMatrixAt(i, m);
    const fade = rng.range(0.78, 1.12); // some gates are freshly painted, some weathered
    gates.setColorAt(i, c.setRGB(fade, fade * rng.range(0.9, 1), fade * rng.range(0.85, 1)));
    if (i % lightEvery === 2) lights.push(s.p.x, s.p.y + height * 0.8, s.p.z);
  });
  gates.instanceMatrix.needsUpdate = true;
  gates.instanceColor.needsUpdate = true;
  gates.castShadow = gates.receiveShadow = true;
  gates.computeBoundingSphere();
  group.add(gates);

  // small lanterns hanging under the lintels: glowing points, no real lights
  if (lights.length) {
    const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lights, 3));
    const mat = new THREE.PointsMaterial({
      map: glowTexture(), color: lightColor, size: 2.6, sizeAttenuation: true, transparent: true, opacity: 0.9,
      depthWrite: false, blending: THREE.AdditiveBlending, fog: true,
    });
    const pts = new THREE.Points(geo, mat);
    pts.renderOrder = 16;
    pts.userData.update = (t) => { mat.opacity = 0.8 + 0.12 * Math.sin(t * 2.3) + 0.06 * Math.sin(t * 7.1); };
    group.add(pts);
    if (poolSize > 0 && poolOpacity > 0) {
      const haze = new THREE.Points(geo, new THREE.PointsMaterial({
        map: glowTexture(), color: lightColor, size: poolSize, sizeAttenuation: true, transparent: true, opacity: poolOpacity,
        depthWrite: false, blending: THREE.AdditiveBlending, fog: true,
      }));
      haze.renderOrder = 15;
      group.add(haze);
    }
  }
  group.userData.places = places;
  group.userData.count = places.length;
  return group;
}
