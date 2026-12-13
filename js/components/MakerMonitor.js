// MakerMonitor — the student's monitor, showing a game being built:
//   createMakerMonitor()   the screen on its stand; the picture is redrawn a few times a second
//   drawMakerScreen()      what is on the screen (edit this to change the "work in progress")
// The picture has four parts: a pixel-art preview of the game, a small run log, a script editor that
// types itself, and an assistant panel. Everything is drawn in code — the little market game is invented.
// Sizes are in units of 10 cm (the screen is about 64 cm wide).
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { makeCanvas, canvasTexture } from '../core/textures.js';

const MONO = '"Cascadia Mono","Consolas","Menlo","DejaVu Sans Mono",monospace';
const SCREEN_W = 512, SCREEN_H = 320;

// --- the game preview: 96 x 72 "pixels", drawn small and scaled up without smoothing -----------------------
const GW = 96, GH = 72;
const STALLS = [{ x: 6, y: 30, a: '#d8503c', b: '#f1e3c0' }, { x: 30, y: 30, a: '#3f8f8a', b: '#f1e3c0' }, { x: 8, y: 52, a: '#c89a2c', b: '#7a3a2a' }];
const WALK = [[52, 44], [80, 44], [80, 60], [26, 60], [26, 44]];           // the player's loop round the square
const SAY = ['SALT IS 30 COINS TODAY.', 'RICE DOUBLED AFTER THE FLOOD.', 'THE FERRY LEAVES AT DUSK.'];

function person(g, x, y, coat, hat, step) {
  g.fillStyle = '#2a1c1c'; g.fillRect(x + 1, y + 7, 1, 1 + (step ? 1 : 0)); g.fillRect(x + 3, y + 7, 1, 1 + (step ? 0 : 1));   // legs
  g.fillStyle = coat; g.fillRect(x, y + 3, 5, 4);
  g.fillStyle = '#e8c39a'; g.fillRect(x + 1, y + 1, 3, 2);
  g.fillStyle = hat; g.fillRect(x, y, 5, 1); g.fillRect(x + 1, y - 1, 3, 1);
}

function drawGame(g, t) {
  // canal along the top, with a slow shimmer and a boat
  for (let y = 0; y < 18; y++) for (let x = 0; x < GW; x += 2) {
    const k = Math.sin(x * 0.35 + y * 1.3 + t * 1.6) + Math.sin(x * 0.11 - t * 0.9 + y);
    g.fillStyle = k > 1.2 ? '#6fb6c8' : k > 0.1 ? '#2f7f9a' : '#255f80';
    g.fillRect(x, y, 2, 1);
  }
  const bx = Math.round(((t * 4) % (GW + 30)) - 20);
  g.fillStyle = '#5a3a22'; g.fillRect(bx, 8, 16, 3); g.fillRect(bx + 2, 11, 12, 1);
  g.fillStyle = '#d9c9a0'; g.fillRect(bx + 5, 4, 6, 4);
  g.fillStyle = '#2a1c1c'; g.fillRect(bx + 13, 5, 1, 3);
  // quay wall and the paved square
  g.fillStyle = '#8a8478'; g.fillRect(0, 18, GW, 3);
  g.fillStyle = '#5e5a52'; for (let x = 0; x < GW; x += 6) g.fillRect(x, 18, 1, 3);
  g.fillStyle = '#c9a878'; g.fillRect(0, 21, GW, GH - 21);
  g.fillStyle = '#b8966a';
  for (let y = 21; y < GH; y += 6) for (let x = (y % 12 ? 3 : 0); x < GW; x += 12) g.fillRect(x, y, 5, 1);
  // bridge over the canal
  g.fillStyle = '#7a5232'; g.fillRect(62, 0, 14, 21);
  g.fillStyle = '#9a6c40'; for (let y = 1; y < 21; y += 3) g.fillRect(63, y, 12, 1);
  g.fillStyle = '#4a3020'; g.fillRect(62, 0, 1, 21); g.fillRect(75, 0, 1, 21);
  // a tree, and a gate at the edge of the map
  g.fillStyle = '#5a3a22'; g.fillRect(86, 34, 2, 5);
  g.fillStyle = '#3f7a44'; g.fillRect(82, 26, 10, 8); g.fillStyle = '#58a058'; g.fillRect(84, 25, 6, 4);
  // stalls with striped awnings, and a keeper behind each
  STALLS.forEach((s, i) => {
    person(g, s.x + 5, s.y - 4 + (Math.sin(t * 1.6 + i * 2) > 0.6 ? -1 : 0), ['#4a5a8a', '#7a4a6a', '#3f6a4a'][i], '#2a1c1c', false);
    g.fillStyle = '#6b4a2e'; g.fillRect(s.x, s.y + 4, 16, 5);
    for (let k = 0; k < 16; k += 2) { g.fillStyle = (k / 2) % 2 ? s.a : s.b; g.fillRect(s.x + k, s.y, 2, 4); }
    g.fillStyle = ['#f4f0e0', '#e0b040', '#c8d8e8'][i]; g.fillRect(s.x + 2, s.y + 5, 3, 2); g.fillRect(s.x + 7, s.y + 5, 3, 2); g.fillRect(s.x + 12, s.y + 5, 2, 2);
  });
  // lantern posts
  for (const [x, y, ph] of [[24, 24, 0], [50, 24, 2], [90, 46, 4]]) {
    g.fillStyle = '#3a2a22'; g.fillRect(x, y, 1, 7);
    g.fillStyle = Math.sin(t * 7 + ph) > -0.6 ? '#ffd870' : '#e8a040'; g.fillRect(x - 1, y - 2, 3, 3);
  }
  // the player walks a loop round the square
  let total = 0; const legs = [];
  for (let i = 0; i < WALK.length; i++) { const a = WALK[i], b = WALK[(i + 1) % WALK.length], d = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]); legs.push([a, b, d]); total += d; }
  let d = (t * 7) % total, px = WALK[0][0], py = WALK[0][1];
  for (const [a, b, len] of legs) { if (d <= len) { px = a[0] + ((b[0] - a[0]) * d) / len; py = a[1] + ((b[1] - a[1]) * d) / len; break; } d -= len; }
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(Math.round(px), Math.round(py) + 8, 5, 1);
  person(g, Math.round(px), Math.round(py), '#c8402c', '#d8b060', Math.floor(t * 6) % 2 === 0);
}

// --- the script the student is writing: plain pseudo-code, coloured like an editor ----------------------------
const CODE = [
  '# market.script   draft 3',
  '# sources: reading notes, wk 4-6',
  'price = { rice: 12, salt: 30 }',
  '',
  'on talk(merchant):',
  '  say("Salt is " + price.salt)',
  '  if player.coins < price.salt:',
  '    say("Come back at harvest.")',
  '',
  'on season("flood"):',
  '  price.rice = price.rice * 2',
  '  # TODO check: did it double?',
  '',
  'on reach(ferry):',
  '  if hour < dusk: board()',
  '  # playtest: nobody found it',
  '  add_sign("FERRY", bridge)',
];
const CODE_CHARS = CODE.reduce((n, l) => n + l.length + 1, 0);
const TOKEN = /("[^"]*"|#.*$|\b\d+\b|\b(?:on|if|else|say|board|add_sign)\b)/g;
function codeLine(g, text, x, y) {
  let at = 0;
  const put = (s, color) => { if (!s) return; g.fillStyle = color; g.fillText(s, x, y); x += g.measureText(s).width; };
  for (const m of text.matchAll(TOKEN)) {
    put(text.slice(at, m.index), '#c9d3e6');
    const tok = m[0];
    put(tok, tok[0] === '#' ? '#6f8f7a' : tok[0] === '"' ? '#f0a868' : /\d/.test(tok[0]) ? '#e8d478' : '#c79bff');
    at = m.index + tok.length;
  }
  put(text.slice(at), '#c9d3e6');
  return x;
}

const CHAT = [
  ['why can\'t I cross the bridge?', 'The railing collider covers the', 'deck. Shrink it, then test it.'],
  ['draw a 16x16 salt stall', 'Draft made. Check the scales', 'against your sources first.'],
  ['was rice really 12 coins?', 'I can\'t be sure. Treat it as a', 'placeholder and cite a source.'],
];

/** Paint the whole screen. g = 2D context of a 512 x 320 canvas, t = seconds. */
export function drawMakerScreen(g, t, small) {
  const W = SCREEN_W, H = SCREEN_H;
  g.fillStyle = '#11141f'; g.fillRect(0, 0, W, H);
  // title bar and tabs
  g.fillStyle = '#1b2031'; g.fillRect(0, 0, W, 22);
  g.fillStyle = '#ff6b6b'; g.fillRect(8, 8, 6, 6); g.fillStyle = '#ffd166'; g.fillRect(18, 8, 6, 6); g.fillStyle = '#6bd49a'; g.fillRect(28, 8, 6, 6);
  g.font = `11px ${MONO}`; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.fillStyle = '#8fa0c4'; g.fillText('FINAL PROJECT  -  river_market', 46, 12);
  g.fillStyle = '#262c42'; g.fillRect(300, 3, 96, 19); g.fillStyle = '#dfe6f7'; g.fillText('market.script', 308, 13);
  g.fillStyle = '#69759a'; g.fillText('level_01.map', 404, 13);

  // game preview (left)
  g.imageSmoothingEnabled = false;
  small.g.clearRect(0, 0, GW, GH);
  drawGame(small.g, t);
  g.drawImage(small.canvas, 6, 28, GW * 3, GH * 3);
  g.strokeStyle = '#2d3550'; g.lineWidth = 1; g.strokeRect(5.5, 27.5, GW * 3 + 1, GH * 3 + 1);
  // head-up display and the merchant's speech box, typed out
  g.fillStyle = 'rgba(10,12,22,0.72)'; g.fillRect(10, 32, 74, 16);
  g.fillStyle = '#ffd870'; g.beginPath(); g.arc(20, 40, 4, 0, 7); g.fill();
  g.font = `bold 11px ${MONO}`; g.fillStyle = '#fff3d0'; g.fillText('COINS 120', 28, 41);
  const round = Math.floor(t / 7), sayT = t - round * 7, line = SAY[round % SAY.length];
  if (sayT < 6) {
    g.fillStyle = 'rgba(10,12,22,0.86)'; g.fillRect(12, 208, GW * 3 - 12, 30);
    g.strokeStyle = '#e8d9b0'; g.strokeRect(12.5, 208.5, GW * 3 - 13, 29);
    g.fillStyle = '#ffd870'; g.fillText('MERCHANT', 20, 217);
    g.fillStyle = '#ffffff'; g.fillText(line.slice(0, Math.floor(sayT * 16)), 20, 230);
  }

  // run log (below the preview)
  g.font = `10px ${MONO}`;
  g.fillStyle = '#161a29'; g.fillRect(6, 250, GW * 3, 64);
  g.fillStyle = '#6bd49a'; g.fillText('> run 14: build ok, 0 errors', 12, 261);
  g.fillStyle = '#8fa0c4'; g.fillText('> playtest 3: 2 of 5 found the ferry', 12, 275);
  g.fillStyle = '#ffd166'; g.fillText('> todo: cite price list (notes p.12)', 12, 289);
  const prog = (t * 0.12) % 1.3;
  g.fillStyle = '#262c42'; g.fillRect(12, 299, 200, 7);
  g.fillStyle = '#ff5aa0'; g.fillRect(12, 299, 200 * Math.min(1, prog), 7);
  g.fillStyle = '#8fa0c4'; g.fillText(prog >= 1 ? 'saved' : 'saving...', 220, 303);

  // script editor (right): types itself, then starts again
  g.fillStyle = '#161a29'; g.fillRect(300, 22, 206, 206);
  g.font = `10.5px ${MONO}`;
  const typed = Math.floor((t * 13) % (CODE_CHARS + 60));
  let left = typed;
  const shown = [];
  for (let i = 0; i < CODE.length && left > 0; i++) { shown.push(CODE[i].slice(0, left)); left -= CODE[i].length + 1; }
  const rows = 15, first = Math.max(0, shown.length - rows);
  let cx = 326, cy = 34;
  for (let i = first; i < shown.length; i++) {
    const y = 34 + (i - first) * 13;
    g.fillStyle = '#4a5474'; g.textAlign = 'right'; g.fillText(String(i + 1), 318, y); g.textAlign = 'left';
    cx = codeLine(g, shown[i], 326, y); cy = y;
  }
  if (Math.floor(t * 2.5) % 2 === 0) { g.fillStyle = '#ff5aa0'; g.fillRect(cx + 1, cy - 6, 6, 11); }

  // assistant panel (bottom right): a question, then an answer that tells you to check it
  const turn = Math.floor(t / 11), chatT = t - turn * 11, [q, a1, a2] = CHAT[turn % CHAT.length];
  g.fillStyle = '#1b2031'; g.fillRect(300, 232, 206, 82);
  g.fillStyle = '#ff5aa0'; g.fillRect(300, 232, 3, 82);
  g.font = `bold 9.5px ${MONO}`; g.fillStyle = '#ff9cc6'; g.fillText('ASSISTANT', 310, 243);
  g.font = `10px ${MONO}`;
  g.fillStyle = '#dfe6f7'; g.fillText('you: ' + q.slice(0, Math.floor(chatT * 18)), 310, 259);
  const ans = Math.max(0, Math.floor((chatT - 2.6) * 22));
  g.fillStyle = '#9fe0c0';
  if (ans > 0) g.fillText('ai:  ' + a1.slice(0, ans), 310, 276);
  if (ans > a1.length) g.fillText('     ' + a2.slice(0, ans - a1.length), 310, 290);
  if (chatT > 2 && chatT < 2.6) g.fillText('ai:  ' + '.'.repeat(1 + Math.floor(chatT * 6) % 3), 310, 276);
  // faint scan lines, so it reads as a screen from across the room
  g.fillStyle = 'rgba(0,0,0,0.08)';
  for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1);
}

/**
 * The monitor. Origin: centre of the foot, on the desk; the screen faces +Z.
 *   width   screen width (height follows the 16:10 picture)
 *   fps     how often the picture is redrawn (keep it low: each redraw uploads a texture)
 *   tilt    lean back, in radians
 *   glow    brightness of the picture (> 1 lets the glow pass pick it up)
 *   draw    your own (g, t, small) => void painter, if you want a different screen
 * userData.screen = centre of the picture (local), userData.size = [w, h]
 */
export function createMakerMonitor({ width = 6.4, fps = 10, tilt = 0.07, glow = 1.2, color = 0x1a1c24, draw = drawMakerScreen } = {}) {
  const h = (width * SCREEN_H) / SCREEN_W, cy = 1.25 + h / 2 + 0.25;
  const group = new THREE.Group();
  group.name = 'MakerMonitor';
  const pb = new PartBuilder();
  pb.box(2.6, 0.12, 1.9, { pos: [0, 0.06, -0.2], color });                                   // foot
  pb.box(0.5, cy, 0.22, { pos: [0, cy / 2, -0.55], rot: [0.1, 0, 0], color: 0x23262f });     // neck
  group.add(pb.build(paintMaterial({ roughness: 0.5, metalness: 0.3 })));

  const head = new THREE.Group();
  head.position.set(0, cy, -0.18);
  head.rotation.x = -tilt;
  const shell = new PartBuilder();
  shell.box(width + 0.36, h + 0.36, 0.28, { pos: [0, 0, -0.15], color });
  shell.box(width + 0.36, 0.3, 0.3, { pos: [0, -h / 2 - 0.3, -0.14], color: 0x23262f });      // chin
  shell.box(1.6, 1.4, 0.3, { pos: [0, -0.2, -0.4], color: 0x23262f });                        // the lump on the back
  shell.box(0.1, 0.05, 0.02, { pos: [width / 2 - 0.3, -h / 2 - 0.3, 0.02], color: 0x55e090 }); // power light
  head.add(shell.build(paintMaterial({ roughness: 0.45, metalness: 0.2 })));

  const canvas = makeCanvas(SCREEN_W, SCREEN_H), g = canvas.getContext('2d');
  const sc = makeCanvas(GW, GH), small = { canvas: sc, g: sc.getContext('2d') };
  const texture = canvasTexture(canvas, { wrap: false });
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  draw(g, 0, small);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(width, h), new THREE.MeshBasicMaterial({ map: texture, color: new THREE.Color(glow, glow, glow), fog: false }));
  screen.position.z = 0.002;
  screen.name = 'MakerScreen';
  head.add(screen);
  group.add(head);

  let next = 0;
  group.userData.update = (t) => {
    if (t < next) return;
    next = t + 1 / fps;
    draw(g, t, small);
    texture.needsUpdate = true;
  };
  group.userData.screen = new THREE.Vector3(0, cy, -0.18);
  group.userData.size = [width, h];
  return group;
}
