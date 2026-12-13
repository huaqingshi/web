// RiceWaterworks — how water gets from one paddy to the next: split-bamboo spouts pushed through the
// bund, each pouring a thin stream into the field below.
//
//   createBambooSpouts({ spouts: [{ x, y, z, dir: [dx, dz], drop: 1.5 }] })
//       x, y, z  a point on the rim of the UPPER paddy (y = its floor height)
//       dir      which way is downhill (unit vector on the ground)
//       drop     height down to the lower paddy
// Two draw calls in all: the bamboo, and the moving water (falls and splash rings, animated in the shader).
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';

function rod(pb, a, b, r0, r1, color, seg = 6) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
  pb.add(g, { color });
}

export function createBambooSpouts({ spouts = [], reach = 0.85, water = 0.14, color = 0xb7c47a, flow = 0xe6f2ff } = {}) {
  const group = new THREE.Group();
  group.name = 'BambooSpouts';
  const pb = new PartBuilder();
  const pos = [], uv = [], kind = [], index = [];
  const quad = (a, b, c, d, v0, v1, k) => {            // a,b = one end (left,right); c,d = the other
    const i = pos.length / 3;
    pos.push(...a, ...b, ...c, ...d); uv.push(0, v0, 1, v0, 0, v1, 1, v1); kind.push(k, k, k, k);
    index.push(i, i + 2, i + 1, i + 1, i + 2, i + 3);
  };
  for (const s of spouts) {
    const [dx, dz] = s.dir, drop = s.drop ?? 1.5;
    const y0 = s.y + water + 0.16;
    // the pipe: half a bamboo culm through the bund, tilted a little downhill, on a forked prop
    const tail = [s.x - dx * 0.55, y0 + 0.03, s.z - dz * 0.55], lip = [s.x + dx * reach, y0 - 0.06, s.z + dz * reach];
    rod(pb, tail, lip, 0.06, 0.055, color, 7);
    for (const u of [0.3, 0.62]) {
      const c = tail.map((v, i) => v + (lip[i] - v) * u), e = tail.map((v, i) => v + (lip[i] - v) * (u + 0.025));
      rod(pb, c, e, 0.066, 0.066, 0x8c9a58, 7);                                       // the joints of the culm
    }
    rod(pb, [s.x + dx * (reach - 0.3), s.y - drop, s.z + dz * (reach - 0.3)], [s.x + dx * (reach - 0.22), y0 - 0.1, s.z + dz * (reach - 0.22)], 0.028, 0.02, 0x6b5a3a, 4);
    // the falling stream: a narrow ribbon along a short arc
    const px = -dz, pz = dx, w = 0.06, mouth = [s.x + dx * reach, y0 - 0.06, s.z + dz * reach], bottom = s.y - drop + water;
    const N = 5;
    let prev = null;
    for (let i = 0; i <= N; i++) {
      const u = i / N, out = u * 0.45, y = mouth[1] - (mouth[1] - bottom) * u * u, ww = w * (1 + u * 1.2);
      const c = [mouth[0] + dx * out, y, mouth[2] + dz * out];
      const L = [c[0] - px * ww, c[1], c[2] - pz * ww], R = [c[0] + px * ww, c[1], c[2] + pz * ww];
      if (prev) quad(prev[0], prev[1], L, R, (i - 1) / N, u, 0);
      prev = [L, R];
    }
    // splash rings where it lands
    const cx = mouth[0] + dx * 0.45, cz = mouth[2] + dz * 0.45, r = 0.7, y = bottom + 0.015;
    quad([cx - r, y, cz - r], [cx + r, y, cz - r], [cx - r, y, cz + r], [cx + r, y, cz + r], 0, 1, 1);
  }
  const bamboo = pb.build(paintMaterial({ roughness: 0.6 }), { shadows: false });
  bamboo.castShadow = true;
  group.add(bamboo);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 1));
  geo.setIndex(index);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 }, uColor: { value: new THREE.Color(flow) } }]),
    vertexShader: /* glsl */`
      attribute float aKind;
      varying vec2 vUv; varying float vKind;
      #include <fog_pars_vertex>
      void main() {
        vUv = uv; vKind = aKind;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */`
      uniform float uTime; uniform vec3 uColor;
      varying vec2 vUv; varying float vKind;
      #include <fog_pars_fragment>
      void main() {
        float a;
        if (vKind < 0.5) {
          float streak = 0.6 + 0.4 * sin(vUv.y * 16.0 - uTime * 11.0 + sin(vUv.x * 6.0) * 2.0);
          a = (1.0 - pow(abs(vUv.x - 0.5) * 2.0, 2.0)) * streak * (0.55 + 0.45 * vUv.y);
        } else {
          float r = length(vUv - 0.5) * 2.0;
          a = (0.5 + 0.5 * sin(r * 20.0 - uTime * 7.0)) * (1.0 - smoothstep(0.15, 1.0, r)) * 0.6 + (1.0 - smoothstep(0.0, 0.3, r)) * 0.5;
        }
        if (a < 0.02) discard;
        gl_FragColor = vec4(uColor, a * 0.9);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const stream = new THREE.Mesh(geo, mat);
  stream.name = 'SpoutWater';
  stream.renderOrder = 4;
  stream.userData.update = (t) => { mat.uniforms.uTime.value = t; };
  group.add(stream);
  return group;
}
