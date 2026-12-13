// Geometry helpers shared by the components.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _c = new THREE.Color();

// Strip a geometry down to position/normal/uv (+ a flat vertex colour) so any two can be merged.
function normalise(geometry, color) {
  let g = geometry.index ? geometry.toNonIndexed() : geometry;
  if (!g.attributes.normal) g.computeVertexNormals();
  const n = g.attributes.position.count;
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  for (const name of Object.keys(g.attributes)) {
    if (!['position', 'normal', 'uv', 'color'].includes(name)) g.deleteAttribute(name);
  }
  if (color !== undefined && color !== null) {
    _c.set(color);
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = _c.r; arr[i * 3 + 1] = _c.g; arr[i * 3 + 2] = _c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  } else if (!g.attributes.color) {
    const arr = new Float32Array(n * 3).fill(1);
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  }
  return g;
}

/**
 * PartBuilder — assemble an object from many primitive parts, then bake them into ONE mesh
 * (one draw call). Each part can have its own colour; colours are stored per vertex.
 *
 *   const pb = new PartBuilder();
 *   pb.box(2, 1, 2, { pos: [0, 0.5, 0], color: 0x884422 });
 *   pb.cyl(0.2, 0.2, 3, 8, { pos: [0, 2.5, 0], color: 0xaa2222 });
 *   const mesh = pb.build(material);   // material should have vertexColors: true
 */
export class PartBuilder {
  constructor() { this.parts = []; }

  add(geometry, { pos = [0, 0, 0], rot = [0, 0, 0], scale = 1, color } = {}) {
    const g = normalise(geometry, color);
    const s = Array.isArray(scale) ? scale : [scale, scale, scale];
    _q.setFromEuler(_e.set(rot[0], rot[1], rot[2]));
    _m.compose(new THREE.Vector3(...pos), _q, new THREE.Vector3(...s));
    g.applyMatrix4(_m);
    this.parts.push(g);
    return this;
  }
  // Pass `tile` (world size of one texture repeat) to get evenly scaled UVs on textured parts.
  box(w, h, d, o = {}) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (o.tile) {
      const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
      for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
        const k = f * 4 + i;
        uv.setXY(k, (uv.getX(k) * dims[f][0]) / o.tile, (uv.getY(k) * dims[f][1]) / o.tile);
      }
    }
    return this.add(g, o);
  }
  cyl(rTop, rBottom, h, seg = 10, o = {}) {
    const g = new THREE.CylinderGeometry(rTop, rBottom, h, seg);
    if (o.tile) {
      const uv = g.attributes.uv, ku = (Math.PI * 2 * Math.max(rTop, rBottom)) / o.tile, kv = h / o.tile;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ku, uv.getY(i) * kv);
    }
    return this.add(g, o);
  }
  cone(r, h, seg = 8, o) { return this.add(new THREE.ConeGeometry(r, h, seg), o); }
  sphere(r, o, wSeg = 10, hSeg = 8) { return this.add(new THREE.SphereGeometry(r, wSeg, hSeg), o); }

  get empty() { return this.parts.length === 0; }

  geometry() {
    const g = mergeGeometries(this.parts, false);
    this.parts.forEach((p) => p.dispose());
    this.parts = [];
    return g;
  }
  build(material, { shadows = true } = {}) {
    const mesh = new THREE.Mesh(this.geometry(), material);
    mesh.castShadow = mesh.receiveShadow = shadows;
    return mesh;
  }
}

export function mergeColored(geometries) {
  return mergeGeometries(geometries.map((g) => normalise(g)), false);
}

/**
 * Curved East Asian hip roof (pyramidal when ridge = 0).
 * The eave sits at y = 0 and the ridge at y = height; eaves sag inward and lift at the corners.
 *
 * width/depth : eave-to-eave footprint (X and Z), overhang included
 * ridge       : ridge length along X (defaults to width - depth, i.e. a true hip roof)
 * lift        : how far the corners sweep upward
 * sag         : 1 = straight slope, larger = more concave (steep at the ridge, shallow at the eave)
 * tile        : world size of one tile-texture repeat
 */
export function roofGeometry({ width, depth, height, ridge = null, lift = 0.5, sag = 1.6, segU = 10, segV = 6, tile = 2 }) {
  const a = width / 2, b = depth / 2;
  const r = Math.max(0, (ridge === null ? Math.max(0, width - depth) : ridge) / 2);
  const pos = [], uv = [], idx = [];
  // four sides: [eave start, eave end] going round the footprint
  const sides = [
    [[-a, b], [a, b]],    // front (+Z)
    [[a, b], [a, -b]],    // right (+X)
    [[a, -b], [-a, -b]],  // back (-Z)
    [[-a, -b], [-a, b]],  // left (-X)
  ];
  let uOffset = 0;
  for (const [[x0, z0], [x1, z1]] of sides) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const base = pos.length / 3;
    for (let i = 0; i <= segU; i++) {
      const s = i / segU;
      const ex = x0 + (x1 - x0) * s, ez = z0 + (z1 - z0) * s;
      const rx = Math.max(-r, Math.min(r, ex));
      const corner = Math.pow(Math.abs(s * 2 - 1), 3);
      const slope = Math.hypot(ex - rx, ez, height);
      for (let j = 0; j <= segV; j++) {
        const t = j / segV;
        const y = height * Math.pow(t, sag) + lift * corner * (1 - t) * (1 - t);
        pos.push(ex + (rx - ex) * t, y, ez + (0 - ez) * t);
        uv.push((uOffset + s * len) / tile, (t * slope) / tile);
      }
    }
    for (let i = 0; i < segU; i++) {
      for (let j = 0; j < segV; j++) {
        const p = base + i * (segV + 1) + j;
        const q = p + segV + 1;
        idx.push(p, q, p + 1, p + 1, q, q + 1);
      }
    }
    uOffset += len;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// The four hip lines of a roofGeometry() with the same parameters, as point lists (for ridge beams).
export function roofHipCurves({ width, depth, height, ridge = null, lift = 0.5, sag = 1.6, steps = 8 }) {
  const a = width / 2, b = depth / 2;
  const r = Math.max(0, (ridge === null ? Math.max(0, width - depth) : ridge) / 2);
  const curves = [];
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) {
    const pts = [];
    for (let j = 0; j <= steps; j++) {
      const t = j / steps;
      const y = height * Math.pow(t, sag) + lift * (1 - t) * (1 - t);
      pts.push(new THREE.Vector3(sx * (a + (r - a) * t), y, sz * b * (1 - t)));
    }
    curves.push(pts);
  }
  return curves;
}

// A flat ribbon of quads through a list of {left, right} point pairs (walls, roads, sails).
// `vScale` > 0 maps v to world height (y * vScale) instead of 0..1, so brick courses stay level.
export function ribbonGeometry(pairs, { uScale = 1, vScale = 0, flip = false } = {}) {
  const pos = [], uv = [], idx = [];
  let dist = 0;
  pairs.forEach(([l, r], i) => {
    if (i) dist += pairs[i - 1][0].distanceTo(l);
    pos.push(l.x, l.y, l.z, r.x, r.y, r.z);
    uv.push(dist * uScale, vScale ? l.y * vScale : 0, dist * uScale, vScale ? r.y * vScale : 1);
    if (i) {
      const p = (i - 1) * 2;
      if (flip) idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2);
      else idx.push(p, p + 2, p + 1, p + 1, p + 2, p + 3);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * Ship hull lofted from cross-sections. The bow points toward +X. The deck edge sits at
 * y = deckAt(t) (0 amidships, rising toward the ends) and the keel hangs `depth` below it.
 *   t = 0 stern … 1 bow.   Returns { geometry, halfBeamAt(t), deckAt(t), xAt(t) }.
 *   colorAt(v) -> hex : v = 0 at the keel, 1 at the deck edge (for boot-topping / stripes)
 */
export function hullGeometry({
  length = 40, beam = 8, depth = 5, stations = 26, ring = 7,
  bowTaper = 0.45, sternFull = 0.62, sternTaper = 0.28, bowSheer = 1.6, sternSheer = 1.0, fullness = 0.62,
  colorAt = () => 0x2a2420, deckColor = 0x8a6a48,
} = {}) {
  const sm = (x) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
  const halfBeamAt = (t) => {
    let w = beam / 2;
    if (t > 1 - bowTaper) w *= Math.max(0.02, 1 - Math.pow((t - (1 - bowTaper)) / bowTaper, 2.1));
    if (t < sternTaper) w *= sternFull + (1 - sternFull) * sm(t / sternTaper);
    return w;
  };
  const deckAt = (t) => { const u = t * 2 - 1; return u > 0 ? bowSheer * u * u : sternSheer * u * u; };
  const keelAt = (t) => depth * (1 - 0.55 * Math.pow(Math.abs(t * 2 - 1), 3.2));
  const xAt = (t) => (t - 0.5) * length;

  const pos = [], colors = [], uv = [], idx = [];
  const c = new THREE.Color();
  const per = ring * 2 + 1;
  for (let i = 0; i <= stations; i++) {
    const t = i / stations, w = halfBeamAt(t), dy = deckAt(t), k = keelAt(t), x = xAt(t);
    for (let j = -ring; j <= ring; j++) {
      const a = (Math.abs(j) / ring) * Math.PI / 2, side = Math.sign(j);
      const z = side * w * Math.pow(Math.sin(a), fullness), y = dy - k * Math.pow(Math.cos(a), 0.9);
      pos.push(x, y, z);
      c.set(colorAt(Math.abs(j) / ring));
      colors.push(c.r, c.g, c.b);
      uv.push(t * length * 0.2, Math.abs(j) / ring);
    }
  }
  for (let i = 0; i < stations; i++) for (let j = 0; j < per - 1; j++) {
    const p = i * per + j, q = p + per;
    idx.push(p, p + 1, q, p + 1, q + 1, q);
  }
  // transom fan at the stern
  const centre = pos.length / 3;
  pos.push(xAt(0), deckAt(0) - keelAt(0) * 0.45, 0); c.set(colorAt(0.6)); colors.push(c.r, c.g, c.b); uv.push(0, 0.5);
  for (let j = 0; j < per - 1; j++) idx.push(centre, j + 1, j);
  // deck
  const d0 = pos.length / 3;
  c.set(deckColor);
  for (let i = 0; i <= stations; i++) {
    const t = i / stations, w = halfBeamAt(t) * 0.97, y = deckAt(t) - 0.02, x = xAt(t);
    pos.push(x, y, -w, x, y, w); colors.push(c.r, c.g, c.b, c.r, c.g, c.b); uv.push(t * length * 0.2, 0, t * length * 0.2, 1);
    if (i < stations) { const p = d0 + i * 2; idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(idx);
  geometry.computeVertexNormals();
  return { geometry, halfBeamAt, deckAt, xAt };
}

// Mark every mesh in a group as shadow caster / receiver.
export function setShadows(obj, cast = true, receive = true) {
  obj.traverse((o) => { if (o.isMesh) { o.castShadow = cast; o.receiveShadow = receive; } });
  return obj;
}
