// FujiMountain — a stylised Mount Fuji for the far distance: the long concave slopes, a notched
// summit and a ragged snow cap. It ignores scene fog; instead its base fades into `haze`
// (use the scene's fog / horizon colour) so it seems to float above the morning mist,
// as in a woodblock print. Light and shade are painted in from `sunDir`.
import * as THREE from 'three';
import { fbm2, smoothstep } from '../core/rng.js';

export function createFujiMountain({
  height = 170, radius = 420, color = 0x6f7fa6, snow = 0xfff1ea, shade = 0x55648f,
  haze = 0xd8c2bc, hazeTop = 0.42,      // how far up the mountain the haze reaches (0..1)
  snowLine = 0.62, sunDir = new THREE.Vector3(0.5, 0.3, 0.8), sunColor = 0xffc9a8,
  segments = 72, rings = 26, seed = 14,
} = {}) {
  const pos = [], col = [], idx = [];
  const cBase = new THREE.Color(color), cSnow = new THREE.Color(snow), cShade = new THREE.Color(shade), cHaze = new THREE.Color(haze), cSun = new THREE.Color(sunColor);
  const sun = sunDir.clone().normalize(), c = new THREE.Color(), n = new THREE.Vector3();
  // profile: radius as a function of height (0 = base, 1 = summit). Concave, with a small flat crater rim.
  const profile = (k) => radius * (0.055 + 0.945 * Math.pow(1 - k, 1.75));
  for (let j = 0; j <= rings; j++) {
    const k = Math.pow(j / rings, 0.8);
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      const wob = 1 + (fbm2(ca * 2.2 + 5, sa * 2.2 + k * 3, { seed }) - 0.5) * 0.16 * (0.3 + k);
      const r = profile(k) * wob;
      const notch = k > 0.97 ? (fbm2(ca * 3 + 9, sa * 3, { seed: seed + 4 }) - 0.5) * height * 0.035 : 0; // ragged crater rim
      pos.push(ca * r, k * height + notch, sa * r);
      // colour: rock → snow above a ragged line, then light, then haze at the base
      const streak = fbm2(ca * 7 + 3, sa * 7 + k * 5, { seed: seed + 9 }) * 0.2 + Math.abs(Math.sin(a * 11 + seed)) * 0.06; // snow gullies
      const s = smoothstep(snowLine - 0.07, snowLine + 0.07, k + streak - 0.12);
      c.copy(cBase).lerp(cSnow, s);
      const slope = Math.atan2(height, radius * 2.2 * Math.pow(1 - k, 1.35) + 1);
      n.set(ca * Math.sin(slope), Math.cos(slope), sa * Math.sin(slope));
      const lit = Math.max(0, n.dot(sun)) * 0.75 + 0.25 + Math.max(0, ca * sun.x + sa * sun.z) * 0.25;
      c.lerp(cShade, (1 - Math.min(1, lit)) * 0.75);
      c.lerp(cSun, Math.min(1, lit) * (0.12 + 0.3 * s));
      c.lerp(cHaze, 1 - smoothstep(0, hazeTop, k) * 0.94);
      col.push(c.r, c.g, c.b);
    }
  }
  const per = segments + 1;
  for (let j = 0; j < rings; j++) for (let i = 0; i < segments; i++) {
    const p = j * per + i;
    idx.push(p, p + per, p + 1, p + 1, p + per, p + per + 1);
  }
  const top = pos.length / 3; // close the crater
  pos.push(0, height * 0.985, 0);
  c.copy(cSnow).lerp(cShade, 0.25); col.push(c.r, c.g, c.b);
  for (let i = 0; i < segments; i++) idx.push(rings * per + i, top, rings * per + i + 1);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
  mesh.name = 'FujiMountain';
  mesh.renderOrder = -8; // drawn before the nearer, fogged hills
  return mesh;
}
