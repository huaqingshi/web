// TerracottaWarrior — low-poly Qin terracotta figures, drawn by the hundred with InstancedMesh.
// A figure faces +X, stands on y = 0 and is about 1.85 m tall (1 unit = 1 m).
//
//   kind    'armoured'  infantry in plate armour, topknot, right hand gripping a (vanished) spear
//           'archer'    unarmoured vanguard archer in a belted robe
//           'officer'   armoured, with a flat cap — also used for chariot crews
//   detail  'near' (~270 triangles) or 'far' (~90 triangles, for ranks deep in the haze)
//   painted true gives the figure its original colours instead of bare fired clay
//
//   createTerracottaWarriors({ kind, detail, placements: [{ x, z, y, turn, lean, scale }], seed })
//   createTerracottaWarrior({ kind, painted })     one figure as an ordinary Mesh
import * as THREE from 'three';
import { makeCanvas, canvasTexture, cached } from '../core/textures.js';
import { makeRng, fbm2 } from '../core/rng.js';
import { PartBuilder } from '../core/geo.js';

// Tints of fired clay, picked per figure (kiln temperature and burial gave every figure its own tone).
export const TERRACOTTA_TINTS = [0xb9a893, 0xa99a86, 0xc2b29b, 0x9c8e7d, 0xb09a82, 0xa3978a, 0x8e8376, 0xb8a58a];

// One texture for the whole figure, split into horizontal bands (v = 0 at the robe hem):
//   v 0–0.25 pleated robe · 0.25–0.75 armour plates · 0.75–1 plain clay (left half) and the face (right half)
function clayAtlas() {
  return cached('terracotta:atlas', () => {
    const s = 256, c = makeCanvas(s), g = c.getContext('2d'), img = g.createImageData(s, s), d = img.data;
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const n = fbm2(x / 30, y / 30, { octaves: 4, seed: 6, period: 0 }), f = fbm2(x / 5, y / 5, { octaves: 2, seed: 2, period: 0 });
      const v = 226 + (n - 0.5) * 60 + (f - 0.5) * 26, i = (y * s + x) * 4;
      d[i] = v; d[i + 1] = v * 0.985; d[i + 2] = v * 0.96; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const y0 = s * 0.25, y1 = s * 0.75; // canvas rows of the armour band (canvas y runs downward)
    const rows = 7, cols = 12, ph = (y1 - y0) / rows, pw = s / cols;
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const x = k * pw + (r % 2 ? pw / 2 : 0), y = y0 + r * ph;
      for (const dx of [0, -s]) {
        g.fillStyle = 'rgba(40,30,22,.5)'; g.fillRect(x + dx, y, pw, ph);
        g.fillStyle = `rgba(${196 + ((r * 7 + k * 13) % 5) * 6},${188 + ((r + k) % 4) * 5},176,1)`; g.fillRect(x + dx + 1.4, y + 1.4, pw - 2.8, ph - 2.6);
        g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x + dx + 1.4, y + 1.4, pw - 2.8, 1.6);
        g.fillStyle = 'rgba(50,36,26,.75)';   // rivets
        g.beginPath(); g.arc(x + dx + pw * 0.3, y + ph * 0.3, 1.3, 0, 7); g.arc(x + dx + pw * 0.7, y + ph * 0.3, 1.3, 0, 7); g.fill();
      }
    }
    g.strokeStyle = 'rgba(60,46,34,.17)'; g.lineWidth = 2.5; // robe pleats
    for (let k = 0; k < 9; k++) {
      const x = (k + 0.5) * (s / 9);
      g.beginPath(); g.moveTo(x, y1 + 4); g.lineTo(x + ((k % 3) - 1) * 4, s); g.stroke();
    }
    // the face, top-right corner (128–256 × 0–61): the head sphere is unwrapped onto it, nose at x = 192
    const fx = 192, hair = 'rgba(52,42,34,.5)';
    g.fillStyle = hair;
    g.fillRect(128, 0, 34, 62); g.fillRect(222, 0, 34, 62); g.fillRect(128, 0, 128, 15);   // hair: back of the head and crown
    g.strokeStyle = 'rgba(30,24,20,.35)'; g.lineWidth = 1;
    for (let x = 130; x < 256; x += 5) { if (x > 162 && x < 222) continue; g.beginPath(); g.moveTo(x, 2); g.lineTo(x + 2, 60); g.stroke(); }
    g.strokeStyle = 'rgba(38,28,22,.85)'; g.lineCap = 'round';
    for (const sx of [-1, 1]) {
      g.lineWidth = 2;   g.beginPath(); g.moveTo(fx + sx * 4.5, 22); g.quadraticCurveTo(fx + sx * 10, 19.5, fx + sx * 15, 22.5); g.stroke();   // brow
      g.lineWidth = 2.4; g.beginPath(); g.moveTo(fx + sx * 5.5, 26.5); g.quadraticCurveTo(fx + sx * 9.5, 24.5, fx + sx * 13.5, 26.5); g.stroke(); // eye
      g.lineWidth = 1.8; g.beginPath(); g.moveTo(fx + sx * 1, 39.5); g.quadraticCurveTo(fx + sx * 6, 39, fx + sx * 10, 43); g.stroke();       // moustache
    }
    g.lineWidth = 1.4; g.strokeStyle = 'rgba(60,44,34,.6)';
    g.beginPath(); g.moveTo(fx - 2.5, 28); g.lineTo(fx - 3.5, 36); g.lineTo(fx + 3.5, 36); g.stroke();   // nose
    g.beginPath(); g.moveTo(fx - 4.5, 44.5); g.lineTo(fx + 4.5, 44.5); g.stroke();                       // mouth
    g.fillStyle = 'rgba(52,42,34,.35)'; g.beginPath(); g.ellipse(fx, 51, 3, 4, 0, 0, 7); g.fill();      // tuft of beard
    return canvasTexture(c);
  });
}

export function terracottaMaterial() {
  const map = clayAtlas();
  return new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.6, vertexColors: true, roughness: 0.96 });
}

const CLAY = { plinth: 0xc4c4c4, leg: 0xe8e8e8, robe: 0xffffff, armour: 0xd6d6d6, belt: 0xb4b4b4, scarf: 0xf2f2f2, skin: 0xf6f6f6, hair: 0xcccccc };
// The original colours, as reconstructed from surviving pigment (robe colour is chosen per figure).
const PAINT = { plinth: 0x6b655c, leg: 0x3c6650, robe: 0xa63a30, armour: 0x4a3226, belt: 0x241a16, scarf: 0x4a6ea4, skin: 0xe6b69c, hair: 0x1b1513 };

const _col = new THREE.Color();
function plainUV(g) { // send a part's UVs to the plain-clay band of the atlas
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.06 + uv.getX(i) * 0.4, 0.8 + uv.getY(i) * 0.16);
  return g;
}
function faceUV(g) { // unwrap a head sphere onto the face painted in the atlas
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + uv.getX(i) * 0.5, 0.76 + uv.getY(i) * 0.24);
  return g;
}
function colourByHeight(g, bands) { // bands: [[maxY, colour], …] ascending
  const pos = g.attributes.position, arr = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const band = bands.find(([top]) => y <= top + 1e-4) ?? bands[bands.length - 1];
    _col.set(band[1]);
    arr[i * 3] = _col.r; arr[i * 3 + 1] = _col.g; arr[i * 3 + 2] = _col.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

/** Geometry of one figure (single merged BufferGeometry with per-vertex colour). */
export function terracottaWarriorGeometry({ kind = 'armoured', detail = 'near', painted = false, robe = null } = {}) {
  const P = { ...(painted ? PAINT : CLAY) };
  if (robe !== null) P.robe = robe;
  const armoured = kind !== 'archer', near = detail === 'near';
  const pb = new PartBuilder();
  const part = (g, o) => pb.add(plainUV(g), o);

  // torso + robe, turned on a lathe and flattened front-to-back
  let profile, bands;
  if (!near) {
    profile = [[0.27, 0.5], [0.228, 0.9], [0.22, 1.27], [0.2, 1.43], [0.065, 1.54]];
    bands = [[0.5, P.robe], [1.43, armoured ? P.armour : P.robe], [9, P.skin]];
  } else if (armoured) {
    profile = [[0.27, 0.5], [0.222, 0.88], [0.238, 0.885], [0.205, 1.02], [0.22, 1.27], [0.2, 1.43], [0.12, 1.49], [0.1, 1.5], [0.066, 1.56]];
    bands = [[0.88, P.robe], [1.49, P.armour], [1.5, P.scarf], [9, P.skin]];
  } else {
    profile = [[0.3, 0.42], [0.215, 0.95], [0.228, 0.955], [0.228, 1.02], [0.21, 1.025], [0.215, 1.27], [0.2, 1.43], [0.11, 1.5], [0.066, 1.56]];
    bands = [[0.95, P.robe], [1.02, P.belt], [1.43, P.robe], [1.5, P.scarf], [9, P.skin]];
  }
  const body = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), near ? 6 : 5);
  if (!armoured) { const uv = body.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 0.22); }
  colourByHeight(body, bands);
  body.scale(0.74, 1, 1);
  pb.add(body);

  if (!near) {
    part(new THREE.BoxGeometry(0.2, 0.5, 0.3), { pos: [0, 0.25, 0], color: P.leg });
    for (const s of [-1, 1]) part(new THREE.CylinderGeometry(0.06, 0.045, 0.62, 4, 1, true), { pos: [0.02, 1.1, s * 0.255], color: armoured ? P.armour : P.robe });
    const head = new THREE.SphereGeometry(0.105, 5, 3); head.scale(0.92, 1.18, 0.88);
    pb.add(faceUV(head), { pos: [0, 1.67, 0], color: P.skin });
    return pb.geometry();
  }

  part(new THREE.BoxGeometry(0.4, 0.05, 0.4), { pos: [0, 0.025, 0], color: P.plinth });
  for (const s of [-1, 1]) {
    part(new THREE.CylinderGeometry(0.078, 0.07, 0.48, 5, 1, true), { pos: [0, 0.29, s * 0.1], color: P.leg });
    const sleeve = armoured ? P.robe : P.robe;
    part(new THREE.CylinderGeometry(0.064, 0.056, 0.32, 5, 1, true), { pos: [0, 1.27, s * 0.258], color: sleeve });
    if (armoured) part(new THREE.BoxGeometry(0.17, 0.2, 0.1), { pos: [0, 1.36, s * 0.262], rot: [s * 0.25, 0, 0], color: P.armour }); // shoulder guard
  }
  // forearms + fists: the right hand half-closed around a weapon shaft that has rotted away
  const arm = (s, bend) => {
    const len = 0.3, cx = Math.sin(bend) * len / 2, cy = 1.11 - Math.cos(bend) * len / 2;
    part(new THREE.CylinderGeometry(0.054, 0.044, len, 5, 1, true), { pos: [cx, cy, s * 0.258], rot: [0, 0, bend], color: P.robe });
    part(new THREE.BoxGeometry(0.085, 0.09, 0.075), { pos: [cx * 2 + Math.sin(bend) * 0.04, 1.11 - Math.cos(bend) * (len + 0.04), s * 0.258], rot: [0, 0, bend], color: P.skin });
  };
  if (kind === 'archer') { arm(-1, 0.9); arm(1, 0.55); }
  else if (kind === 'officer') { arm(-1, 0.75); arm(1, 0.75); }
  else { arm(-1, 0.06); arm(1, 1.45); }

  const head = new THREE.SphereGeometry(0.105, 6, 4); head.scale(0.92, 1.18, 0.88);
  pb.add(faceUV(head), { pos: [0, 1.67, 0], color: P.skin });
  part(new THREE.ConeGeometry(0.03, 0.06, 3), { pos: [0.098, 1.655, 0], rot: [0, 0, -1.9], color: P.skin }); // nose
  if (painted) { // hair as a dark cap over the back of the skull
    const cap = new THREE.SphereGeometry(0.11, 6, 3, 0, Math.PI * 2, 0, 1.35); cap.scale(0.95, 1.16, 0.9);
    part(cap, { pos: [-0.012, 1.68, 0], rot: [0, 0, 0.35], color: P.hair });
  }
  if (kind === 'officer') part(new THREE.BoxGeometry(0.15, 0.05, 0.12), { pos: [-0.03, 1.805, 0], rot: [0, 0, 0.3], color: P.hair });
  else part(new THREE.CylinderGeometry(0.028, 0.045, 0.1, 4, 1, true), { pos: [-0.02, 1.82, 0.05], rot: [0.25, 0, 0.2], color: P.hair }); // topknot, worn to the right
  return pb.geometry();
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();

/**
 * Many figures in one draw call.
 * placements: [{ x, z, y = 0, turn = 0 (radians about Y), lean = [rx, rz], scale = 1, tint }]
 */
export function createTerracottaWarriors({ kind = 'armoured', detail = 'near', placements = [], seed = 1, painted = false, robe = null, jitter = 1 } = {}) {
  const mesh = new THREE.InstancedMesh(terracottaWarriorGeometry({ kind, detail, painted, robe }), terracottaMaterial(), placements.length);
  mesh.name = `TerracottaWarriors:${kind}:${detail}`;
  const rng = makeRng(seed);
  placements.forEach((pl, i) => {
    const k = pl.scale ?? 1, h = 0.95 + rng() * 0.11, w = 0.96 + rng() * 0.1;
    _e.set(pl.lean?.[0] ?? 0, (pl.turn ?? 0) + (rng() - 0.5) * 0.12 * jitter, pl.lean?.[1] ?? 0, 'YXZ');
    _m.compose(
      _p.set(pl.x + (rng() - 0.5) * 0.08 * jitter, pl.y ?? 0, pl.z + (rng() - 0.5) * 0.08 * jitter),
      _q.setFromEuler(_e), _s.set(w * k, h * k, w * k),
    );
    mesh.setMatrixAt(i, _m);
    if (painted) _col.setScalar(1);
    else _col.set(pl.tint ?? TERRACOTTA_TINTS[Math.floor(rng() * TERRACOTTA_TINTS.length)]).multiplyScalar(0.9 + rng() * 0.2);
    mesh.setColorAt(i, _col);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** A single figure as an ordinary mesh (handy for close-ups and one-off poses). */
export function createTerracottaWarrior({ kind = 'armoured', painted = false, robe = null, tint = TERRACOTTA_TINTS[0] } = {}) {
  const mat = terracottaMaterial();
  if (!painted) mat.color.set(tint);
  const mesh = new THREE.Mesh(terracottaWarriorGeometry({ kind, painted, robe }), mat);
  mesh.name = `TerracottaWarrior:${kind}`;
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
