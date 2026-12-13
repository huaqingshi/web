// BundReflections — the long, broken streaks that city lights throw across dark water.
// They are not real reflections: each light gets one additive quad lying on the water, which
// the shader keeps pointed from the light toward the camera and breaks up with crawling ripples.
// One draw call for all of them.
//
//   lights: [{ x, z, color, width, length, strength }]   x/z = position of the light itself
//   edgeZ:  z of the quay wall; a streak starts where the light→camera line meets the water
//           (pass null for lights that already stand on the water, e.g. boat lanterns)
import * as THREE from 'three';

export function createBundReflections({ lights = [], level = 0.22, edgeZ = null, shimmer = 1 } = {}) {
  const n = lights.length;
  const origin = new Float32Array(n * 4 * 3), corner = new Float32Array(n * 4 * 2), size = new Float32Array(n * 4 * 2);
  const color = new Float32Array(n * 4 * 3), seed = new Float32Array(n * 4), idx = [];
  const c = new THREE.Color();
  lights.forEach((l, i) => {
    c.set(l.color ?? 0xffc070).multiplyScalar(l.strength ?? 1);
    [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]].forEach(([u, v], k) => {
      const j = i * 4 + k;
      origin.set([l.x, level, l.z], j * 3);
      corner.set([u, v], j * 2);
      size.set([l.width ?? 3, l.length ?? 40], j * 2);
      color.set([c.r, c.g, c.b], j * 3);
      seed[j] = (i * 0.6180339) % 1;
    });
    idx.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(origin, 3));
  geo.setAttribute('corner', new THREE.BufferAttribute(corner, 2));
  geo.setAttribute('size', new THREE.BufferAttribute(size, 2));
  geo.setAttribute('tint', new THREE.BufferAttribute(color, 3));
  geo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  geo.setIndex(idx);

  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 }, uEdge: { value: edgeZ ?? 0 }, uUseEdge: { value: edgeZ === null ? 0 : 1 },
      uFog: { value: 0 }, uShimmer: { value: shimmer },
    },
    vertexShader: /* glsl */`
      attribute vec2 corner; attribute vec2 size; attribute vec3 tint; attribute float seed;
      uniform float uEdge, uUseEdge;
      varying vec2 vCorner; varying vec3 vTint; varying float vSeed; varying float vLen; varying float vDepth; varying float vShow;
      void main() {
        vec2 light = position.xz, cam = cameraPosition.xz, start = light;
        vShow = 1.0;
        if (uUseEdge > 0.5) {
          float dz = cam.y - light.y;
          float s = dz > 0.001 ? (uEdge - light.y) / dz : 2.0;   // where the line toward the camera crosses the quay edge
          vShow = (s >= 0.0 && s < 1.0) ? 1.0 : 0.0;
          start = light + (cam - light) * clamp(s, 0.0, 1.0);
        }
        vec2 dir = normalize(cam - start + vec2(0.0001));
        vec2 side = vec2(-dir.y, dir.x);
        float reach = min(size.y, max(distance(cam, start) - 4.0, 0.0));
        vec2 p = start + dir * corner.y * reach + side * corner.x * size.x * (1.0 + corner.y * 0.9);
        vec4 mv = viewMatrix * vec4(p.x, position.y, p.y, 1.0);
        vCorner = corner; vTint = tint; vSeed = seed; vLen = reach; vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform float uTime, uFog, uShimmer;
      varying vec2 vCorner; varying vec3 vTint; varying float vSeed; varying float vLen; varying float vDepth; varying float vShow;
      void main() {
        float across = 1.0 - smoothstep(0.08, 0.5, abs(vCorner.x));
        float along = pow(1.0 - vCorner.y, 1.5) * smoothstep(0.0, 0.03, vCorner.y);
        float y = vCorner.y * vLen;
        float wob = sin(vCorner.x * 7.0 + uTime * 1.3 + vSeed * 20.0) * 1.3;
        float band = sin(y * 1.9 + uTime * 1.9 * uShimmer + vSeed * 40.0 + wob) * 0.5 + 0.5;
        band *= sin(y * 0.63 - uTime * 0.8 * uShimmer + vSeed * 11.0) * 0.5 + 0.5;
        band = mix(0.18, 1.0, smoothstep(0.08, 0.5, band));
        float flick = 0.8 + 0.2 * sin(uTime * 2.1 + vSeed * 50.0);
        float fog = exp(-uFog * uFog * vDepth * vDepth);
        gl_FragColor = vec4(vTint * across * along * band * flick * fog * vShow, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'BundReflections';
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  mesh.userData.update = (t, dt, ctx) => {
    mat.uniforms.uTime.value = t;
    const fog = ctx?.scene?.fog;
    mat.uniforms.uFog.value = fog?.density ?? 0;
  };
  return mesh;
}
