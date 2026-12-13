// JunkHull — the hull of a Chinese ocean-going junk of the Fujian type: broad, with a flat
// transom at both bow and stern, a high sweeping stern, and a white lime-painted bottom.
// The planking, wales, colour bands and the "dragon eyes" at the bow are painted on a canvas.
//
//   const hull = junkHullGeometry({ length: 64, beam: 18 });
//   hull.geometry / hull.deck   → shell and deck geometries (bow toward +X, waterline at y = 0)
//   hull.xAt(t), hull.deckAt(t), hull.railAt(t), hull.halfBeamAt(t)   → helpers, t = 0 stern … 1 bow
import * as THREE from 'three';
import { cached, makeCanvas, canvasTexture } from '../core/textures.js';
import { makeRng } from '../core/rng.js';

const sm = (x) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };

export function junkHullGeometry({
  length = 64, beam = 18, freeboard = 4.4, draft = 3.4, bulwark = 1.1,
  bowSheer = 4, sternSheer = 6.5, bowWidth = 0.46, sternWidth = 0.74, stations = 30, ring = 8,
} = {}) {
  const xAt = (t) => (t - 0.5) * length;
  const halfBeamAt = (t) => (beam / 2) * (1 - (1 - sternWidth) * (1 - sm(t / 0.32))) * (1 - (1 - bowWidth) * Math.pow(sm((t - 0.58) / 0.42), 1.35));
  const railAt = (t) => freeboard + sternSheer * Math.pow(Math.max(0, (0.42 - t) / 0.42), 2) + bowSheer * Math.pow(Math.max(0, (t - 0.5) / 0.5), 2);
  const deckAt = (t) => railAt(t) - bulwark;
  const draftAt = (t) => draft * (1 - 0.8 * Math.pow(Math.max(0, (t - 0.55) / 0.45), 2) - 0.5 * Math.pow(Math.max(0, (0.3 - t) / 0.3), 2));
  // one side of a cross-section: s = 0 at the keel, 1 at the rail
  const section = (t, s) => {
    const a = (s * Math.PI) / 2, rail = railAt(t), d = draftAt(t);
    return [halfBeamAt(t) * Math.pow(Math.sin(a), 0.55), rail - (rail + d) * Math.pow(Math.cos(a), 0.72)];
  };

  const pos = [], uv = [], idx = [];
  const per = ring * 2 + 1;
  for (let i = 0; i <= stations; i++) {
    const t = i / stations;
    for (let j = -ring; j <= ring; j++) {
      const s = Math.abs(j) / ring, [z, y] = section(t, s);
      pos.push(xAt(t), y, Math.sign(j) * z);
      uv.push(0.04 + t * 0.92, s);
    }
  }
  for (let i = 0; i < stations; i++) for (let j = 0; j < per - 1; j++) {
    const p = i * per + j, q = p + per;
    idx.push(p, p + 1, q, p + 1, q + 1, q);
  }
  // flat transoms close both ends (their own vertices, so the edge stays crisp)
  for (const [t, u, flip] of [[0, 0.015, false], [1, 0.985, true]]) {
    const base = pos.length / 3;
    for (let j = -ring; j <= ring; j++) {
      const s = Math.abs(j) / ring, [z, y] = section(t, s);
      pos.push(xAt(t), y, Math.sign(j) * z);
      uv.push(u, s);
    }
    const centre = pos.length / 3;
    pos.push(xAt(t), railAt(t) * 0.55, 0); uv.push(u, 0.8);
    for (let j = 0; j < per - 1; j++) flip ? idx.push(centre, base + j, base + j + 1) : idx.push(centre, base + j + 1, base + j);
    // top edge of the transom (rail to rail)
    idx.push(...(flip ? [centre, base + per - 1, base] : [centre, base, base + per - 1]));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(idx);
  geometry.computeVertexNormals();

  // deck: a strip at deck height, as wide as the hull is at that height
  const deckHalfAt = (t) => {
    const rail = railAt(t), d = draftAt(t);
    const cosA = Math.pow(bulwark / (rail + d), 1 / 0.72);
    return halfBeamAt(t) * Math.pow(Math.sqrt(1 - cosA * cosA), 0.55) * 0.985;
  };
  const dp = [], duv = [], di = [];
  for (let i = 0; i <= stations; i++) {
    const t = i / stations, w = deckHalfAt(t), y = deckAt(t), x = xAt(t);
    dp.push(x, y, -w, x, y, w); duv.push(x / 5, -w / 5, x / 5, w / 5);
    if (i < stations) { const p = i * 2; di.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); }
  }
  const deck = new THREE.BufferGeometry();
  deck.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3));
  deck.setAttribute('uv', new THREE.Float32BufferAttribute(duv, 2));
  deck.setIndex(di);
  deck.computeVertexNormals();

  return { geometry, deck, xAt, halfBeamAt, deckHalfAt, railAt, deckAt, draftAt, length, beam };
}

// Hull paint: u runs stern → bow, v runs keel → rail.
export function junkHullTexture({ bottom = '#d6cfbd', planks = '#3b2a20', band = '#9c3122', trim = '#c8983e', eyes = true, seed = 4 } = {}) {
  return cached(`junkhull:${bottom}:${planks}:${band}:${trim}:${eyes}:${seed}`, () => {
    const W = 2048, H = 256, c = makeCanvas(W, H), g = c.getContext('2d');
    const rng = makeRng(seed);
    const Y = (v) => H * (1 - v);
    const bandFill = (v0, v1, color) => { g.fillStyle = color; g.fillRect(0, Y(v1), W, Y(v0) - Y(v1)); };
    bandFill(0, 0.69, bottom);            // lime-and-oil bottom paint
    bandFill(0.69, 0.86, planks);         // tarred planking
    bandFill(0.86, 0.915, band);          // red band
    bandFill(0.915, 0.972, trim);         // ochre trim
    bandFill(0.972, 1, '#2a1b14');        // cap rail
    // weed and grime where the bottom paint meets the sea
    let grad = g.createLinearGradient(0, Y(0.69), 0, Y(0.5));
    grad.addColorStop(0, 'rgba(60,70,50,0.55)'); grad.addColorStop(1, 'rgba(60,70,50,0)');
    g.fillStyle = grad; g.fillRect(0, Y(0.69), W, Y(0.5) - Y(0.69));
    grad = g.createLinearGradient(0, Y(0.3), 0, Y(0));
    grad.addColorStop(0, 'rgba(30,40,40,0)'); grad.addColorStop(1, 'rgba(30,40,40,0.6)');
    g.fillStyle = grad; g.fillRect(0, Y(0.3), W, Y(0) - Y(0.3));
    // plank seams and butt joints
    g.strokeStyle = 'rgba(0,0,0,0.42)'; g.lineWidth = 1.2;
    for (let v = 0.06; v < 0.97; v += 0.043) { g.beginPath(); g.moveTo(0, Y(v)); g.lineTo(W, Y(v)); g.stroke(); }
    for (let i = 0; i < 260; i++) {
      const x = rng() * W, v = Math.floor(rng() * 22) * 0.043 + 0.06;
      g.beginPath(); g.moveTo(x, Y(v)); g.lineTo(x, Y(v + 0.043)); g.stroke();
    }
    // heavy wales (rubbing strakes) with a highlight
    for (const v of [0.69, 0.775, 0.86]) {
      g.fillStyle = '#1e130e'; g.fillRect(0, Y(v) - 3, W, 6);
      g.fillStyle = 'rgba(255,220,170,0.25)'; g.fillRect(0, Y(v) - 3, W, 1.4);
    }
    // trim pattern: a running key-fret of little blocks
    g.fillStyle = 'rgba(120,40,24,0.75)';
    for (let x = 6; x < W; x += 22) g.fillRect(x, Y(0.955), 12, 4);
    // nail heads
    g.fillStyle = 'rgba(0,0,0,0.3)';
    for (let x = 10; x < W; x += 34) for (const v of [0.72, 0.745, 0.8, 0.83]) g.fillRect(x + rng.range(-2, 2), Y(v), 2, 2);
    // weathering streaks
    for (let i = 0; i < 380; i++) {
      const x = rng() * W, v = rng.range(0.25, 0.97), len = rng.range(8, 46);
      g.fillStyle = rng() < 0.6 ? 'rgba(20,12,8,0.13)' : 'rgba(255,240,210,0.08)';
      g.fillRect(x, Y(v), rng.range(1, 3), len);
    }
    if (eyes) { // the oculus near the bow, so the ship can see its way
      const ex = W * (0.04 + 0.92 * 0.925), ey = Y(0.8);
      g.fillStyle = '#f3ead6'; g.beginPath(); g.ellipse(ex, ey, 27, 19, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#7a1f16'; g.lineWidth = 4; g.stroke();
      g.fillStyle = '#16100c'; g.beginPath(); g.arc(ex + 7, ey + 1, 10, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#f3ead6'; g.beginPath(); g.arc(ex + 10, ey - 3, 2.6, 0, Math.PI * 2); g.fill();
      // painted panels on the stern quarter
      for (let i = 0; i < 4; i++) {
        const px = W * (0.05 + i * 0.03), py = Y(0.845);
        g.fillStyle = i % 2 ? '#2f5d6a' : '#b8862e'; g.fillRect(px, py, W * 0.024, 34);
        g.strokeStyle = '#e8cf8a'; g.lineWidth = 2; g.strokeRect(px + 3, py + 3, W * 0.024 - 6, 28);
      }
    }
    const tex = canvasTexture(c, { wrap: false });
    tex.anisotropy = 8;
    return tex;
  });
}

export function junkHullMaterial(opts = {}) {
  return new THREE.MeshStandardMaterial({ map: junkHullTexture(opts), roughness: 0.82, metalness: 0, side: THREE.DoubleSide });
}
