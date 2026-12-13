// CastleWildlife — small living things for a castle moat:
//   createHerons({ standing: [[x, y, z, yaw], ...], flying, center, radius, height })
//       white egrets standing in the shallows (one merged mesh) and a few circling overhead
//   createRipples({ spots: [[x, z], ...], y })
//       rings spreading on the water where carp rise (one instanced mesh, animated on the GPU)
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { makeRng } from '../core/rng.js';

const WHITE = 0xf6f4ee, LEG = 0x2b2b2b, BEAK = 0xd9a441;

function addStandingHeron(pb, x, y, z, yaw, s = 1) {
  const c = Math.cos(yaw), sn = Math.sin(yaw);
  const at = (fx, fy) => [x + c * fx * s, y + fy * s, z - sn * fx * s]; // fx = forward of the bird
  pb.sphere(0.26, { pos: at(0, 0.95), rot: [0, yaw, 0.25], scale: [1.7 * s, 0.9 * s, 0.8 * s], color: WHITE }, 7, 5);
  pb.cyl(0.05, 0.07, 0.55, 5, { pos: at(0.3, 1.25), rot: [0, yaw, -0.5], scale: s, color: WHITE });   // neck, lower
  pb.cyl(0.045, 0.05, 0.4, 5, { pos: at(0.4, 1.6), rot: [0, yaw, 0.25], scale: s, color: WHITE });     // neck, upper
  pb.sphere(0.085, { pos: at(0.38, 1.82), scale: s, color: WHITE }, 6, 5);
  pb.cone(0.035, 0.3, 4, { pos: at(0.58, 1.8), rot: [0, yaw, -Math.PI / 2], scale: s, color: BEAK });
  for (const k of [-0.07, 0.07]) pb.cyl(0.018, 0.018, 0.8, 4, { pos: [x + c * 0.02 * s + sn * k * s, y + 0.4 * s, z - sn * 0.02 * s + c * k * s], scale: s, color: LEG });
}

export function createHerons({ standing = [], flying = 2, center = [0, 20, 0], radius = 40, height = 6, seed = 3 } = {}) {
  const group = new THREE.Group();
  group.name = 'Herons';
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  if (standing.length) {
    const pb = new PartBuilder();
    for (const [x, y, z, yaw = 0, s = 1] of standing) addStandingHeron(pb, x, y, z, yaw, s);
    const mesh = pb.build(mat);
    mesh.receiveShadow = false;
    group.add(mesh);
  }
  // birds on the wing: a body and two wings that beat
  const rng = makeRng(seed);
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.28, 1.5, 0.05, -0.1, 1.35, 0.05, 0.3, 0, 0, -0.28, 1.35, 0.05, 0.3, 0, 0, 0.3], 3));
  wingGeo.computeVertexNormals();
  const wingMat = new THREE.MeshLambertMaterial({ color: WHITE, side: THREE.DoubleSide });
  const birds = [];
  for (let i = 0; i < flying; i++) {
    const bird = new THREE.Group();
    const pb = new PartBuilder();
    pb.sphere(0.24, { scale: [0.75, 0.7, 2.3], color: WHITE }, 6, 5);                          // body along Z (flying toward -Z)
    pb.cyl(0.05, 0.06, 0.6, 4, { pos: [0, 0.06, -0.72], rot: [Math.PI / 2, 0, 0], color: WHITE }); // neck
    pb.cone(0.04, 0.3, 4, { pos: [0, 0.06, -1.15], rot: [-Math.PI / 2, 0, 0], color: BEAK });
    pb.cyl(0.02, 0.02, 0.9, 4, { pos: [0, -0.04, 0.9], rot: [Math.PI / 2, 0, 0], color: LEG });    // trailing legs
    const body = pb.build(mat, { shadows: false });
    const left = new THREE.Mesh(wingGeo, wingMat), right = new THREE.Mesh(wingGeo, wingMat);
    right.scale.x = -1;
    bird.add(body, left, right);
    const b = { bird, left, right, phase: rng() * 6.28, r: radius * rng.range(0.6, 1.15), speed: rng.range(0.13, 0.2) * rng.sign(), lift: rng.range(-0.5, 0.5) * height, beat: rng.range(3.4, 4.4) };
    birds.push(b);
    group.add(bird);
  }
  group.userData.update = (t) => {
    for (const b of birds) {
      const a = b.phase + t * b.speed;
      b.bird.position.set(center[0] + Math.cos(a) * b.r, center[1] + b.lift + Math.sin(t * 0.4 + b.phase) * 1.2, center[2] + Math.sin(a) * b.r * 0.7);
      // face along the direction of travel
      const dx = -Math.sin(a) * Math.sign(b.speed), dz = Math.cos(a) * 0.7 * Math.sign(b.speed);
      b.bird.rotation.y = Math.atan2(-dx, -dz);
      b.bird.rotation.z = -0.25 * Math.sign(b.speed);
      const flap = Math.sin(t * b.beat + b.phase) * 0.55;
      b.left.rotation.z = flap; b.right.rotation.z = -flap;
    }
  };
  return group;
}

export function createRipples({ spots = [], y = 0.05, size = 5, color = 0xf2fbff, opacity = 0.5, seed = 4 } = {}) {
  const rng = makeRng(seed);
  const geo = new THREE.PlaneGeometry(1, 1);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity } },
    vertexShader: /* glsl */`
      attribute float aPhase; varying vec2 vUv; varying float vPhase;
      void main() { vUv = uv; vPhase = aPhase; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform float uTime, uOpacity; uniform vec3 uColor; varying vec2 vUv; varying float vPhase;
      void main() {
        float t = fract(uTime * (0.16 + vPhase * 0.06) + vPhase * 7.0);
        float r = length(vUv - 0.5) * 2.0;
        float ring = smoothstep(0.07, 0.0, abs(r - t)) + 0.6 * smoothstep(0.05, 0.0, abs(r - t * 0.55));
        float a = ring * (1.0 - t) * (1.0 - t) * uOpacity * step(r, 1.0);
        if (a < 0.004) discard;
        gl_FragColor = vec4(uColor, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, spots.length);
  mesh.name = 'Ripples';
  const phase = new Float32Array(spots.length);
  const m = new THREE.Matrix4();
  spots.forEach(([x, z], i) => {
    const s = size * rng.range(0.7, 1.3);
    m.makeScale(s, 1, s).setPosition(x, y, z);
    mesh.setMatrixAt(i, m);
    phase[i] = rng();
  });
  geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phase, 1));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.renderOrder = 5;
  mesh.computeBoundingSphere();
  mesh.userData.update = (t) => { mat.uniforms.uTime.value = t; };
  return mesh;
}
