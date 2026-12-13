// RailTrestle — a timber trestle bridge of the kind the Central Pacific threw across Sierra ravines:
// rows of posts ("bents") with cross-bracing, carrying two heavy stringers under the rails.
// Built along +X from x = 0 to x = length, with the top of the deck at y = 0. One mesh.
//
//   createRailTrestle({ length: 30, depthAt: (x) => how far the ground lies below the deck at x })
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { woodMaterial } from '../core/materials.js';

export function createRailTrestle({
  length = 30,
  width = 3.6,          // deck width
  bentSpacing = 4.2,
  tier = 5,             // height of one storey of bracing
  depthAt = () => 12,
  color = 0x7a5a40,
  snow = true,
} = {}) {
  const pb = new PartBuilder();
  const light = 0xffffff, dark = 0xb4b0ac; // tints over the wood texture
  const beam = (a, b, t, c = light) => { // a square timber from point a to point b
    const d = new THREE.Vector3().subVectors(b, a), len = d.length();
    const yaw = Math.atan2(-d.z, d.x), pitch = Math.asin(THREE.MathUtils.clamp(d.y / len, -1, 1));
    pb.box(len, t, t, { pos: [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2], rot: [0, yaw, pitch], color: c, tile: 3 });
  };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  const n = Math.max(2, Math.round(length / bentSpacing));
  const half = width / 2;
  let prev = null;
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * length;
    const depth = Math.max(1.2, depthAt(x));
    const spread = half + depth * 0.16; // outer posts lean outward (batter)
    // posts
    beam(V(x, -0.5, -half * 0.45), V(x, -depth, -half * 0.45), 0.34);
    beam(V(x, -0.5, half * 0.45), V(x, -depth, half * 0.45), 0.34);
    beam(V(x, -0.5, -half), V(x, -depth, -spread), 0.34);
    beam(V(x, -0.5, half), V(x, -depth, spread), 0.34);
    // cap and sill
    beam(V(x, -0.55, -half - 0.3), V(x, -0.55, half + 0.3), 0.38);
    beam(V(x, -depth + 0.2, -spread - 0.4), V(x, -depth + 0.2, spread + 0.4), 0.4, dark);
    // sway bracing, one X per storey
    const tiers = Math.max(1, Math.round(depth / tier));
    for (let k = 0; k < tiers; k++) {
      const y0 = -0.7 - (k / tiers) * (depth - 0.9), y1 = -0.7 - ((k + 1) / tiers) * (depth - 0.9);
      const w0 = half + (-y0) * 0.16, w1 = half + (-y1) * 0.16;
      beam(V(x + 0.2, y0, -w0), V(x + 0.2, y1, w1), 0.2, dark);
      beam(V(x - 0.2, y0, w0), V(x - 0.2, y1, -w1), 0.2, dark);
      if (k > 0) beam(V(x, y0, -w0 - 0.2), V(x, y0, w0 + 0.2), 0.24);
    }
    // longitudinal bracing between neighbouring bents
    if (prev) {
      const d = Math.min(prev.depth, depth);
      for (const s of [-1, 1]) {
        beam(V(prev.x, -0.9, s * half), V(x, -Math.min(d, tier) + 0.3, s * (half + Math.min(d, tier) * 0.16)), 0.2, dark);
        if (d > tier * 1.4) beam(V(prev.x, -tier, s * (half + tier * 0.16)), V(x, -tier, s * (half + tier * 0.16)), 0.22);
      }
    }
    prev = { x, depth };
  }
  // stringers under the rails and guard timbers along the edges
  for (const z of [-1, 1]) {
    beam(V(-0.6, -0.2, z * 1.0), V(length + 0.6, -0.2, z * 1.0), 0.44);
    beam(V(-0.6, 0.12, z * (half + 0.1)), V(length + 0.6, 0.12, z * (half + 0.1)), 0.24, dark);
    if (snow) pb.box(length + 1, 0.1, 0.3, { pos: [length / 2, 0.29, z * (half + 0.1)], color: new THREE.Color(3.2, 3.4, 3.8) }); // snow (bright tint over the wood)
  }
  const mesh = pb.build(woodMaterial(color));
  mesh.name = 'RailTrestle';
  return mesh;
}
