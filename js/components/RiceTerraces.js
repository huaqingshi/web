// RiceTerraces — a valley cut into flooded rice paddies, plus the wild hills around it.
//
//   const field = terraceField({ step: 1.5, bowl: [6, 34], slope: 0.2 });   // the shape of the land (pure maths)
//   const land  = createRiceTerraces({ field, size: 190, segments: 150, sunDir });
//   field.heightAt(x, z)        → ground height anywhere (stand things on it)
//   field.paddyAt(x, z)         → { level, frac, water, floor, planted } if that spot is inside a paddy, else null
//   field.edgeAt(angle, level)  → a point on the outer rim (the bund) of a terrace, looking out from the valley floor
//   field.along(angle, h)       → the point in that direction where the un-terraced slope reaches height h
//
// How it works: the land is a smooth slope rising away from a low point (the "bowl"). Inside the farmed
// zone the slope is snapped to steps of `step` metres — each step is one paddy. Grid points next to a
// drop are slid sideways onto the exact contour line and raised a little: that is the earth bund. A
// second mesh lies just above the paddy floors as the water. The water does not really reflect the
// scene: it shows a sky gradient chosen by viewing angle (mirror-bright at a low angle, muddy when you
// look straight down) and, on planted paddies, faint green rows that follow the contour.
import * as THREE from 'three';
import { fbm2, smoothstep, hash2 } from '../core/rng.js';

/**
 * The shape of the land.
 * @param step    height of one terrace
 * @param bowl    [x, z] of the lowest point of the valley; terraces ring around it
 * @param slope   how fast the land rises away from the bowl
 * @param farmed  [lowest, highest] ground height that is terraced
 * @param reach   how far from the bowl the farmed zone extends; beyond it wild hills climb steeply
 * @param pads    [{ x, z, r, y }] flat building plots (a village) cut out of the terraces
 * @param rows    seedling rows across one paddy
 * @param plant   (level, x, z) => true if that paddy has been planted
 */
export function terraceField({
  step = 1.5, bowl = [6, 34], slope = 0.2, farmed = [-9, 27], reach = 104, pads = [], seed = 7,
  bund = 0.3, water = 0.14, squash = 0.86, rows = 9, hills = 0.45,
  plant = (level) => hash2(level, 3, seed) > 0.35,
} = {}) {
  const raw = (x, z) => {
    const d = Math.hypot(x - bowl[0], (z - bowl[1]) * squash);
    const lobes = (fbm2(x * 0.011 + 3.1, z * 0.011 + 7.7, { octaves: 3, seed }) - 0.5) * 13;   // spurs and hollows
    return slope * d - 2.2 + lobes * smoothstep(8, 40, d);
  };
  const edgeNoise = (x, z) => (fbm2(x * 0.03, z * 0.03, { octaves: 2, seed: seed + 9 }) - 0.5) * 26;
  const padAt = (x, z) => {
    for (const p of pads) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r * 1.4) return { p, k: 1 - smoothstep(p.r * 0.8, p.r * 1.4, d) }; }
    return null;
  };
  const farmedAt = (x, z, h = raw(x, z)) => {
    if (h < farmed[0] || h > farmed[1]) return 0;
    if (Math.hypot(x - bowl[0], z - bowl[1]) > reach + edgeNoise(x, z)) return 0;
    const pad = padAt(x, z);
    return pad && pad.k > 0.02 ? 0 : 1;
  };
  const wild = (x, z, h) => {
    const hh = h < 18 ? h : 18 + (h - 18) * 0.35;                      // the slope eases off above the fields
    let y = hh + (fbm2(x * 0.06, z * 0.06, { octaves: 3, seed: seed + 3 }) - 0.5) * 2.4;
    const beyond = Math.hypot(x - bowl[0], z - bowl[1]) - (reach + edgeNoise(x, z));
    if (beyond > 0) y += hills * 50 * (1 - Math.exp(-beyond / 50)) * (0.5 + fbm2(x * 0.02, z * 0.02, { octaves: 2, seed: seed + 5 }));   // wooded hills ring the fields
    const pad = padAt(x, z);
    return pad ? y + (pad.p.y - y) * pad.k : y;
  };
  const levelOf = (h) => Math.max(0, Math.floor(h / step));
  const heightAt = (x, z) => {
    const h = raw(x, z);
    return farmedAt(x, z, h) ? levelOf(h) * step : wild(x, z, h);
  };
  const paddyAt = (x, z) => {
    const h = raw(x, z);
    if (!farmedAt(x, z, h)) return null;
    const level = levelOf(h), frac = h / step - level;
    return { level, frac, water: level * step + water, floor: level * step, planted: !!plant(level, x, z) };
  };
  // The point along `angle` (0 = +x, -PI/2 = north/-z) from the bowl where the smooth slope reaches height h.
  const along = (angle, h, guess = (h + 2.2) / slope) => {
    const dx = Math.cos(angle), dz = Math.sin(angle);
    let d = guess;
    for (let i = 0; i < 5; i++) {
      const a = raw(bowl[0] + dx * d, bowl[1] + dz * d), b = raw(bowl[0] + dx * (d + 0.5), bowl[1] + dz * (d + 0.5));
      d += (h - a) / Math.max(0.03, (b - a) / 0.5);
    }
    return { x: bowl[0] + dx * d, z: bowl[1] + dz * d, d, dir: [dx, dz] };
  };
  // A point on the rim of terrace `level`; `inset` metres back from the bund, into the paddy.
  const edgeAt = (angle, level, inset = 0) => {
    const p = along(angle, level * step);
    const q = inset ? { ...p, x: p.x + p.dir[0] * inset, z: p.z + p.dir[1] * inset } : p;
    return { ...q, y: level * step, level, farmed: !!farmedAt(q.x + p.dir[0] * 0.4, q.z + p.dir[1] * 0.4) };
  };
  return { step, bowl, bund, water, rows, slope, reach, raw, farmedAt, heightAt, paddyAt, along, edgeAt, plant, levelOf };
}

const GROUND = { mud: 0x5e4c3a, bund: 0xa6a25c, bank: 0x7f8a4a, grass: 0x6f8f4e, forest: 0x4a6c42, rock: 0x857c69, wet: 0x74593f };

export function createRiceTerraces({
  field = terraceField(), size = 190, segments = 150, center = [0, 0],
  sunDir = new THREE.Vector3(-0.3, 0.25, -0.9), zenith = 0x7d92c4, horizon = 0xffc9a2, sunColor = 0xffe2b4, mud = 0x4a4032,
  seedling = 0x7fae3c, brightness = 0.6, palette = GROUND, skirt = { size: 560, segments: 40 },
} = {}) {
  const group = new THREE.Group();
  group.name = 'RiceTerraces';
  const n = segments + 1, cell = size / segments, step = field.step;
  const P = Object.fromEntries(Object.entries(palette).map(([key, v]) => [key, new THREE.Color(v)]));

  const wildColor = (c, tone, h, rawh) => {
    c.copy(P.grass).lerp(P.forest, smoothstep(0.35, 0.7, tone));
    c.lerp(P.rock, smoothstep(40, 80, h) * 0.5);
    if (rawh < 0.4) c.lerp(P.bank, 0.6);
    return c;
  };

  // 1. sample the land on a grid
  const N = n * n;
  const px = new Float32Array(N), pz = new Float32Array(N), py = new Float32Array(N), rawH = new Float32Array(N);
  const level = new Int16Array(N), farmed = new Uint8Array(N), kind = new Uint8Array(N);   // kind: 1 = bund (rim), 2 = foot of the wall above
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, x = center[0] - size / 2 + i * cell, z = center[1] - size / 2 + j * cell, h = field.raw(x, z);
    px[k] = x; pz[k] = z; rawH[k] = h;
    farmed[k] = field.farmedAt(x, z, h);
    level[k] = field.levelOf(h);
    py[k] = farmed[k] ? level[k] * step : field.heightAt(x, z);
  }
  // 2. find the rims (a lower neighbour) and the wall feet (a higher neighbour)
  const NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i;
    if (!farmed[k]) continue;
    let lower = false, higher = false;
    for (const [di, dj] of NB) {
      const a = i + di, b = j + dj;
      if (a < 0 || b < 0 || a >= n || b >= n) continue;
      const q = b * n + a;
      if (farmed[q] ? level[q] < level[k] : py[q] < py[k] + 0.3) lower = true;
      if (farmed[q] && level[q] > level[k]) higher = true;
    }
    kind[k] = lower ? 1 : higher ? 2 : 0;
  }
  // 3. slide those points onto the contour so bunds and walls follow smooth curves instead of the grid
  const aFrac = new Float32Array(N);
  for (let k = 0; k < N; k++) {
    if (!farmed[k]) continue;
    const x = px[k], z = pz[k], h = rawH[k];
    let frac = h / step - level[k];
    if (kind[k]) {
      const gx = (field.raw(x + 0.3, z) - h) / 0.3, gz = (field.raw(x, z + 0.3) - h) / 0.3, g = Math.max(0.05, Math.hypot(gx, gz));
      const want = kind[k] === 1 ? level[k] * step + 0.02 : (level[k] + 1) * step - 0.07;   // rim sits on the contour, foot just below the next
      const move = Math.max(-cell * 0.95, Math.min(cell * 0.95, (want - h) / g));
      const nx = x + (gx / g) * move, nz = z + (gz / g) * move;
      if (field.farmedAt(nx, nz) && field.levelOf(field.raw(nx, nz)) === level[k]) {
        px[k] = nx; pz[k] = nz;
        frac = field.raw(nx, nz) / step - level[k];
      }
    }
    aFrac[k] = frac;
  }

  // 4. ground mesh
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), c = new THREE.Color();
  for (let k = 0; k < N; k++) {
    const x = px[k], z = pz[k], tone = fbm2(x * 0.07, z * 0.07, { octaves: 3, seed: 21 });
    let h = py[k];
    if (farmed[k]) {
      if (kind[k] === 1) { h += field.bund * (0.85 + tone * 0.4); c.copy(P.bund).lerp(P.bank, tone); }
      else if (kind[k] === 2) c.copy(P.wet);
      else c.copy(P.mud);
    } else wildColor(c, tone, h, rawH[k]);
    c.multiplyScalar(0.82 + tone * 0.36);
    pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z;
    col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
  }
  const index = [], waterIndex = [];
  for (let j = 0; j < segments; j++) for (let i = 0; i < segments; i++) {
    const a = j * n + i, b = a + 1, d = a + n, e = d + 1;
    // split each cell along the diagonal that joins the two closest heights (keeps terrace walls crisp)
    if (Math.abs(pos[a * 3 + 1] - pos[e * 3 + 1]) <= Math.abs(pos[b * 3 + 1] - pos[d * 3 + 1])) index.push(a, d, e, a, e, b);
    else index.push(a, d, b, b, d, e);
    if (farmed[a] && farmed[b] && farmed[d] && farmed[e] && level[a] === level[b] && level[a] === level[d] && level[a] === level[e]
      && !(kind[a] === 1 && kind[b] === 1 && kind[d] === 1 && kind[e] === 1)) waterIndex.push(a, d, b, b, d, e);
  }
  const ground = new THREE.BufferGeometry();
  ground.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  ground.setAttribute('color', new THREE.BufferAttribute(col, 3));
  ground.setIndex(index);
  ground.computeVertexNormals();
  const land = new THREE.Mesh(ground, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1, metalness: 0 }));
  land.name = 'TerraceGround';
  land.receiveShadow = true; land.castShadow = true;
  group.add(land);

  // 4b. a coarse apron of hills beyond the detailed square, so the valley never ends in a cliff
  if (skirt) {
    const sn = skirt.segments + 1, sc = skirt.size / skirt.segments, sp = new Float32Array(sn * sn * 3), scol = new Float32Array(sn * sn * 3), inside = new Uint8Array(sn * sn), si = [];
    for (let j = 0; j < sn; j++) for (let i = 0; i < sn; i++) {
      const k = j * sn + i, x = center[0] - skirt.size / 2 + i * sc, z = center[1] - skirt.size / 2 + j * sc;
      inside[k] = Math.max(Math.abs(x - center[0]), Math.abs(z - center[1])) < size / 2 - 1 ? 1 : 0;
      const h = field.heightAt(x, z), tone = fbm2(x * 0.07, z * 0.07, { octaves: 3, seed: 21 });
      sp[k * 3] = x; sp[k * 3 + 1] = h - (inside[k] ? 3 : 0.4); sp[k * 3 + 2] = z;
      wildColor(c, tone, h, 9).multiplyScalar(0.82 + tone * 0.36);
      scol[k * 3] = c.r; scol[k * 3 + 1] = c.g; scol[k * 3 + 2] = c.b;
    }
    for (let j = 0; j < skirt.segments; j++) for (let i = 0; i < skirt.segments; i++) {
      const a = j * sn + i, b = a + 1, d = a + sn, e = d + 1;
      if (inside[a] && inside[b] && inside[d] && inside[e]) continue;
      si.push(a, d, b, b, d, e);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    sg.setAttribute('color', new THREE.BufferAttribute(scol, 3));
    sg.setIndex(si);
    sg.computeVertexNormals();
    const apron = new THREE.Mesh(sg, land.material);
    apron.name = 'OuterHills';
    apron.receiveShadow = true;
    group.add(apron);
  }

  // 5. water: the same grid points, flat at each paddy's water line; `aWater` is 0 on the bund so the edge fades out
  const wpos = new Float32Array(N * 3), aWater = new Float32Array(N), aLevel = new Float32Array(N), aPlant = new Float32Array(N);
  for (let k = 0; k < N; k++) {
    wpos[k * 3] = px[k]; wpos[k * 3 + 1] = level[k] * step + field.water; wpos[k * 3 + 2] = pz[k];
    aWater[k] = farmed[k] && kind[k] !== 1 ? 1 : 0;
    aLevel[k] = level[k];
    aPlant[k] = farmed[k] && field.plant(level[k], px[k], pz[k]) ? 1 : 0;
  }
  const wgeo = new THREE.BufferGeometry();
  wgeo.setAttribute('position', new THREE.BufferAttribute(wpos, 3));
  wgeo.setAttribute('aWater', new THREE.BufferAttribute(aWater, 1));
  wgeo.setAttribute('aLevel', new THREE.BufferAttribute(aLevel, 1));
  wgeo.setAttribute('aFrac', new THREE.BufferAttribute(aFrac, 1));
  wgeo.setAttribute('aPlant', new THREE.BufferAttribute(aPlant, 1));
  wgeo.setIndex(waterIndex);
  const wmat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uZenith: { value: new THREE.Color(zenith) }, uHorizon: { value: new THREE.Color(horizon) }, uSun: { value: new THREE.Color(sunColor) },
      uMud: { value: new THREE.Color(mud) }, uGreen: { value: new THREE.Color(seedling) }, uSunDir: { value: sunDir.clone().normalize() },
      uTime: { value: 0 }, uRows: { value: field.rows }, uBright: { value: brightness },
    }]),
    vertexShader: /* glsl */`
      attribute float aWater, aLevel, aFrac, aPlant;
      varying vec3 vWorld; varying float vWater, vLevel, vFrac, vPlant;
      #include <fog_pars_vertex>
      void main() {
        vWater = aWater; vLevel = aLevel; vFrac = aFrac; vPlant = aPlant;
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        vec4 mvPosition = viewMatrix * w;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uZenith, uHorizon, uSun, uMud, uGreen, uSunDir; uniform float uTime, uRows, uBright;
      varying vec3 vWorld; varying float vWater, vLevel, vFrac, vPlant;
      #include <fog_pars_fragment>
      void main() {
        float edge = smoothstep(0.34, 0.6, vWater);
        if (edge < 0.01) discard;
        vec3 V = normalize(cameraPosition - vWorld);
        vec2 p = vWorld.xz;
        // crossing wave trains on a slowly bending surface (straight trains alone line up into a visible grid)
        p += 2.6 * vec2(sin(p.y * 0.21 + uTime * 0.1 + vLevel), sin(p.x * 0.17 - uTime * 0.08));
        float a = sin(dot(p, vec2(1.1, 0.5)) + uTime * 0.7 + vLevel * 3.1) + sin(dot(p, vec2(-0.37, 1.43)) - uTime * 0.55);
        float b = sin(dot(p, vec2(2.9, -1.7)) - uTime * 1.0 + vLevel) + sin(dot(p, vec2(0.83, 3.61)) + uTime * 0.8) + sin(dot(p, vec2(-2.3, -2.9)) + uTime * 0.6);
        vec3 N = normalize(vec3(a * 0.006 + b * 0.004, 1.0, b * 0.006 - a * 0.004));
        vec3 R = reflect(-V, N);
        vec3 sky = mix(uHorizon, uZenith, pow(clamp(R.y, 0.0, 1.0), 0.7)) * uBright;
        float s = max(dot(normalize(vec3(R.x, abs(R.y), R.z)), uSunDir), 0.0);
        sky += uSun * (pow(s, 10.0) * 0.22 + pow(s, 140.0) * 1.7);
        float fres = 0.36 + 0.64 * pow(1.0 - clamp(V.y, 0.0, 1.0), 2.2);
        float tint = 0.9 + 0.16 * fract(sin(vLevel * 12.9898) * 43758.5453);   // no two paddies quite alike
        vec3 c = mix(uMud, sky * tint, fres) * (0.8 + 0.2 * smoothstep(0.5, 0.95, vWater));
        // seedling rows on planted paddies; they blur into an even green wash far away
        float rf = vFrac * uRows, fw = fwidth(rf);
        float row = abs(fract(rf) - 0.5) * 2.0;
        float line = 1.0 - smoothstep(0.05, 0.22 + fw * 1.5, row);
        line = mix(line, 0.16, clamp(fw * 1.6, 0.0, 1.0));
        float inPaddy = smoothstep(0.1, 0.17, vFrac) * (1.0 - smoothstep(0.9, 0.96, vFrac));
        c = mix(c, uGreen * (0.45 + 0.55 * fres), line * vPlant * inPaddy * 0.5);
        gl_FragColor = vec4(c, edge);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const water = new THREE.Mesh(wgeo, wmat);
  water.name = 'PaddyWater';
  water.renderOrder = 2;
  group.add(water);
  group.userData.update = (t) => { wmat.uniforms.uTime.value = t; };

  group.userData.field = field;
  group.userData.water = water;
  return group;
}
