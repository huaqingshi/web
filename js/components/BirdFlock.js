// BirdFlock — a flock of large birds on the wing (cranes, geese, gulls). Every bird has a body,
// a neck, trailing legs and two-jointed wings that beat; the whole flock is ONE draw call and is
// animated on the CPU (a few hundred vertices).
//
//   createBirdFlock({ pattern: 'skein', count: 11, center: [0, 40, 0], radius: [120, 70] })
//
//   pattern   'skein' = a V formation flying a wide circuit · 'wheel' = birds circling loosely
//   center    [x, y, z] middle of the circuit          radius  [rx, rz] of the circuit (or a number)
//   period    seconds for one circuit (skein)          size    half wing-span of one bird
//   body / trailing / neck / legColor : colours (trailing = the dark rear edge of the wing)
//   neck, legs : length of the stretched neck and trailing legs (0 hides them — e.g. gulls)
import * as THREE from 'three';
import { makeRng } from '../core/rng.js';

const VERTS = 45; // per bird (15 triangles)

export function createBirdFlock({
  pattern = 'skein', count = 11, center = [0, 40, 0], radius = [120, 70], period = 95, phase = 0,
  size = 2.3, spacing = 2.3, flap = 2.0, neck = 1, legs = 1,
  body = 0xf6f3ec, trailing = 0x1b1c20, neckColor = 0x1b1c20, legColor = 0x2a2a2e, seed = 4,
} = {}) {
  const rng = makeRng(seed);
  const [rx, rz] = Array.isArray(radius) ? radius : [radius, radius];
  const birds = [];
  for (let i = 0; i < count; i++) {
    birds.push({
      rank: Math.ceil(i / 2), side: i % 2 ? 1 : -1, p: rng() * 6.28, f: flap * rng.range(0.9, 1.1), s: size * rng.range(0.9, 1.08),
      // wheel pattern: every bird on its own circle
      r: rng.range(0.35, 1), a: rng() * Math.PI * 2, w: rng.range(0.1, 0.2) * rng.sign(), y: rng.range(-0.25, 0.25), ox: rng.range(-0.4, 0.4), oz: rng.range(-0.4, 0.4),
    });
  }

  const pos = new Float32Array(count * VERTS * 3), col = new Float32Array(count * VERTS * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const flock = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: true }));
  flock.name = 'BirdFlock';
  flock.frustumCulled = false;

  const cBody = new THREE.Color(body), cTrail = new THREE.Color(trailing), cNeck = new THREE.Color(neckColor), cLeg = new THREE.Color(legColor);
  // One bird, written as triangles in its own frame: (forward, sideways, up, colour). Wing joints are filled in per frame.
  let k = 0;                                   // running vertex index
  const H = new THREE.Vector3(), W = new THREE.Vector3(), U = new THREE.Vector3(), P = new THREE.Vector3();
  const put = (f, s, u, c) => {
    pos[k * 3] = P.x + H.x * f + W.x * s + U.x * u; pos[k * 3 + 1] = P.y + H.y * f + W.y * s + U.y * u; pos[k * 3 + 2] = P.z + H.z * f + W.z * s + U.z * u;
    col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
    k++;
  };
  const tri = (a, b, c) => { put(...a); put(...b); put(...c); };

  function drawBird(b, t) {
    const s = b.s, n = neck * s, l = legs * s;
    const glide = pattern === 'wheel' && Math.sin(t * 0.45 + b.p) > 0.2 ? 0.2 : 1;
    const beat = Math.sin(t * b.f * Math.PI + b.p);
    const a1 = (beat * 0.3 + 0.06) * s * glide + 0.05 * s, a2 = a1 + (Math.sin(t * b.f * Math.PI + b.p - 0.8) * 0.55 * glide + 0.08) * s;
    // body: a flat diamond and an upright keel, so it shows from every side
    tri([0.5 * s, 0, 0, cBody], [0, 0.17 * s, 0, cBody], [-0.55 * s, 0, 0, cBody]);
    tri([0.5 * s, 0, 0, cBody], [-0.55 * s, 0, 0, cBody], [0, -0.17 * s, 0, cBody]);
    tri([0.5 * s, 0, 0.04 * s, cBody], [-0.55 * s, 0, 0.03 * s, cBody], [-0.05 * s, 0, -0.2 * s, cBody]);
    // neck and bill, stretched out ahead
    tri([0.42 * s, 0, 0.07 * s, cNeck], [0.42 * s, 0, -0.07 * s, cNeck], [0.5 * s + n * 0.8, 0, 0.05 * s, cNeck]);
    tri([0.42 * s, 0.06 * s, 0, cNeck], [0.42 * s, -0.06 * s, 0, cNeck], [0.5 * s + n * 0.8, 0, 0.05 * s, cNeck]);
    // legs trailing behind
    tri([-0.5 * s, 0, 0.03 * s, cLeg], [-0.5 * s, 0, -0.04 * s, cLeg], [-0.55 * s - l * 0.75, 0, -0.03 * s, cLeg]);
    tri([-0.5 * s, 0.04 * s, 0, cLeg], [-0.5 * s, -0.04 * s, 0, cLeg], [-0.55 * s - l * 0.75, 0, -0.03 * s, cLeg]);
    // wings: shoulder → wrist → tip, white on the leading edge and dark behind
    for (const d of [1, -1]) {
      const s0 = [0.3 * s, 0.1 * s * d, 0.02 * s, cBody], s1 = [-0.22 * s, 0.1 * s * d, 0.02 * s, cTrail];
      const m0 = [0.28 * s, 0.78 * s * d, a1, cBody], m1 = [-0.3 * s, 0.75 * s * d, a1, cTrail];
      const t0 = [0.08 * s, 1.5 * s * d, a2, cBody], t1 = [-0.26 * s, 1.42 * s * d, a2, cTrail];
      tri(s0, m0, s1); tri(s1, m0, m1); tri(m0, t0, m1); tri(m1, t0, t1);
    }
  }

  const up = new THREE.Vector3(0, 1, 0);
  flock.userData.update = (t) => {
    k = 0;
    for (const b of birds) {
      let a, roll;
      if (pattern === 'wheel') {
        a = b.a + t * b.w;
        const R = b.r, dir = Math.sign(b.w);
        P.set(center[0] + b.ox * rx + Math.cos(a) * rx * R, center[1] + b.y * Math.min(rx, rz) * 0.5 + Math.sin(t * 0.3 + b.p) * 1.5, center[2] + b.oz * rz + Math.sin(a) * rz * R);
        H.set(-Math.sin(a) * rx * dir, 0, Math.cos(a) * rz * dir).normalize();
        roll = 0.28 * dir;
      } else {
        // followers fly the same circuit a little behind the leader and out to one side
        const lag = (b.rank * spacing * b.s) / ((rx + rz) / 2);
        a = phase + (t / period) * Math.PI * 2 - lag;
        H.set(-Math.sin(a) * rx, 0, Math.cos(a) * rz).normalize();
        W.crossVectors(H, up);
        const out = b.side * b.rank * spacing * b.s * 0.72;
        P.set(center[0] + Math.cos(a) * rx + W.x * out, center[1] + Math.sin(t * 0.35 + b.p) * 0.5 + Math.sin(a * 2) * 3, center[2] + Math.sin(a) * rz + W.z * out);
        roll = 0.12;
      }
      W.crossVectors(H, up).normalize();
      // bank into the turn
      U.copy(up).multiplyScalar(Math.cos(roll)).addScaledVector(W, -Math.sin(roll));
      W.multiplyScalar(Math.cos(roll)).addScaledVector(up, Math.sin(roll));
      drawBird(b, t);
    }
    geo.attributes.position.needsUpdate = true;
  };
  flock.userData.update(0);
  geo.attributes.color.needsUpdate = true;
  return flock;
}
