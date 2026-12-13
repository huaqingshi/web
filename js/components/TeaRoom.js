// TeaRoom — the quiet room around the table: tatami floor, earthen walls, timber posts and rails,
// sliding paper doors on one side, a raised display alcove (tokonoma) and a board ceiling.
//   createTeaRoom({ size: 44, height: 22, window: { x0, x1, y0, y1 }, alcove: { x0, x1, depth } })
// The room is centred on the origin; the back wall (-Z) has an opening for a shoji window (see TeaShoji.js).
// Units are 10 cm. Walls are single-sided: they block the evening sun but never the camera's view from outside.
import * as THREE from 'three';
import { makeRng, fbm2 } from '../core/rng.js';
import { makeCanvas, canvasTexture, cached, mottledTexture } from '../core/textures.js';
import { PartBuilder } from '../core/geo.js';
import { woodMaterial } from '../core/materials.js';

// One tatami mat, twice as long as wide: woven rush with a dark cloth border down the long edges.
function tatamiTexture(color, border) {
  return cached(`tea-tatami:${color}:${border}`, () => {
    const W = 256, H = 512, c = makeCanvas(W, H), g = c.getContext('2d'), rng = makeRng(5);
    const base = new THREE.Color(color);
    g.fillStyle = '#' + base.getHexString(); g.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 2) { g.fillStyle = `rgba(${rng() < 0.5 ? '40,34,10' : '255,250,200'},${rng.range(0.03, 0.14)})`; g.fillRect(x, 0, 1, H); }   // rush
    for (let y = 0; y < H; y += 16) { g.fillStyle = 'rgba(40,34,10,.1)'; g.fillRect(0, y, W, 1.5); }                                                  // warp threads
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,240,170,${rng.range(0.02, 0.06)})`; g.fillRect(rng() * W, rng() * H, rng.range(20, 70), rng.range(30, 140)); }
    const bw = 13;
    for (const x of [0, W - bw]) {
      g.fillStyle = '#' + new THREE.Color(border).getHexString(); g.fillRect(x, 0, bw, H);
      g.fillStyle = 'rgba(210,180,110,.22)';
      for (let y = 4; y < H; y += 16) { g.fillRect(x + 3, y, 3, 3); g.fillRect(x + 8, y + 8, 3, 3); }
    }
    g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, 0, W, 2); g.fillRect(0, H - 2, W, 2);
    return canvasTexture(c);
  });
}

// A pair of sliding paper doors (fusuma) with a faint ink-wash range of hills.
function fusumaTexture(paper, seed) {
  return cached(`tea-fusuma:${paper}:${seed}`, () => {
    const W = 512, H = 384, c = makeCanvas(W, H), g = c.getContext('2d'), rng = makeRng(seed);
    g.fillStyle = '#' + new THREE.Color(paper).getHexString(); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(90,70,40,${rng.range(0.02, 0.07)})`; g.fillRect(rng() * W, rng() * H, rng.range(1, 5), 1); }  // paper fibres
    for (let layer = 0; layer < 3; layer++) {
      g.fillStyle = `rgba(52,58,66,${0.1 + layer * 0.07})`;
      g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += 4) g.lineTo(x, H * (0.5 + layer * 0.11) - (fbm2(x / 90, layer * 5.3, { octaves: 4, seed: seed + layer, period: 0 }) - 0.35) * H * (0.42 - layer * 0.1));
      g.lineTo(W, H); g.fill();
    }
    const mist = g.createLinearGradient(0, H * 0.55, 0, H);
    mist.addColorStop(0, 'rgba(235,226,204,0)'); mist.addColorStop(1, 'rgba(235,226,204,.9)');
    g.fillStyle = mist; g.fillRect(0, H * 0.55, W, H * 0.45);
    g.fillStyle = '#17120e';
    for (const x of [0, W / 2 - 3, W - 6]) g.fillRect(x, 0, 6, H);         // lacquered frames
    g.fillRect(0, 0, W, 5); g.fillRect(0, H - 7, W, 7);
    for (const x of [W / 2 - 26, W / 2 + 26]) { g.beginPath(); g.arc(x, H * 0.56, 7, 0, 7); g.fill(); g.strokeStyle = '#8a7a4a'; g.lineWidth = 2; g.stroke(); }  // finger pulls
    return canvasTexture(c);
  });
}

function panel(pb, w, h, pos, rotY, tile, color = 0xffffff) {
  const geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / tile, (uv.getY(i) * h) / tile);
  pb.add(geo, { pos, rot: [0, rotY, 0], color });
}

export function createTeaRoom({
  size = 44, height = 22,
  rail = 15,                                         // height of the timber rail that runs round the room
  window = { x0: -15, x1: 3, y0: 1.2, y1: 15 },      // opening in the back wall (null for a solid wall)
  alcove = { x0: 7.5, x1: 19.5, depth: 3.6 },        // raised display alcove against the back wall (null for none)
  plaster = 0xb39f72, wood = 0x4f3523, tatami = 0xa39c62, border = 0x1c2a24, paper = 0xd8cfb6,
} = {}) {
  const group = new THREE.Group();
  group.name = 'TeaRoom';
  const h = size / 2, L = Math.PI / 2;

  // floor
  const mat = tatamiTexture(tatami, border);
  mat.repeat.set(size / 9, size / 18);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map: mat, roughness: 0.92 }));
  floor.rotation.x = -L; floor.receiveShadow = true;
  group.add(floor);

  // plaster walls (the back wall is built round the window opening)
  const walls = new PartBuilder();
  if (window) {
    const { x0, x1, y0, y1 } = window;
    panel(walls, x0 + h, height, [(x0 - h) / 2, height / 2, -h], 0, 12);
    panel(walls, h - x1, height, [(x1 + h) / 2, height / 2, -h], 0, 12);
    panel(walls, x1 - x0, height - y1, [(x0 + x1) / 2, (height + y1) / 2, -h], 0, 12);
    panel(walls, x1 - x0, y0, [(x0 + x1) / 2, y0 / 2, -h], 0, 12, 0x6a5a48);
  } else panel(walls, size, height, [0, height / 2, -h], 0, 12);
  panel(walls, size, height, [-h, height / 2, 0], L, 12);
  panel(walls, size, height, [0, height / 2, h], Math.PI, 12);
  panel(walls, size, height - rail, [h, (height + rail) / 2, 0], -L, 12);
  const wallMesh = walls.build(new THREE.MeshStandardMaterial({ map: mottledTexture({ color: plaster, contrast: 0.14, scale: 7, streaks: 0.15 }), vertexColors: true, roughness: 0.96 }));
  wallMesh.name = 'TeaRoomWalls';
  group.add(wallMesh);

  // sliding doors along the right-hand wall
  const fus = fusumaTexture(paper, 21);
  fus.repeat.set(2, 1);
  const doors = new THREE.Mesh(new THREE.PlaneGeometry(size, rail), new THREE.MeshStandardMaterial({ map: fus, roughness: 0.9 }));
  doors.position.set(h, rail / 2, 0); doors.rotation.y = -L; doors.receiveShadow = true;
  doors.name = 'TeaRoomDoors';
  group.add(doors);

  // timber: posts, rails, skirting, ceiling battens, alcove
  const tint = (k) => new THREE.Color(k, k, k);
  const timber = new PartBuilder();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) timber.box(0.8, height, 0.8, { pos: [sx * (h - 0.4), height / 2, sz * (h - 0.4)], color: tint(1), tile: 4 });
  for (const p of [-h / 2, 0, h / 2]) {
    timber.box(0.6, height, 0.7, { pos: [-h + 0.3, height / 2, p], color: tint(1), tile: 4 });
    timber.box(0.7, height, 0.6, { pos: [p, height / 2, h - 0.3], color: tint(1), tile: 4 });
  }
  for (const s of [-1, 1]) {
    timber.box(size, 0.75, 0.4, { pos: [0, rail + 0.37, s * (h - 0.2)], color: tint(0.9), tile: 4 });
    timber.box(0.4, 0.75, size, { pos: [s * (h - 0.2), rail + 0.37, 0], color: tint(0.9), tile: 4 });
  }
  timber.box(0.3, 0.5, size, { pos: [-h + 0.15, 0.25, 0], color: tint(0.8), tile: 4 });
  timber.box(size, 0.5, 0.3, { pos: [0, 0.25, h - 0.15], color: tint(0.8), tile: 4 });
  for (let x = -h + 4.4; x < h; x += 4.4) timber.box(0.22, 0.2, size, { pos: [x, height - 0.1, 0], color: tint(0.75), tile: 4 });
  if (alcove) {
    const { x0, x1, depth } = alcove, cx = (x0 + x1) / 2, w = x1 - x0;
    timber.box(w, 0.42, depth, { pos: [cx, 0.21, -h + depth / 2], color: tint(1.25), tile: 4 });         // raised floor
    timber.box(w, 0.5, 0.3, { pos: [cx, 0.25, -h + depth + 0.05], color: tint(0.7), tile: 4 });          // its front edge
    timber.cyl(0.42, 0.46, rail, 10, { pos: [x0, rail / 2, -h + depth], color: tint(1.5), tile: 4 });   // the alcove post, left natural
    timber.box(w, 0.7, 0.3, { pos: [cx, rail - 1.6, -h + depth], color: tint(0.9), tile: 4 });          // lintel
    timber.box(0.3, rail, depth, { pos: [x0, rail / 2, -h + depth / 2], color: tint(0.85), tile: 4 });   // side screen
  }
  group.add(timber.build(woodMaterial(wood, { roughness: 0.7 })));

  // ceiling boards (single-sided: seen from below, and they keep the sun out)
  const boards = woodMaterial(new THREE.Color(wood).multiplyScalar(0.9).getHex(), { roughness: 0.85 });
  const cb = new PartBuilder();
  const cg = new THREE.PlaneGeometry(size, size), cuv = cg.attributes.uv;
  for (let i = 0; i < cuv.count; i++) cuv.setXY(i, cuv.getY(i) * 5, cuv.getX(i) * 10);
  cg.rotateX(L);
  cb.add(cg, { pos: [0, height, 0], color: 0xbbbbbb });
  group.add(cb.build(boards));

  group.userData.size = { size, height, rail };
  return group;
}
