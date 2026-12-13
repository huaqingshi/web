// GinzaBackdrop — what lies behind the brick fronts: the lamp-lit windows of the old low city,
// scattered as warm points of light over the rooftops. One draw call.
// (The roofs themselves are a createCastleTown() from CastleTown.js, placed by the scene.)
//   areas : [{ x0, x1, z0, z1 }] rectangles to scatter lights in      count : how many lights
//   y     : [min, max] height of the lights       color / size : look of each light
import * as THREE from 'three';
import { makeRng } from '../core/rng.js';
import { glowTexture } from '../core/textures.js';

export function createTownLights({ areas = [], count = 140, y = [1.2, 3.2], color = 0xffb060, size = 2.2, seed = 9 } = {}) {
  const rng = makeRng(seed), pos = [], col = [], c = new THREE.Color(color);
  for (let i = 0; i < count && areas.length; i++) {
    const a = areas[i % areas.length], k = rng.range(0.45, 1);
    pos.push(rng.range(a.x0, a.x1), rng.range(y[0], y[1]), rng.range(a.z0, a.z1));
    col.push(c.r * k, c.g * k * rng.range(0.85, 1), c.b * k * rng.range(0.6, 1));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ map: glowTexture(), size, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, fog: true });
  const pts = new THREE.Points(geo, mat);
  pts.name = 'TownLights';
  pts.frustumCulled = false;
  pts.renderOrder = 15;
  return pts;
}
