// LujiazuiTowers — the four Pudong landmarks as stylised silhouettes (about 1 unit = 5 m):
//   createShanghaiTower()        the twisting, tapering 632 m tower with its spiral notch
//   createFinancialCenter()      the "bottle opener": a square shaft carved to a blade with a trapezoid opening
//   createJinMao()               the tiered, pagoda-like tower with its crown and spire
//   createOrientalPearl()        the TV tower: three legs, three columns and the lit spheres
// Each is ONE draw call and shares the glass-and-light shader in LujiazuiGlass.js.
// Options: { material, height, ... } — every function returns a mesh standing on y = 0 with userData.top.
import { GlassBuilder, glassMaterial, rect, ngon, GLASS, LED, SOLID, LINE } from './LujiazuiGlass.js';

const lerp = (a, b, t) => a + (b - a) * t;

export function createShanghaiTower({ material = glassMaterial(), height = 126, radius = 8.6, twist = 2.1, tint = 0xbcd6ff, lit = 0.3 } = {}) {
  const gb = new GlassBuilder(), N = 30, LEVELS = 30, notch = 0.6;
  // a rounded triangle that turns and shrinks as it rises; one corner carries a V-shaped notch
  const ring = (t, y, r = 1, slant = 0) => Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2, turn = t * twist, R = lerp(radius, radius * 0.6, Math.pow(t, 0.85)) * r;
    let d = Math.abs(a - notch); d = Math.min(d, Math.PI * 2 - d);
    const rr = R * (0.88 + 0.12 * Math.cos(3 * (a - notch))) * (1 - 0.2 * Math.max(0, 1 - d / 0.2));
    return [Math.cos(-(a + turn)) * rr, y - slant * (0.5 - 0.5 * Math.cos(a - notch)), Math.sin(-(a + turn)) * rr];
  });
  const body = height * 0.93, rings = [];
  for (let k = 0; k <= LEVELS; k++) rings.push(ring(k / LEVELS, (k / LEVELS) * body));
  rings.push(ring(1.03, height, 0.96, height * 0.085)); // the open crown rises to a point beside the notch
  gb.loft(rings, { color: tint, lit, seed: 0.31, capColor: 0x2a3a58 });
  // the bright bands between the tower's nine zones, and the glowing crown
  for (let z = 1; z <= 8; z++) { const t = z / 9; gb.loft([ring(t, t * body - 0.22, 1.012), ring(t + 0.004, t * body + 0.22, 1.012)], { color: 0xdff0ff, mode: LINE, lit: 0.95, seed: z * 0.1, cap: false }); }
  gb.loft([ring(1, body, 1.01), ring(1.03, height + 0.05, 0.97, height * 0.085)], { color: 0xa8d4ff, mode: LED, lit: 0.8, seed: 0.2, cap: false });
  gb.box(0, 0, 0, radius * 3.1, 3.2, radius * 2.6, { color: 0xffd8a8, lit: 0.8, seed: 0.7 });                  // podium
  const mesh = gb.build(material, 'ShanghaiTower');
  mesh.userData.top = height;
  return mesh;
}

export function createFinancialCenter({ material = glassMaterial(), height = 98, half = 8.2, tint = 0x9fc2ff, lit = 0.22 } = {}) {
  const gb = new GlassBuilder(), h = half;
  const d = (t) => h * (1 - 0.93 * Math.pow(t, 1.7));                     // half-thickness of the blade at height t
  // the shaft: a square on its corner, with two corners shaved away more and more
  const hex = (t) => { const y = t * height, k = d(t); return [[h, y, 0], [h - k, y, k], [-(h - k), y, k], [-h, y, 0], [-(h - k), y, -k], [h - k, y, -k]]; };
  const T0 = 0.85, T1 = 0.955, rings = [];
  for (let k = 0; k <= 17; k++) rings.push(hex((k / 17) * T0));
  gb.loft(rings, { color: tint, lit, seed: 0.52 });
  // two legs either side of the opening (an upside-down trapezoid), then the bar across the top
  const open = (t) => lerp(3.0, 4.5, (t - T0) / (T1 - T0));
  for (const s of [-1, 1]) {
    const leg = (t) => { const y = t * height, k = d(t), w = open(t); return [[s * w, y, k], [s * (h - k), y, k], [s * h, y, 0], [s * (h - k), y, -k], [s * w, y, -k]]; };
    gb.loft([leg(T0), leg((T0 + T1) / 2), leg(T1)], { color: tint, lit: lit * 0.8, seed: 0.5 + s * 0.1, cap: false });
    // light lines down the two sharp edges and round the opening
    const edge = (t, r) => { const y = t * height; return [[s * (h + 0.05), y, r], [s * (h + 0.05) + s * r, y, 0], [s * (h + 0.05), y, -r]]; };
    gb.loft([edge(0.03, 0.14), edge(0.4, 0.14), edge(0.7, 0.14), edge(1, 0.14)], { color: 0xbfe0ff, mode: LINE, lit: 0.7, seed: 0.3, cap: false });
    gb.tube([s * open(T0), T0 * height, d(T0) + 0.05], [s * open(T1), T1 * height, d(T1) + 0.05], 0.16, 0.16, { color: 0xcfe8ff, mode: LINE, lit: 1, seed: 0.6 }, 4);
  }
  gb.loft([hex(T1), hex(1)], { color: tint, lit: lit * 0.6, seed: 0.9 });
  for (const t of [T0, T1]) gb.tube([-open(t), t * height, d(t) + 0.05], [open(t), t * height, d(t) + 0.05], 0.16, 0.16, { color: 0xcfe8ff, mode: LINE, lit: 1, seed: 0.6 }, 4);
  gb.box(0, 0, 0, h * 2.5, 2.6, h * 2.2, { color: 0xffe0b8, lit: 0.75, seed: 0.2 });                              // podium
  const mesh = gb.build(material, 'WorldFinancialCenter');
  mesh.userData.top = height;
  return mesh;
}

export function createJinMao({ material = glassMaterial(), height = 84, width = 10.8, tint = 0xffd9a2, lit = 0.6 } = {}) {
  const gb = new GlassBuilder();
  // thirteen tiers, each shorter than the one below — the rhythm of a pagoda
  const FLOORS = [16, 14, 12, 10, 8, 7, 6, 5, 4, 3, 2, 1, 1], total = FLOORS.reduce((a, b) => a + b, 0), body = height * 0.84;
  let y = 0, w = width;
  FLOORS.forEach((f, i) => {
    const h = (f / total) * body, lip = Math.min(0.55, h * 0.35), c = w * 0.16;
    gb.loft([rect(0, y, 0, w, w, c), rect(0, y + h - lip, 0, w, w, c)], { color: tint, lit, seed: 0.1 + i * 0.07, cap: false });
    gb.loft([rect(0, y + h - lip, 0, w, w, c), rect(0, y + h, 0, w + 0.75, w + 0.75, c * 1.05)], { color: 0xffe2a8, mode: LINE, lit: 0.62, seed: i * 0.13, capColor: 0x3a3020 }); // flaring lip, lit
    y += h;
    w -= i < 7 ? 0.3 : 0.62;
  });
  // crown: a stepped pinnacle and the spire
  const crown = height * 0.07;
  gb.loft([rect(0, y, 0, w, w, w * 0.2), rect(0, y + crown * 0.45, 0, w * 0.62, w * 0.62, w * 0.12), rect(0, y + crown, 0, w * 0.22, w * 0.22, w * 0.05)], { color: 0xfff0c8, mode: LED, lit: 0.85, seed: 0.9 });
  gb.tube([0, y + crown, 0], [0, height, 0], 0.26, 0.05, { color: 0xfff2d0, mode: LINE, lit: 0.9 }, 5);
  gb.box(0, 0, width * 0.9, width * 1.9, 3, width * 1.1, { color: 0xffd8a0, lit: 0.85, seed: 0.4 });           // podium
  const mesh = gb.build(material, 'JinMao');
  mesh.userData.top = height;
  return mesh;
}

export function createOrientalPearl({ material = glassMaterial(), height = 94, color = 0xff3fa8, lit = 1 } = {}) {
  const gb = new GlassBuilder(), k = height / 94;
  const CONCRETE = 0xcbb8e6, pearl = (y, r, seed, w = 16, hgt = 10) => gb.sphere(0, y * k, 0, r * k, { color, mode: LED, lit, seed }, w, hgt);
  gb.loft([ngon(0, 0, 0, 10 * k, 20), ngon(0, 2.4 * k, 0, 9.4 * k, 20)], { color: 0xffc9e6, lit: 0.85, seed: 0.3, capColor: 0x2a2038 }); // base hall
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6, cx = Math.cos(a), cz = Math.sin(a);
    gb.tube([cx * 2.5 * k, 0, cz * 2.5 * k], [cx * 2.5 * k, 57 * k, cz * 2.5 * k], 1.0 * k, 0.95 * k, { color: CONCRETE, mode: SOLID, lit: 0.55 }, 8);   // column
    const b = a + Math.PI / 3;
    gb.tube([Math.cos(b) * 13.5 * k, 0, Math.sin(b) * 13.5 * k], [Math.cos(b) * 2.6 * k, 16.5 * k, Math.sin(b) * 2.6 * k], 0.85 * k, 0.7 * k, { color: CONCRETE, mode: SOLID, lit: 0.5 }, 7); // slanting strut
  }
  pearl(19.5, 5.3, 0.0);
  for (let i = 0; i < 5; i++) pearl(28.5 + i * 4.6, 1.25, 0.15 + i * 0.12, 10, 6);   // the five small spheres
  pearl(58.5, 4.7, 0.5);
  gb.tube([0, 62 * k, 0], [0, 71 * k, 0], 1.3 * k, 1.0 * k, { color: CONCRETE, mode: SOLID, lit: 0.6 }, 8);
  pearl(71.5, 1.75, 0.8, 12, 8);
  gb.tube([0, 73 * k, 0], [0, 82 * k, 0], 0.55 * k, 0.3 * k, { color: 0xffd0f0, mode: LINE, lit: 0.55 }, 6);
  gb.tube([0, 82 * k, 0], [0, height, 0], 0.26 * k, 0.05 * k, { color: 0xff8090, mode: LINE, lit: 0.8 }, 5);
  // rings of light round the two big spheres
  for (const [y, r] of [[19.5, 5.42], [58.5, 4.82]]) gb.loft([ngon(0, (y - 0.14) * k, 0, r * k, 24), ngon(0, (y + 0.14) * k, 0, r * k, 24)], { color: 0xfff0ff, mode: LINE, lit: 0.9, cap: false });
  const mesh = gb.build(material, 'OrientalPearl');
  mesh.userData.top = height;
  return mesh;
}
