// BundStreetlamps — a row of cast-iron lamp standards with glowing globes.
// All lamps together are 4 draw calls (posts, globes, halos, light pools on the ground);
// none of them is a real light. Put a few PointLights in the scene for true illumination.
//   positions: [[x, y, z], ...]  foot of each lamp
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial, glowMaterial } from '../core/materials.js';
import { glowTexture } from '../core/textures.js';

export function createBundStreetlamps({
  positions = [], height = 6.2, color = 0xffc98a, iron = 0x17181c,
  haloSize = 7, haloOpacity = 0.85, pool = 17, poolOpacity = 0.3,
} = {}) {
  const group = new THREE.Group();
  group.name = 'BundStreetlamps';
  const n = positions.length;
  if (!n) return group;

  const pb = new PartBuilder();
  pb.cyl(0.3, 0.38, 0.7, 8, { pos: [0, 0.35, 0], color: iron });
  pb.cyl(0.09, 0.15, height - 0.7, 6, { pos: [0, 0.7 + (height - 0.7) / 2, 0], color: iron });
  pb.cyl(0.26, 0.1, 0.3, 8, { pos: [0, height + 0.1, 0], color: iron });
  const posts = new THREE.InstancedMesh(pb.geometry(), paintMaterial({ roughness: 0.6 }), n);
  const globes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.42, 10, 8), glowMaterial(color, 1.7), n);
  const poolGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const pools = new THREE.InstancedMesh(poolGeo, new THREE.MeshBasicMaterial({
    map: glowTexture(), color, transparent: true, opacity: poolOpacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: true,
  }), n);

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), halo = [];
  positions.forEach(([x, y, z], i) => {
    m.compose(new THREE.Vector3(x, y, z), q, one); posts.setMatrixAt(i, m);
    m.compose(new THREE.Vector3(x, y + height + 0.6, z), q, one); globes.setMatrixAt(i, m);
    m.compose(new THREE.Vector3(x, y + 0.2, z), q, new THREE.Vector3(pool, 1, pool)); pools.setMatrixAt(i, m);
    halo.push(x, y + height + 0.6, z);
  });
  for (const im of [posts, globes, pools]) { im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); }
  posts.castShadow = true;
  pools.renderOrder = 4;

  const halos = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(halo, 3)),
    new THREE.PointsMaterial({ map: glowTexture(), color, size: haloSize, sizeAttenuation: true, transparent: true, opacity: haloOpacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: true }),
  );
  halos.renderOrder = 14;
  group.add(posts, globes, pools, halos);
  group.userData.count = n;
  return group;
}
