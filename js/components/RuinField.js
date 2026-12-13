// RuinField — what lies around the standing ruins: fallen stone and tall autumn grass.
//   createRuinBlocks({ piles: [[x, z, radius, count], ...], heightAt })   2 draw calls (blocks, column drums)
//   createRuinGrass({ count, area, center, heightAt, accept })            1 draw call; the grass sways
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { ruinStoneMaterial } from './RuinStone.js';
import { makeRng } from '../core/rng.js';

export function createRuinBlocks({ piles = [], heightAt = () => 0, drums = 0.22, seed = 14 } = {}) {
  const group = new THREE.Group();
  group.name = 'RuinBlocks';
  const rng = makeRng(seed);
  const total = piles.reduce((n, p) => n + p[3], 0);
  const nDrum = Math.round(total * drums), nBlock = total - nDrum;
  const blockGeo = new PartBuilder().box(1, 1, 1, { color: 0xffffff, tile: 1.6 }).geometry();
  const drumGeo = new PartBuilder().cyl(0.5, 0.5, 1, 12, { rot: [0, 0, Math.PI / 2], color: 0xffffff, tile: 1.2 }).geometry();
  const blocks = new THREE.InstancedMesh(blockGeo, ruinStoneMaterial('plain'), Math.max(1, nBlock));
  const cyls = new THREE.InstancedMesh(drumGeo, ruinStoneMaterial('fluted'), Math.max(1, nDrum));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  let ib = 0, id = 0;
  for (const [px, pz, radius, count] of piles) {
    for (let i = 0; i < count; i++) {
      const a = rng() * Math.PI * 2, r = radius * Math.sqrt(rng());
      const x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r, y = heightAt(x, z);
      const drum = id < nDrum && rng() < drums * 1.2;
      const tone = rng.range(0.62, 1.0);
      c.setRGB(tone, tone * 0.985, tone * 0.95);
      if (drum) {
        const d = rng.range(0.8, 1.3), len = rng.range(0.9, 2.6);
        q.setFromEuler(e.set(0, rng() * 6.28, rng.range(-0.08, 0.08)));
        m.compose(new THREE.Vector3(x, y + d * 0.36, z), q, new THREE.Vector3(len, d, d));
        cyls.setMatrixAt(id, m); cyls.setColorAt(id++, c);
      } else if (ib < nBlock) {
        const sx = rng.range(0.7, 2.8), sy = rng.range(0.4, 1.1), sz = rng.range(0.6, 1.5);
        q.setFromEuler(e.set(rng.range(-0.14, 0.14), rng() * 6.28, rng.range(-0.16, 0.16)));
        m.compose(new THREE.Vector3(x, y + sy * 0.3, z), q, new THREE.Vector3(sx, sy, sz));
        blocks.setMatrixAt(ib, m); blocks.setColorAt(ib++, c);
      }
    }
  }
  blocks.count = ib; cyls.count = id;
  for (const im of [blocks, cyls]) {
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = im.receiveShadow = true;
    im.computeBoundingSphere();
    if (im.count) group.add(im);
  }
  return group;
}

// one tuft: a few leaning blades. `aSway` is 0 at the root and 1 at the tip.
function tuftGeometry(blades = 8) {
  const pos = [], col = [], nrm = [], sway = [];
  const root = new THREE.Color(0x8f8440), tip = new THREE.Color(0xe2c877), seedTip = new THREE.Color(0xf6e6b0);
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2 + i * 0.7, lean = 0.14 + (i % 3) * 0.16, h = 0.6 + (i % 4) * 0.16, w = 0.045;
    const dx = Math.cos(a), dz = Math.sin(a), bx = dx * 0.08, bz = dz * 0.08;
    pos.push(bx - dz * w, 0, bz + dx * w, bx + dz * w, 0, bz - dx * w, bx + dx * lean, h, bz + dz * lean);
    for (const c of [root, root, i % 2 ? tip : seedTip]) col.push(c.r, c.g, c.b);
    for (let k = 0; k < 3; k++) nrm.push(0, 1, 0);
    sway.push(0, 0, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aSway', new THREE.Float32BufferAttribute(sway, 1));
  return g;
}

/** Add a wind sway to a material: vertices move by their `aSway` attribute. Returns the time uniform. */
export function addSway(material, amplitude = 0.2, speed = 1) {
  const uTime = { value: 0 };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSwayTime = uTime;
    shader.vertexShader = 'uniform float uSwayTime;\nattribute float aSway;\n' + shader.vertexShader.replace('#include <begin_vertex>', /* glsl */`#include <begin_vertex>
      #ifdef USE_INSTANCING
        float swayPhase = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.23;
      #else
        float swayPhase = 0.0;
      #endif
      float swayT = uSwayTime * ${speed.toFixed(2)};
      transformed.x += (sin(swayT * 1.1 + swayPhase + position.y * 0.4) + 0.5 * sin(swayT * 2.3 + swayPhase * 1.7)) * aSway * ${amplitude.toFixed(3)};
      transformed.z += cos(swayT * 0.8 + swayPhase * 1.3 + position.y * 0.3) * aSway * ${(amplitude * 0.6).toFixed(3)};`);
  };
  material.customProgramCacheKey = () => `sway:${amplitude}:${speed}`;
  return uTime;
}

export function createRuinGrass({
  count = 2600, area = [220, 170], center = [0, 0], heightAt = () => 0, accept = () => true,
  scale = [0.7, 1.5], seed = 23,
} = {}) {
  const rng = makeRng(seed);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x2a2410 });
  const uTime = addSway(mat, 0.16, 1.2);
  const mesh = new THREE.InstancedMesh(tuftGeometry(), mat, count);
  mesh.name = 'RuinGrass';
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  let n = 0;
  for (let tries = 0; n < count && tries < count * 8; tries++) {
    const x = center[0] + (rng() - 0.5) * area[0], z = center[1] + (rng() - 0.5) * area[1], y = heightAt(x, z);
    if (!accept(x, y, z)) continue;
    const s = rng.range(scale[0], scale[1]);
    q.setFromAxisAngle(up, rng() * 6.28);
    m.compose(new THREE.Vector3(x, y - 0.04, z), q, new THREE.Vector3(s * 1.3, s, s * 1.3));
    mesh.setMatrixAt(n, m);
    const k = rng.range(0.75, 1.15);
    mesh.setColorAt(n++, c.setRGB(k, k * rng.range(0.9, 1.02), k * rng.range(0.7, 0.95)));
  }
  mesh.count = n;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  mesh.userData.update = (t) => { uTime.value = t; };
  return mesh;
}
