// TeaShoji — the paper window: a timber lattice in front of glowing paper that fades from the warm
// last light at the sill to dusk-blue at the top, with the shadow of a branch outside.
//   createTeaShoji({ width: 18, height: 13.8, panels: 4 })      stands on y = 0, centred on X, faces +Z
//   createTeaLightShafts({ window, direction, length })          hazy bands of light slanting in from it
// The lattice casts real shadows from the scene's sun, so the grid falls across the mats and the table.
// Units are 10 cm.
import * as THREE from 'three';
import { makeRng } from '../core/rng.js';
import { makeCanvas, canvasTexture } from '../core/textures.js';
import { PartBuilder } from '../core/geo.js';
import { woodMaterial } from '../core/materials.js';

function paperTexture({ warm, rose, cool, branches, seed }) {
  const S = 512, c = makeCanvas(S), g = c.getContext('2d'), rng = makeRng(seed);
  const grad = g.createLinearGradient(0, S, 0, 0);
  grad.addColorStop(0, warm); grad.addColorStop(0.32, warm); grad.addColorStop(0.62, rose); grad.addColorStop(1, cool);
  g.fillStyle = grad; g.fillRect(0, 0, S, S);
  const sun = g.createRadialGradient(S * 0.3, S * 0.74, 4, S * 0.3, S * 0.74, S * 0.42);   // where the low sun sits behind the paper
  sun.addColorStop(0, 'rgba(255,246,214,.9)'); sun.addColorStop(0.3, 'rgba(255,214,150,.3)'); sun.addColorStop(1, 'rgba(255,200,140,0)');
  g.fillStyle = sun; g.fillRect(0, 0, S, S);
  if (branches) {   // soft shadow of a maple branch in the garden
    // Painted small on a scratch canvas and stretched back up: the stretch is what blurs it.
    // (A canvas blur filter would be applied to every twig and leaf separately — seconds of work on a slow machine.)
    const k = 96 / S, soft = makeCanvas(96), b = soft.getContext('2d');
    b.scale(k, k);
    b.strokeStyle = 'rgba(60,40,60,.5)'; b.fillStyle = 'rgba(60,40,60,.36)'; b.lineCap = 'round';
    const twig = (x, y, a, len, w, depth) => {
      const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      b.lineWidth = w; b.beginPath(); b.moveTo(x, y); b.lineTo(x2, y2); b.stroke();
      if (depth <= 0) { for (let i = 0; i < 5; i++) { b.beginPath(); b.ellipse(x2 + rng.range(-16, 16), y2 + rng.range(-16, 16), rng.range(5, 11), rng.range(3, 6), rng() * 3, 0, 7); b.fill(); } return; }
      const n = rng() < 0.6 ? 2 : 3;
      for (let i = 0; i < n; i++) twig(x2, y2, a + rng.range(-0.7, 0.7), len * rng.range(0.6, 0.8), w * 0.62, depth - 1);
    };
    twig(S * 1.02, S * 0.08, 2.75, S * 0.2, 9, 4);
    twig(S * 1.02, S * 0.42, 3.4, S * 0.13, 6, 3);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(soft, 0, 0, S, S);
  }
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(255,255,255,${rng.range(0.02, 0.06)})`; g.fillRect(rng() * S, rng() * S, rng.range(2, 9), 1); }   // paper fibres
  return canvasTexture(c, { wrap: false });
}

export function createTeaShoji({
  width = 18, height = 13.8, panels = 4, cols = 3, rows = 6,
  board = 2.3,                 // height of the solid timber board at the foot of each panel
  wood = 0x3a2a1e, warm = '#ff9c40', rose = '#e87c8c', cool = '#4a5cb0',
  brightness = 1.0, branches = true, seed = 4,
} = {}) {
  const group = new THREE.Group();
  group.name = 'TeaShoji';
  const paper = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: paperTexture({ warm, rose, cool, branches, seed }), color: new THREE.Color(brightness, brightness, brightness), fog: true }),
  );
  paper.position.set(0, height / 2, -0.12);
  paper.name = 'ShojiPaper';
  group.add(paper);

  const pb = new PartBuilder(), d = 0.3, frame = 0.46, stile = 0.34, bar = 0.15;
  const pw = (width - frame) / panels;
  pb.box(width, frame, d + 0.1, { pos: [0, frame / 2, 0] });
  pb.box(width, frame, d + 0.1, { pos: [0, height - frame / 2, 0] });
  for (let i = 0; i <= panels; i++) {
    const x = -width / 2 + frame / 2 + i * pw, edge = i === 0 || i === panels;
    pb.box(edge ? frame : stile, height, d + (edge ? 0.1 : 0), { pos: [x, height / 2, 0] });
    if (i === panels) break;
    const cx = x + pw / 2, inner = pw - stile;
    pb.box(inner, board, 0.1, { pos: [cx, frame + board / 2, 0], color: 0xd0d0d0 });                 // solid skirt board
    pb.box(inner, stile * 0.8, d, { pos: [cx, frame + board, 0] });
    for (let k = 1; k < cols; k++) pb.box(bar, height - frame * 2 - board, d * 0.6, { pos: [x + (pw * k) / cols, frame + board + (height - frame * 2 - board) / 2, 0] });
    for (let r = 1; r < rows; r++) pb.box(inner, bar, d * 0.6, { pos: [cx, frame + board + ((height - frame * 2 - board) * r) / rows, 0] });
  }
  const lattice = pb.build(woodMaterial(wood, { roughness: 0.75 }));
  lattice.name = 'ShojiLattice';
  group.add(lattice);
  group.userData.size = { width, height };
  return group;
}

// Slanting bands of hazy light. `window` = { x0, x1, y0, y1, z } in world units; `direction` = the way the light travels.
export function createTeaLightShafts({
  window = { x0: -15, x1: 3, y0: 3, y1: 15, z: -21.6 }, direction = [14, -13, 30], length = 34,
  bands = 5, color = 0xffc890, opacity = 0.075, seed = 2,
} = {}) {
  const rng = makeRng(seed);
  // alpha map: streaks across the width (the lattice breaks the light up), fading along the beam
  const c = makeCanvas(256, 64), g = c.getContext('2d');
  const img = g.createImageData(256, 64);
  const streak = new Float32Array(256);
  for (let i = 0; i < 26; i++) { const cx = rng() * 256, w = rng.range(3, 14), a = rng.range(0.35, 1); for (let x = 0; x < 256; x++) streak[x] += a * Math.exp(-(((x - cx) / w) ** 2)); }
  for (let y = 0; y < 64; y++) for (let x = 0; x < 256; x++) {
    const along = y / 63, side = Math.sin((x / 255) * Math.PI) ** 0.6;
    const v = Math.min(1, 0.25 + streak[x] * 0.6) * side * Math.sin(Math.min(1, along * 6) * Math.PI / 2) * (1 - along) ** 1.4;
    const i = (y * 256 + x) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = v * 255;
  }
  g.putImageData(img, 0, 0);
  const tex = canvasTexture(c, { wrap: false });
  tex.flipY = false;

  const dir = new THREE.Vector3(...direction).normalize().multiplyScalar(length);
  const pos = [], uv = [], idx = [];
  for (let b = 0; b < bands; b++) {
    const y = window.y0 + ((b + 0.5) / bands) * (window.y1 - window.y0), k = pos.length / 3;
    pos.push(window.x0, y, window.z, window.x1, y, window.z, window.x1 + dir.x, y + dir.y, window.z + dir.z, window.x0 + dir.x, y + dir.y, window.z + dir.z);
    uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const mat = new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'TeaLightShafts';
  mesh.renderOrder = 12;
  mesh.userData.update = (t) => { mat.opacity = opacity * (0.88 + 0.12 * Math.sin(t * 0.35)); };   // the light breathes a little
  return mesh;
}
