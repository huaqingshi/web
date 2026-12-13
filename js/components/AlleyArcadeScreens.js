// AlleyArcadeScreens — tiny pixel-art "games" for the arcade cabinets (96 x 72 pixels each).
// Pass one as `draw` to createArcadeCabinet({ draw }). Each echoes a genre from the course:
// Three Kingdoms strategy, a versus fighter, a Pacific naval shooter, and a high-score table.
const P = (g) => (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
const text = (g, s, x, y, c = '#ffe9b8') => { g.fillStyle = c; g.font = '8px monospace'; g.textBaseline = 'top'; g.fillText(s, x, y); };

// --- Three Kingdoms strategy map ---------------------------------------------------
const MAP = [
  '....wwwwwww.....',
  '..wwwwwwwwwww...',
  '.wwwwwwwwwwwww..',
  '.ssswwwwwwwuuu..',
  'ssssssmmwuuuuuu.',
  'sssssssmuuuuuuu.',
  '.sssssssuuuuuu..',
  '..ssss..uuuuu...',
  '....s.....uu....',
];
const REALM = { w: ['#3f6fd0', '#3562bd'], s: ['#3aa860', '#30964f'], u: ['#d0503a', '#bb4431'], m: ['#7a6a52', '#6a5c47'] };
export function drawThreeKingdoms(g, t, W = 96, H = 72) {
  const p = P(g);
  p(0, 0, W, H, '#0d2433');
  for (let y = 0; y < MAP.length; y++) for (let x = 0; x < 16; x++) {
    const k = MAP[y][x];
    if (k === '.') { if ((x * 3 + y * 5 + Math.floor(t * 2)) % 11 === 0) p(x * 6 + 1, y * 6 + 3, 3, 1, '#1d4660'); continue; }
    p(x * 6, y * 6, 6, 6, REALM[k][(x + y) % 2]);
  }
  // capitals
  const blink = Math.floor(t * 3) % 2;
  for (const [cx, cy] of [[7, 1], [3, 5], [11, 5]]) { p(cx * 6 + 1, cy * 6 + 1, 4, 4, '#10101c'); p(cx * 6 + 2, cy * 6 + 2, 2, 2, blink ? '#fff6c8' : '#ffd23f'); }
  // marching armies
  const march = (x0, y0, x1, y1, c, off) => {
    const k = (t * 0.25 + off) % 1;
    p((x0 + (x1 - x0) * k) * 6 + 2, (y0 + (y1 - y0) * k) * 6 + 2, 3, 3, '#10101c');
    p((x0 + (x1 - x0) * k) * 6 + 2, (y0 + (y1 - y0) * k) * 6 + 1, 2, 2, c);
  };
  march(7, 1, 9, 4, '#bcd4ff', 0); march(3, 5, 7, 3, '#baf5c8', 0.4); march(11, 5, 8, 4, '#ffc2b0', 0.7);
  // cursor
  const cur = Math.floor(t * 1.2) % 5, cx = [8, 9, 8, 7, 8][cur], cy = [3, 4, 4, 3, 3][cur];
  g.strokeStyle = blink ? '#ffffff' : '#ffd23f'; g.lineWidth = 1; g.strokeRect(cx * 6 + 0.5, cy * 6 + 0.5, 6, 6);
  // HUD
  p(0, 54, W, 18, '#10101c'); p(0, 54, W, 1, '#ffd23f');
  text(g, 'TURN ' + String(180 + (Math.floor(t / 4) % 40)), 3, 57, '#ffd23f');
  text(g, 'WEI SHU WU', 46, 57);
  p(46, 67, 14, 2, '#3f6fd0'); p(62, 67, 14, 2, '#3aa860'); p(78, 67, 10, 2, '#d0503a');
}

// --- Versus fighter -------------------------------------------------------------------
export function drawVersus(g, t, W = 96, H = 72) {
  const p = P(g);
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#2a0f3a'); sky.addColorStop(0.7, '#c2483a'); sky.addColorStop(1, '#ffb45a');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 3; i++) { p(12 + i * 30, 26 - i * 2, 20, 26, '#3a1430'); p(10 + i * 30, 24 - i * 2, 24, 3, '#1c0a1c'); } // temple gates
  p(0, 54, W, 18, '#1a0d16'); for (let i = 0; i < 8; i++) p(i * 13, 54, 1, 18, '#2c1826');
  const f = Math.floor(t * 6) % 6, hit = f === 3;
  const fighter = (x, dir, body, belt, punch) => {
    const by = 34 - (Math.floor(t * 3 + (dir > 0 ? 0 : 1)) % 2);
    p(x + 2, by, 5, 5, '#f4d9b0'); p(x + 1, by - 1, 7, 2, '#10101c');
    p(x, by + 5, 9, 9, body); p(x, by + 10, 9, 2, belt);
    p(x + 1, by + 14, 3, 6, body); p(x + 5, by + 14, 3, 6, body);
    if (punch) p(dir > 0 ? x + 9 : x - 7, by + 6, 7, 3, '#f4d9b0'); else p(dir > 0 ? x + 8 : x - 2, by + 7, 3, 4, '#f4d9b0');
  };
  fighter(30 + (f > 1 && f < 4 ? 4 : 0), 1, '#e9e4d8', '#10101c', f === 2 || f === 3);
  fighter(56 + (hit ? 3 : 0), -1, '#3b62c4', '#ffd23f', f === 5);
  if (hit) { p(50, 38, 5, 5, '#fff6c8'); p(48, 40, 9, 1, '#ffd23f'); p(52, 36, 1, 9, '#ffd23f'); }
  // health bars + timer
  const h1 = 30 - (Math.floor(t * 0.8) % 12), h2 = 30 - (Math.floor(t * 1.5) % 26);
  p(4, 4, 32, 5, '#10101c'); p(5, 5, h1, 3, '#ffd23f'); p(60, 4, 32, 5, '#10101c'); p(61 + (30 - h2), 5, h2, 3, '#ff5a4a');
  text(g, String(99 - (Math.floor(t) % 60)).padStart(2, '0'), 43, 2);
  text(g, '1P', 4, 11, '#fff'); text(g, '2P', 82, 11, '#fff');
  if (Math.floor(t * 2) % 8 === 0) text(g, 'FIGHT!', 34, 20, '#fff6c8');
}

// --- Pacific naval shooter ------------------------------------------------------------
export function drawNaval(g, t, W = 96, H = 72) {
  const p = P(g);
  p(0, 0, W, H, '#0e3a5c');
  for (let i = 0; i < 26; i++) { const x = (i * 37) % W, y = ((i * 23 + t * 22) % (H + 8)) - 4; p(x, y, 4, 1, '#1d5d86'); }
  const iy = ((t * 10) % 140) - 30; // an island drifting by
  p(8, iy, 22, 12, '#2f7a4a'); p(11, iy + 2, 16, 8, '#3f9a5a'); p(6, iy + 3, 26, 6, '#d9c58a'); p(11, iy + 2, 16, 8, '#3f9a5a');
  const sx = 44 + Math.sin(t * 1.3) * 24;
  // player ship
  p(sx, 52, 7, 14, '#9aa4ae'); p(sx + 1, 49, 5, 3, '#9aa4ae'); p(sx + 2, 46, 3, 3, '#9aa4ae'); p(sx + 2, 56, 3, 5, '#5c6670'); p(sx + 3, 53, 1, 3, '#10101c');
  p(sx + 1, 66, 5, 2 + (Math.floor(t * 10) % 2), '#d8f0ff');
  for (let i = 0; i < 4; i++) { const by = 44 - ((t * 60 + i * 14) % 56); p(sx + 3, by, 1, 4, '#fff6c8'); }
  // enemy aircraft
  for (let i = 0; i < 3; i++) {
    const ey = ((t * 26 + i * 31) % 90) - 12, ex = 14 + i * 30 + Math.sin(t * 2 + i * 2) * 8;
    p(ex + 3, ey, 2, 8, '#2c4a2e'); p(ex, ey + 2, 8, 2, '#3c6a3e'); p(ex + 2, ey + 7, 4, 1, '#3c6a3e'); p(ex + 3, ey + 2, 2, 2, '#e0352f');
  }
  const b = (t * 0.7) % 1; if (b < 0.35) { const r = 2 + b * 16; g.strokeStyle = '#ffd23f'; g.lineWidth = 2; g.beginPath(); g.arc(70, 22, r, 0, 7); g.stroke(); p(69, 21, 3, 3, '#fff6c8'); }
  text(g, 'SCORE ' + String(Math.floor(t * 53) % 100000).padStart(5, '0'), 3, 2);
  for (let i = 0; i < 3; i++) p(84 + i * 4, 3, 3, 5, '#9aa4ae');
}

// --- High-score table (attract mode) ---------------------------------------------------
const SCORES = [['HQS', 99990], ['LYN', 87650], ['TKG', 76400], ['EDO', 61200], ['MNG', 54800], ['YOU', 0]];
export function drawHighScores(g, t, W = 96, H = 72) {
  const p = P(g);
  p(0, 0, W, H, '#0a0a1e');
  for (let i = 0; i < 18; i++) { const x = (i * 29 + 7) % W, y = (i * 17 + 3) % H; if ((Math.floor(t * 2) + i) % 3) p(x, y, 1, 1, '#5a5aa0'); }
  const hue = (Math.floor(t * 4) % 3);
  text(g, 'HIGH SCORES', 20, 3, ['#ff3d81', '#35e0d0', '#ffd23f'][hue]);
  p(8, 13, 80, 1, '#35e0d0');
  SCORES.forEach(([name, score], i) => {
    const y = 17 + i * 8, you = name === 'YOU';
    if (you && Math.floor(t * 2.5) % 2) return;
    text(g, `${i + 1} ${name}`, 12, y, you ? '#ff3d81' : '#ffe9b8');
    text(g, you ? '-----' : String(score).padStart(5, '0'), 58, y, you ? '#ff3d81' : '#ffe9b8');
  });
  if (Math.floor(t * 2) % 2) text(g, 'PRESS START', 20, 64, '#fff');
}

// --- "Your game here": the empty cabinet waiting for the final project -----------------------
export function drawYourGame(g, t, W = 96, H = 72) {
  const p = P(g);
  p(0, 0, W, H, '#07121c');
  const scroll = Math.floor(t * 6) % 8;
  for (let x = -8 + scroll; x < W; x += 8) p(x, 0, 1, H, '#0f2a3a');
  for (let y = 0; y < H; y += 8) p(0, y, W, 1, '#0f2a3a');
  // a blueprint box with a question mark where the game will go
  g.strokeStyle = '#35e0d0'; g.lineWidth = 1; g.setLineDash([3, 2]); g.strokeRect(30.5, 22.5, 35, 26); g.setLineDash([]);
  const q = ['.###.', '#...#', '...#.', '..#..', '.....', '..#..'];
  const pulse = Math.floor(t * 2) % 2 ? '#fff6c8' : '#ffd23f';
  q.forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') p(40 + x * 3, 27 + y * 3, 3, 3, pulse); }));
  text(g, 'YOUR GAME', 24, 4, '#ff3d81');
  const msg = 'COMING SOON', n = Math.min(msg.length, Math.floor((t * 5) % (msg.length + 8)));
  text(g, msg.slice(0, n) + (Math.floor(t * 4) % 2 ? '_' : ''), 18, 52, '#35e0d0');
  text(g, 'FINAL PROJECT', 12, 62, '#ffe9b8');
}
