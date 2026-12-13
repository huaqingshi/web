// Water — an animated sea / lake / river surface with a sun glint.
// `waveHeightAt(x, z, t)` matches the shader so boats can bob on the same waves.
import * as THREE from 'three';

const WAVES = [ // direction x, z, wavelength, amplitude share, speed
  [1.0, 0.3, 46, 0.5, 1.0],
  [-0.4, 1.0, 27, 0.3, 1.3],
  [0.7, -0.8, 15, 0.14, 1.7],
  [-0.9, -0.2, 8, 0.06, 2.2],
];

export function waveHeightAt(x, z, t, height = 0.6) {
  let y = 0;
  for (const [dx, dz, len, amp, speed] of WAVES) {
    const l = Math.hypot(dx, dz), k = (Math.PI * 2) / len;
    y += Math.sin(((dx * x + dz * z) / l) * k + t * speed) * amp * height;
  }
  return y;
}

export function createWater({
  size = 900, segments = 110, level = 0,
  deep = 0x12303f, shallow = 0x2d6b78, sky = 0xf2b279,
  sunDir = new THREE.Vector3(0.5, 0.2, -0.6), sunColor = 0xffe1b0,
  waveHeight = 0.6, opacity = 0.94, glint = 1,
} = {}) {
  const waveGLSL = WAVES.map(([dx, dz, len, amp, speed]) => {
    const l = Math.hypot(dx, dz);
    return `w(vec2(${(dx / l).toFixed(4)}, ${(dz / l).toFixed(4)}), ${(Math.PI * 2 / len).toFixed(5)}, ${amp.toFixed(3)}, ${speed.toFixed(2)}, wp, h, n);`;
  }).join('\n        ');

  const mat = new THREE.ShaderMaterial({
    transparent: opacity < 1, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uTime: { value: 0 }, uHeight: { value: waveHeight }, uOpacity: { value: opacity }, uGlint: { value: glint },
      uDeep: { value: new THREE.Color(deep) }, uShallow: { value: new THREE.Color(shallow) }, uSky: { value: new THREE.Color(sky) },
      uSunDir: { value: sunDir.clone().normalize() }, uSunColor: { value: new THREE.Color(sunColor) },
    }]),
    vertexShader: /* glsl */`
      uniform float uTime, uHeight;
      varying vec3 vWorld; varying vec3 vNormal; varying float vWave;
      #include <fog_pars_vertex>
      void w(vec2 d, float k, float a, float s, vec2 p, inout float h, inout vec2 n) {
        float ph = dot(d, p) * k + uTime * s;
        h += sin(ph) * a;
        n += d * cos(ph) * a * k;
      }
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vec2 wp = world.xz; float h = 0.0; vec2 n = vec2(0.0);
        ${waveGLSL}
        world.y += h * uHeight;
        vWave = h;
        vNormal = normalize(vec3(-n.x * uHeight, 1.0, -n.y * uHeight));
        vWorld = world.xyz;
        vec4 mvPosition = viewMatrix * world;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uDeep, uShallow, uSky, uSunDir, uSunColor;
      uniform float uOpacity, uGlint, uTime;
      varying vec3 vWorld; varying vec3 vNormal; varying float vWave;
      #include <fog_pars_fragment>
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec3 V = normalize(cameraPosition - vWorld);
        // fine ripples perturb the normal so the surface sparkles
        float dist = length(cameraPosition - vWorld);
        float near = 1.0 / (1.0 + dist * 0.03);          // ripples fade with distance (no shimmer/moire far away)
        vec2 rp = vWorld.xz * 0.9 + uTime * vec2(0.35, 0.22);
        vec3 N = normalize(vNormal + near * vec3(sin(rp.x * 1.7 + sin(rp.y * 1.3)) * 0.1, 0.0, cos(rp.y * 1.9 + sin(rp.x * 1.1)) * 0.1));
        float fres = pow(1.0 - max(dot(N, V), 0.0), 4.0);
        vec3 c = mix(uDeep, uShallow, smoothstep(-0.6, 0.9, vWave));
        c = mix(c, uSky, clamp(fres * 0.7 + 0.03, 0.0, 1.0));
        vec3 R = reflect(-uSunDir, N);
        float spec = pow(max(dot(R, V), 0.0), 90.0) * 1.6 + pow(max(dot(R, V), 0.0), 12.0) * 0.14;
        c += uSunColor * spec * uGlint;
        gl_FragColor = vec4(c, uOpacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const geo = new THREE.PlaneGeometry(size, size, segments, segments);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'Water';
  mesh.position.y = level;
  mesh.userData.update = (t) => { mat.uniforms.uTime.value = t; };
  mesh.userData.heightAt = (x, z, t) => level + waveHeightAt(x, z, t, waveHeight);
  return mesh;
}
