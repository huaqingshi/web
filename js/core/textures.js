// Procedural textures. Every texture on the site is painted here onto a <canvas> at load time —
// there are no image files. Results are cached by key so scenes can share them.
import * as THREE from 'three';
import { makeRng, fbm2, noise2 } from './rng.js';

const cache = new Map();

export function cached(key, make) {
  if (!cache.has(key)) {
    const tex = make();
    tex.userData.cached = true; // the stage will not dispose cached textures when a scene unloads
    cache.set(key, tex);
  }
  return cache.get(key);
}

export function makeCanvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

export function canvasTexture(canvas, { repeat = [1, 1], srgb = true, wrap = true, filter = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  if (wrap) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 8; // keeps ground and wall textures crisp at shallow angles
  if (!filter) { tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; }
  return tex;
}

const css = (hex) => '#' + new THREE.Color(hex).getHexString();
const shade = (hex, k) => { // k > 1 lighter, k < 1 darker
  const c = new THREE.Color(hex);
  c.r = Math.min(1, c.r * k); c.g = Math.min(1, c.g * k); c.b = Math.min(1, c.b * k);
  return '#' + c.getHexString();
};

// Sprinkle per-pixel grain over a canvas (cheap way to kill the "flat fill" look).
function grain(ctx, w, h, amount = 18, seed = 7, scale = 0) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const rng = makeRng(seed);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      let n = (rng() - 0.5) * amount;
      if (scale) n += (fbm2(x / scale, y / scale, { octaves: 3, seed, period: Math.round(w / scale) }) - 0.5) * amount * 2.4;
      d[i] += n; d[i + 1] += n; d[i + 2] += n;
    }
  }
  ctx.putImageData(img, 0, 0);
}

// --- Utility textures -------------------------------------------------------

// Tileable cloudy noise, white with noise in the alpha/red channels. Used by mist and smoke.
export function noiseTexture(size = 256, seed = 3) {
  return cached(`noise:${size}:${seed}`, () => {
    const c = makeCanvas(size);
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(size, size);
    const period = 4;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const n = fbm2((x / size) * period, (y / size) * period, { octaves: 5, seed, period });
        const v = Math.max(0, Math.min(255, (n - 0.25) * 1.9 * 255));
        const i = (y * size + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return canvasTexture(c, { srgb: false });
  });
}

// Soft round dot: glows, embers, lantern halos.
export function glowTexture() {
  return cached('glow', () => {
    const c = makeCanvas(128);
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.18, 'rgba(255,255,255,.62)');
    g.addColorStop(0.45, 'rgba(255,255,255,.16)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return canvasTexture(c, { wrap: false });
  });
}

// --- Material textures ------------------------------------------------------

// Running-bond brick or dressed stone blocks.
export function brickTexture({ color = 0x8d8677, mortar = 0x4a463f, rows = 8, cols = 4, variation = 0.16, seed = 11, size = 256 } = {}) {
  return cached(`brick:${color}:${mortar}:${rows}:${cols}:${variation}:${seed}`, () => {
    const c = makeCanvas(size);
    const ctx = c.getContext('2d');
    const rng = makeRng(seed);
    ctx.fillStyle = css(mortar);
    ctx.fillRect(0, 0, size, size);
    const bh = size / rows, bw = size / cols, gap = Math.max(1.5, size / 160);
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * bw * 0.5;
      for (let k = -1; k <= cols; k++) {
        ctx.fillStyle = shade(color, 1 + (rng() - 0.5) * 2 * variation);
        ctx.fillRect(k * bw + off + gap / 2, r * bh + gap / 2, bw - gap, bh - gap);
        ctx.fillStyle = 'rgba(255,255,255,.07)';
        ctx.fillRect(k * bw + off + gap / 2, r * bh + gap / 2, bw - gap, 1.5);
      }
    }
    grain(ctx, size, size, 16, seed, 24);
    return canvasTexture(c);
  });
}

// Glazed or clay roof tiles: half-round rows running down the slope.
export function roofTileTexture({ color = 0x3d4a52, rows = 8, courses = 6, seed = 5, size = 256 } = {}) {
  return cached(`roof:${color}:${rows}:${courses}:${seed}`, () => {
    const c = makeCanvas(size);
    const ctx = c.getContext('2d');
    const rw = size / rows;
    for (let i = 0; i < rows; i++) {
      const g = ctx.createLinearGradient(i * rw, 0, (i + 1) * rw, 0);
      g.addColorStop(0, shade(color, 0.42));
      g.addColorStop(0.3, shade(color, 1.05));
      g.addColorStop(0.5, shade(color, 1.4));
      g.addColorStop(0.7, shade(color, 1.0));
      g.addColorStop(1, shade(color, 0.42));
      ctx.fillStyle = g;
      ctx.fillRect(i * rw, 0, rw + 1, size);
    }
    const ch = size / courses;
    for (let j = 0; j < courses; j++) {
      ctx.fillStyle = 'rgba(0,0,0,.28)';
      ctx.fillRect(0, j * ch, size, 2);
      ctx.fillStyle = 'rgba(255,255,255,.08)';
      ctx.fillRect(0, j * ch + 2, size, 1.5);
    }
    grain(ctx, size, size, 14, seed, 20);
    return canvasTexture(c);
  });
}

// Timber with long grain.
export function woodTexture({ color = 0x6b4a32, seed = 9, size = 256, planks = 4 } = {}) {
  return cached(`wood:${color}:${seed}:${planks}`, () => {
    const c = makeCanvas(size);
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(size, size);
    const base = new THREE.Color(color).convertLinearToSRGB();
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const g = fbm2(x / 90, y / 6, { octaves: 4, seed, period: 0 });
        const ring = 0.5 + 0.5 * Math.sin((y + g * 30) * 0.5);
        const k = 0.72 + g * 0.42 + ring * 0.08;
        const i = (y * size + x) * 4;
        img.data[i] = Math.min(255, base.r * 255 * k);
        img.data[i + 1] = Math.min(255, base.g * 255 * k);
        img.data[i + 2] = Math.min(255, base.b * 255 * k);
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    if (planks > 1) {
      ctx.fillStyle = 'rgba(0,0,0,.35)';
      for (let p = 0; p < planks; p++) ctx.fillRect(0, (p * size) / planks, size, 2);
    }
    return canvasTexture(c);
  });
}

// Plaster, earth, sand, lacquer: a flat colour broken up with soft blotches.
export function mottledTexture({ color = 0xb9ad98, contrast = 0.22, scale = 5, seed = 13, size = 256, streaks = 0 } = {}) {
  return cached(`mottle:${color}:${contrast}:${scale}:${seed}:${streaks}`, () => {
    const c = makeCanvas(size);
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(size, size);
    const base = new THREE.Color(color).convertLinearToSRGB();
    const rng = makeRng(seed);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        let n = fbm2((x / size) * scale, (y / size) * scale, { octaves: 5, seed, period: scale });
        if (streaks) n = n * (1 - streaks) + noise2((x / size) * 2, (y / size) * 48, seed + 3, 0) * streaks;
        const k = 1 + (n - 0.5) * 2 * contrast + (rng() - 0.5) * 0.05;
        const i = (y * size + x) * 4;
        img.data[i] = Math.min(255, base.r * 255 * k);
        img.data[i + 1] = Math.min(255, base.g * 255 * k);
        img.data[i + 2] = Math.min(255, base.b * 255 * k);
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return canvasTexture(c);
  });
}

// Text painted to a texture (signs, plaques, banners). Not cached by default: pass a key to share.
export function textTexture(text, {
  width = 256, height = 128, font = '700 72px "Noto Serif SC","Songti SC","SimSun","Yu Mincho",serif',
  color = '#f4e9d0', background = null, glow = null, border = null, vertical = false, padding = 12,
} = {}) {
  const c = makeCanvas(width, height);
  const ctx = c.getContext('2d');
  if (background) { ctx.fillStyle = background; ctx.fillRect(0, 0, width, height); }
  if (border) { ctx.strokeStyle = border; ctx.lineWidth = 6; ctx.strokeRect(6, 6, width - 12, height - 12); }
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 18; }
  ctx.fillStyle = color;
  const chars = vertical ? [...text] : [text];
  if (vertical) {
    const step = (height - padding * 2) / chars.length;
    chars.forEach((ch, i) => ctx.fillText(ch, width / 2, padding + step * (i + 0.5)));
    if (glow) chars.forEach((ch, i) => ctx.fillText(ch, width / 2, padding + step * (i + 0.5)));
  } else {
    ctx.fillText(text, width / 2, height / 2, width - padding * 2);
    if (glow) ctx.fillText(text, width / 2, height / 2, width - padding * 2);
  }
  return canvasTexture(c, { wrap: false });
}
