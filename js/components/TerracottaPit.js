// TerracottaPit — the excavated trench of Pit 1 at the mausoleum of the First Emperor.
// Long brick-paved corridors run east–west (along X), divided by rammed-earth partition walls whose
// tops still carry the grooves left by the roof timbers. The western end is left unexcavated:
// there the collapsed roof and its earth cover still fill the corridors.
//
// 1 unit = 1 m. The paved floor is y = 0, the figures face east (+X).
//   const pit = createTerracottaPit({ corridors: 9 });
//   pit.userData.corridorZ     → centre line (z) of every corridor
//   pit.userData.fillHeight(x, z) → height of the unexcavated earth at a point (≤ 0 where dug out)
//
//   createTerracottaLightShafts({ spots: [[x, z, radius], …], sunDir })
//     shafts of dusty light falling on those spots. An invisible roof with matching openings casts
//     the shadow everywhere else, so the pools of light on the ground are real sunlight.
import * as THREE from 'three';
import { brickTexture, mottledTexture } from '../core/textures.js';
import { fbm2, smoothstep } from '../core/rng.js';
import { PartBuilder } from '../core/geo.js';
import { rammedEarthTexture } from './AltarHall.js';

const _c = new THREE.Color();

// A strip of ground swept along X: `section(x)` returns the cross-section [[z, y], …] at that x.
function sweep(x0, x1, stepX, section, shade) {
  const nx = Math.max(1, Math.round((x1 - x0) / stepX));
  const first = section(x0), nz = first.length;
  const pos = [], uv = [], col = [], idx = [];
  for (let i = 0; i <= nx; i++) {
    const x = x0 + ((x1 - x0) * i) / nx, sec = i === 0 ? first : section(x);
    let run = 0;
    for (let k = 0; k < nz; k++) {
      const [z, y] = sec[k];
      if (k) run += Math.hypot(z - sec[k - 1][0], y - sec[k - 1][1]);
      pos.push(x, y, z); uv.push(x / 3.4, run / 3.4);
      const s = shade(x, y, z);
      col.push(s, s * 0.97, s * 0.93);
    }
  }
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz - 1; k++) {
    const a = i * nz + k, b = a + nz;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function createTerracottaPit({
  corridors = 9, corridorWidth = 3.3, partition = 2.1,
  east = 29, west = -40,            // partition walls run between these X
  front = 8,                        // open gallery across the east end, where the vanguard stands
  wallHeight = 1.45, depth = 3.8,    // height of the partitions; height of the ground around the pit
  fillFrom = -15, fillFull = -27,   // the unexcavated earth starts at fillFrom and is whole by fillFull
  earth = 0xa8906c, brick = 0x9b8d7c,
  ramp = { width: 2.3, length: 11.5 }, // an earth ramp from the ground above down to the front gallery (false for none)
  lowPower = false,
} = {}) {
  const group = new THREE.Group();
  group.name = 'TerracottaPit';
  const W = (corridors * corridorWidth + (corridors - 1) * partition) / 2;
  const pitch = corridorWidth + partition;
  const corridorZ = Array.from({ length: corridors }, (_, i) => -W + corridorWidth / 2 + i * pitch);
  const wallZ = Array.from({ length: corridors - 1 }, (_, i) => -W + corridorWidth + partition / 2 + i * pitch);
  const xEnd = east + front;

  // grooves pressed into the earth by the roof timbers, which lay side by side across the corridors
  const groove = (x) => 0.1 * Math.pow(0.5 + 0.5 * Math.cos((x * Math.PI * 2) / 1.2), 2);
  const overCorridor = (z) => { // 1 above a corridor, 0 above a partition wall
    const t = ((z + W) % pitch + pitch) % pitch;
    return smoothstep(0, 0.5, t) * (1 - smoothstep(corridorWidth - 0.5, corridorWidth, t));
  };
  const fillHeight = (x, z) => {
    const edge = fillFrom + (fbm2(z * 0.12, 3.3, { seed: 8 }) - 0.5) * 9;            // ragged excavation front
    const s = smoothstep(0, 1, (edge - x) / (fillFrom - fillFull));
    if (s <= 0) return -0.4;
    const lumps = (fbm2(x * 0.22, z * 0.22, { seed: 4 }) - 0.5) * 0.9;
    const top = wallHeight + 0.5 - overCorridor(z) * 0.55 + groove(x) * 1.6 + lumps * 0.5; // sags where the roof fell in
    return -0.4 + (top + 0.4) * Math.pow(s, 0.8) + lumps * 0.6 * s * (1 - s) * 4;
  };

  const pb = new PartBuilder();
  const step = lowPower ? 0.8 : 0.4;
  // --- partition walls -------------------------------------------------------------------
  for (const zc of wallZ) {
    const h = (x, z) => {
      const ends = smoothstep(east, east - 2.5, x);                                    // worn down at the east end
      const wear = fbm2(x * 0.16, zc * 0.3 + z * 0.4, { seed: 5 }) * 0.55;
      return wallHeight * (0.72 + 0.28 * ends) - wear * 0.6 + groove(x);
    };
    const p = partition / 2;
    pb.add(sweep(west - 1, east, step, (x) => {
      const hl = h(x, -1), hc = h(x, 0), hr = h(x, 1);
      return [[zc - p - 0.12, -0.05], [zc - p, hl * 0.7], [zc - p + 0.22, hl - 0.04], [zc, hc + 0.05], [zc + p - 0.22, hr - 0.04], [zc + p, hr * 0.7], [zc + p + 0.12, -0.05]];
    }, (x, y) => 0.72 + 0.3 * Math.min(1, y / wallHeight) + (fbm2(x * 0.4, y * 2 + zc, { seed: 12 }) - 0.5) * 0.22));
    // rounded east end of the wall
    const cap = new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2);
    cap.scale(1.1, wallHeight * 0.74, p + 0.05);
    pb.add(cap, { pos: [east - 0.05, -0.02, zc], color: 0xd9d2c4 });
  }
  // --- the unexcavated west end -------------------------------------------------------------
  const zs = [];
  const zStep = lowPower ? 1.1 : 0.55;
  for (let z = -W - 0.6; z <= W + 0.6001; z += zStep) zs.push(z);
  pb.add(sweep(west - 3, fillFrom + 5, lowPower ? 0.8 : 0.4, (x) => zs.map((z) => [z, fillHeight(x, z)]),
    (x, y, z) => 0.74 + 0.26 * Math.min(1, Math.max(0, y / wallHeight)) + (fbm2(x * 0.5, z * 0.5, { seed: 2 }) - 0.5) * 0.2));
  // --- the ground around the pit -------------------------------------------------------------
  const T = 3.4, rim = 22, c1 = 0xb9b0a2;
  const box = (x0, x1, z0, z1) => pb.box(x1 - x0, depth + 1, z1 - z0, { pos: [(x0 + x1) / 2, (depth - 1) / 2, (z0 + z1) / 2], tile: T, color: c1 });
  box(xEnd, xEnd + rim, -W - 0.6 - rim, W + 0.6 + rim);            // east
  box(west - 3 - rim, west - 3, -W - 0.6 - rim, W + 0.6 + rim);    // west
  box(west - 3, xEnd, W + 0.6, W + 0.6 + rim);                     // south
  box(west - 3, xEnd, -W - 0.6 - rim, -W - 0.6);                   // north
  // --- an earth ramp in the north-east corner: the way down from the ground above to the pit floor --
  if (ramp) {
    const x0 = xEnd - ramp.width, x1 = xEnd, zT = -W - 0.6, zB = zT + ramp.length, D = depth;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([
      x0, D, zT, x0, 0, zB, x1, 0, zB, x0, D, zT, x1, 0, zB, x1, D, zT,   // the slope
      x0, 0, zT, x0, 0, zB, x0, D, zT,                                    // its open side
    ], 3));
    const s = Math.hypot(ramp.length, D) / T;
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, s, ramp.width / T, s, 0, 0, ramp.width / T, s, ramp.width / T, 0, 0, 0, ramp.length / T, 0, 0, D / T], 2));
    pb.add(g, { color: 0xc4b79f });
  }
  const eTex = rammedEarthTexture({ color: earth, layers: 10, seed: 9 });
  const earthMesh = pb.build(new THREE.MeshStandardMaterial({ map: eTex, bumpMap: eTex, bumpScale: 0.9, vertexColors: true, roughness: 1 }));
  earthMesh.name = 'earth';
  group.add(earthMesh);

  // --- brick paving ------------------------------------------------------------------------------
  const fw = xEnd - (west - 3), fd = W * 2 + 1.2;
  const floorGeo = new THREE.PlaneGeometry(fw, fd);
  const uv = floorGeo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * fw) / 2.2, (uv.getY(i) * fd) / 2.2);
  floorGeo.rotateX(-Math.PI / 2);
  const bTex = brickTexture({ color: brick, mortar: 0x5f554a, rows: 8, cols: 4, variation: 0.2, seed: 23 });
  const floor = new THREE.Mesh(floorGeo, new THREE.MeshStandardMaterial({ map: bTex, bumpMap: bTex, bumpScale: 0.5, roughness: 0.97, color: 0xd8cfc2 }));
  floor.position.set((xEnd + west - 3) / 2, 0, 0);
  floor.receiveShadow = true;
  floor.name = 'paving';
  group.add(floor);

  // trodden ground around the edge of the excavation
  const gTex = mottledTexture({ color: 0x7d6c56, contrast: 0.3, scale: 6, seed: 41 });
  const outer = new THREE.Shape(), X0 = west - 3 - rim, X1 = xEnd + rim, Z = W + 0.6 + rim;
  outer.moveTo(X0, -Z); outer.lineTo(X1, -Z); outer.lineTo(X1, Z); outer.lineTo(X0, Z); outer.closePath();
  const hole = new THREE.Path();
  hole.moveTo(west - 3, -W - 0.6); hole.lineTo(west - 3, W + 0.6); hole.lineTo(xEnd, W + 0.6); hole.lineTo(xEnd, -W - 0.6); hole.closePath();
  outer.holes.push(hole);
  const rimGeo = new THREE.ShapeGeometry(outer);
  const ruv = rimGeo.attributes.uv;
  for (let i = 0; i < ruv.count; i++) ruv.setXY(i, ruv.getX(i) / 9, ruv.getY(i) / 9);
  rimGeo.rotateX(-Math.PI / 2);
  const rimTop = new THREE.Mesh(rimGeo, new THREE.MeshStandardMaterial({ map: gTex, roughness: 1 }));
  rimTop.position.y = depth + 0.01;
  rimTop.receiveShadow = true;
  rimTop.name = 'ground';
  group.add(rimTop);

  group.userData = { corridorZ, wallZ, halfWidth: W, east, west, xEnd, depth, wallHeight, fillFrom, fillFull, fillHeight };
  return group;
}

/**
 * Shafts of light. spots: [[x, z, radius], …] are the places on the pit floor the light should fall.
 * sunDir points from the scene toward the sun (use ctx.atmo.sunDir).
 */
export function createTerracottaLightShafts({ spots = [], sunDir = new THREE.Vector3(0.4, 1, 0.3), height = 27, color = 0xffe3b4, opacity = 0.2, roofSize = 320 } = {}) {
  const group = new THREE.Group();
  group.name = 'TerracottaLightShafts';
  const L = sunDir.clone().normalize(), kx = L.x / L.y, kz = L.z / L.y;

  // invisible roof with openings: it only exists in the shadow map
  const cx = kx * height, cz = kz * height, h = roofSize / 2;
  const shape = new THREE.Shape();
  shape.moveTo(cx - h, -cz - h); shape.lineTo(cx + h, -cz - h); shape.lineTo(cx + h, -cz + h); shape.lineTo(cx - h, -cz + h); shape.closePath();
  for (const [x, z, r] of spots) {
    const hole = new THREE.Path();
    hole.absellipse(x + cx, -(z + cz), r, r, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }
  const roofGeo = new THREE.ShapeGeometry(shape, 10);
  roofGeo.rotateX(-Math.PI / 2);
  const roof = new THREE.Mesh(roofGeo, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }));
  roof.position.y = height;
  roof.castShadow = true;
  roof.frustumCulled = false;
  roof.name = 'shadow-roof';
  group.add(roof);

  // the visible beams: sheared cylinders, brightest where you look along them, fading toward the floor
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uTime: { value: 0 } },
    vertexShader: /* glsl */`
      varying vec3 vN; varying vec3 vV; varying vec2 vUv; varying float vDist;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        vDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor; uniform float uOpacity, uTime;
      varying vec3 vN; varying vec3 vV; varying vec2 vUv; varying float vDist;
      void main() {
        float core = pow(abs(dot(normalize(vN), normalize(vV))), 1.7);           // soft edges
        float fall = mix(0.3, 1.0, vUv.y) * smoothstep(0.0, 0.05, vUv.y) * smoothstep(1.0, 0.8, vUv.y);
        float streak = 0.78 + 0.22 * sin(vUv.x * 56.0 + sin(vUv.x * 17.0) * 3.0 + uTime * 0.15);
        float a = uOpacity * core * fall * streak * exp(-vDist * 0.006) * smoothstep(0.5, 4.0, vDist);
        gl_FragColor = vec4(uColor * a, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  for (const [x, z, r] of spots) {
    const g = new THREE.CylinderGeometry(r, r, height, 20, 1, true);
    g.translate(0, height / 2, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + kx * p.getY(i), p.getY(i), p.getZ(i) + kz * p.getY(i));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.position.set(x, 0, z);
    m.renderOrder = 12;
    m.frustumCulled = false;
    group.add(m);
  }
  group.userData.update = (t) => { mat.uniforms.uTime.value = t; };
  return group;
}
