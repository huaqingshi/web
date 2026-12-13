// Egrets — white wading birds: a flock circling on slow wingbeats, and a few standing in the shallows.
//
//   createEgretFlock({ count: 6, center: [x, y, z], radius: [40, 26], speed: 0.07, scale: 1.5 })
//       One instanced mesh (one draw call). Wings flap in the vertex shader; the birds follow one loop
//       in loose formation. Options: bob (height change round the loop), spread (gap between birds), tint.
//   createStandingEgrets({ spots: [[x, y, z, yaw], ...], scale: 1 })
//       Still birds, merged into one mesh.
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { makeRng } from '../core/rng.js';

function flyingGeometry() {
  const pos = [], col = [], wing = [];
  const W = [1, 1, 1], G = [0.78, 0.8, 0.86], Y = [1, 0.78, 0.25], D = [0.16, 0.16, 0.18];
  const tri = (a, b, c, ca, cb = ca, cc = ca, wa = 0, wb = 0, wc = 0) => { pos.push(...a, ...b, ...c); col.push(...ca, ...cb, ...cc); wing.push(wa, wb, wc); };
  // body: a slim spindle, neck tucked, bill forward, legs trailing
  const nose = [0, 0.02, 0.42], tail = [0, 0, -0.36], top = [0, 0.09, 0.02], bot = [0, -0.07, 0.02], l = [-0.085, 0, 0.02], r = [0.085, 0, 0.02];
  tri(nose, top, l, W); tri(nose, r, top, W); tri(nose, l, bot, G); tri(nose, bot, r, G);
  tri(tail, l, top, W); tri(tail, top, r, W); tri(tail, bot, l, G); tri(tail, r, bot, G);
  tri([0, 0.05, 0.4], [-0.018, 0.03, 0.4], [0, 0.03, 0.62], Y); tri([0, 0.05, 0.4], [0, 0.03, 0.62], [0.018, 0.03, 0.4], Y);
  tri([-0.015, -0.02, -0.3], [0.015, -0.02, -0.3], [0, -0.03, -0.82], D);
  // wings: two panels each, the tip panel trailing behind the beat
  for (const s of [-1, 1]) {
    const a0 = [s * 0.06, 0.04, 0.2], a1 = [s * 0.06, 0.04, -0.12], b0 = [s * 0.5, 0.05, 0.16], b1 = [s * 0.5, 0.05, -0.16], c0 = [s * 0.98, 0.04, 0.02], c1 = [s * 0.9, 0.04, -0.2];
    tri(a0, b0, a1, W, W, G, 0, 0.5, 0); tri(a1, b0, b1, G, W, G, 0, 0.5, 0.5);
    tri(b0, c0, b1, W, W, G, 0.5, 1, 0.5); tri(b1, c0, c1, G, W, G, 0.5, 1, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aWing', new THREE.Float32BufferAttribute(wing, 1));
  return g;
}

export function createEgretFlock({
  count = 6, center = [0, 20, 0], radius = [40, 26], speed = 0.07, scale = 1.5, bob = 2.5, spread = 3.2,
  tint = 0xfff0e2, start = 0, seed = 2,
} = {}) {
  const rng = makeRng(seed), geo = flyingGeometry();
  const phase = new Float32Array(count);
  const birds = [];
  for (let i = 0; i < count; i++) {
    phase[i] = rng() * 6.283;
    const rank = Math.ceil(i / 2), side = i % 2 ? 1 : -1;                    // a loose V behind the leader
    birds.push({ lag: rank * spread * (0.8 + rng() * 0.4), out: side * rank * spread * 0.55 + (rng() - 0.5), up: (rng() - 0.5) * 1.6 });
  }
  geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phase, 1));
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 }, uTint: { value: new THREE.Color(tint) } }]),
    vertexShader: /* glsl */`
      attribute vec3 aColor; attribute float aWing, aPhase;
      uniform float uTime;
      varying vec3 vColor;
      #include <fog_pars_vertex>
      void main() {
        vec3 p = position;
        float beat = uTime * 5.2 + aPhase;
        float lift = sin(beat - aWing * 0.9);
        p.y += lift * aWing * 0.42 - (1.0 - aWing) * sin(beat) * 0.03;   // wings beat, body bobs against them
        p.x *= 1.0 - aWing * 0.16 * abs(lift);
        vColor = aColor * (0.86 + 0.14 * lift * aWing);
        vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uTint;
      varying vec3 vColor;
      #include <fog_pars_fragment>
      void main() {
        gl_FragColor = vec4(vColor * uTint, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.name = 'EgretFlock';
  mesh.frustumCulled = false;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), s = new THREE.Vector3(scale, scale, scale);
  const circumference = Math.PI * (radius[0] + radius[1]);
  const place = (t) => {
    for (let i = 0; i < count; i++) {
      const b = birds[i];
      const a = start + t * speed - (b.lag / circumference) * 6.283;
      const ca = Math.cos(a), sa = Math.sin(a);
      const tx = -sa * radius[0], tz = ca * radius[1], tl = Math.hypot(tx, tz) || 1;      // direction of travel
      p.set(center[0] + ca * radius[0] + (tz / tl) * b.out, center[1] + Math.sin(a * 2 + 1) * bob + b.up, center[2] + sa * radius[1] - (tx / tl) * b.out);
      e.set(-Math.cos(a * 2 + 1) * 0.08, Math.atan2(tx, tz), -0.22 * Math.sign(speed));   // gentle bank into the turn
      m.compose(p, q.setFromEuler(e), s);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  place(0);
  mesh.userData.update = (t) => { mat.uniforms.uTime.value = t; place(t); };
  return mesh;
}

export function createStandingEgrets({ spots = [], scale = 1, seed = 6 } = {}) {
  const rng = makeRng(seed), pb = new PartBuilder();
  const rod = (a, b, r0, r1, color) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
    const g = new THREE.CylinderGeometry(r1, r0, len, 5);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
    return g;
  };
  for (const [x, y, z, yaw = rng() * 6.283] of spots) {
    const k = scale * (0.9 + rng() * 0.25), stoop = rng() > 0.5 ? 0.13 : 0;   // some are peering into the water
    const parts = [
      [rod([-0.04, 0, 0], [-0.04, 0.46, -0.02], 0.012, 0.014, 0), 0x2a2a2c],
      [rod([0.04, 0, 0.05], [0.04, 0.46, 0], 0.012, 0.014, 0), 0x2a2a2c],
      [new THREE.SphereGeometry(1, 8, 6).scale(0.11, 0.12, 0.23).rotateX(-0.35).translate(0, 0.58, 0), 0xffffff],
      [rod([0, 0.62, 0.16], [0, 0.82 - stoop, 0.3 + stoop * 0.5], 0.035, 0.026, 0), 0xffffff],
      [rod([0, 0.82 - stoop, 0.3 + stoop * 0.5], [0, 1.02 - stoop * 2, 0.26 + stoop * 1.4], 0.026, 0.024, 0), 0xffffff],
      [new THREE.SphereGeometry(0.04, 6, 5).translate(0, 1.04 - stoop * 2, 0.28 + stoop * 1.4), 0xffffff],
      [rod([0, 1.04 - stoop * 2, 0.3 + stoop * 1.4], [0, 1.0 - stoop * 2.6, 0.46 + stoop * 1.5], 0.016, 0.004, 0), 0xf2c14a],
    ];
    for (const [g, color] of parts) pb.add(g, { pos: [x, y, z], rot: [0, yaw, 0], scale: k, color });
  }
  const mesh = pb.build(paintMaterial({ roughness: 0.8 }), { shadows: false });
  mesh.name = 'StandingEgrets';
  mesh.castShadow = true;
  return mesh;
}
