// Terrain — a low-poly heightfield coloured by altitude and steepness.
// Give it a heightFn(x, z) and it returns a mesh; other components can ask
// `terrain.userData.heightAt(x, z)` to stand on it.
import * as THREE from 'three';
import { fbm2, smoothstep } from '../core/rng.js';

export const TERRAIN_PALETTES = {
  dusk:   { sand: 0x7d6c58, grass: 0x3f6148, forest: 0x254236, rock: 0x5d5868, snow: 0xe9e6f2, path: 0xc0a47c },
  dawn:   { sand: 0x9b8a6c, grass: 0x6f7f4a, forest: 0x44583a, rock: 0x7d7468, snow: 0xf4efe6, path: 0xc4ab82 },
  winter: { sand: 0x9a958c, grass: 0xbfc4c9, forest: 0x8f989d, rock: 0x6c7078, snow: 0xf3f5f8, path: 0xa39b8e },
  loess:  { sand: 0xb3936a, grass: 0x9a8a5a, forest: 0x7a7448, rock: 0x94775a, snow: 0xd9c9a8, path: 0xc9ac80 },
};

export function createTerrain({
  size = 400,
  segments = 150,
  heightFn = () => 0,
  palette = TERRAIN_PALETTES.dusk,
  levels = { sand: 1.5, grass: 9, rock: 26, snow: 44 }, // altitude bands
  pathFn = null,       // optional (x, z) -> 0..1, paints roads/paths
  seed = 4,
} = {}) {
  const geo = new THREE.PlaneGeometry(size, size, segments, segments);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  const P = Object.fromEntries(Object.entries(palette).map(([k, v]) => [k, new THREE.Color(v)]));
  const e = size / segments;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const y = heightFn(x, z);
    pos.setY(i, y);
    const slope = Math.hypot(heightFn(x + e, z) - heightFn(x - e, z), heightFn(x, z + e) - heightFn(x, z - e)) / (2 * e);
    const n = fbm2(x * 0.05, z * 0.05, { octaves: 3, seed });
    const h = y + (n - 0.5) * 6;

    c.copy(P.sand);
    c.lerp(P.grass, smoothstep(levels.sand - 1, levels.sand + 2, h));
    c.lerp(P.forest, smoothstep(levels.sand + 2, levels.grass, h) * (0.4 + n * 0.6));
    c.lerp(P.rock, Math.max(smoothstep(levels.grass, levels.rock, h), smoothstep(0.55, 1.0, slope)));
    c.lerp(P.snow, smoothstep(levels.snow - 6, levels.snow + 4, h) * smoothstep(1.3, 0.5, slope));
    if (pathFn) c.lerp(P.path, pathFn(x, z) * 0.85);
    c.multiplyScalar(0.86 + n * 0.28);
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1, metalness: 0 }));
  mesh.name = 'Terrain';
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  mesh.userData.heightAt = heightFn;
  return mesh;
}

// Distance from point (x, z) to a polyline [[x, z], ...] — handy for painting paths.
export function distanceToPath(x, z, pts) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}
