// MakerRoom — the room around the maker's desk:
//   createMakerRoom()         floor, the back wall with a window opening, sill, skirting, a rug
//   createMakerWindowView()   what is outside: a rainy city at night, and rain running down the glass
//   createMakerFairyLights()  a string of small warm bulbs along the top of the window
//   createMakerDesk()         the desk (userData.top = height of the desk top)
//   createMakerStool()        a round stool pushed back from the desk
//   createMakerCorkBoard()    the pin board on the wall: timeline, design statement, checklist
// Sizes are in units of 10 cm (the desk is 1.8 m long). The back wall faces +Z.
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial, woodMaterial, glowMaterial } from '../core/materials.js';
import { makeCanvas, canvasTexture, cached, noiseTexture } from '../core/textures.js';
import { makeRng } from '../core/rng.js';
import { createParticles } from '../core/atmosphere.js';

const HAND = '"Segoe Print","Bradley Hand","Comic Sans MS","Chalkboard SE",cursive';
const SANS = '"Segoe UI","Helvetica Neue",Arial,sans-serif';

// --- room ------------------------------------------------------------------------------------------------------
function wallpaper() {
  return cached('maker-wallpaper', () => {
    const c = makeCanvas(256), g = c.getContext('2d');
    g.fillStyle = '#39405e'; g.fillRect(0, 0, 256, 256);
    const rng = makeRng(8);
    for (let x = 0; x < 256; x += 32) { g.fillStyle = 'rgba(255,255,255,0.035)'; g.fillRect(x, 0, 14, 256); g.fillStyle = 'rgba(0,0,0,0.06)'; g.fillRect(x + 14, 0, 2, 256); }
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${rng() > 0.5 ? '255,255,255' : '0,0,0'},${0.02 + rng() * 0.04})`; g.fillRect(rng() * 256, rng() * 256, 2, 2); }
    return canvasTexture(c);
  });
}

/**
 * The room. The window opening is `window = { x, y, width, height }` (centre x, bottom y).
 * The walls are one-sided, so the camera can swing behind them without losing the desk.
 */
export function createMakerRoom({ width = 70, height = 30, depth = 44, back = -4.6, window = { x: 7.5, y: 9.6, width: 12, height: 9.4 }, wall = 0xffffff, floor = 0x4a3526 } = {}) {
  const group = new THREE.Group();
  group.name = 'MakerRoom';
  // floor
  const f = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), woodMaterial(floor, { roughness: 0.7 }));
  f.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = v * (i % 2 ? depth / 9 : width / 9); });
  f.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12).fill(1), 3));
  f.rotation.x = -Math.PI / 2;
  f.position.set(0, 0, back + depth / 2);
  f.receiveShadow = true;
  group.add(f);

  // back wall: four panels around the window opening, plus a side wall on the left
  const x0 = window.x - window.width / 2, x1 = window.x + window.width / 2, y0 = window.y, y1 = window.y + window.height;
  const panels = [];
  const panel = (px0, px1, py0, py1) => {
    const g = new THREE.PlaneGeometry(px1 - px0, py1 - py0);
    g.attributes.uv.array.forEach((v, i, a) => { a[i] = i % 2 ? (py0 + v * (py1 - py0)) / 8 : (px0 + v * (px1 - px0)) / 8; });
    g.translate((px0 + px1) / 2, (py0 + py1) / 2, back);
    panels.push(g);
  };
  panel(-width / 2, x0, 0, height); panel(x1, width / 2, 0, height); panel(x0, x1, 0, y0); panel(x0, x1, y1, height);
  const side = new THREE.PlaneGeometry(depth, height);
  side.attributes.uv.array.forEach((v, i, a) => { a[i] = v * (i % 2 ? height / 8 : depth / 8); });
  side.rotateY(Math.PI / 2); side.translate(-width / 2, height / 2, back + depth / 2);
  const pbw = new PartBuilder();
  for (const g of [...panels, side]) pbw.add(g, { color: wall });
  const walls = pbw.build(new THREE.MeshStandardMaterial({ map: wallpaper(), vertexColors: true, roughness: 0.95 }), { shadows: false });
  walls.receiveShadow = true;
  group.add(walls);

  // woodwork: window frame with a cross of glazing bars, a deep sill, skirting; and a rug under the desk
  const pb = new PartBuilder();
  const fr = 0.35, wood = 0x2a1d18;
  pb.box(window.width + fr * 2, fr, 0.9, { pos: [window.x, y1 + fr / 2, back - 0.15], color: wood });
  pb.box(fr, window.height, 0.9, { pos: [x0 - fr / 2, (y0 + y1) / 2, back - 0.15], color: wood });
  pb.box(fr, window.height, 0.9, { pos: [x1 + fr / 2, (y0 + y1) / 2, back - 0.15], color: wood });
  pb.box(0.16, window.height, 0.16, { pos: [window.x, (y0 + y1) / 2, back - 0.3], color: wood });
  pb.box(window.width, 0.16, 0.16, { pos: [window.x, y0 + window.height * 0.58, back - 0.3], color: wood });
  pb.box(window.width + 1.6, 0.3, 2.2, { pos: [window.x, y0 - 0.15, back + 0.55], color: 0x3a2a22 });      // sill
  pb.box(width, 1, 0.2, { pos: [0, 0.5, back + 0.1], color: 0x241a18 });                                    // skirting
  pb.box(26, 0.06, 15, { pos: [0, 0.03, back + 9], color: 0x5a2f3c });                                      // rug
  pb.box(24.4, 0.07, 13.4, { pos: [0, 0.035, back + 9], color: 0x7a4450 });
  pb.box(21, 0.08, 10, { pos: [0, 0.04, back + 9], color: 0x4a3a5c });
  const trim = pb.build(paintMaterial({ roughness: 0.8 }));
  trim.castShadow = false;
  group.add(trim);
  group.userData.window = { ...window, z: back };
  return group;
}

// --- the view from the window -----------------------------------------------------------------------------------
function cityCanvas() {
  const W = 512, H = 384, c = makeCanvas(W, H), g = c.getContext('2d'), rng = makeRng(21);
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#070a1c'); sky.addColorStop(0.55, '#1b1a40'); sky.addColorStop(0.85, '#4a2f5c'); sky.addColorStop(1, '#6a3a58');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  // low cloud lit from below by the city
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${150 + rng() * 60},${90 + rng() * 40},${150 + rng() * 60},${0.02 + rng() * 0.03})`; g.beginPath(); g.ellipse(rng() * W, 60 + rng() * 150, 60 + rng() * 90, 10 + rng() * 16, 0, 0, 7); g.fill(); }
  const layer = (base, minH, maxH, body, density, bright) => {
    let x = -10;
    while (x < W) {
      const w = 18 + rng() * 34, h = minH + rng() * (maxH - minH), top = base - h;
      g.fillStyle = body; g.fillRect(x, top, w, h + 40);
      if (rng() > 0.6) { g.fillRect(x + w * 0.4, top - 8 - rng() * 14, 2, 24); if (rng() > 0.5) { g.fillStyle = '#ff5040'; g.fillRect(x + w * 0.4 - 1, top - 20, 4, 3); } }
      for (let wy = top + 5; wy < base + 30; wy += 7) for (let wx = x + 3; wx < x + w - 3; wx += 5) {
        if (rng() > density) continue;
        const warm = rng() > 0.3;
        g.fillStyle = `rgba(${warm ? '255,214,150' : '170,215,255'},${bright * (0.35 + rng() * 0.65)})`;
        g.fillRect(wx, wy, 2.4, 3.4);
      }
      x += w + rng() * 5;
    }
  };
  layer(300, 40, 150, '#131836', 0.3, 0.6);
  layer(345, 30, 110, '#0c1028', 0.36, 0.95);
  // a few signs and a soft glow over the streets
  for (const [x, y, w, h, col] of [[70, 262, 22, 8, '#ff4f9a'], [236, 244, 8, 26, '#40e0d0'], [392, 270, 26, 9, '#ffb347'], [455, 236, 7, 22, '#ff4f9a'], [150, 290, 18, 7, '#7ad0ff']]) {
    g.shadowColor = col; g.shadowBlur = 14; g.fillStyle = col; g.fillRect(x, y, w, h); g.fillRect(x, y, w, h);
  }
  g.shadowBlur = 0;
  const haze = g.createLinearGradient(0, 300, 0, H);
  haze.addColorStop(0, 'rgba(255,150,120,0)'); haze.addColorStop(1, 'rgba(255,150,120,0.28)');
  g.fillStyle = haze; g.fillRect(0, 300, W, 84);
  return c;
}

/**
 * The rainy city outside. Put it at the window: origin = centre of the opening, facing +Z.
 *   width, height   size of the window opening
 *   distance        how far behind the glass the city is (gives a little parallax)
 *   rain            number of falling streaks outside (0 = none)
 */
export function createMakerWindowView({ width = 12, height = 9.4, distance = 7, rain = 260 } = {}) {
  const group = new THREE.Group();
  group.name = 'MakerWindowView';
  const noise = noiseTexture(256, 3);
  // the city: lights shimmer slightly, as they do through wet air
  const cityMat = new THREE.ShaderMaterial({
    fog: false,
    uniforms: { uMap: { value: canvasTexture(cityCanvas(), { wrap: false }) }, uNoise: { value: noise }, uTime: { value: 0 } },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uMap, uNoise; uniform float uTime; varying vec2 vUv;
      void main() {
        vec3 c = texture2D(uMap, vUv).rgb;
        float lum = dot(c, vec3(0.3, 0.6, 0.1));
        float n = texture2D(uNoise, vUv * vec2(7.0, 5.0) + vec2(uTime * 0.05, uTime * 0.21)).r;
        c *= 1.0 + smoothstep(0.25, 0.6, lum) * (n - 0.35) * 1.3;
        gl_FragColor = vec4(c * 1.15, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const k = 1 + distance / 12;                                   // big enough to fill the opening from any seat
  const city = new THREE.Mesh(new THREE.PlaneGeometry(width * k * 1.5, height * k * 1.5), cityMat);
  city.position.set(0, height * 0.12, -distance);
  group.add(city);

  // the glass: drops that sit, and drops that run
  const glassMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { uNoise: { value: noise }, uTime: { value: 0 }, uAspect: { value: width / height } },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uNoise; uniform float uTime, uAspect; varying vec2 vUv;
      float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }
      // small beads that sit still: one round speck in some cells of a grid
      float drops(vec2 uv, float n) {
        vec2 g = uv * n, id = floor(g), f = fract(g) - 0.5;
        float r = hash(id.x * 17.0 + id.y * 131.0 + n);
        vec2 o = vec2(hash(r * 7.1 + 1.0), hash(r * 13.7 + 2.0)) - 0.5;
        return step(0.5, r) * smoothstep(0.1 + 0.09 * r, 0.03, length(f - o * 0.55));
      }
      float runs(vec2 uv, float cols, float t) {
        float cx = uv.x * cols, id = floor(cx), r = hash(id + cols);
        float wob = (texture2D(uNoise, vec2(id * 0.137, uv.y * 0.6 + r)).r - 0.5) * 0.5;
        float x = abs(fract(cx) - 0.5 + wob);
        float y = fract(uv.y * (0.7 + r * 0.8) + t * (0.05 + r * 0.22) + r * 9.0);
        float trail = smoothstep(0.08 + r * 0.22, 0.0, y) * smoothstep(0.0, 0.01, y);
        float head = smoothstep(0.014, 0.0, y) * smoothstep(0.0, 0.004, y);
        return step(0.6, r) * (smoothstep(0.07, 0.0, x) * trail * 0.5 + smoothstep(0.11, 0.02, x) * head);
      }
      void main() {
        float a = runs(vUv, 46.0 * uAspect / 1.3, uTime) + runs(vUv + 0.37, 29.0 * uAspect / 1.3, uTime * 0.7) * 0.8;
        vec2 sq = vUv * vec2(uAspect, 1.0);
        float beads = drops(sq, 24.0) * 0.3 + drops(sq + 0.31, 39.0) * 0.22;
        float mist = 0.05 + 0.08 * texture2D(uNoise, vUv * vec2(1.4, 1.0) + 0.3).r * smoothstep(1.0, 0.2, vUv.y);
        float alpha = clamp(a * 0.5 + beads + mist, 0.0, 0.75);
        vec3 c = mix(vec3(0.16, 0.2, 0.34), vec3(0.72, 0.84, 1.0), clamp(a + beads * 2.4, 0.0, 1.0));
        gl_FragColor = vec4(c, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(width, height), glassMat);
  glass.position.z = -0.32;
  glass.renderOrder = 6;
  group.add(glass);

  if (rain > 0) {
    const drops = createParticles({ count: rain, box: [width * 1.6, height * 1.5, 3], center: [0, 0, -2.6], color: 0xa8b8e8, size: 0.34, opacity: 0.5, velocity: [0.8, -26, 0], sway: 0.02, stretch: 3, seed: 12 });
    drops.renderOrder = 5;
    group.add(drops);
  }
  group.userData.update = (t) => { cityMat.uniforms.uTime.value = t; glassMat.uniforms.uTime.value = t; };
  return group;
}

/** A sagging string of little bulbs. from/to = [x, y, z]; they breathe slowly together. */
export function createMakerFairyLights({ from = [-6, 0, 0], to = [6, 0, 0], count = 16, sag = 0.7, color = 0xffc070, size = 0.11 } = {}) {
  const group = new THREE.Group();
  group.name = 'MakerFairyLights';
  const wire = new PartBuilder(), bulbs = new PartBuilder();
  const at = (u) => [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u - Math.sin(u * Math.PI * 3) ** 2 * sag * 0.5 - Math.sin(u * Math.PI) * sag * 0.5, from[2] + (to[2] - from[2]) * u];
  const n = count * 2;
  for (let i = 0; i < n; i++) {
    const a = at(i / n), b = at((i + 1) / n), dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy, b[2] - a[2]);
    wire.box(len, 0.03, 0.03, { pos: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], rot: [0, 0, Math.atan2(dy, dx)], color: 0x15161c });
  }
  for (let i = 0; i < count; i++) { const p = at((i + 0.5) / count); bulbs.sphere(size, { pos: [p[0], p[1] - 0.14, p[2]], color: 0xffffff }, 6, 5); }
  group.add(wire.build(paintMaterial(), { shadows: false }));
  const mat = glowMaterial(color, 2.2, { vertexColors: true, fog: false });
  const base = mat.color.clone();
  group.add(bulbs.build(mat, { shadows: false }));
  group.userData.update = (t) => { mat.color.copy(base).multiplyScalar(0.82 + 0.18 * Math.sin(t * 0.9)); };
  return group;
}

// --- furniture ------------------------------------------------------------------------------------------------------
/** A plain desk on trestle legs with a drawer unit. Origin: centre of the desk, on the floor. */
export function createMakerDesk({ width = 18, depth = 8, height = 7.4, thickness = 0.35, color = 0x8a5a3a } = {}) {
  const pb = new PartBuilder();
  pb.box(width, thickness, depth, { pos: [0, height - thickness / 2, 0], color: 0xffffff, tile: 6 });
  pb.box(width - 1.4, 0.8, 0.25, { pos: [0, height - thickness - 0.4, -depth / 2 + 0.8], color: 0x9a9a9a, tile: 6 });     // back rail
  const legH = height - thickness;
  for (const sz of [-1, 1]) pb.box(0.5, legH, 0.5, { pos: [-width / 2 + 0.9, legH / 2, sz * (depth / 2 - 0.8)], color: 0x8a8a8a, tile: 6 });
  pb.box(0.4, 0.5, depth - 1.6, { pos: [-width / 2 + 0.9, 1.4, 0], color: 0x8a8a8a, tile: 6 });
  // drawer unit under the right end
  const dw = 4.2, dx = width / 2 - dw / 2 - 0.4;
  pb.box(dw, legH, depth - 1, { pos: [dx, legH / 2, 0], color: 0xa0a0a0, tile: 6 });
  for (let i = 0; i < 3; i++) {
    const y = legH - 1.25 - i * 2.2;
    pb.box(dw - 0.5, 1.9, 0.1, { pos: [dx, y, depth / 2 - 0.46], color: 0xc4c4c4, tile: 6 });
    pb.box(1.2, 0.16, 0.16, { pos: [dx, y + 0.3, depth / 2 - 0.36], color: 0x3a3a3a });
  }
  const mesh = pb.build(woodMaterial(color, { roughness: 0.6 }));
  mesh.name = 'MakerDesk';
  mesh.userData.top = height;
  mesh.userData.size = { width, depth };
  return mesh;
}

/** A round swivel stool. Origin: centre of the base, on the floor. */
export function createMakerStool({ height = 4.8, radius = 1.9, cushion = 0x9a3d4c } = {}) {
  const pb = new PartBuilder();
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; pb.box(2.3, 0.22, 0.34, { pos: [Math.cos(a) * 1.15, 0.3, Math.sin(a) * 1.15], rot: [0, -a, 0], color: 0x24262c }); pb.sphere(0.2, { pos: [Math.cos(a) * 2.2, 0.2, Math.sin(a) * 2.2], color: 0x101114 }, 6, 5); }
  pb.cyl(0.22, 0.28, height - 0.6, 8, { pos: [0, height / 2, 0], color: 0x5a5e68 });
  pb.cyl(radius * 0.92, radius * 0.8, 0.25, 16, { pos: [0, height - 0.45, 0], color: 0x24262c });
  pb.cyl(radius, radius, 0.5, 18, { pos: [0, height - 0.1, 0], color: cushion });
  pb.sphere(radius, { pos: [0, height + 0.14, 0], scale: [0.96, 0.16, 0.96], color: cushion }, 16, 6);
  const mesh = pb.build(paintMaterial({ roughness: 0.75 }));
  mesh.name = 'MakerStool';
  return mesh;
}

// --- pin board ------------------------------------------------------------------------------------------------------
function boardCanvas() {
  const W = 768, H = 448, c = makeCanvas(W, H), g = c.getContext('2d'), rng = makeRng(31);
  g.fillStyle = '#a87a4c'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(${rng() > 0.5 ? '70,44,22' : '214,170,118'},${0.08 + rng() * 0.2})`; g.fillRect(rng() * W, rng() * H, 1 + rng() * 3, 1 + rng() * 3); }
  const paper = (x, y, w, h, rot, color, draw) => {
    g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(rot);
    g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(-w / 2 + 4, -h / 2 + 5, w, h);
    g.fillStyle = color; g.fillRect(-w / 2, -h / 2, w, h);
    g.translate(-w / 2, -h / 2); draw(w, h);
    g.restore();
  };
  const pin = (x, y, col) => { g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(x + 2, y + 3, 6, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(x - 2, y - 2, 2, 0, 7); g.fill(); };
  g.textBaseline = 'middle';
  // the designer's statement
  paper(40, 40, 230, 300, -0.03, '#f4efe2', (w) => {
    g.fillStyle = '#2a2430'; g.font = `700 21px ${SANS}`; g.textAlign = 'left'; g.fillText("DESIGNER'S", 18, 30); g.fillText('STATEMENT', 18, 54);
    g.fillStyle = '#c0392b'; g.fillRect(18, 70, 60, 3);
    g.font = `italic 15px ${HAND}`; g.fillStyle = '#3a3440';
    ['What does my game', 'claim about the past?', '', 'What did I simplify,', 'and why?', '', 'Whose story is', 'still missing?', '', 'What would I', 'change next time?'].forEach((s, i) => g.fillText(s, 18, 96 + i * 18));
    g.strokeStyle = 'rgba(40,40,60,0.18)'; for (let i = 0; i < 11; i++) { g.beginPath(); g.moveTo(14, 105 + i * 18); g.lineTo(w - 14, 105 + i * 18); g.stroke(); }
  });
  pin(155, 52, '#d6402c');
  // a timeline with a red thread
  paper(300, 34, 430, 120, 0.015, '#efe6cf', (w) => {
    g.fillStyle = '#2a2430'; g.font = `700 15px ${SANS}`; g.textAlign = 'left'; g.fillText('PROJECT TIMELINE', 16, 20);
    g.strokeStyle = '#c0392b'; g.lineWidth = 3; g.beginPath(); g.moveTo(24, 62); g.lineTo(w - 24, 62); g.stroke();
    ['research', 'design doc', 'prototype', 'playtest', 'reflect'].forEach((s, i) => {
      const x = 40 + i * ((w - 80) / 4);
      g.fillStyle = i < 3 ? '#c0392b' : '#efe6cf'; g.strokeStyle = '#c0392b'; g.lineWidth = 3; g.beginPath(); g.arc(x, 62, 9, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#3a3440'; g.font = `italic 14px ${HAND}`; g.textAlign = 'center'; g.fillText(s, x, 92);
    });
  });
  pin(316, 46, '#2c7ad6'); pin(716, 52, '#2c7ad6');
  // playtest checklist
  paper(310, 180, 190, 220, 0.04, '#f7f3e8', () => {
    g.fillStyle = '#2a2430'; g.font = `700 15px ${SANS}`; g.textAlign = 'left'; g.fillText('PLAYTEST', 16, 22);
    ['Can they start?', 'Do they read it?', 'Where do they', '  get stuck?', 'What do they', '  think it says?'].forEach((s, i) => {
      const y = 52 + i * 27;
      if (!s.startsWith('  ')) { g.strokeStyle = '#3a3440'; g.lineWidth = 2; g.strokeRect(16, y - 8, 14, 14); if (i < 2) { g.strokeStyle = '#2e9d5c'; g.lineWidth = 3; g.beginPath(); g.moveTo(18, y - 1); g.lineTo(23, y + 5); g.lineTo(33, y - 10); g.stroke(); } }
      g.fillStyle = '#3a3440'; g.font = `italic 14px ${HAND}`; g.fillText(s.trim(), 40, y);
    });
  });
  pin(405, 192, '#e0a020');
  // sticky notes and a sketch of a character
  const note = (x, y, rot, col, lines) => paper(x, y, 104, 100, rot, col, () => { g.fillStyle = '#2a2430'; g.font = `italic 700 15px ${HAND}`; g.textAlign = 'center'; lines.forEach((s, i) => g.fillText(s, 52, 50 + (i - (lines.length - 1) / 2) * 20)); });
  note(530, 176, -0.06, '#ffe270', ['fun ≠', 'accurate?']);
  note(640, 196, 0.07, '#ff9fc0', ['who is', 'missing?']);
  note(540, 300, 0.05, '#9fe6b4', ['cite your', 'sources!']);
  paper(652, 316, 84, 104, -0.05, '#f4efe2', (w, h) => {
    g.strokeStyle = '#3a3440'; g.lineWidth = 2;
    g.beginPath(); g.arc(w / 2, 30, 13, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(w / 2 - 20, 22); g.lineTo(w / 2 + 20, 22); g.lineTo(w / 2, 8); g.closePath(); g.stroke();
    g.beginPath(); g.moveTo(w / 2, 43); g.lineTo(w / 2, 76); g.moveTo(w / 2 - 16, 56); g.lineTo(w / 2 + 16, 56); g.moveTo(w / 2, 76); g.lineTo(w / 2 - 12, h - 8); g.moveTo(w / 2, 76); g.lineTo(w / 2 + 12, h - 8); g.stroke();
  });
  pin(694, 326, '#d6402c');
  // a photo-ish print: a map fragment
  paper(60, 352, 190, 76, 0.02, '#d9cdb0', (w, h) => {
    g.strokeStyle = '#6a5a44'; g.lineWidth = 2; g.beginPath(); g.moveTo(8, 50); g.bezierCurveTo(50, 10, 90, 70, 130, 34); g.bezierCurveTo(150, 20, 170, 40, w - 8, 26); g.stroke();
    g.fillStyle = '#b0402c'; g.fillRect(70, 36, 7, 7); g.fillRect(140, 24, 7, 7);
    g.fillStyle = '#4a4034'; g.font = `italic 12px ${HAND}`; g.textAlign = 'left'; g.fillText('river / market / gate', 14, h - 12);
  });
  pin(155, 360, '#2e9d5c');
  return c;
}

/** The cork board. Origin: its centre; it faces +Z. */
export function createMakerCorkBoard({ width = 9.6, height = 5.6 } = {}) {
  const group = new THREE.Group();
  group.name = 'MakerCorkBoard';
  const pb = new PartBuilder(), f = 0.22;
  pb.box(width + f * 2, f, 0.24, { pos: [0, height / 2 + f / 2, 0], color: 0x4a3324 });
  pb.box(width + f * 2, f, 0.24, { pos: [0, -height / 2 - f / 2, 0], color: 0x4a3324 });
  pb.box(f, height, 0.24, { pos: [-width / 2 - f / 2, 0, 0], color: 0x4a3324 });
  pb.box(f, height, 0.24, { pos: [width / 2 + f / 2, 0, 0], color: 0x4a3324 });
  group.add(pb.build(paintMaterial({ roughness: 0.7 }), { shadows: false }));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshStandardMaterial({ map: cached('maker-board', () => canvasTexture(boardCanvas(), { wrap: false })), roughness: 0.95 }));
  face.position.z = 0.06;
  face.receiveShadow = true;
  group.add(face);
  return group;
}
