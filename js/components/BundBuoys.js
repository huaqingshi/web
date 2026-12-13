// BundBuoys — channel-marker lights out on the river: slow red and green flashes, each on its
// own rhythm. One draw call (points); no real lights.
//   createBundBuoys({ buoys: [[x, z, color], ...], height: 1.6, size: 3.4 })
import * as THREE from 'three';

export function createBundBuoys({ buoys = [], height = 1.6, size = 3.4 } = {}) {
  const n = buoys.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), phase = new Float32Array(n), c = new THREE.Color();
  buoys.forEach(([x, z, color = 0xff3a2a], i) => { pos.set([x, height, z], i * 3); c.set(color); col.set([c.r, c.g, c.b], i * 3); phase[i] = (i * 0.37) % 1; });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uSize: { value: size }, uScale: { value: 600 } },
    vertexShader: /* glsl */`
      attribute vec3 aColor; attribute float aPhase; uniform float uTime, uSize, uScale;
      varying vec3 vColor; varying float vOn;
      void main() {
        vColor = aColor;
        float k = fract(uTime * 0.28 + aPhase);                       // one flash every ~3.5 s
        vOn = 0.12 + 0.88 * smoothstep(0.0, 0.06, k) * (1.0 - smoothstep(0.22, 0.4, k));
        vec4 mv = modelViewMatrix * vec4(position.x, position.y + sin(uTime * 0.9 + aPhase * 6.0) * 0.12, position.z, 1.0);
        gl_PointSize = clamp(uSize * (0.6 + 0.4 * vOn) * uScale / -mv.z, 2.0, 40.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vColor; varying float vOn;
      void main() {
        float d = length(gl_PointCoord - 0.5), a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(vColor * (a * a * 0.9 + smoothstep(0.16, 0.0, d) * 1.4) * vOn, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(geo, mat);
  points.name = 'BundBuoys';
  points.frustumCulled = false;
  points.userData.update = (t, dt, ctx) => {
    mat.uniforms.uTime.value = t;
    if (ctx?.camera && ctx?.renderer) mat.uniforms.uScale.value = ctx.renderer.domElement.height / (2 * Math.tan((ctx.camera.fov * Math.PI) / 360));
  };
  return points;
}
