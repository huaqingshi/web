// CityHalls — a "batch" of simple Tang-style timber halls and compound walls.
// A city needs hundreds of buildings; drawing each one separately would be slow. Add as many
// halls / walls as you like to one batch and it bakes them into three meshes
// (painted bodies, tiled roofs, glowing windows).
//
//   const batch = new CityHallBatch({ roofColor: 0x474e55 });
//   batch.hall({ x: 0, z: 0, w: 8, d: 4, h: 1.8, tiers: 2 });
//   batch.enclosure({ x: 0, z: 0, w: 30, d: 20, gaps: [{ side: 'S', at: 0, width: 3 }] });
//   scene.add(batch.build());
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PartBuilder, roofGeometry } from '../core/geo.js';
import { paintMaterial, roofMaterial, glowMaterial } from '../core/materials.js';

export class CityHallBatch {
  constructor(options = {}) {
    this.o = {
      roofColor: 0x474e55,   // grey-black Tang tiles
      timber: 0x9a3323,      // red-painted columns and beams
      plaster: 0xe9dfc6,     // white-washed walls
      stone: 0xb8af9c,       // platforms
      glow: 0xffb45a,        // lit windows
      ...options,
    };
    this.body = new PartBuilder();
    this.win = new PartBuilder();
    this.roofs = [];
    this.name = options.name || 'CityHalls';
  }

  /**
   * One hall. Long axis along X unless `rot` (radians, about Y) turns it; the front faces +Z (south).
   * detail: true adds columns, a dado and lit windows (use for the important halls only).
   */
  hall({
    x = 0, y = 0, z = 0, w = 6, d = 3.4, h = 1.6, base = 0.35, eave = 0.9, roofH = 1.3, rot = 0,
    tiers = 1, detail = false, lit = false, plaster = this.o.plaster, timber = this.o.timber, lift = null, plinth = 1.2,
  } = {}) {
    const cos = Math.cos(rot), sin = Math.sin(rot);
    const P = (lx, ly, lz) => [x + lx * cos + lz * sin, y + ly, z - lx * sin + lz * cos];
    const R = [0, rot, 0];
    const { body, win } = this;
    const dark = new THREE.Color(this.o.roofColor).multiplyScalar(0.62);
    if (base > 0) body.box(w + eave * plinth, base, d + eave * plinth, { pos: P(0, base / 2, 0), rot: R, color: this.o.stone });

    let by = base, bw = w, bd = d, bh = h, ev = eave, rh = roofH;
    for (let t = 0; t < tiers; t++) {
      body.box(bw, bh, bd, { pos: P(0, by + bh / 2, 0), rot: R, color: plaster });
      body.box(bw + 0.16, bh * 0.16, bd + 0.16, { pos: P(0, by + bh * 0.92, 0), rot: R, color: timber });
      if (detail) {
        body.box(bw + 0.08, bh * 0.2, bd + 0.08, { pos: P(0, by + bh * 0.1, 0), rot: R, color: new THREE.Color(timber).multiplyScalar(0.7) });
        const n = Math.max(3, Math.round(bw / 1.25)) + 1;
        for (let i = 0; i < n; i++) {
          const cx = -bw / 2 + (bw * i) / (n - 1);
          for (const s of [-1, 1]) body.box(0.16, bh, 0.16, { pos: P(cx, by + bh / 2, s * (bd / 2 + 0.02)), rot: R, color: timber });
          if (lit && i < n - 1 && t === 0) {
            win.add(new THREE.PlaneGeometry((bw / (n - 1)) * 0.5, bh * 0.42), { pos: P(cx + bw / (n - 1) / 2, by + bh * 0.52, bd / 2 + 0.03), rot: R });
          }
        }
      } else {
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) body.box(0.14, bh, 0.14, { pos: P(sx * bw / 2, by + bh / 2, sz * bd / 2), rot: R, color: timber });
      }
      const ry = by + bh + 0.02;
      const g = roofGeometry({
        width: bw + ev * 2, depth: bd + ev * 2, height: rh, lift: lift ?? ev * 0.32, sag: 1.45,
        segU: detail ? 8 : 4, segV: detail ? 4 : 3, tile: 2.2,
      });
      g.rotateY(rot); g.translate(x, y + ry, z);
      this.roofs.push(g);
      if (t === tiers - 1) {
        const ridge = Math.max(0.3, bw - bd);
        body.box(ridge + 0.3, 0.2, 0.2, { pos: P(0, ry + rh + 0.02, 0), rot: R, color: dark });
        if (detail) for (const s of [-1, 1]) body.box(0.22, 0.5, 0.24, { pos: P(s * (ridge / 2 + 0.15), ry + rh + 0.2, 0), rot: R, color: dark });
      }
      by = ry + rh * 0.42; bw *= 0.74; bd *= 0.66; bh *= 0.55; ev *= 0.9; rh *= 0.9;
    }
    return this;
  }

  /** A straight wall with a tiled cap, from (x0, z0) to (x1, z1). */
  wall(x0, z0, x1, z1, { h = 1.2, t = 0.5, color = 0xb0553f, y = 0 } = {}) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    if (len < 0.05) return this;
    const rot = [0, -Math.atan2(z1 - z0, x1 - x0), 0];
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    this.body.box(len, h, t, { pos: [cx, y + h / 2, cz], rot, color });
    this.body.box(len, 0.16, t + 0.34, { pos: [cx, y + h + 0.08, cz], rot, color: new THREE.Color(this.o.roofColor).multiplyScalar(0.9) });
    return this;
  }

  /**
   * A rectangular walled enclosure centred on (x, z).
   * gaps: openings, e.g. [{ side: 'S', at: 0, width: 3 }] (`at` is measured from the middle of that side)
   */
  enclosure({ x = 0, z = 0, w = 20, d = 20, h = 1.2, t = 0.5, color = 0xb0553f, gaps = [], y = 0 } = {}) {
    const sides = {
      N: [x - w / 2, z - d / 2, x + w / 2, z - d / 2], S: [x - w / 2, z + d / 2, x + w / 2, z + d / 2],
      W: [x - w / 2, z - d / 2, x - w / 2, z + d / 2], E: [x + w / 2, z - d / 2, x + w / 2, z + d / 2],
    };
    for (const [side, [x0, z0, x1, z1]] of Object.entries(sides)) {
      const len = Math.hypot(x1 - x0, z1 - z0);
      const cuts = gaps.filter((g) => g.side === side).map((g) => [len / 2 + g.at - g.width / 2, len / 2 + g.at + g.width / 2]).sort((a, b) => a[0] - b[0]);
      let from = 0;
      const at = (s) => [x0 + ((x1 - x0) * s) / len, z0 + ((z1 - z0) * s) / len];
      for (const [a, b] of [...cuts, [len, len]]) {
        if (a > from) this.wall(...at(from), ...at(a), { h, t, color, y });
        from = b;
      }
    }
    return this;
  }

  /** A flat slab: courtyard paving, terrace, platform. */
  slab(x, z, w, d, { h = 0.1, y = 0, color = this.o.stone, rot = 0 } = {}) {
    this.body.box(w, h, d, { pos: [x, y + h / 2, z], rot: [0, rot, 0], color });
    return this;
  }

  build() {
    const group = new THREE.Group();
    group.name = this.name;
    if (!this.body.empty) group.add(this.body.build(paintMaterial({ roughness: 0.9 })));
    if (this.roofs.length) {
      const roof = new THREE.Mesh(mergeGeometries(this.roofs, false), roofMaterial(this.o.roofColor));
      roof.castShadow = roof.receiveShadow = true;
      group.add(roof);
      this.roofs.forEach((g) => g.dispose());
      this.roofs = [];
    }
    if (!this.win.empty) group.add(this.win.build(glowMaterial(this.o.glow, 1.5), { shadows: false }));
    return group;
  }
}
