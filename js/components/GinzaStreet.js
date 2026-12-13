// GinzaStreet — the ground of the rebuilt Ginza: a broad roadway, raised brick pavements with
// stone kerbs, cross streets, and the iron rails of the horse tramway. Three draw calls.
//   z0 / z1   : the two ends of the street (z0 > z1); it runs along Z, centred on x = 0
//   road      : half-width of the roadway          walk : outer edge of the pavements (building line)
//   cross     : [z, ...] centres of the cross streets;  crossWidth : their width
//   tracks    : [x, ...] centre lines of the tram tracks (leave empty for none)
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { masonryMaterial, paintMaterial } from '../core/materials.js';
import { mottledTexture } from '../core/textures.js';

export function createGinzaStreet({
  z0 = 90, z1 = -200, road = 7.4, walk = 13.4, cross = [], crossWidth = 10, tracks = [-1.9, 1.9], gauge = 1.372,
  earth = 0x8c8072, paving = 0xa8705a, kerb = 0xa9a294, rail = 0x8b93a0, size = 3000,
} = {}) {
  const group = new THREE.Group();
  group.name = 'GinzaStreet';
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: mottledTexture({ color: earth, contrast: 0.2, scale: 6 }), roughness: 1 })); // rolled earth and gravel
  const uv = ground.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * size / 9, uv.getY(i) * size / 9);
  ground.receiveShadow = true;
  group.add(ground);

  // the blocks of pavement between the cross streets
  const cuts = [...cross].sort((a, b) => b - a), spans = [];
  let top = z0;
  for (const c of cuts) { spans.push([top, c + crossWidth / 2]); top = c - crossWidth / 2; }
  spans.push([top, z1]);
  const bricks = new PartBuilder(), stone = new PartBuilder();
  const H = 0.18, w = walk + 4 - road;
  for (const [a, b] of spans) {
    const len = a - b, mid = (a + b) / 2;
    for (const s of [-1, 1]) {
      bricks.box(w, H, len, { pos: [s * (road + w / 2), H / 2, mid], tile: 1.6, color: 0xffffff });
      stone.box(0.34, H + 0.015, len + 0.3, { pos: [s * (road + 0.17), (H + 0.015) / 2, mid], color: kerb });
      for (const e of [a, b]) stone.box(w, H + 0.015, 0.34, { pos: [s * (road + w / 2), (H + 0.015) / 2, e + (e === a ? -0.17 : 0.17)], color: kerb });
    }
  }
  const walkMesh = bricks.build(masonryMaterial({ color: paving, mortar: 0x4f4038, rows: 8, cols: 4 }), { shadows: false });
  walkMesh.receiveShadow = true;
  group.add(walkMesh);
  // tram rails, laid in a strip of stone setts
  const len = z0 - z1, mid = (z0 + z1) / 2;
  for (const x of tracks) {
    stone.box(gauge + 0.9, 0.02, len, { pos: [x, 0.012, mid], color: 0x6a655c });
    for (const s of [-1, 1]) stone.box(0.065, 0.05, len, { pos: [x + s * gauge / 2, 0.03, mid], color: rail });
  }
  const stoneMesh = stone.build(paintMaterial({ roughness: 0.6 }), { shadows: false });
  stoneMesh.receiveShadow = true;
  group.add(stoneMesh);
  return group;
}
