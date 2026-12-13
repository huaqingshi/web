// MarketLights — everything that glows overhead in the night market.
//
//   createBulbStrings({ strings: [{ a: [x, y, z], b: [x, y, z], bulbs: 9, sag: 0.5 }], color })
//       Bare bulbs on sagging wires, on bamboo poles. 4 draw calls for any number of strings: wires, bulbs
//       (instanced), halos, poles. A string with bulbs: 0 is just a wire; poles: false leaves its ends unpropped.
//   createHangingLanterns({ spots: [[x, y, z], ...], size: 0.26, sway: true })
//       Red paper lanterns (instanced) that rock gently on their cords, with soft halos: 2 draw calls.
//   createLightPools({ pools: [{ x, z, r, color, strength }] })
//       Painted-on pools of warm light on the ground under stalls and lanterns: 1 draw call. These fake the
//       dozens of small lamps a real market has, so the scene needs only two or three true lights.
//   createHalos(points, { color, size, opacity })   — the soft glow sprites used by the above, usable alone
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { glowTexture } from '../core/textures.js';
import { makeRng } from '../core/rng.js';

export function createHalos(points, { color = 0xffc070, size = 0.9, opacity = 0.5, twinkle = 0.12, seed = 3 } = {}) {
  const rng = makeRng(seed), n = points.length;
  const pos = new Float32Array(n * 3), rnd = new Float32Array(n);
  points.forEach((p, i) => { pos.set(p, i * 3); rnd[i] = rng(); });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTex: { value: glowTexture() }, uColor: { value: new THREE.Color(color) }, uSize: { value: size }, uOpacity: { value: opacity }, uScale: { value: 400 }, uTime: { value: 0 }, uTwinkle: { value: twinkle } },
    vertexShader: /* glsl */`
      uniform float uSize, uScale, uTime, uTwinkle;
      attribute float aRnd;
      varying float vA;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = min(uSize * (0.85 + 0.3 * aRnd) * uScale / max(0.5, -mv.z), 220.0);
        vA = 1.0 - uTwinkle + uTwinkle * sin(uTime * (2.0 + aRnd * 5.0) + aRnd * 40.0);
        vA *= exp(-0.00035 * mv.z * mv.z);
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uTex; uniform vec3 uColor; uniform float uOpacity;
      varying float vA;
      void main() {
        float a = texture2D(uTex, gl_PointCoord).a * vA * uOpacity;
        if (a < 0.004) discard;
        gl_FragColor = vec4(uColor * a, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const halos = new THREE.Points(geo, mat);
  halos.name = 'Halos';
  halos.frustumCulled = false;
  halos.renderOrder = 16;
  halos.userData.update = (t, dt, ctx) => { mat.uniforms.uTime.value = t; if (ctx) mat.uniforms.uScale.value = ctx.renderer.domElement.height * 0.5; };
  return halos;
}

export function createBulbStrings({ strings = [], color = 0xffc878, bulbSize = 0.05, halo = 0.5, poles = true } = {}) {
  const group = new THREE.Group();
  group.name = 'BulbStrings';
  const wire = [], bulbs = [];
  for (const s of strings) {
    const A = new THREE.Vector3(...s.a), B = new THREE.Vector3(...s.b), sag = s.sag ?? A.distanceTo(B) * 0.07, n = s.bulbs ?? 8, seg = 14;
    const at = (u) => A.clone().lerp(B, u).setY(A.y + (B.y - A.y) * u - sag * 4 * u * (1 - u));
    for (let i = 0; i < seg; i++) wire.push(...at(i / seg).toArray(), ...at((i + 1) / seg).toArray());
    for (let i = 0; i < n; i++) { const p = at((i + 0.5) / n); bulbs.push([p.x, p.y - 0.07, p.z]); }
  }
  const lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)), new THREE.LineBasicMaterial({ color: 0x0c0c10, fog: true }));
  group.add(lines);
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(bulbSize, 6, 5), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.7), fog: true }), Math.max(1, bulbs.length));
  const m = new THREE.Matrix4();
  bulbs.forEach((b, i) => { m.makeTranslation(b[0], b[1], b[2]); mesh.setMatrixAt(i, m); });
  mesh.count = bulbs.length;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  group.add(mesh);
  if (halo && bulbs.length) group.add(createHalos(bulbs, { color, size: halo, opacity: 0.38 }));
  if (poles) {                      // a bamboo pole under each end that is not marked { poles: false }
    const pb = new PartBuilder(), seen = new Set();
    for (const s of strings) for (const p of [s.a, s.b]) {
      const key = p.map((v) => v.toFixed(1)).join();
      if (seen.has(key) || s.poles === false) continue;
      seen.add(key);
      pb.cyl(0.026, 0.04, p[1], 5, { pos: [p[0], p[1] / 2, p[2]], color: 0x7a6a3c });
    }
    if (!pb.empty) group.add(pb.build(paintMaterial({ roughness: 0.8 }), { shadows: false }));
  }
  group.userData.bulbs = bulbs;
  return group;
}

function lanternGeometry(size) {
  // origin at the top of the cord, so rotating an instance swings the lantern like a pendulum
  const pb = new PartBuilder(), cord = size * 1.1, y = -cord - size * 0.86;
  pb.cyl(0.006, 0.006, cord, 4, { pos: [0, -cord / 2, 0], color: 0x1a1414 });
  pb.sphere(size, { pos: [0, y, 0], scale: [1, 0.86, 1], color: 0xf23a1c }, 10, 7);
  pb.cyl(size * 0.46, size * 0.46, size * 0.16, 8, { pos: [0, y + size * 0.82, 0], color: 0x3a2a10 });
  pb.cyl(size * 0.46, size * 0.46, size * 0.16, 8, { pos: [0, y - size * 0.82, 0], color: 0x3a2a10 });
  pb.cyl(size * 0.05, size * 0.12, size * 0.6, 5, { pos: [0, y - size * 1.2, 0], color: 0x8a6a1a });
  return pb.geometry();
}

export function createHangingLanterns({ spots = [], size = 0.26, sway = true, color = 0xff4a26, halo = 0.95, seed = 8 } = {}) {
  const group = new THREE.Group();
  group.name = 'HangingLanterns';
  const rng = makeRng(seed), n = spots.length;
  const mesh = new THREE.InstancedMesh(lanternGeometry(size), new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.12, 1, 1), fog: true }), Math.max(1, n));
  mesh.count = n;
  const phase = spots.map(() => rng() * 6.283), scale = spots.map(() => 0.85 + rng() * 0.35);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const place = (t) => {
    for (let i = 0; i < n; i++) {
      e.set(Math.sin(t * 0.9 + phase[i]) * 0.07, phase[i], Math.sin(t * 0.7 + phase[i] * 1.7) * 0.09);
      m.compose(p.set(...spots[i]), q.setFromEuler(e), s.setScalar(scale[i]));
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  place(0);
  mesh.frustumCulled = false;
  if (sway) mesh.userData.update = (t) => place(t);
  group.add(mesh);
  if (halo && n) group.add(createHalos(spots.map((sp, i) => [sp[0], sp[1] - size * 1.96 * scale[i], sp[2]]), { color, size: halo, opacity: 0.3, twinkle: 0.06 }));
  return group;
}

export function createLightPools({ pools = [] } = {}) {
  const pos = [], uv = [], col = [], index = [], c = new THREE.Color();
  pools.forEach((p, k) => {
    const i = pos.length / 3, r = p.r ?? 2.2, y = 0.02 + (k % 5) * 0.004;      // staggered heights: no flicker where pools overlap
    pos.push(p.x - r, y, p.z - r, p.x + r, y, p.z - r, p.x - r, y, p.z + r, p.x + r, y, p.z + r);
    uv.push(0, 0, 1, 0, 0, 1, 1, 1);
    c.set(p.color ?? 0xffb060).multiplyScalar(p.strength ?? 0.5);
    for (let j = 0; j < 4; j++) col.push(c.r, c.g, c.b);
    index.push(i, i + 2, i + 1, i + 1, i + 2, i + 3);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(index);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: glowTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true }));
  mesh.name = 'LightPools';
  mesh.renderOrder = 3;
  return mesh;
}
