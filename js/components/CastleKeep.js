// CastleKeep — a white-plastered Japanese castle tower (tenshu) of stacked storeys, each with a
// grey tiled skirt roof, triangular dormer gables and dark lattice windows, crowned by a ridged
// roof with golden shachi (fish finials). The origin is at ground level, centre of the tower:
// stand it on a CastleStoneBase.
//
//   tiers : 5 for a great keep, 3 for a small keep, 2 for a corner turret, 1 for a long gallery
//   width, depth : footprint of the lowest storey (X and Z)
//   topScale     : footprint of the top storey as a share of the lowest
//   storey       : height of the lowest storey (upper ones are a little lower)
//   eave         : roof overhang;  roofHeight : rise of each skirt roof
//   gables       : false for plain roofs (turrets, galleries)
// Two draw calls: painted body + tiled roofs.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PartBuilder, roofGeometry, roofHipCurves } from '../core/geo.js';
import { paintMaterial, roofMaterial } from '../core/materials.js';

// A dormer gable facing +Z: plaster triangle, two little roof slopes, dark barge boards.
function gableGeometry(w, h, out, plaster, roof, trim) {
  const pb = new PartBuilder();
  const tri = (pts, color) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3));
    g.computeVertexNormals();
    pb.add(g, { color });
  };
  const A = [-w / 2, 0, out], B = [w / 2, 0, out], C = [0, h, out];
  const a = [-w / 2, 0, 0], b = [w / 2, 0, 0], c = [0, h, 0];
  tri([A, B, C], plaster);                       // front
  tri([A, C, c, A, c, a], roof);                 // left slope
  tri([B, b, c, B, c, C], roof);                 // right slope
  const rake = Math.hypot(w / 2, h), tilt = Math.atan2(h, w / 2);
  for (const s of [-1, 1]) pb.box(rake + 0.25, 0.2, 0.16, { pos: [s * w / 4, h / 2, out + 0.06], rot: [0, 0, s > 0 ? -tilt : tilt], color: trim });
  pb.box(w * 0.16, h * 0.22, 0.1, { pos: [0, h * 0.3, out + 0.03], color: trim }); // vent window
  return pb.geometry();
}

export function createCastleKeep({
  tiers = 5, width = 22, depth = 18, topScale = 0.44, storey = 4.2, eave = 1.8, roofHeight = 2.3,
  plaster = 0xeeebe2, roofColor = 0x5c656c, trim = 0x34383b, gold = 0xd9b04a, gables = true, finials = true,
} = {}) {
  const group = new THREE.Group();
  group.name = 'CastleKeep';
  const pb = new PartBuilder();
  const roofs = [];
  const ridge = new THREE.Color(roofColor).multiplyScalar(1.45); // plastered tile joints read pale
  const shadowBand = new THREE.Color(plaster).multiplyScalar(0.8);

  let y = 0;
  for (let t = 0; t < tiers; t++) {
    const k = tiers > 1 ? t / (tiers - 1) : 0;
    const w = width * (1 - (1 - topScale) * k), d = depth * (1 - (1 - topScale) * k);
    const h = storey * (1 - 0.05 * t);
    const last = t === tiers - 1;

    // walls, a shadowed band under the eave, and lattice windows
    pb.box(w, h, d, { pos: [0, y + h / 2, 0], color: plaster });
    pb.box(w + 0.5, 0.3, d + 0.5, { pos: [0, y + h - 0.15, 0], color: shadowBand });
    const wy = y + h * 0.56, wh = Math.min(1.3, h * 0.32);
    const nx = Math.max(1, Math.round(w / 3.4)), nz = Math.max(1, Math.round(d / 3.4));
    for (let i = 0; i < nx; i++) for (const s of [-1, 1]) pb.box(1.05, wh, 0.12, { pos: [(i + 0.5 - nx / 2) * (w / nx), wy, s * (d / 2 + 0.02)], color: trim });
    for (let i = 0; i < nz; i++) for (const s of [-1, 1]) pb.box(0.12, wh, 1.05, { pos: [s * (w / 2 + 0.02), wy, (i + 0.5 - nz / 2) * (d / nz)], color: trim });

    const ry = y + h;
    const ev = eave * (1 - 0.1 * k);
    if (!last) {
      const rh = roofHeight * (1 - 0.08 * t);
      const params = { width: w + ev * 2, depth: d + ev * 2, height: rh, ridge: Math.max(0, w - d) + 0.01, lift: 0.55, sag: 1.35, tile: 2.4 };
      const g = roofGeometry(params);
      g.translate(0, ry, 0);
      roofs.push(g);
      pb.box(w + ev * 2 - 0.3, 0.14, d + ev * 2 - 0.3, { pos: [0, ry - 0.02, 0], color: plaster }); // white-plastered soffit
      for (const pts of roofHipCurves(params)) pb.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 6, 0.13, 4), { pos: [0, ry + 0.04, 0], color: ridge });
      if (gables) {
        // dormer gables: alternate between the long and the short sides, storey by storey
        const gw = Math.min(w, d) * (t === 0 ? 0.46 : 0.36), gh = rh * 1.15 + 0.5, out = ev * 0.9;
        const geo = () => gableGeometry(gw, gh, out, plaster, new THREE.Color(roofColor).multiplyScalar(1.1), trim);
        if (t % 2 === 0) {
          for (const s of [-1, 1]) for (const off of (w > 15 && t === 0 ? [-w * 0.24, w * 0.24] : [0])) pb.add(geo(), { pos: [off, ry + 0.12, s * d / 2], rot: [0, s > 0 ? 0 : Math.PI, 0] });
        } else {
          for (const s of [-1, 1]) pb.add(geo(), { pos: [s * w / 2, ry + 0.12, 0], rot: [0, s * Math.PI / 2, 0] });
        }
      }
      y = ry + rh * 0.36; // the next storey rises through this roof
    } else {
      // crowning roof: a hipped roof with a ridge, plaster gable ends and shachi
      const rh = roofHeight * 1.55;
      const ridgeLen = w * 0.5;
      const params = { width: w + ev * 2, depth: d + ev * 2, height: rh, ridge: ridgeLen, lift: 0.75, sag: 1.5, tile: 2.4 };
      const g = roofGeometry(params);
      g.translate(0, ry, 0);
      roofs.push(g);
      pb.box(w + ev * 2 - 0.3, 0.14, d + ev * 2 - 0.3, { pos: [0, ry - 0.02, 0], color: plaster });
      for (const pts of roofHipCurves(params)) pb.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 6, 0.14, 4), { pos: [0, ry + 0.04, 0], color: ridge });
      pb.box(ridgeLen + 0.7, 0.42, 0.4, { pos: [0, ry + rh + 0.1, 0], color: ridge });
      for (const s of [-1, 1]) {
        // gable end below the ridge
        pb.add(gableGeometry(d * 0.42, rh * 0.5, 0.25, plaster, roofColor, trim), { pos: [s * (ridgeLen / 2 + 0.1), ry + rh * 0.5, 0], rot: [0, s * Math.PI / 2, 0] });
        if (finials) { // shachi: a tiger-headed fish, tail in the air
          const fx = s * (ridgeLen / 2 + 0.2), fy = ry + rh + 0.3;
          pb.sphere(0.3, { pos: [fx, fy + 0.15, 0], scale: [0.8, 1, 0.7], color: gold }, 6, 5);
          pb.cone(0.22, 0.85, 5, { pos: [fx - s * 0.22, fy + 0.75, 0], rot: [0, 0, s * 0.5], color: gold });
        }
      }
      y = ry + rh;
    }
  }

  const body = pb.build(paintMaterial({ roughness: 0.9 }));
  body.name = 'CastleKeep:body';
  const roof = new THREE.Mesh(mergeGeometries(roofs, false), roofMaterial(roofColor, { roughness: 0.7 }));
  roof.name = 'CastleKeep:roofs';
  roof.castShadow = roof.receiveShadow = true;
  group.add(body, roof);
  group.userData.top = y;
  return group;
}
