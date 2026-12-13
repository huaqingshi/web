// TangGround — the city floor of Chang'an, painted on one canvas from the street plan:
// packed-earth avenues with roadside ditches, ward interiors with their cross lanes and
// garden plots, paved palace and market squares, the green park round Qujiang Pond.
// Pass the object returned by changanLayout().
import * as THREE from 'three';
import { makeCanvas, canvasTexture } from '../core/textures.js';
import { makeRng } from '../core/rng.js';

export function createTangGround(layout, {
  street = '#cdb48c', avenue = '#d8c29b', ward = '#a8946a', garden = '#7f8750', field = '#93894f',
  paving = '#cbbfa6', park = '#7c8a52', resolution = 2048, seed = 7,
} = {}) {
  const { width, depth, xs, zs, wards } = layout;
  const cw = resolution, ch = Math.round((resolution * depth) / width);
  const canvas = makeCanvas(cw, ch), g = canvas.getContext('2d');
  const k = cw / width;
  const X = (x) => (x + width / 2) * k, Y = (z) => (z + depth / 2) * k;
  const rect = (r, pad = 0) => [X(r.x - r.w / 2 - pad), Y(r.z - r.d / 2 - pad), (r.w + pad * 2) * k, (r.d + pad * 2) * k];
  const rng = makeRng(seed);

  // streets everywhere first
  g.fillStyle = street; g.fillRect(0, 0, cw, ch);
  // avenues: lighter, with wheel ruts and a dark drainage ditch on both sides
  const paintStreet = (vertical, at, w, from, to) => {
    const wide = w >= 4.2;
    g.fillStyle = wide ? avenue : street;
    if (vertical) g.fillRect(X(at - w / 2), Y(from), w * k, (to - from) * k); else g.fillRect(X(from), Y(at - w / 2), (to - from) * k, w * k);
    if (!wide) return;
    g.strokeStyle = 'rgba(92,74,48,0.55)'; g.lineWidth = Math.max(1.5, 0.16 * k);
    for (const s of [-1, 1]) {
      const o = at + s * (w / 2 - 0.35);
      g.beginPath();
      if (vertical) { g.moveTo(X(o), Y(from)); g.lineTo(X(o), Y(to)); } else { g.moveTo(X(from), Y(o)); g.lineTo(X(to), Y(o)); }
      g.stroke();
    }
    g.strokeStyle = 'rgba(120,98,66,0.28)'; g.lineWidth = Math.max(1, 0.1 * k);
    const ruts = w > 7 ? [-2.2, -1.5, -0.3, 0.3, 1.5, 2.2] : [-0.5, 0.5];
    for (const r of ruts) {
      g.beginPath();
      if (vertical) { g.moveTo(X(at + r), Y(from)); g.lineTo(X(at + r), Y(to)); } else { g.moveTo(X(from), Y(at + r)); g.lineTo(X(to), Y(at + r)); }
      g.stroke();
    }
  };
  const southOfCentre = layout.imperialCity.z + layout.imperialCity.d / 2;
  zs.forEach((r) => paintStreet(false, r.z, r.w, -width / 2, width / 2));
  xs.forEach((c, i) => paintStreet(true, c.x, c.w, i >= 4 && i <= 6 ? southOfCentre : -depth / 2, depth / 2));

  // ward interiors
  for (const w of wards) {
    const [x, y, ww, hh] = rect(w);
    const south = w.row >= 10 ? 1 : w.row >= 8 ? 0.5 : 0;   // the far south of the city was thinly settled
    g.fillStyle = ward; g.fillRect(x, y, ww, hh);
    // garden plots and (in the south) vegetable fields
    const plots = Math.round(10 + south * 26 + rng() * 6);
    for (let i = 0; i < plots; i++) {
      const pw = rng.range(1.5, 5) * k, ph = rng.range(1.2, 3.4) * k;
      const px = x + rng() * (ww - pw), py = y + rng() * (hh - ph);
      const isField = rng() < south;
      g.fillStyle = isField ? field : garden;
      g.globalAlpha = rng.range(0.35, 0.8);
      g.fillRect(px, py, pw, ph);
      if (isField) { // furrows
        g.globalAlpha = 0.25; g.strokeStyle = '#5d5a30'; g.lineWidth = 1;
        for (let f = 3; f < ph; f += 4) { g.beginPath(); g.moveTo(px, py + f); g.lineTo(px + pw, py + f); g.stroke(); }
      }
    }
    g.globalAlpha = 1;
    // the cross lanes that quarter each ward, plus a few alleys
    g.fillStyle = street;
    g.fillRect(x, Y(w.z - 0.5), ww, 1.0 * k);
    g.fillRect(X(w.x - 0.5), y, 1.0 * k, hh);
    g.globalAlpha = 0.6;
    for (const q of [-0.25, 0.25]) {
      g.fillRect(X(w.x + q * w.w - 0.22), y, 0.44 * k, hh);
      if (w.d > 20) g.fillRect(x, Y(w.z + q * w.d - 0.22), ww, 0.44 * k);
    }
    g.globalAlpha = 1;
    if (w.clear) { // temple precinct
      g.fillStyle = paving;
      g.beginPath(); g.rect(X(w.clear.x - w.clear.r), Y(w.clear.z - w.clear.r * 0.85), w.clear.r * 2 * k, w.clear.r * 1.7 * k); g.fill();
    }
  }

  // paved precincts
  g.fillStyle = paving;
  for (const r of [layout.palaceCity, layout.imperialCity, layout.westMarket, layout.eastMarket]) g.fillRect(...rect(r, 0.4));
  // the park round Qujiang Pond
  g.fillStyle = park; g.fillRect(...rect(layout.qujiang, 0.2));

  // weathering: big soft blotches + fine speckle so nothing looks flat
  for (let i = 0; i < 260; i++) {
    const px = rng() * cw, py = rng() * ch, r = rng.range(30, 150);
    const grad = g.createRadialGradient(px, py, 0, px, py, r);
    const dark = rng() < 0.55;
    grad.addColorStop(0, dark ? 'rgba(70,52,30,0.13)' : 'rgba(255,236,196,0.12)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad; g.fillRect(px - r, py - r, r * 2, r * 2);
  }
  for (let i = 0; i < 26000; i++) {
    g.fillStyle = rng() < 0.5 ? 'rgba(60,44,26,0.10)' : 'rgba(255,240,205,0.09)';
    g.fillRect(rng() * cw, rng() * ch, rng.range(1, 3), rng.range(1, 3));
  }

  const map = canvasTexture(canvas, { wrap: false });
  map.anisotropy = 8;
  const geo = new THREE.PlaneGeometry(width, depth);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, roughness: 1, metalness: 0 }));
  mesh.name = 'TangGround';
  mesh.receiveShadow = true;
  return mesh;
}

// A tileable patchwork of small fields, for the farmland outside the walls.
// Meant to be multiplied over a terrain's own colours: terrain.material.map = fieldsTexture().
export function fieldsTexture({ size = 512, seed = 5, repeat = [14, 14] } = {}) {
  const canvas = makeCanvas(size), g = canvas.getContext('2d');
  const rng = makeRng(seed);
  g.fillStyle = '#e9e2cf'; g.fillRect(0, 0, size, size);
  const tones = ['#f4ecd2', '#dfe3bd', '#cfd9a8', '#f1dfb4', '#e3cf9f', '#c8d0a0', '#f7f0de', '#d9c890'];
  const cells = 8, cs = size / cells;
  for (let cy = 0; cy < cells; cy++) for (let cx = 0; cx < cells; cx++) {
    // split every cell into two or three strips, alternating direction
    const vertical = rng() < 0.5, parts = rng.int(2, 4);
    for (let p = 0; p < parts; p++) {
      g.fillStyle = rng.pick(tones);
      const a = (cs * p) / parts, b = cs / parts;
      const [x, y, w, h] = vertical ? [cx * cs + a, cy * cs, b, cs] : [cx * cs, cy * cs + a, cs, b];
      g.fillRect(x + 1, y + 1, w - 2, h - 2);
      g.strokeStyle = 'rgba(110,100,60,0.16)'; g.lineWidth = 1;
      for (let f = 3; f < (vertical ? w : h) - 2; f += 4) {
        g.beginPath();
        if (vertical) { g.moveTo(x + f, y + 2); g.lineTo(x + f, y + h - 2); } else { g.moveTo(x + 2, y + f); g.lineTo(x + w - 2, y + f); }
        g.stroke();
      }
    }
  }
  return canvasTexture(canvas, { repeat });
}
