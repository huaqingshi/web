// AlleyGround — rain-soaked paving, plus the trick that makes it look wet.
//   createAlleyGround({ width, depth, center })   dark glossy slabs with puddles
//   createReflections([objects…])                 upside-down copies of everything that glows
// The ground is slightly see-through (more so in the puddles), and the glowing things in the scene
// are mirrored underneath it, so neon, screens and lanterns appear as true reflections that move
// correctly with the camera — without rendering the scene twice.
import * as THREE from 'three';
import { fbm2, smoothstep } from '../core/rng.js';
import { makeCanvas, canvasTexture, cached } from '../core/textures.js';

function wetTextures(seed, slabs) {
  return cached(`alley-ground:${seed}:${slabs}`, () => {
    const S = 512, period = 4;
    const wet = makeCanvas(S), col = makeCanvas(S);
    const wg = wet.getContext('2d'), cg = col.getContext('2d');
    const wi = wg.createImageData(S, S), ci = cg.createImageData(S, S);
    const cell = S / slabs;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const n = fbm2((x / S) * period, (y / S) * period, { octaves: 4, seed, period });
      const fine = fbm2((x / S) * 32, (y / S) * 32, { octaves: 2, seed: seed + 5, period: 32 });
      const row = Math.floor(y / cell), ox = (row % 2) * cell * 0.5;
      const jx = (x + ox) % cell, jy = y % cell;
      const joint = jx < 2 || jy < 2 ? 1 : 0;
      const slab = fbm2(Math.floor((x + ox) / cell) * 3.1, row * 2.7, { octaves: 1, seed: seed + 9 });
      const puddle = smoothstep(0.5, 0.62, n);                           // 1 inside a puddle
      const dry = 0.9 - puddle * 0.52 - joint * 0.2 * (1 - puddle) + (fine - 0.5) * 0.1 * (1 - puddle);
      const i = (y * S + x) * 4, g = Math.max(0, Math.min(255, dry * 255));
      wi.data[i] = wi.data[i + 1] = wi.data[i + 2] = g; wi.data[i + 3] = 255;
      const k = (0.75 + slab * 0.5 + (fine - 0.5) * 0.3) * (1 - joint * 0.45) * (1 - puddle * 0.55);
      ci.data[i] = 46 * k; ci.data[i + 1] = 48 * k; ci.data[i + 2] = 62 * k; ci.data[i + 3] = 255;
    }
    wg.putImageData(wi, 0, 0); cg.putImageData(ci, 0, 0);
    const pack = canvasTexture(wet, { srgb: false });
    pack.userData.color = canvasTexture(col);
    pack.userData.color.userData.cached = true;
    return pack;
  });
}

export function createAlleyGround({
  width = 44, depth = 64, center = [0, -6],
  tile = 9.6,          // metres covered by one repeat of the paving texture
  slabs = 16,          // paving slabs across one repeat
  wetness = 1,         // 0 = matte, 1 = mirror-like puddles
  seed = 4,
} = {}) {
  const wet = wetTextures(seed, slabs), color = wet.userData.color;
  for (const t of [wet, color]) t.repeat.set(width / tile, depth / tile);
  const mat = new THREE.MeshStandardMaterial({
    map: color, roughnessMap: wet, alphaMap: wet, roughness: 0.62 - wetness * 0.2, metalness: 0.25,
    transparent: true, opacity: 1.06 - wetness * 0.1,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), mat);
  mesh.name = 'AlleyGround';
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(center[0], 0, center[1]);
  mesh.renderOrder = -1; // after the reflections underneath, before everything else see-through
  return mesh;
}

// Mirror every unlit, glowing object (neon faces, screens, lantern paper, halo sprites) below the ground.
// Mark an object with userData.noReflect = true to leave it out, or userData.reflect = true to force it in.
// halos: false leaves the soft halo sprites out (fewer draw calls on weak machines).
export function createReflections(sources, { y = 0, halos = true } = {}) {
  const group = new THREE.Group();
  group.name = 'Reflections';
  group.scale.y = -1;
  group.position.y = 2 * y;
  const pairs = [];
  for (const src of sources) {
    src.updateWorldMatrix(true, true);
    src.traverse((o) => {
      if (o.userData.noReflect || (!halos && o.isSprite)) return;
      const glowing = o.userData.reflect || o.isSprite || (o.isMesh && o.material?.isMeshBasicMaterial);
      if (!glowing) return;
      const c = o.clone(false);
      c.userData = {};
      c.matrixAutoUpdate = false;
      c.matrix.copy(o.matrixWorld);
      c.renderOrder = -2;
      group.add(c);
      pairs.push([o, c]);
    });
  }
  // a reflection disappears together with its original (cutaway walls hide what hangs on them)
  group.userData.update = () => {
    for (const [o, c] of pairs) {
      let v = true;
      for (let p = o; p; p = p.parent) if (!p.visible) { v = false; break; }
      c.visible = v;
    }
  };
  return group;
}
