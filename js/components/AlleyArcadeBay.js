// AlleyArcadeBay — the open-fronted game corner: checkered floor, postered walls, strip lights,
// a striped awning and a row of stools. It opens toward +Z; the origin is the middle of the doorway.
//   const bay = createAlleyArcadeBay({ width: 4.6, depth: 2.7, slots: 5 });
//   bay.userData.slots  ->  local positions (THREE.Vector3) where cabinets should stand, left to right
// The walls are single-sided, so the bay is see-through from behind (cutaway).
import * as THREE from 'three';
import { makeCanvas, canvasTexture, cached } from '../core/textures.js';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial, glowMaterial } from '../core/materials.js';
import { NEON_FONT } from './NeonSign.js';

const css = (hex) => '#' + new THREE.Color(hex).getHexString();

function checkerTexture(a, b) {
  return cached(`alley-checker:${a}:${b}`, () => {
    const c = makeCanvas(128), g = c.getContext('2d');
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      g.fillStyle = (x + y) % 2 ? css(a) : css(b); g.fillRect(x * 32, y * 32, 32, 32);
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x * 32, y * 32, 32, 1); g.fillRect(x * 32, y * 32, 1, 32);
    }
    return canvasTexture(c);
  });
}

function stripeTexture(a, b) {
  return cached(`alley-stripes:${a}:${b}`, () => {
    const c = makeCanvas(128, 32), g = c.getContext('2d');
    g.fillStyle = css(a); g.fillRect(0, 0, 128, 32);
    g.fillStyle = css(b); g.fillRect(64, 0, 64, 32);
    const sh = g.createLinearGradient(0, 0, 0, 32);
    sh.addColorStop(0, 'rgba(0,0,0,.25)'); sh.addColorStop(0.4, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.2)');
    g.fillStyle = sh; g.fillRect(0, 0, 128, 32);
    return canvasTexture(c);
  });
}

// Back wall: two-tone paint with a row of game posters above the cabinets.
function wallTexture(width, height, wall, posters) {
  const k = 96, c = makeCanvas(Math.round(width * k), Math.round(height * k)), g = c.getContext('2d');
  g.fillStyle = '#b9b094'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = css(wall); g.fillRect(0, c.height * 0.42, c.width, c.height * 0.58);
  g.fillStyle = '#2a2420'; g.fillRect(0, c.height * 0.42 - 5, c.width, 10);
  const shade = g.createLinearGradient(0, 0, 0, c.height);
  shade.addColorStop(0, 'rgba(0,0,0,.05)'); shade.addColorStop(1, 'rgba(0,0,0,.45)');
  g.fillStyle = shade; g.fillRect(0, 0, c.width, c.height);
  const tones = [['#c8232c', '#ffe9b0'], ['#f0c23a', '#1a1a1a'], ['#1f4fa0', '#fff'], ['#141414', '#ff5a8a'], ['#e9e2cf', '#b01e1e'], ['#1e7a5a', '#ffe9b0']];
  posters.forEach((word, i) => {
    const [bg, ink] = tones[i % tones.length];
    const pw = 0.5 * k, ph = 0.72 * k, x = ((i + 0.5) / posters.length) * c.width - pw / 2, y = 0.1 * k + (i % 2) * 0.08 * k;
    g.save(); g.translate(x + pw / 2, y + ph / 2); g.rotate(((i * 37) % 7 - 3) * 0.012);
    g.fillStyle = bg; g.fillRect(-pw / 2, -ph / 2, pw, ph);
    g.strokeStyle = ink; g.lineWidth = 3; g.strokeRect(-pw / 2 + 5, -ph / 2 + 5, pw - 10, ph - 10);
    g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `700 ${Math.round(0.3 * k)}px ${NEON_FONT}`;
    [...word].slice(0, 2).forEach((ch, j, arr) => g.fillText(ch, 0, (j - (arr.length - 1) / 2) * 0.31 * k));
    g.restore();
  });
  return canvasTexture(c, { wrap: false });
}

export function createAlleyArcadeBay({
  width = 4.6, depth = 2.7, height = 2.9, slots = 5,
  wall = 0x2c6e6a, floorA = 0xd8d2c0, floorB = 0x24242e,
  awning = 0xb3262e, stripe = 0xf2ead8, awningDepth = 1.5,
  posters = ['新作', '対戦', '龍虎', '三国', '格闘', '冒険'],
  stools = [0, 2, 3],   // which slots get a stool
} = {}) {
  const group = new THREE.Group();
  group.name = 'AlleyArcadeBay';
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, ...o });

  const floorTex = checkerTexture(floorA, floorB);
  floorTex.repeat.set(width / 1.2, depth / 1.2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), std({ map: floorTex, roughness: 0.28, metalness: 0.1 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.02, -depth / 2);

  const back = new THREE.Mesh(new THREE.PlaneGeometry(width, height), std({ map: wallTexture(width, height, wall, posters) }));
  back.position.set(0, height / 2, -depth);
  const sideMat = std({ map: wallTexture(depth, height, wall, []) });
  const left = new THREE.Mesh(new THREE.PlaneGeometry(depth, height), sideMat);
  left.rotation.y = Math.PI / 2; left.position.set(-width / 2, height / 2, -depth / 2);
  const right = new THREE.Mesh(left.geometry, sideMat);
  right.rotation.y = -Math.PI / 2; right.position.set(width / 2, height / 2, -depth / 2);
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), std({ color: 0x2a2a30 }));
  ceiling.rotation.x = Math.PI / 2; ceiling.position.set(0, height, -depth / 2);
  group.add(floor, back, left, right, ceiling);

  // strip lights (the real light is added by the scene)
  const tubes = new PartBuilder();
  for (const x of [-width * 0.24, width * 0.24]) tubes.box(width * 0.3, 0.04, 0.07, { pos: [x, height - 0.05, -depth * 0.45] });
  const tubeMesh = tubes.build(glowMaterial(0xdff2ff, 1.5, { vertexColors: true }), { shadows: false });
  tubeMesh.userData.noReflect = true;
  group.add(tubeMesh);

  // frame, fascia and stools
  const pb = new PartBuilder();
  for (const s of [-1, 1]) pb.box(0.16, height, 0.16, { pos: [s * (width / 2 - 0.08), height / 2, -0.08], color: 0x23232b });
  pb.box(width, 0.26, 0.2, { pos: [0, height - 0.13, -0.06], color: 0x1c1c24 });
  pb.box(width, 0.05, 0.22, { pos: [0, 0.025, -0.02], color: 0x55555e });              // threshold
  const slotPos = [];
  for (let i = 0; i < slots; i++) {
    const x = -width / 2 + ((i + 0.5) * width) / slots;
    slotPos.push(new THREE.Vector3(x, 0.02, -depth + 0.6));
    if (stools.includes(i)) {
      const z = -depth + 1.62, dx = ((i * 7) % 3 - 1) * 0.06;
      pb.cyl(0.17, 0.15, 0.07, 12, { pos: [x + dx, 0.49, z], color: 0xa3222a });
      pb.cyl(0.03, 0.03, 0.44, 6, { pos: [x + dx, 0.25, z], color: 0x8a8a94 });
      pb.cyl(0.17, 0.19, 0.03, 12, { pos: [x + dx, 0.035, z], color: 0x8a8a94 });
    }
  }
  // awning rods
  const rise = 0.7, top = height + 0.2;
  for (const s of [-1, 1]) pb.box(0.03, 0.03, awningDepth * 1.02, { pos: [s * (width / 2 + 0.05), top - rise / 2 - 0.03, awningDepth / 2], rot: [Math.atan2(rise, awningDepth), 0, 0], color: 0x1a1a20 });
  group.add(pb.build(paintMaterial({ roughness: 0.5, metalness: 0.3 }), { shadows: false }));

  // awning: a sloping striped sheet with a hanging valance
  const w2 = width / 2 + 0.15, val = 0.24, reps = Math.round(width / 0.6);
  const pos = [
    -w2, top, 0, w2, top, 0, w2, top - rise, awningDepth, -w2, top - rise, awningDepth,
    -w2, top - rise, awningDepth, w2, top - rise, awningDepth, w2, top - rise - val, awningDepth, -w2, top - rise - val, awningDepth,
  ];
  const uv = [0, 1, reps, 1, reps, 0.2, 0, 0.2, 0, 0.2, reps, 0.2, reps, 0, 0, 0];
  const ag = new THREE.BufferGeometry();
  ag.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  ag.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  ag.setIndex([0, 2, 1, 0, 3, 2, 4, 6, 5, 4, 7, 6]);
  ag.computeVertexNormals();
  const stripes = stripeTexture(awning, stripe);
  const sheet = new THREE.Mesh(ag, std({ map: stripes, emissiveMap: stripes, emissive: 0xffffff, emissiveIntensity: 0.1, side: THREE.DoubleSide, roughness: 0.9 }));
  sheet.name = 'Awning';
  group.add(sheet);

  group.userData.slots = slotPos;
  group.userData.size = { width, depth, height };
  return group;
}
