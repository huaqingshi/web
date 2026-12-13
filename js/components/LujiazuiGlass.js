// LujiazuiGlass — the shared "glass and light" shader for the modern skyline, plus a small
// geometry builder. Nothing here uses textures or real lights: lit windows, LED skins, light
// lines and media façades are all computed in the fragment shader, so a whole tower (or a
// whole district of towers) is a single draw call.
//
//   const glass = glassMaterial({ skyTop, skyHorizon, afterglow });   // one per scene, shared
//   const gb = new GlassBuilder();
//   gb.loft(rings, { color, mode, lit, seed });   // rings = [[ [x, y, z], ... ], ...] bottom → top
//   const mesh = new THREE.Mesh(gb.geometry(), glass);
//
// mode: GLASS (curtain wall with lit windows) · LED (animated colour skin) · SOLID (floodlit
//       wall, no windows) · LINE (a bright light strip) · SCREEN (animated media façade)
import * as THREE from 'three';

export const GLASS = 0, LED = 1, SOLID = 2, LINE = 3, SCREEN = 4;

let shared = null;
/** The shared material. Call `material.uniforms.uTime.value = t` every frame (the components do). */
export function glassMaterial({ skyTop = 0x123a66, skyHorizon = 0xd8609a, afterglow = 0xff9a8a, cell = [0.85, 0.8] } = {}) {
  if (shared) {
    shared.uniforms.uSkyTop.value.set(skyTop); shared.uniforms.uSkyHorizon.value.set(skyHorizon); shared.uniforms.uAfterglow.value.set(afterglow);
    return shared;
  }
  shared = new THREE.ShaderMaterial({
    fog: true, side: THREE.DoubleSide,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uTime: { value: 0 }, uCell: { value: new THREE.Vector2(...cell) },
      uSkyTop: { value: new THREE.Color(skyTop) }, uSkyHorizon: { value: new THREE.Color(skyHorizon) }, uAfterglow: { value: new THREE.Color(afterglow) },
    }]),
    vertexShader: /* glsl */`
      attribute vec3 aColor;
      attribute vec3 aInfo;   // mode, lit amount, random seed
      varying vec3 vWorld; varying vec3 vNormal; varying vec2 vUv; varying vec3 vColor; varying vec3 vInfo;
      #include <fog_pars_vertex>
      void main() {
        vUv = uv; vColor = aColor; vInfo = aInfo;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        vNormal = mat3(modelMatrix) * normal;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */`
      uniform float uTime; uniform vec2 uCell; uniform vec3 uSkyTop; uniform vec3 uSkyHorizon; uniform vec3 uAfterglow;
      varying vec3 vWorld; varying vec3 vNormal; varying vec2 vUv; varying vec3 vColor; varying vec3 vInfo;
      #include <fog_pars_fragment>
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      vec3 pal(float t) { return 0.5 + 0.5 * cos(6.2832 * (t + vec3(0.0, 0.33, 0.67))); }
      void main() {
        vec3 V = normalize(cameraPosition - vWorld);
        vec3 N = normalize(vNormal);
        if (dot(N, V) < 0.0) N = -N;
        float mode = vInfo.x, lit = vInfo.y, seed = vInfo.z;
        float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
        vec3 R = reflect(-V, N);
        vec3 sky = mix(uSkyHorizon, uSkyTop, smoothstep(-0.05, 0.55, R.y));
        vec3 col;
        if (mode < 0.5) {            // glass curtain wall: dark glass, sky reflection, lit offices
          vec2 g = vUv / uCell, id = floor(g), f = fract(g);
          float r = mix(hash(id + seed * 31.0), hash(vec2(id.y * 1.7, seed * 13.0)), 0.45);
          float on = step(1.0 - lit, r);
          float pane = smoothstep(0.0, 0.12, f.x) * smoothstep(1.0, 0.88, f.x) * smoothstep(0.0, 0.18, f.y) * smoothstep(1.0, 0.78, f.y);
          float west = max(N.z, 0.0);  // faces turned to the river still catch the afterglow
          vec3 glass = (vColor * (0.022 + 0.05 * west) + sky * (0.035 + 0.42 * fres) + uAfterglow * west * 0.035) * (0.65 + 0.6 * smoothstep(0.0, 90.0, vWorld.y));
          vec3 lamp = mix(mix(vec3(1.0, 0.74, 0.42), vec3(0.74, 0.87, 1.0), step(0.55, hash(id.yx + seed))), vColor, 0.5);
          float detail = clamp(1.5 - max(fwidth(g.x), fwidth(g.y)) * 1.7, 0.0, 1.0);
          float glow = mix(lit * 0.5, on * pane * (0.55 + 0.65 * hash(id + 7.3)), detail);
          col = glass + lamp * glow * 1.05;
        } else if (mode < 1.5) {     // LED skin: slow colour change with a travelling band
          vec2 g = vUv / (uCell * 1.6), f = fract(g);
          float pane = smoothstep(0.0, 0.14, f.x) * smoothstep(0.0, 0.14, f.y);
          float k = 0.5 + 0.5 * sin(uTime * 0.28 + seed * 6.2832);
          vec3 led = mix(vColor, vColor.bgr * vec3(0.7, 0.75, 1.0) + vec3(0.05, 0.1, 0.3), k);
          float band = 0.72 + 0.28 * sin(vUv.y * 0.9 - uTime * 1.3 + seed * 20.0);
          col = led * band * (0.62 + 0.38 * pane) * lit * 1.55 + sky * fres * 0.25;
        } else if (mode < 2.5) {     // floodlit wall
          col = vColor * lit * (0.55 + 0.45 * abs(N.z)) + sky * 0.03;
        } else if (mode < 3.5) {     // light strip
          col = vColor * lit * (1.05 + 0.2 * sin(uTime * 1.7 + seed * 40.0 - vUv.y * 0.35));
        } else {                     // media façade: a slow advertising loop of colour bands
          vec2 p = vUv / 0.42, id = floor(p), f = fract(p);
          float wave = 0.5 + 0.5 * sin(id.x * 0.11 + id.y * 0.07 - uTime * 0.8 + seed * 9.0);
          float rise = 0.5 + 0.5 * sin(id.y * 0.14 - uTime * 0.55 + sin(id.x * 0.17 + seed * 4.0) * 1.6);
          vec3 c = mix(pal(seed + wave * 0.16 + uTime * 0.02), vColor, 0.5);
          float px = smoothstep(0.02, 0.22, f.x) * smoothstep(0.02, 0.22, f.y);
          float detail = clamp(1.5 - max(fwidth(p.x), fwidth(p.y)) * 1.7, 0.0, 1.0);
          col = c * (0.3 + 0.8 * wave * rise) * mix(0.7, px, detail) * lit * 1.15;
        }
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  return shared;
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3();

/** Collects quads, lofts, spheres and tubes into one geometry for `glassMaterial`. */
export class GlassBuilder {
  constructor() { this.pos = []; this.nrm = []; this.uv = []; this.col = []; this.info = []; this.ox = 0; this.oy = 0; this.oz = 0; }
  /** Everything added afterwards is shifted by this offset. */
  origin(x = 0, y = 0, z = 0) { this.ox = x; this.oy = y; this.oz = z; return this; }
  get triangles() { return this.pos.length / 9; }

  _style(o = {}) { return { c: new THREE.Color(o.color ?? 0x9fc0e8), info: [o.mode ?? GLASS, o.lit ?? 0.5, o.seed ?? 0] }; }
  _vert(p, n, uv, s) {
    this.pos.push(p[0] + this.ox, p[1] + this.oy, p[2] + this.oz); this.nrm.push(n.x, n.y, n.z); this.uv.push(uv[0], uv[1]);
    this.col.push(s.c.r, s.c.g, s.c.b); this.info.push(...s.info);
  }
  /** a → b → c → d go round the quad; uvs optional ([[u, v] × 4]); normals optional (smooth shading). */
  quad(a, b, c, d, uvs, s, normals) {
    _a.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); _b.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
    _n.crossVectors(_a, _b);
    if (_n.lengthSq() < 1e-10) { _a.set(c[0] - b[0], c[1] - b[1], c[2] - b[2]); _b.set(d[0] - b[0], d[1] - b[1], d[2] - b[2]); _n.crossVectors(_a, _b); }
    _n.normalize();
    const P = [a, b, c, d], U = uvs ?? [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (const i of [0, 1, 2, 0, 2, 3]) this._vert(P[i], normals ? normals[i] : _n, U[i], s);
  }
  /** Skin a stack of closed rings (same point count each). u runs round the perimeter, v = height. */
  loft(rings, o = {}) {
    const s = this._style(o), n = rings[0].length;
    const us = rings.map((r) => { const u = [0]; for (let i = 0; i < n; i++) { const p = r[i], q = r[(i + 1) % n]; u.push(u[i] + Math.hypot(q[0] - p[0], q[2] - p[2])); } return u; });
    for (let k = 0; k < rings.length - 1; k++) {
      const A = rings[k], B = rings[k + 1];
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        this.quad(A[i], A[j], B[j], B[i], [[us[k][i], A[i][1]], [us[k][i + 1], A[j][1]], [us[k + 1][i + 1], B[j][1]], [us[k + 1][i], B[i][1]]], s);
      }
    }
    if (o.cap !== false) this.cap(rings[rings.length - 1], o.capColor ?? 0x1a2030);
    return this;
  }
  /** A flat roof over a ring. */
  cap(ring, color = 0x1a2030) {
    const s = this._style({ color, mode: SOLID, lit: 0.5 }), n = ring.length, c = [0, 0, 0];
    for (const p of ring) { c[0] += p[0] / n; c[1] += p[1] / n; c[2] += p[2] / n; }
    _n.set(0, 1, 0);
    for (let i = 0; i < n; i++) { this._vert(ring[i], _n, [0, 0], s); this._vert(ring[(i + 1) % n], _n, [1, 0], s); this._vert(c, _n, [0, 1], s); }
    return this;
  }
  /** An upright box; (x, z) centre, y0 = bottom. */
  box(x, y0, z, w, h, d, o = {}) {
    return this.loft([rect(x, y0, z, w, d), rect(x, y0 + h, z, w, d)], o);
  }
  /** A sphere (smooth). */
  sphere(x, y, z, r, o = {}, wSeg = 16, hSeg = 10) {
    const s = this._style(o), P = (i, j) => {
      const th = (i / wSeg) * Math.PI * 2, ph = (j / hSeg) * Math.PI, sn = Math.sin(ph);
      const n = new THREE.Vector3(Math.cos(th) * sn, Math.cos(ph), Math.sin(th) * sn);
      return { p: [x + n.x * r, y + n.y * r, z + n.z * r], n, uv: [th * r, y + n.y * r] };
    };
    for (let j = 0; j < hSeg; j++) for (let i = 0; i < wSeg; i++) {
      const a = P(i, j + 1), b = P(i + 1, j + 1), c = P(i + 1, j), d = P(i, j);
      this.quad(a.p, b.p, c.p, d.p, [a.uv, b.uv, c.uv, d.uv], s, [a.n, b.n, c.n, d.n]);
    }
    return this;
  }
  /** A round bar between two points (legs, masts, jibs). */
  tube(p, q, r0, r1 = r0, o = {}, seg = 7) {
    const axis = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), len = axis.length();
    axis.normalize();
    const u = new THREE.Vector3(1, 0, 0); if (Math.abs(axis.x) > 0.9) u.set(0, 0, 1);
    const e1 = new THREE.Vector3().crossVectors(axis, u).normalize(), e2 = new THREE.Vector3().crossVectors(axis, e1);
    const ring = (c, r) => Array.from({ length: seg }, (_, i) => { const a = (i / seg) * Math.PI * 2, cs = Math.cos(a) * r, sn = Math.sin(a) * r; return [c[0] + e1.x * cs + e2.x * sn, c[1] + e1.y * cs + e2.y * sn, c[2] + e1.z * cs + e2.z * sn]; });
    const A = ring(p, r0), B = ring(q, r1), s = this._style(o);
    for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; this.quad(A[i], A[j], B[j], B[i], [[i, 0], [i + 1, 0], [i + 1, len], [i, len]], s); }
    return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('aColor', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aInfo', new THREE.Float32BufferAttribute(this.info, 3));
    return g;
  }
  /** Build the mesh; its userData.update keeps the shader clock running. */
  build(material = glassMaterial(), name = 'Glass') {
    const mesh = new THREE.Mesh(this.geometry(), material);
    mesh.name = name;
    mesh.userData.update = (t) => { material.uniforms.uTime.value = t; };
    return mesh;
  }
}

/** Ring helpers: every ring is a list of [x, y, z] going round. */
export function rect(x, y, z, w, d, chamfer = 0) {
  const a = w / 2, b = d / 2, c = Math.min(chamfer, a, b);
  if (!c) return [[x - a, y, z + b], [x + a, y, z + b], [x + a, y, z - b], [x - a, y, z - b]];
  return [[x - a + c, y, z + b], [x + a - c, y, z + b], [x + a, y, z + b - c], [x + a, y, z - b + c], [x + a - c, y, z - b], [x - a + c, y, z - b], [x - a, y, z - b + c], [x - a, y, z + b - c]];
}
export function ngon(x, y, z, r, n = 12, turn = 0, rz = r) {
  return Array.from({ length: n }, (_, i) => { const a = turn - (i / n) * Math.PI * 2; return [x + Math.cos(a) * r, y, z + Math.sin(a) * rz]; });
}
