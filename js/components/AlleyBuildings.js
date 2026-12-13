// AlleyBuildings — one painted building front for the night alley: wall, windows (some lit),
// ground-floor shutters / shops, plus real 3D fixtures (ledges, air-conditioners, window cages, pipes).
//   createAlleyFacade({ width: 12, height: 11, floors: 3, bays: 4, wall: 0x555b66, seed: 3 })
// The facade stands on the ground, centred on X, and faces +Z; rotate it to line a street.
// It is a "cutaway" wall: it hides itself when the camera goes behind it, so visitors can orbit
// freely in a narrow alley. Anything you facade.attach(...) (signs, lamps) hides with it.
import * as THREE from 'three';
import { makeRng } from '../core/rng.js';
import { makeCanvas, canvasTexture } from '../core/textures.js';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { NEON_FONT } from './NeonSign.js';

const PX = 48; // texture pixels per metre
const SHOP_WORDS = ['麵', '酒', '茶', '薬', '書店', '理髪', '食堂', '写真', '時計', '雑貨'];
const WINDOW_TONES = ['#ffcf8a', '#ffd9a0', '#ffc070', '#9fd8ff', '#d8ffe6', '#ffb0c8'];
const SIGN_TONES = [['#d8c9a0', '#7a1010'], ['#d8b030', '#1a1a1a'], ['#b8c8d8', '#14306a'], ['#c84a30', '#fff0d0']];

const css = (hex, k = 1) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();

// A tiny drawing helper working in metres, origin bottom-centre (so painting matches the 3D fixtures).
function pen(ctx, k, width, height) {
  const X = (x) => (x + width / 2) * k, Y = (y) => (height - y) * k;
  return {
    ctx, k, X, Y,
    rect(x, y, w, h, fill) { ctx.fillStyle = fill; ctx.fillRect(X(x), Y(y + h), w * k, h * k); },
    line(x0, y0, x1, y1, stroke, lw = 0.02) { ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1, lw * k); ctx.beginPath(); ctx.moveTo(X(x0), Y(y0)); ctx.lineTo(X(x1), Y(y1)); ctx.stroke(); },
    text(s, x, y, size, fill, maxW) { ctx.fillStyle = fill; ctx.font = `700 ${Math.round(size * k)}px ${NEON_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, X(x), Y(y), maxW ? maxW * k : undefined); },
  };
}

function paintFacade({ width, height, wall, style, windows, units, groundHeight, seed }) {
  const rng = makeRng(seed + 101);
  const c = makeCanvas(Math.round(width * PX), Math.round(height * PX));
  const e = makeCanvas(c.width >> 1, c.height >> 1);
  const P = pen(c.getContext('2d'), PX, width, height);
  const E = pen(e.getContext('2d'), PX / 2, width, height);
  const L = -width / 2;
  E.ctx.fillStyle = '#000'; E.ctx.fillRect(0, 0, e.width, e.height);

  // wall surface
  P.rect(L, 0, width, height, css(wall));
  if (style === 'tile') {
    for (let y = 0; y < height; y += 0.12) P.line(L, y, -L, y, 'rgba(0,0,0,.16)', 0.01);
    for (let x = L; x < -L; x += 0.24) P.line(x, 0, x, height, 'rgba(0,0,0,.12)', 0.01);
  } else if (style === 'concrete') {
    for (let y = 0; y < height; y += 1.2) P.line(L, y, -L, y, 'rgba(0,0,0,.28)', 0.025);
    for (let x = L; x < -L; x += 1.8) P.line(x, 0, x, height, 'rgba(0,0,0,.22)', 0.02);
  } else {
    for (let i = 0; i < width * height * 0.6; i++) P.rect(L + rng() * width, rng() * height, rng.range(0.2, 1.2), rng.range(0.1, 0.6), `rgba(${rng() < 0.5 ? '0,0,0' : '255,255,255'},.04)`);
  }
  // rain streaks and grime
  for (let i = 0; i < width * 3.2; i++) {
    const x = L + rng() * width, top = rng.range(height * 0.35, height), len = rng.range(0.6, height * 0.55), w = rng.range(0.04, 0.22);
    const g = P.ctx.createLinearGradient(0, P.Y(top), 0, P.Y(top - len));
    g.addColorStop(0, `rgba(0,0,0,${rng.range(0.12, 0.34)})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    P.ctx.fillStyle = g; P.ctx.fillRect(P.X(x), P.Y(top), w * PX, len * PX);
  }
  const grime = P.ctx.createLinearGradient(0, P.Y(1.4), 0, P.Y(0));
  grime.addColorStop(0, 'rgba(0,0,0,0)'); grime.addColorStop(1, 'rgba(0,0,0,.5)');
  P.ctx.fillStyle = grime; P.ctx.fillRect(0, P.Y(1.4), c.width, 1.4 * PX);

  // windows
  for (const w of windows) {
    const x = w.x - w.w / 2;
    P.rect(x - 0.07, w.y - 0.07, w.w + 0.14, w.h + 0.14, '#161a22');
    if (w.lit) {
      for (const D of [P, E]) {
        const g = D.ctx.createLinearGradient(0, D.Y(w.y + w.h), 0, D.Y(w.y));
        g.addColorStop(0, w.tone); g.addColorStop(1, css(w.tone, 0.55));
        if (D === E) { D.ctx.shadowColor = w.tone; D.ctx.shadowBlur = 0.3 * D.k; }
        D.rect(x, w.y, w.w, w.h, g);
        D.ctx.shadowBlur = 0;
        if (w.kind === 'curtain') { D.rect(x, w.y, w.w * 0.3, w.h, 'rgba(60,24,16,.55)'); D.rect(x + w.w * 0.74, w.y, w.w * 0.26, w.h, 'rgba(60,24,16,.55)'); }
        if (w.kind === 'blind') for (let yy = w.y; yy < w.y + w.h; yy += 0.09) D.rect(x, yy, w.w, 0.035, 'rgba(20,16,12,.5)');
        if (w.kind === 'plant') { D.rect(x + w.w * 0.62, w.y, 0.16, 0.16, 'rgba(20,12,8,.8)'); D.rect(x + w.w * 0.56, w.y + 0.16, 0.28, 0.3, 'rgba(14,40,20,.75)'); }
      }
    } else {
      P.rect(x, w.y, w.w, w.h, '#0a0e1b');
      P.ctx.fillStyle = 'rgba(120,140,220,.08)';
      P.ctx.beginPath(); P.ctx.moveTo(P.X(x), P.Y(w.y)); P.ctx.lineTo(P.X(x + w.w * 0.5), P.Y(w.y + w.h)); P.ctx.lineTo(P.X(x + w.w * 0.8), P.Y(w.y + w.h)); P.ctx.lineTo(P.X(x + w.w * 0.3), P.Y(w.y)); P.ctx.fill();
    }
    for (const D of [P, E]) { D.line(w.x, w.y, w.x, w.y + w.h, '#12151c', 0.045); D.line(x, w.y + w.h * 0.68, x + w.w, w.y + w.h * 0.68, '#12151c', 0.035); }
  }

  // ground floor: shutters, little shops and back doors
  for (const u of units) {
    const x = u.x - u.w / 2 + 0.2, w = u.w - 0.4, top = groundHeight - 0.75;
    if (u.kind === 'shutter') {
      P.rect(x, 0, w, top + 0.22, '#2b2f36');
      P.rect(x + 0.06, 0.04, w - 0.12, top, css(u.tint));
      for (let y = 0.06; y < top; y += 0.095) { P.line(x + 0.06, y, x + w - 0.06, y, 'rgba(0,0,0,.42)', 0.018); P.line(x + 0.06, y + 0.022, x + w - 0.06, y + 0.022, 'rgba(255,255,255,.1)', 0.012); }
      for (let i = 0; i < 4; i++) P.rect(x + 0.2 + rng() * (w - 0.7), rng.range(0.5, top - 0.4), rng.range(0.15, 0.4), rng.range(0.12, 0.3), rng.pick(['rgba(240,230,200,.55)', 'rgba(220,60,60,.5)', 'rgba(60,120,220,.45)', 'rgba(250,210,60,.5)']));
    } else if (u.kind === 'shop') {
      P.rect(x, 0, w, top + 0.22, '#231a16');
      for (const D of [P, E]) {
        const g = D.ctx.createLinearGradient(0, D.Y(top), 0, D.Y(0.2));
        g.addColorStop(0, '#e2a868'); g.addColorStop(1, '#7a421c');
        if (D === E) { D.ctx.shadowColor = '#ffb060'; D.ctx.shadowBlur = 0.4 * D.k; }
        D.rect(x + 0.12, 0.75, w * 0.55, top - 0.85, g);            // shop window
        D.rect(x + w * 0.66, 0.05, w * 0.3, top - 0.15, g);         // doorway
        D.ctx.shadowBlur = 0;
        D.rect(x + w * 0.66, top - 0.62, w * 0.3, 0.5, '#1b2756');  // noren curtain
        D.text(u.word[0], x + w * 0.81, top - 0.37, 0.3, D === E ? '#6a6a6a' : '#f2ecdc');
        for (let i = 1; i < 4; i++) D.line(x + 0.12 + (w * 0.55 * i) / 4, 0.75, x + 0.12 + (w * 0.55 * i) / 4, top - 0.1, '#20140e', 0.04);
        D.rect(x + 0.2, 0.8, w * 0.4, 0.32, 'rgba(30,14,8,.7)');    // counter silhouette
      }
    } else {
      P.rect(x + w * 0.3, 0, 0.95, 2.05, '#16242a');
      P.rect(x + w * 0.3 + 0.07, 0.07, 0.81, 1.92, '#254048');
      for (const D of [P, E]) D.rect(x + w * 0.3 + 0.28, 1.35, 0.4, 0.4, D === E ? '#5a5030' : '#c9b46a');
      P.rect(x + w * 0.3 + 1.2, 1.1, 0.5, 0.7, '#5a5d5e'); P.rect(x + w * 0.3 + 1.25, 1.45, 0.4, 0.3, '#22262a'); // meter box
      for (let i = 0; i < 3; i++) P.rect(x + 0.05 + i * 0.2, 1.2, 0.16, 0.42, '#6a5a3a');                     // mailboxes
    }
    if (u.kind !== 'door') { // lit sign box over the unit
      const [bg, ink] = u.sign;
      for (const D of [P, E]) {
        if (D === E) { D.ctx.shadowColor = bg; D.ctx.shadowBlur = 0.3 * D.k; }
        D.rect(x + 0.1, top + 0.3, w - 0.2, 0.42, u.kind === 'shop' ? bg : css(0x3a3d44));
        D.ctx.shadowBlur = 0;
        D.text(u.word, u.x, top + 0.5, 0.3, u.kind === 'shop' ? ink : '#8a8d94', w - 0.5);
      }
    }
  }
  return { map: canvasTexture(c, { wrap: false }), emissiveMap: canvasTexture(e, { wrap: false }) };
}

let fixtureMat = null;

export function createAlleyFacade({
  width = 10, height = 11, floors = 3, bays = 4, wall = 0x555b66, style = 'tile',
  ground = 'shops',      // 'shops' | 'shutters' | 'doors' | null (no ground floor: windows start at y = 0)
  groundHeight = 2.9, lit = 0.35, seed = 1, shops = SHOP_WORDS, fixtures = true, cutaway = true,
} = {}) {
  const rng = makeRng(seed * 977 + 13);
  const group = new THREE.Group();
  group.name = 'AlleyFacade';
  const y0 = ground ? groundHeight : 0;
  const fh = (height - y0 - 0.45) / floors, bw = width / bays;

  const windows = [];
  for (let f = 0; f < floors; f++) for (let b = 0; b < bays; b++) {
    windows.push({
      x: -width / 2 + (b + 0.5) * bw, y: y0 + f * fh + fh * 0.3, w: Math.min(bw * 0.6, 1.5), h: fh * 0.48,
      lit: rng() < lit, tone: rng.pick(WINDOW_TONES), kind: rng.pick(['curtain', 'blind', 'plain', 'plant']),
      ac: rng() < 0.38, cage: rng() < 0.22, shade: rng() < 0.16,
    });
  }
  const units = [];
  if (ground) {
    const n = Math.max(1, Math.round(width / 3.3)), uw = width / n;
    for (let i = 0; i < n; i++) {
      const kind = ground === 'shutters' ? 'shutter' : ground === 'doors' ? rng.pick(['door', 'shutter', 'door']) : rng.pick(['shutter', 'shop', 'shutter', 'door', 'shop']);
      units.push({ x: -width / 2 + (i + 0.5) * uw, w: uw, kind, word: rng.pick(shops), sign: rng.pick(SIGN_TONES), tint: rng.pick([0x5d646c, 0x4f5f5a, 0x6a6258, 0x505866]) });
    }
  }

  const tex = paintFacade({ width, height, wall, style, windows, units, groundHeight, seed });
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshStandardMaterial({ map: tex.map, emissiveMap: tex.emissiveMap, emissive: 0xffffff, emissiveIntensity: 1.0, roughness: 0.62, metalness: 0.05 }),
  );
  plane.position.y = height / 2;
  group.add(plane);

  if (fixtures) {
    const pb = new PartBuilder();
    const trim = new THREE.Color(wall).multiplyScalar(0.7), ledge = new THREE.Color(wall).multiplyScalar(1.15);
    pb.box(width, 0.16, 0.34, { pos: [0, height - 0.08, 0.1], color: trim });                        // parapet
    for (let f = 0; f <= floors; f++) pb.box(width, 0.07, 0.16, { pos: [0, y0 + f * fh, 0.08], color: ledge });
    pb.cyl(0.055, 0.055, height, 6, { pos: [-width / 2 + 0.25 + rng() * 0.4, height / 2, 0.08], color: 0x2a2d33 }); // drainpipe
    if (ground) pb.cyl(0.025, 0.025, width, 5, { pos: [0, groundHeight - 0.14, 0.05], rot: [0, 0, Math.PI / 2], color: 0x1d1f25 }); // conduit
    for (const w of windows) {
      pb.box(w.w + 0.16, 0.05, 0.14, { pos: [w.x, w.y - 0.09, 0.07], color: ledge });
      if (w.cage) {
        const d = 0.34, n = 6;
        for (let i = 0; i <= n; i++) pb.box(0.022, w.h + 0.1, 0.022, { pos: [w.x - w.w / 2 + (w.w * i) / n, w.y + w.h / 2, d], color: 0x23262c });
        for (const yy of [w.y - 0.05, w.y + w.h / 2, w.y + w.h + 0.05]) pb.box(w.w + 0.03, 0.022, 0.022, { pos: [w.x, yy, d], color: 0x23262c });
        for (const s of [-1, 1]) pb.box(0.022, 0.022, d, { pos: [w.x + (s * w.w) / 2, w.y - 0.05, d / 2], color: 0x23262c });
        pb.box(w.w, 0.02, d, { pos: [w.x, w.y - 0.06, d / 2], color: 0x23262c });
      } else if (w.ac) {
        const ax = w.x + rng.range(-0.2, 0.2), ay = w.y - 0.42;
        pb.box(0.78, 0.52, 0.3, { pos: [ax, ay, 0.2], color: 0x9c9a8e });
        pb.cyl(0.19, 0.19, 0.02, 12, { pos: [ax - 0.12, ay, 0.355], rot: [Math.PI / 2, 0, 0], color: 0x24262a });
        pb.box(0.84, 0.04, 0.36, { pos: [ax, ay - 0.28, 0.19], color: 0x2a2d33 });
        pb.cyl(0.018, 0.018, 0.9, 5, { pos: [ax + 0.34, ay - 0.7, 0.06], color: 0x2a2d33 });
      }
      if (w.shade) pb.box(w.w + 0.3, 0.04, 0.55, { pos: [w.x, w.y + w.h + 0.12, 0.26], rot: [0.5, 0, 0], color: rng.pick([0x7a2a2a, 0x2a4a6a, 0x6a6a3a]) });
    }
    for (const u of units) if (u.kind === 'shop') pb.box(u.w - 0.6, 0.035, 0.55, { pos: [u.x, groundHeight - 0.86, 0.26], rot: [0.38, 0, 0], color: rng.pick([0x7a2424, 0x24486a, 0x3a5a3a]) });
    fixtureMat ??= paintMaterial({ roughness: 0.6, metalness: 0.15 });
    group.add(pb.build(fixtureMat, { shadows: false }));
  }

  if (cutaway) {
    let n = null;
    const p = new THREE.Vector3(), v = new THREE.Vector3();
    group.userData.update = (t, dt, ctx) => {
      if (!n) { group.visible = true; group.updateWorldMatrix(true, false); n = group.getWorldDirection(new THREE.Vector3()); group.getWorldPosition(p); }
      group.visible = v.copy(ctx.camera.position).sub(p).dot(n) > 0.02;
    };
  }
  group.userData.size = { width, height };
  return group;
}
