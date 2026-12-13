// CityLights — hundreds of tiny lantern / window glows drawn in one call (no real lights,
// so they cost almost nothing). Pass a list of positions:
//   createCityLights([[x, y, z], ...], { color: 0xffb060, size: 2 })
import * as THREE from 'three';
import { glowTexture } from '../core/textures.js';

export function createCityLights(points, { color = 0xffb060, size = 2, opacity = 0.9, twinkle = 0.12 } = {}) {
  const pos = new Float32Array(points.length * 3);
  points.forEach((p, i) => pos.set(p, i * 3));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    map: glowTexture(), color, size, sizeAttenuation: true, transparent: true, opacity,
    depthWrite: false, blending: THREE.AdditiveBlending, fog: true,
  });
  const lights = new THREE.Points(geo, mat);
  lights.name = 'CityLights';
  lights.renderOrder = 14;
  if (twinkle) lights.userData.update = (t) => { mat.opacity = opacity * (1 - twinkle * (0.5 + 0.5 * Math.sin(t * 2.3) * Math.sin(t * 0.71))); };
  return lights;
}
