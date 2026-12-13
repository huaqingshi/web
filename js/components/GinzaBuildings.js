// GinzaBuildings — the brick terraces of the rebuilt Ginza (after the fire of 1872): two storeys
// of red brick, a white colonnade over the pavement with a balcony above, tall upper windows,
// low hipped tile roofs and chimneys, shop fronts lit from inside, and painted shop signs.
// The whole street is baked into six meshes (brick, painted trim, roofs, windows, signs, and
// the wash of shop light on the pavement), so it costs six draw calls however long it is.
//
//   lots: [{ side, z0, z1, ... }]   one building each; the street runs along Z
//     side   : -1 = west side of the street (front faces +X), +1 = east side
//     z0, z1 : the two ends of its frontage (z0 > z1)
//     sign   : text of the board on the balcony rail (drawn right-to-left, as in the Meiji period)
//     kanban : text of a vertical sign hung out over the pavement
//     tint   : brick colour multiplier (hex);   stucco: true = plastered and painted instead of bare brick
//     lit    : share of upper windows lit (0..1);   shop: false = shop shut and dark
//     kind   : 'news' adds a pediment and a notice board;   ends: [-1] / [1] / [-1, 1] = windows on that end wall
//   front  : distance from the street centre to the building line      depth : front to back
//   arcade : depth of the colonnade     ground / upper : storey heights     detail : false drops balusters, shutters, chimneys
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PartBuilder, roofGeometry } from '../core/geo.js';
import { paintMaterial, masonryMaterial, roofMaterial } from '../core/materials.js';
import { cached, makeCanvas, canvasTexture, glowTexture } from '../core/textures.js';
import { makeRng } from '../core/rng.js';

const FONT = '"Yu Mincho","Noto Serif JP","Hiragino Mincho ProN","MS Mincho","Songti SC","SimSun",serif';
const UV_SASH = [0.01, 0.02, 0.49, 0.98], UV_SHOP = [0.51, 0.02, 0.99, 0.98];

// Left half: a tall sash window with glazing bars. Right half: a shop window with goods on show.
function windowAtlas() {
  return cached('ginza-windows', () => {
    const c = makeCanvas(256, 128), g = c.getContext('2d');
    let gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, '#d9a25c'); gr.addColorStop(0.55, '#ffd592'); gr.addColorStop(1, '#c98b48');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(150,80,40,0.45)'; g.fillRect(0, 0, 30, 128); g.fillRect(98, 0, 30, 128);          // curtains
    g.strokeStyle = '#2a1c14'; g.lineWidth = 5;
    for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 128); g.stroke(); }
    for (let j = 0; j <= 4; j++) { g.beginPath(); g.moveTo(0, j * 32); g.lineTo(128, j * 32); g.stroke(); }
    gr = g.createRadialGradient(192, 50, 4, 192, 64, 96);
    gr.addColorStop(0, '#fff3cf'); gr.addColorStop(0.35, '#ffd28a'); gr.addColorStop(1, '#b86f34');
    g.fillStyle = gr; g.fillRect(128, 0, 128, 128);
    const rng = makeRng(5);
    g.fillStyle = 'rgba(60,30,16,0.78)';                                                                   // shelves and goods in silhouette
    g.fillRect(128, 60, 128, 4);
    for (let i = 0; i < 9; i++) { const w = rng.range(7, 13), h = rng.range(8, 24); g.fillRect(133 + i * 13.5, 60 - h, w, h); }
    for (let i = 0; i < 7; i++) { const w = rng.range(9, 16), h = rng.range(12, 34); g.fillRect(134 + i * 17.5, 128 - h, w, h); }
    g.strokeStyle = '#2a1c14'; g.lineWidth = 5;
    for (let i = 0; i <= 3; i++) { g.beginPath(); g.moveTo(128 + i * 42.67, 0); g.lineTo(128 + i * 42.67, 128); g.stroke(); }
    g.beginPath(); g.moveTo(128, 30); g.lineTo(256, 30); g.stroke();
    g.strokeRect(128, 0, 128, 128);
    return canvasTexture(c, { wrap: false });
  });
}

// One sheet for every sign in the street. Returns the texture and the UV box of each sign.
const BOARDS = [['#15120f', '#e2b85a', '#b08a3a'], ['#e9e0c8', '#1a1612', '#1a1612'], ['#1f2f4f', '#f0e8d6', '#c9c2b0'], ['#4a2e1c', '#f0e2b8', '#8a6a3a'], ['#7a1f1a', '#f3e6c4', '#d9b04a']];
function signAtlas(horizontal, vertical) {
  const S = 1024, c = makeCanvas(S, S), g = c.getContext('2d');
  g.fillStyle = '#15120f'; g.fillRect(0, 0, S, S);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const board = (x, y, w, h, style) => {
    const [bg, fg, edge] = BOARDS[style % BOARDS.length];
    g.fillStyle = bg; g.fillRect(x, y, w, h);
    g.strokeStyle = edge; g.lineWidth = 3; g.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7);
    g.fillStyle = fg;
  };
  const hUV = horizontal.map((text, i) => {
    const x = (i % 4) * 256, y = Math.floor(i / 4) * 64;
    board(x, y, 256, 64, i);
    const chars = [...text].reverse(), step = Math.min(58, 228 / chars.length);                             // read from the right
    g.font = `700 ${Math.min(44, step * 0.92)}px ${FONT}`;
    chars.forEach((ch, k) => g.fillText(ch, x + 128 + (k - (chars.length - 1) / 2) * step, y + 34));
    return [x / S, 1 - (y + 64) / S, (x + 256) / S, 1 - y / S];
  });
  const vUV = vertical.map((text, i) => {
    const x = (i % 16) * 64, y = 512 + Math.floor(i / 16) * 256;
    board(x, y, 64, 256, i + 1);
    const chars = [...text], step = Math.min(60, 232 / chars.length);
    g.font = `700 ${Math.min(44, step * 0.9)}px ${FONT}`;
    chars.forEach((ch, k) => g.fillText(ch, x + 32, y + 128 + (k - (chars.length - 1) / 2) * step));
    return [x / S, 1 - (y + 256) / S, (x + 64) / S, 1 - y / S];
  });
  return { texture: canvasTexture(c, { wrap: false }), hUV, vUV };
}

function pane(w, h, [u0, v0, u1, v1]) {
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
  return g;
}
function gablePrism(w, h, t) { // a triangular pediment, base centred on the origin, facing +Z
  const g = new THREE.BufferGeometry();
  const p = [-w / 2, 0, t, w / 2, 0, t, 0, h, t, w / 2, 0, 0, -w / 2, 0, 0, 0, h, 0,
    -w / 2, 0, 0, -w / 2, 0, t, 0, h, t, -w / 2, 0, 0, 0, h, t, 0, h, 0, w / 2, 0, t, w / 2, 0, 0, 0, h, 0, w / 2, 0, t, 0, h, 0, 0, h, t];
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return g;
}

export function createGinzaBuildings({
  lots = [], front = 13.4, depth = 11, arcade = 2.8, ground = 4.2, upper = 3.9, y = 0.18,
  brick = 0xa5523a, mortar = 0xcdbfa8, white = 0xe6dfcf, roofColor = 0x4a5158, timber = 0x2b1d14, shutter = 0x2e4a3e,
  detail = true, seed = 3,
} = {}) {
  const group = new THREE.Group();
  group.name = 'GinzaBuildings';
  const rng = makeRng(seed);
  const signs = signAtlas(lots.filter((l) => l.sign).map((l) => l.sign), lots.filter((l) => l.kanban).map((l) => l.kanban));
  let hi = 0, vi = 0;
  const parts = { brick: [], trim: [], roof: [], glass: [], sign: [], wash: [] };
  const H = ground + upper, M = new THREE.Matrix4(), cWarm = new THREE.Color(), cDark = new THREE.Color();
  const shade = (hex, k) => new THREE.Color(hex).multiplyScalar(k);

  for (const lot of lots) {
    const W = lot.z0 - lot.z1, D = lot.depth ?? depth;
    const pbB = new PartBuilder(), pbT = new PartBuilder(), pbG = new PartBuilder(), pbS = new PartBuilder(), pbW = new PartBuilder();
    const tint = new THREE.Color(lot.tint ?? 0xffffff).multiplyScalar(rng.range(0.9, 1.08));
    const wallCol = lot.stucco ? shade(lot.tint ?? 0xd9d0bc, rng.range(0.92, 1.02)) : tint;
    const body = lot.stucco ? pbT : pbB;
    const zc = arcade - 0.3;                                              // the line of the columns

    // --- the brick box, plinth, cornice, party-wall pilasters
    body.box(W, H, D, { pos: [0, H / 2, -D / 2], tile: 1.7, color: wallCol });
    pbT.box(W + 0.06, 0.5, 0.12, { pos: [0, y + 0.25, 0.03], color: shade(white, 0.7) });
    pbT.box(W + 0.3, 0.42, D + 0.5, { pos: [0, H + 0.05, -D / 2], color: white });
    pbT.box(W + 0.5, 0.14, D + 0.7, { pos: [0, H + 0.3, -D / 2], color: shade(white, 0.92) });
    for (const s of [-1, 1]) pbT.box(0.46, H, 0.14, { pos: [s * (W / 2 - 0.23), H / 2, 0.05], color: white });

    // --- roof and chimneys
    const rg = roofGeometry({ width: W + 0.8, depth: D + 0.8, height: 2.3, lift: 0, sag: 1, segU: 1, segV: 1, tile: 2.2 });
    rg.translate(0, H + 0.36, -D / 2);
    parts.roof.push(rg.applyMatrix4(M.identity()));
    if (detail) for (const s of W > 15 ? [-1, 1] : [1]) {
      const cx = s * W * rng.range(0.2, 0.3), cz = -D / 2 + rng.range(-1.2, 1.2);
      pbB.box(0.85, 2.3, 0.85, { pos: [cx, H + 1.9, cz], tile: 1.7, color: shade(0xffffff, 0.85) });
      pbT.box(1.05, 0.16, 1.05, { pos: [cx, H + 3.1, cz], color: shade(white, 0.8) });
    }

    // --- colonnade and balcony
    const nb = Math.max(3, Math.round(W / 3.3)), bw = (W - 0.7) / nb, x0 = -W / 2 + 0.35;
    const shaft = ground - y - 0.3 - 0.22 - 0.45;
    for (let i = 0; i <= nb; i++) {
      const x = x0 + i * bw;
      pbT.box(0.6, 0.3, 0.6, { pos: [x, y + 0.15, zc], color: shade(white, 0.86) });
      pbT.cyl(0.2, 0.25, shaft, 8, { pos: [x, y + 0.3 + shaft / 2, zc], color: white });
      pbT.box(0.56, 0.22, 0.56, { pos: [x, y + 0.3 + shaft + 0.11, zc], color: white });
      pbT.box(0.32, 1.02, 0.32, { pos: [x, ground + 0.67, zc + 0.05], color: white });                 // balustrade pier
    }
    pbT.box(W, 0.45, 0.5, { pos: [0, ground - 0.225, zc], color: white });                              // entablature
    pbT.box(W, 0.16, arcade + 0.25, { pos: [0, ground + 0.08, (arcade + 0.25) / 2], color: shade(white, 0.94) }); // balcony floor
    pbT.box(W, 0.1, 0.16, { pos: [0, ground + 1.1, zc + 0.05], color: white });
    pbT.box(W, 0.08, 0.14, { pos: [0, ground + 0.24, zc + 0.05], color: white });
    if (detail) { const n = Math.round(W / 0.85); for (let i = 0; i < n; i++) pbT.box(0.09, 0.8, 0.09, { pos: [-W / 2 + ((i + 0.5) * W) / n, ground + 0.67, zc + 0.05], color: shade(white, 0.95) }); }

    // --- upper windows: French windows onto the balcony
    const litShare = lot.lit ?? 0.45;
    cWarm.setRGB(1.55, 1.2, 0.78); cDark.setRGB(0.1, 0.13, 0.2);
    for (let i = 0; i < nb; i++) {
      const x = x0 + (i + 0.5) * bw, wy = ground + 0.45 + 1.3;
      pbT.box(1.42, 2.78, 0.1, { pos: [x, wy, 0.04], color: white });
      pbT.box(1.7, 0.2, 0.2, { pos: [x, wy + 1.48, 0.08], color: white });
      const on = rng() < litShare;
      pbG.add(pane(1.12, 2.5, UV_SASH), { pos: [x, wy, 0.1], color: on ? cWarm.clone().multiplyScalar(rng.range(0.7, 1.05)) : cDark });
      if (detail && lot.shutters !== false) for (const s of [-1, 1]) pbT.box(0.42, 2.5, 0.06, { pos: [x + s * 0.95, wy, 0.06], rot: [0, s * -0.25, 0], color: shutter });
    }

    // --- shop front under the colonnade
    const open = lot.shop !== false, shopCol = open ? new THREE.Color(1.65, 1.22, 0.7).multiplyScalar(rng.range(0.78, 1.05)) : cDark;
    const door = Math.floor(nb / 2);
    for (let i = 0; i < nb; i++) {
      const x = x0 + (i + 0.5) * bw, gw = bw - 0.5;
      pbT.box(gw + 0.2, 0.55, 0.14, { pos: [x, y + 0.78, 0.05], color: timber });                       // stall riser
      pbT.box(gw + 0.2, 0.16, 0.14, { pos: [x, ground - 0.62, 0.05], color: timber });
      pbT.box(0.24, ground - y - 0.4, 0.16, { pos: [x0 + i * bw, y + (ground - y - 0.4) / 2, 0.06], color: timber });
      if (i === door) {
        for (const s of [-1, 1]) pbT.box(0.62, 2.35, 0.08, { pos: [x + s * 0.33, y + 1.2, 0.07], color: shade(timber, 1.5) });
        pbG.add(pane(1.3, 0.62, UV_SASH), { pos: [x, y + 2.75, 0.09], color: shopCol });
      } else pbG.add(pane(gw, ground - y - 1.75, UV_SHOP), { pos: [x, y + 1.05 + (ground - y - 1.75) / 2, 0.09], color: shopCol });
    }
    pbT.box(0.24, ground - y - 0.4, 0.16, { pos: [x0 + nb * bw, y + (ground - y - 0.4) / 2, 0.06], color: timber });
    if (open) pbW.add(new THREE.PlaneGeometry(W + 3, arcade + 5.5).rotateX(-Math.PI / 2), { pos: [0, y + 0.03, arcade / 2 + 0.6], color: new THREE.Color(0.5, 0.33, 0.15).multiplyScalar(rng.range(0.7, 1)) });

    // --- windows on an exposed end wall (corner lots)
    for (const s of lot.ends ?? []) {
      for (let k = 0; k < 3; k++) {
        const z = -D * (0.22 + k * 0.28), wy = ground + 0.45 + 1.3;
        pbT.box(0.1, 2.78, 1.42, { pos: [s * (W / 2 + 0.02), wy, z], color: white });
        pbG.add(pane(1.12, 2.5, UV_SASH), { pos: [s * (W / 2 + 0.09), wy, z], rot: [0, s * Math.PI / 2, 0], color: rng() < litShare ? cWarm.clone().multiplyScalar(0.9) : cDark });
        pbT.box(0.1, 2.6, 1.42, { pos: [s * (W / 2 + 0.02), y + 1.9, z], color: white });
        pbG.add(pane(1.12, 2.3, UV_SASH), { pos: [s * (W / 2 + 0.09), y + 1.9, z], rot: [0, s * Math.PI / 2, 0], color: open && rng() < 0.6 ? cWarm.clone().multiplyScalar(0.8) : cDark });
      }
    }

    // --- signs
    if (lot.sign) {
      const sw = Math.min(W * 0.62, 7.2), sh = sw / 4, uv = signs.hUV[hi++];
      pbT.box(sw + 0.16, sh + 0.16, 0.08, { pos: [0, ground + 0.72, zc + 0.2], color: timber });
      pbS.add(pane(sw, sh, uv), { pos: [0, ground + 0.72, zc + 0.26] });
    }
    if (lot.kanban) {
      const uv = signs.vUV[vi++], kx = x0 + (lot.kanbanBay ?? 1) * bw, kz = zc + 0.75, ky = ground + 2.1;
      pbT.box(0.07, 2.36, 0.62, { pos: [kx, ky, kz], color: timber });
      pbT.box(0.05, 0.05, 0.9, { pos: [kx, ky + 1.24, kz - 0.2], color: timber });
      for (const s of [-1, 1]) pbS.add(pane(0.55, 2.2, uv), { pos: [kx + s * 0.045, ky, kz], rot: [0, s * Math.PI / 2, 0] });
    }
    if (lot.kind === 'news') {
      pbT.add(gablePrism(Math.min(W * 0.5, 9), 1.9, 0.5), { pos: [0, H + 0.36, -0.3], color: white });   // pediment
      pbT.cyl(0.03, 0.04, 3.4, 5, { pos: [0, H + 3.6, -0.1], color: timber });                           // flagstaff
      // the board where the day's paper is posted for passers-by
      const bx = x0 + 1.5 * bw + bw / 2;
      for (const s of [-1, 1]) pbT.box(0.1, 2.3, 0.1, { pos: [bx + s * 1.25, y + 1.15, 0.5], color: timber });
      pbT.box(2.6, 1.3, 0.07, { pos: [bx, y + 1.65, 0.5], color: timber });
      for (let k = 0; k < 3; k++) pbT.box(0.7, 1.0, 0.02, { pos: [bx - 0.82 + k * 0.82, y + 1.65, 0.55], color: shade(0xe8e2d0, 0.8 + 0.08 * k) });
    }

    // --- move the lot into place
    const side = lot.side ?? -1, mid = (lot.z0 + lot.z1) / 2;
    M.makeRotationY(side < 0 ? Math.PI / 2 : -Math.PI / 2).setPosition(side * front, 0, mid);
    parts.roof[parts.roof.length - 1].applyMatrix4(M);
    for (const [key, pb] of [['brick', pbB], ['trim', pbT], ['glass', pbG], ['sign', pbS], ['wash', pbW]]) if (!pb.empty) parts[key].push(pb.geometry().applyMatrix4(M));
  }

  const add = (list, material, { cast = false, receive = false, order = 0 } = {}) => {
    if (!list.length) return null;
    const mesh = new THREE.Mesh(mergeGeometries(list, false), material);
    list.forEach((g) => g.dispose());
    mesh.castShadow = cast; mesh.receiveShadow = receive; mesh.renderOrder = order;
    group.add(mesh);
    return mesh;
  };
  add(parts.brick, masonryMaterial({ color: brick, mortar, rows: 8, cols: 4, side: THREE.FrontSide }), { cast: true, receive: true });
  add(parts.trim, paintMaterial({ roughness: 0.8 }), { cast: true, receive: true });
  add(parts.roof, roofMaterial(roofColor), { cast: true });
  add(parts.glass, new THREE.MeshBasicMaterial({ map: windowAtlas(), vertexColors: true }));
  add(parts.sign, new THREE.MeshBasicMaterial({ map: signs.texture, color: 0xb9b2a8 }));
  add(parts.wash, new THREE.MeshBasicMaterial({ map: glowTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), { order: 3 });
  return group;
}
