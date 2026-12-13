// Shared material recipes, so components agree on how wood, tile, brick and light look.
import * as THREE from 'three';
import { roofTileTexture, brickTexture, woodTexture, mottledTexture, cached, makeCanvas, canvasTexture } from './textures.js';

// Painted / plain surfaces coloured per vertex (use with PartBuilder).
export function paintMaterial(opts = {}) {
  return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, ...opts });
}

// Curved tile roof.
export function roofMaterial(color = 0x3d4a52, opts = {}) {
  const map = roofTileTexture({ color });
  return new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.6, roughness: 0.62, metalness: 0.05, side: THREE.DoubleSide, ...opts });
}

// Brick or stone masonry; vertex colours tint individual parts.
export function masonryMaterial({ color = 0x8d8677, mortar = 0x4a463f, rows = 8, cols = 4, ...opts } = {}) {
  const map = brickTexture({ color, mortar, rows, cols });
  return new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.5, vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, ...opts });
}

export function woodMaterial(color = 0x6b4a32, opts = {}) {
  return new THREE.MeshStandardMaterial({ map: woodTexture({ color }), vertexColors: true, roughness: 0.8, ...opts });
}

export function earthMaterial(color = 0xa58a66, opts = {}) {
  return new THREE.MeshStandardMaterial({ map: mottledTexture({ color, streaks: 0.5 }), vertexColors: true, roughness: 1, ...opts });
}

// Unlit, bright: lit windows, lantern paper, neon. `strength` > 1 pushes it past white for a hot look.
export function glowMaterial(color = 0xffb45a, strength = 1.6, opts = {}) {
  const c = new THREE.Color(color).multiplyScalar(strength);
  return new THREE.MeshBasicMaterial({ color: c, fog: true, ...opts });
}

// Paper window with a wooden lattice, lit from inside.
export function latticeTexture({ light = '#ffc878', dark = '#3a2418', cells = 4 } = {}) {
  return cached(`lattice:${light}:${dark}:${cells}`, () => {
    const s = 128, c = makeCanvas(s), ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(s / 2, s * 0.6, 4, s / 2, s / 2, s * 0.75);
    g.addColorStop(0, '#fff1c4'); g.addColorStop(0.5, light); g.addColorStop(1, '#b0642a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = dark; ctx.lineWidth = 5;
    for (let i = 0; i <= cells; i++) {
      const p = (i * s) / cells;
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(s, p); ctx.stroke();
    }
    ctx.lineWidth = 10; ctx.strokeRect(0, 0, s, s);
    return canvasTexture(c);
  });
}
export function windowMaterial(lit = true, opts = {}) {
  return new THREE.MeshBasicMaterial({ map: latticeTexture(opts), color: lit ? new THREE.Color(1.5, 1.35, 1.15) : new THREE.Color(0.16, 0.15, 0.16), fog: true });
}
