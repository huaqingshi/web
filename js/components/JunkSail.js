// JunkSail — a Chinese battened lug sail: a tall panel of matting stiffened by bamboo battens,
// with a slanting yard at the head. The cloth bulges between the battens and breathes in the wind.
//
//   const sail = createJunkSail({ width: 12, height: 18, battens: 8 });
//   mastGroup.add(sail);      // local origin = where the boom meets the mast; +X = toward the leech
//
// junkSailGeometry() is exported for ships that want static (merged) sails.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cached, makeCanvas, canvasTexture } from '../core/textures.js';
import { makeRng } from '../core/rng.js';

// Painted matting: panels shaded like pillows between dark battens, seams, stains and patches.
// The left 5 % of the texture is plain dark wood, used by the yard and boom.
export function junkSailTexture({ color = '#b8673c', battens = 8, seed = 3 } = {}) {
  return cached(`junksail:${color}:${battens}:${seed}`, () => {
    const W = 256, H = 512, c = makeCanvas(W, H), g = c.getContext('2d');
    const rng = makeRng(seed);
    g.fillStyle = color; g.fillRect(0, 0, W, H);
    const ph = H / battens;
    for (let i = 0; i < battens; i++) {
      const y = H - (i + 1) * ph;       // canvas y of the panel's upper batten
      const grad = g.createLinearGradient(0, y, 0, y + ph);
      grad.addColorStop(0, 'rgba(40,16,6,0.42)'); grad.addColorStop(0.22, 'rgba(255,214,160,0.10)');
      grad.addColorStop(0.6, 'rgba(255,224,170,0.16)'); grad.addColorStop(1, 'rgba(40,16,6,0.36)');
      g.fillStyle = grad; g.fillRect(0, y, W, ph);
      if (rng() < 0.5) { // a patched or newer strip of matting
        g.fillStyle = rng() < 0.5 ? 'rgba(255,220,170,0.13)' : 'rgba(50,20,10,0.14)';
        const px = rng.range(0.1, 0.7) * W;
        g.fillRect(px, y + 3, rng.range(0.12, 0.3) * W, ph - 6);
      }
    }
    // vertical seams of the matting, then weave grain
    g.strokeStyle = 'rgba(48,20,8,0.32)'; g.lineWidth = 1.5;
    for (let x = W * 0.05 + 22; x < W; x += 30) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + rng.range(-2, 2), H); g.stroke(); }
    for (let i = 0; i < 5000; i++) {
      g.fillStyle = rng() < 0.5 ? 'rgba(30,12,4,0.10)' : 'rgba(255,226,180,0.08)';
      g.fillRect(rng() * W, rng() * H, rng.range(2, 7), 1);
    }
    for (let i = 0; i < 16; i++) { // water stains
      const x = rng() * W, y = rng() * H, r = rng.range(12, 46);
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, 'rgba(46,20,10,0.16)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // battens
    for (let i = 0; i <= battens; i++) {
      const y = H - i * ph;
      g.fillStyle = '#2c170c'; g.fillRect(0, y - 3.5, W, 7);
      g.fillStyle = 'rgba(226,170,110,0.5)'; g.fillRect(0, y - 3.5, W, 1.5);
    }
    // bolt-ropes on luff and leech, and the wood strip for spars
    g.fillStyle = 'rgba(40,18,8,0.6)'; g.fillRect(W * 0.05, 0, 4, H); g.fillRect(W - 4, 0, 4, H);
    g.fillStyle = '#3a2114'; g.fillRect(0, 0, W * 0.05, H);
    return canvasTexture(c, { wrap: false });
  });
}

/**
 * Geometry of one sail (plus yard and boom).
 * peak  : how steeply the yard slants up toward the leech (radians)
 * curve : belly of the sail, as a fraction of its width (sign = which way it bulges, along local Z)
 * luff  : share of the sail that sits ahead of the mast (junk sails are "balanced")
 * Returns { geometry, count (sail vertices, stored first), leech: [Vector3] batten ends, head: Vector3 }.
 */
export function junkSailGeometry({ width = 12, height = 18, battens = 8, peak = 0.34, curve = 0.1, luff = 0.24, spars = true } = {}) {
  const nu = 8, nv = battens * 3;
  const pos = [], uv = [], idx = [], leech = [];
  const row = (v) => {
    const a = peak * Math.pow(v, 1.7);
    const len = width * (1 + 0.05 * Math.sin(Math.PI * v));
    return { x0: -luff * width + 0.05 * width * v, y0: v * height, cx: Math.cos(a), sy: Math.sin(a), len };
  };
  for (let j = 0; j <= nv; j++) {
    const v = j / nv, r = row(v);
    const pillow = 0.72 + 0.28 * Math.abs(Math.sin(Math.PI * v * battens));
    for (let i = 0; i <= nu; i++) {
      const u = i / nu;
      pos.push(r.x0 + r.cx * r.len * u, r.y0 + r.sy * r.len * u, curve * width * Math.sin(Math.PI * u) * pillow * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, v * 1.15))));
      uv.push(0.07 + 0.93 * u, v);
    }
    if (j % 3 === 0) leech.push(new THREE.Vector3(r.x0 + r.cx * r.len, r.y0 + r.sy * r.len, 0));
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const p = j * (nu + 1) + i, q = p + nu + 1;
    idx.push(p, p + 1, q, p + 1, q + 1, q);
  }
  const sail = new THREE.BufferGeometry();
  sail.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  sail.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  sail.setIndex(idx);
  sail.computeVertexNormals();
  const count = pos.length / 3;
  const top = row(1);
  const head = new THREE.Vector3(top.x0 + top.cx * top.len * 0.3, top.y0 + top.sy * top.len * 0.3, 0);
  if (!spars) return { geometry: sail, count, leech, head };

  const parts = [sail];
  for (const v of [0, 1]) { // boom and yard
    const r = row(v), thick = Math.max(0.14, width * 0.016) * (v ? 1.15 : 1);
    const spar = new THREE.BoxGeometry(r.len * 1.06, thick, thick);
    const suv = spar.attributes.uv;
    for (let i = 0; i < suv.count; i++) suv.setXY(i, 0.02, 0.5);
    spar.rotateZ(Math.atan2(r.sy, r.cx));
    spar.translate(r.x0 + r.cx * r.len * 0.5, r.y0 + r.sy * r.len * 0.5, 0);
    parts.push(spar);
  }
  return { geometry: mergeGeometries(parts, false), count, leech, head };
}

export function junkSailMaterial({ color = '#b9704a', battens = 8, glow = 0.22, seed = 3 } = {}) {
  const map = junkSailTexture({ color, battens, seed });
  // the emissive term fakes sunlight shining through the matting
  return new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: 0.92, metalness: 0, emissive: 0xff9a52, emissiveMap: map, emissiveIntensity: glow });
}

export function createJunkSail({
  width = 12, height = 18, battens = 8, peak = 0.34, curve = 0.1, luff = 0.24,
  color = '#b9704a', glow = 0.22, sway = 1, seed = 3,
} = {}) {
  const { geometry, count, leech, head } = junkSailGeometry({ width, height, battens, peak, curve, luff });
  const mesh = new THREE.Mesh(geometry, junkSailMaterial({ color, battens, glow, seed }));
  mesh.name = 'JunkSail';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.leech = leech;
  mesh.userData.head = head;

  // the wind: the belly fills and slackens, and a ripple runs across the panels
  const p = geometry.attributes.position, rest = p.array.slice(0, count * 3), phase = seed * 1.7;
  mesh.userData.update = (t) => {
    for (let i = 0; i < count; i++) {
      const x = rest[i * 3], y = rest[i * 3 + 1], z = rest[i * 3 + 2];
      const breathe = 1 + sway * (0.13 * Math.sin(t * 0.8 + phase + y * 0.12) + 0.05 * Math.sin(t * 2.1 + x * 0.5 + phase));
      p.array[i * 3 + 2] = z * breathe;
    }
    p.needsUpdate = true;
  };
  return mesh;
}
