// Sound — background music and the sounds of each place, all made in code with the Web Audio API.
// There are no audio files: instruments are synthesised (plucked strings, flutes, bowed strings, bells,
// drums), the music is composed as it plays from a scale and a few rules, and wind, water, fire, birds
// and crowds are shaped noise.
//
// Each scene describes its own sound in a `sound` block (all parts optional — see README, "Sound"):
//
//   sound: {
//     music: {
//       root: 50,            the keynote as a MIDI number (48 = C3, 50 = D3, 52 = E3, 55 = G3, 57 = A3 …)
//       scale: 'gong',       one of SCALES below
//       tempo: 52,           beats per minute (four beats to a bar)
//       pad: 'strings',      the held chords underneath: 'strings' | 'air' | 'glass' | 'warm' | false
//       lead: 'guzheng',     the instrument that plays the melody: one of INSTRUMENTS below, or false
//       answer: 'xiao',      a second instrument that sometimes replies to the first
//       density: 0.6,        0 … 1: how much of the time someone is playing
//       style: 'phrase',     'phrase' = sparse melodic phrases · 'arp' = broken chords in a steady pulse
//       drum: 'taiko',       'taiko' | 'march' | 'heartbeat' | 'hand' | false
//       bell: 'bonsho',      a bell tolled now and then: 'bonsho' | 'bianzhong' | 'chime' | false
//       bellEvery: 8,        … every so many bars
//       level: 1,            overall loudness of the music in this scene
//     },
//     ambience: { wind: 0.4, birds: 0.3 },   the place itself: each 0 … 1. See AMBIENCE below for the names.
//     steps: 'stone',        the sound of your feet in walk mode: 'stone' | 'wood' | 'grass' | 'snow' | 'water' | 'soft'
//   }
//   sound: false             → silence in this scene
//
// Nothing plays until the visitor turns sound on (browsers do not allow it earlier anyway).

export const SCALES = {
  gong: [0, 2, 4, 7, 9],          // 宫 — Chinese major pentatonic: open, bright
  zhi: [0, 2, 5, 7, 9],           // 徵 — pentatonic without a third: calm, floating
  shang: [0, 2, 5, 7, 10],        // 商 — pentatonic, slightly austere
  yu: [0, 3, 5, 7, 10],           // 羽 — Chinese minor pentatonic: grave
  yo: [0, 2, 5, 7, 9],            // 陽 — Japanese folk scale: sunny
  in: [0, 1, 5, 7, 8],            // 陰 — the koto and shakuhachi scale (miyako-bushi): dark, tense
  hirajoshi: [0, 2, 3, 7, 8],     // 平調子 — koto tuning: wistful
  gyemyeon: [0, 3, 5, 7, 10],     // 계면조 — Korean, sorrowful
  pyeong: [0, 2, 5, 7, 9],        // 평조 — Korean, serene
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  major: [0, 2, 4, 5, 7, 9, 11],
};

// name → how the voice is built. `level` balances the instruments against each other.
export const INSTRUMENTS = {
  // plucked strings (a vibrating-string model). t60 = seconds a note rings; bright = how hard the pluck
  guzheng: { kind: 'pluck', bright: 0.7, t60: 4.5, pick: 0.13, bend: 0.3, gliss: 0.18, level: 0.7 },
  guqin: { kind: 'pluck', bright: 0.28, t60: 6, pick: 0.3, bend: 0.55, level: 0.85, octave: -1 },
  pipa: { kind: 'pluck', bright: 0.95, t60: 1.5, pick: 0.08, tremolo: 0.55, level: 0.7 },
  koto: { kind: 'pluck', bright: 0.85, t60: 3.2, pick: 0.1, bend: 0.3, level: 0.7 },
  shamisen: { kind: 'pluck', bright: 1, t60: 1.1, pick: 0.06, snap: 0.5, level: 0.68 },
  gayageum: { kind: 'pluck', bright: 0.5, t60: 3.4, pick: 0.2, wobble: 0.6, level: 0.75 },
  banjo: { kind: 'pluck', bright: 1, t60: 0.9, pick: 0.05, level: 0.68 },
  harp: { kind: 'pluck', bright: 0.42, t60: 4, pick: 0.35, level: 0.7 },
  // flutes. breath = how much air you hear (keep it small: more soon sounds like wind); scoop = semitones the note slides up from at its start
  dizi: { kind: 'flute', breath: 0.025, bright: 0.6, attack: 0.05, vibrato: 0.007, level: 0.24 },
  xiao: { kind: 'flute', breath: 0.045, bright: 0.15, attack: 0.14, vibrato: 0.005, level: 0.27 },
  shakuhachi: { kind: 'flute', breath: 0.08, bright: 0.25, attack: 0.1, scoop: 1.2, vibrato: 0.009, level: 0.26 },
  daegeum: { kind: 'flute', breath: 0.06, bright: 0.4, attack: 0.12, vibrato: 0.014, vibRate: 4.2, level: 0.24 },
  xun: { kind: 'flute', breath: 0.05, bright: 0, attack: 0.2, vibrato: 0.004, level: 0.31 },
  // bowed strings
  erhu: { kind: 'bowed', level: 0.26 },
  cello: { kind: 'bowed', level: 0.3, octave: -1, dark: true },
  // struck metal and keys
  bianzhong: { kind: 'bell', set: 'bianzhong', level: 0.5 },
  celesta: { kind: 'bell', set: 'glass', level: 0.4 },
  piano: { kind: 'keys', level: 0.4 },
  chip: { kind: 'chip', level: 0.09 },      // a square wave, as in an arcade machine
};

// partials of each bell: [frequency ratio, loudness, seconds to die away]
const BELLS = {
  bonsho: [[0.5, 0.6, 9], [1, 1, 7], [1.004, 0.5, 7], [1.48, 0.34, 4], [2, 0.3, 3], [2.63, 0.17, 2], [3.4, 0.08, 1.2]],
  bianzhong: [[1, 1, 2.4], [1.2, 0.26, 1.3], [2, 0.5, 1.6], [2.99, 0.28, 0.9], [4.2, 0.14, 0.5]],
  chime: [[1, 1, 1.8], [2.76, 0.4, 0.9], [5.4, 0.18, 0.4]],
  glass: [[1, 1, 1.5], [4, 0.2, 0.35], [6.3, 0.06, 0.2]],
};

// The chords under the music, as steps of the scale, where the usual pattern would give a harsh chord in that scale.
const PROGRESSIONS = { in: [0, 3, 0, 2], hirajoshi: [0, 3, 0, 1], dorian: [0, 3, 6, 4] };

const MUSIC_DEFAULTS = {
  root: 50, scale: 'gong', tempo: 52, pad: 'strings', lead: 'guzheng', answer: null, density: 0.6, style: 'phrase',
  drum: null, bell: null, bellEvery: 8, prog: null, chordBars: 2, drone: 1, level: 1,
};

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rngFrom = (seed) => { // small repeatable random-number generator
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
};
const hashText = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

// ---------------------------------------------------------------------------------------------
// Raw materials shared by everything on one audio context: noise, a click, and a room to play in.
function materials(ctx) {
  const sr = ctx.sampleRate, rng = rngFrom(12345);
  const white = ctx.createBuffer(1, sr * 2, sr), pink = ctx.createBuffer(1, sr * 5, sr), brown = ctx.createBuffer(1, sr * 4, sr);
  { const d = white.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rng() * 2 - 1; }
  { // pink noise: equal energy per octave (Paul Kellet's filter)
    const d = pink.getChannelData(0); let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < d.length; i++) {
      const w = rng() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
    }
  }
  { const d = brown.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { v = (v + (rng() * 2 - 1) * 0.02) / 1.02; d[i] = v * 3.5; } }
  // a tiny burst, for crackles, clicks and footfalls
  const click = ctx.createBuffer(1, Math.floor(sr * 0.03), sr);
  { const d = click.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (rng() * 2 - 1) * Math.exp(-i / (sr * 0.004)); }
  // the room: a few seconds of fading noise, duller as it fades (used as the reverberation of every scene)
  const seconds = 3.4, room = ctx.createBuffer(2, Math.floor(sr * seconds), sr);
  for (let c = 0; c < 2; c++) {
    const d = room.getChannelData(c); let lp = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / sr, k = 0.55 * Math.exp(-t * 1.6) + 0.06;       // high notes die first
      lp += ((rng() * 2 - 1) - lp) * k;
      d[i] = lp * Math.exp(-t * 2.1) * (t < 0.012 ? t / 0.012 : 1);
    }
  }
  return { white, pink, brown, click, room, strings: new Map() };
}

// One plucked string, worked out sample by sample (the Karplus–Strong method): a burst of noise goes
// round and round a short delay, losing a little brightness each time, exactly as a real string does.
function pluckedString(ctx, mat, midi, { bright = 0.6, t60 = 3, pick = 0.15 }) {
  const key = `${midi}:${bright}:${t60}:${pick}`;
  if (mat.strings.has(key)) return mat.strings.get(key);
  const sr = ctx.sampleRate, freq = mtof(midi), N = Math.max(2, Math.round(sr / freq));
  const seconds = clamp(t60 * 1.1, 0.8, 5), len = Math.floor(sr * seconds);
  const buf = ctx.createBuffer(1, len, sr), d = buf.getChannelData(0), rng = rngFrom(midi * 977 + 13);
  const ex = new Float32Array(N); let lp = 0, mean = 0;
  for (let i = 0; i < N; i++) { lp += ((rng() * 2 - 1) - lp) * (0.12 + bright * 0.88); ex[i] = lp; }
  const off = Math.max(1, Math.round(N * pick));                  // where along the string it is plucked
  for (let i = 0; i < N; i++) { d[i] = ex[i] - ex[(i + off) % N] * 0.85; mean += d[i]; }
  mean /= N; for (let i = 0; i < N; i++) d[i] -= mean;
  const keep = Math.pow(10, -3 / (t60 * freq));                   // loss per trip round the string
  d[N] = keep * d[0];
  for (let i = N + 1; i < len; i++) d[i] = keep * 0.5 * (d[i - N] + d[i - N - 1]);
  let peak = 0; for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(d[i]));
  const fade = Math.floor(sr * 0.08);
  for (let i = 0; i < len; i++) d[i] = (d[i] / (peak || 1)) * 0.9 * (i > len - fade ? (len - i) / fade : 1);
  const out = { buf, rate: (freq * (N + 0.5)) / sr };             // play at this speed to be exactly in tune
  mat.strings.set(key, out);
  return out;
}

// ---------------------------------------------------------------------------------------------
// A Score is the sound of one scene on one audio context: it builds the lasting layers when it starts
// and is then asked, a second or two ahead, to schedule whatever comes next.
export class Score {
  constructor(ctx, out, config = {}, { seed = 1, mat = materials(ctx) } = {}) {
    this.ctx = ctx; this.mat = mat; this.rng = rngFrom(seed);
    this.cfg = config;
    this.m = config.music === false ? null : { ...MUSIC_DEFAULTS, ...(config.music || {}) };
    this.amb = config.ambience || {};
    this.nodes = [];                                            // everything that sounds until stopped
    this.events = [];                                           // things that recur: { next, run(t) → seconds to the next }
    this.bus = ctx.createGain(); this.bus.connect(out);
    this.musicBus = ctx.createGain(); this.musicBus.gain.value = 0.9 * (this.m?.level ?? 1); this.musicBus.connect(this.bus);
    this.ambBus = ctx.createGain(); this.ambBus.gain.value = 1.5 * (config.ambienceLevel ?? 1); this.ambBus.connect(this.bus);
    const room = ctx.createConvolver(); room.buffer = mat.room;
    this.room = ctx.createGain(); this.room.connect(room);
    const wet = ctx.createGain(); wet.gain.value = 0.6; room.connect(wet); wet.connect(this.bus);
    this.started = false;
  }

  // --- small helpers ---------------------------------------------------------------------------
  pick(list) { return list[Math.floor(this.rng() * list.length)]; }
  between(a, b) { return a + (b - a) * this.rng(); }
  /** A gain → pan → (dry + room) chain for one voice. Returns the gain node to connect into. */
  voice(dest, pan = 0, send = 0.4) {
    const g = this.ctx.createGain();
    let last = g;
    if (this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); last = p; }
    last.connect(dest);
    if (send > 0) { const s = this.ctx.createGain(); s.gain.value = send; last.connect(s); s.connect(this.room); }
    return g;
  }
  noise(kind = 'white', rate = 1) {
    const s = this.ctx.createBufferSource(); s.buffer = this.mat[kind]; s.loop = true; s.playbackRate.value = rate;
    s.loopStart = 0; s.loopEnd = s.buffer.duration;
    return s;
  }
  filter(type, freq, q = 0.7) {
    const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    try { f.frequency.automationRate = 'k-rate'; } catch { /* older browsers */ }   // slow sweeps only: far cheaper
    return f;
  }
  /** A slow wobble added to an audio parameter. */
  lfo(rate, depth, param, t, phase = 0) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.frequency.value = rate; g.gain.value = depth; o.connect(g); g.connect(param);
    o.start(t + phase); this.nodes.push(o);
    return o;
  }
  keep(...sources) { for (const s of sources) this.nodes.push(s); }
  every(first, run) { this.events.push({ next: first, run }); }
  /** Scale step → MIDI note. Step 0 is the keynote; steps run up the scale and on into the next octave. */
  note(step, octave = 0) {
    const sc = SCALES[this.m.scale] || SCALES.gong, n = sc.length, o = Math.floor(step / n);
    return this.m.root + 12 * (o + octave) + sc[((step % n) + n) % n];
  }

  // --- instruments -------------------------------------------------------------------------------
  /** Play one note. `inst` is an entry of INSTRUMENTS. Returns nothing; everything is scheduled. */
  play(inst, t, midi, dur, vel = 0.7, { pan = 0, prev = null } = {}) {
    const def = typeof inst === 'string' ? INSTRUMENTS[inst] : inst;
    if (!def) return;
    midi += 12 * (def.octave || 0);
    const level = def.level * vel;
    switch (def.kind) {
      case 'pluck': return this._pluck(def, t, midi, dur, level, pan);
      case 'flute': return this._flute(def, t, midi, dur, level, pan);
      case 'bowed': return this._bowed(def, t, midi, dur, level, pan, prev == null ? null : prev + 12 * (def.octave || 0));
      case 'bell': return this.bell(def.set, t, midi, level, pan);
      case 'keys': return this._keys(t, midi, dur, level, pan);
      case 'chip': return this._chip(t, midi, dur, level, pan);
      default:
    }
  }

  _pluck(def, t, midi, dur, level, pan) {
    const ctx = this.ctx, { buf, rate } = pluckedString(ctx, this.mat, midi, def);
    const s = ctx.createBufferSource(); s.buffer = buf;
    const bend = def.bend && this.rng() < def.bend && dur > 0.5;   // press the string: the note slides up into tune
    if (bend) { s.playbackRate.setValueAtTime(rate * Math.pow(2, -this.pick([1, 2, 2]) / 12), t); s.playbackRate.exponentialRampToValueAtTime(rate, t + this.between(0.09, 0.2)); }
    else s.playbackRate.setValueAtTime(rate, t);
    if (def.wobble && dur > 0.8) {                                 // the deep, slow vibrato of the gayageum
      const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 4.6; g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(rate * 0.012 * def.wobble, t + 0.5);
      o.connect(g); g.connect(s.playbackRate); o.start(t); o.stop(t + buf.duration / rate + 0.1);
    }
    const v = this.voice(this.musicBus, pan, 0.45);
    v.gain.setValueAtTime(level, t);
    const ring = Math.max(dur, 0.3) + def.t60 * 0.6;
    v.gain.setTargetAtTime(0, t + ring, 0.25);
    s.connect(v); s.start(t); s.stop(t + Math.min(buf.duration / rate, ring + 1.5));
    if (def.snap) this.tick(t, 1800, level * def.snap * 0.5, pan, this.musicBus);   // the plectrum striking the skin
  }

  _flute(def, t, midi, dur, level, pan) {
    const ctx = this.ctx, f = mtof(midi), a = def.attack, end = t + Math.max(dur, a + 0.1), stop = end + 0.6;
    const v = this.voice(this.musicBus, pan, 0.55);
    v.gain.setValueAtTime(0.0001, t);
    v.gain.linearRampToValueAtTime(level, t + a);
    v.gain.linearRampToValueAtTime(level * 0.82, t + a + 0.25);
    v.gain.setTargetAtTime(0, end, 0.12);
    // the tone: a soft wave, a little of the octave above, and the player's vibrato
    const o1 = ctx.createOscillator(); o1.type = 'triangle';
    const o2 = ctx.createOscillator(); o2.type = 'sine';
    const from = def.scoop ? f * Math.pow(2, -def.scoop / 12) : f;
    for (const [o, k] of [[o1, 1], [o2, 2]]) { o.frequency.setValueAtTime(from * k, t); o.frequency.exponentialRampToValueAtTime(f * k, t + (def.scoop ? 0.11 : 0.01)); }
    const vib = ctx.createOscillator(), vg = ctx.createGain();
    vib.frequency.value = (def.vibRate || 5.2) * this.between(0.93, 1.07);
    vg.gain.value = 0; vg.gain.setValueAtTime(0, t + 0.2); vg.gain.linearRampToValueAtTime(f * def.vibrato, t + 0.7);
    vib.connect(vg); vg.connect(o1.frequency);
    const vg2 = ctx.createGain(); vg2.gain.value = 2; vg.connect(vg2); vg2.connect(o2.frequency);
    const lp = this.filter('lowpass', f * (2.2 + def.bright * 3), 0.6);
    const g2 = ctx.createGain(); g2.gain.value = 0.1 + def.bright * 0.25;
    o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(v);
    // the breath: air through a narrow band around the note, strongest as the note starts
    const n = this.noise('white', this.between(0.9, 1.1)), bp = this.filter('bandpass', Math.max(900, f * 2), 0.9), ng = ctx.createGain();
    ng.gain.setValueAtTime(def.breath * 1.4, t); ng.gain.setTargetAtTime(def.breath, t + 0.03, 0.06);
    n.connect(bp); bp.connect(ng); ng.connect(v);
    for (const s of [o1, o2, vib, n]) { s.start(t); s.stop(stop); }
  }

  _bowed(def, t, midi, dur, level, pan, prev) {
    const ctx = this.ctx, f = mtof(midi), end = t + Math.max(dur, 0.3), stop = end + 0.7;
    const v = this.voice(this.musicBus, pan, 0.5);
    v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(level, t + 0.11); v.gain.linearRampToValueAtTime(level * 0.85, t + 0.4);
    v.gain.setTargetAtTime(0, end, 0.14);
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    const glide = prev != null && Math.abs(prev - midi) <= 7 && prev !== midi;   // slide the finger from the last note
    o.frequency.setValueAtTime(glide ? mtof(prev) : f, t); o.frequency.exponentialRampToValueAtTime(f, t + (glide ? 0.09 : 0.01));
    const vib = ctx.createOscillator(), vg = ctx.createGain();
    vib.frequency.value = this.between(5.2, 5.9); vg.gain.value = 0; vg.gain.setValueAtTime(0, t + 0.15); vg.gain.linearRampToValueAtTime(f * 0.009, t + 0.55);
    vib.connect(vg); vg.connect(o.frequency);
    // the body of the instrument: two resonances and a soft ceiling
    const lp = this.filter('lowpass', def.dark ? 1100 : 2600, 0.5);
    const b1 = this.filter('bandpass', def.dark ? 320 : 950, 2.4), b2 = this.filter('bandpass', def.dark ? 900 : 2300, 3.2);
    const g1 = ctx.createGain(), g2 = ctx.createGain(), g0 = ctx.createGain(); g1.gain.value = 1.3; g2.gain.value = 0.6; g0.gain.value = 0.45;
    o.connect(b1); b1.connect(g1); o.connect(b2); b2.connect(g2); o.connect(g0);
    for (const g of [g0, g1, g2]) g.connect(lp);
    lp.connect(v);
    for (const s of [o, vib]) { s.start(t); s.stop(stop); }
  }

  _keys(t, midi, dur, level, pan) {
    const ctx = this.ctx, f = mtof(midi), ring = clamp(2.8 - (midi - 48) * 0.03, 1, 3.2), stop = t + Math.max(dur, 0.2) + ring;
    const v = this.voice(this.musicBus, pan, 0.4);
    v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(level, t + 0.006); v.gain.setTargetAtTime(level * 0.35, t + 0.006, 0.18);
    v.gain.setTargetAtTime(0, t + Math.max(dur, 0.2), ring / 4);
    const lp = this.filter('lowpass', f * 6, 0.5); lp.frequency.setValueAtTime(Math.min(9000, f * 7), t); lp.frequency.setTargetAtTime(f * 2.2, t, 0.35);
    lp.connect(v);
    for (const [type, k, g, cents] of [['triangle', 1, 1, -3], ['triangle', 1, 0.6, 4], ['sine', 2, 0.28, 0], ['sine', 3, 0.08, 0]]) {
      const o = ctx.createOscillator(), og = ctx.createGain(); o.type = type; o.frequency.value = f * k; o.detune.value = cents; og.gain.value = g * 0.6;
      o.connect(og); og.connect(lp); o.start(t); o.stop(stop);
    }
  }

  _chip(t, midi, dur, level, pan) {
    const ctx = this.ctx, o = ctx.createOscillator(), lp = this.filter('lowpass', 3600, 0.5), v = this.voice(this.musicBus, pan, 0.25);
    o.type = 'square'; o.frequency.value = mtof(midi);
    v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(level, t + 0.004); v.gain.setValueAtTime(level, t + dur * 0.7); v.gain.setTargetAtTime(0, t + dur * 0.7, 0.03);
    o.connect(lp); lp.connect(v); o.start(t); o.stop(t + dur + 0.25);
  }

  /** A bell: several pure tones that are not quite in a harmonic series, each dying away at its own rate. */
  bell(set, t, midi, level = 0.3, pan = 0, dest = this.musicBus) {
    const ctx = this.ctx, f = mtof(midi), v = this.voice(dest, pan, 0.7);
    v.gain.value = level;
    let longest = 0;
    for (const [ratio, gain, secs] of BELLS[set] || BELLS.chime) {
      if (f * ratio > 12000) continue;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f * ratio;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain * 0.5, t + 0.004); g.gain.setTargetAtTime(0, t + 0.004, secs / 5);
      o.connect(g); g.connect(v); o.start(t); o.stop(t + secs * 1.3);
      longest = Math.max(longest, secs);
    }
    this.tick(t, clamp(f * 3, 600, 5000), level * 0.25, pan, dest);  // the stroke itself
  }

  /** A short tap: filtered click. Used for strokes, crackles, raindrops and footsteps. */
  tick(t, freq, level, pan = 0, dest = this.ambBus, { q = 1.2, rate = 1, send = 0.15, type = 'bandpass' } = {}) {
    const s = this.ctx.createBufferSource(); s.buffer = this.mat.click; s.playbackRate.value = rate;
    const f = this.filter(type, freq, q), g = this.ctx.createGain();
    g.gain.value = level;
    s.connect(f); f.connect(g); g.connect(this._side(dest, pan, send)); s.start(t);
  }

  /** One of three shared outlets (left, middle, right) into `dest`, so that many small sounds need few nodes. */
  _side(dest, pan, send) {
    const sides = (this._sides ||= new Map());
    if (!sides.has(dest)) sides.set(dest, [-0.6, 0, 0.6].map((p) => { const v = this.voice(dest, p, send); v.gain.value = 1; return v; }));
    return sides.get(dest)[pan < -0.25 ? 0 : pan > 0.25 ? 2 : 1];
  }

  /** A drum: a low tone that falls in pitch as it dies, plus the slap of the skin. */
  drum(t, vel = 0.7, { pitch = 62, ring = 0.8, slap = 0.5, pan = 0 } = {}) {
    const ctx = this.ctx, o = ctx.createOscillator(), v = this.voice(this.musicBus, pan, 0.5);
    o.frequency.setValueAtTime(pitch * 2.3, t); o.frequency.exponentialRampToValueAtTime(pitch, t + 0.11);
    v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(vel * 0.55, t + 0.004); v.gain.setTargetAtTime(0, t + 0.01, ring / 4);
    o.connect(v); o.start(t); o.stop(t + ring * 1.6);
    const n = ctx.createBufferSource(); n.buffer = this.mat.white; n.loop = true;
    const lp = this.filter('lowpass', 520 + slap * 900, 0.6), ng = ctx.createGain();
    ng.gain.setValueAtTime(vel * slap * 0.5, t); ng.gain.setTargetAtTime(0, t, 0.022);
    n.connect(lp); lp.connect(ng); ng.connect(v); n.start(t, this.rng()); n.stop(t + 0.25);
  }

  // --- the lasting layers ------------------------------------------------------------------------
  start(t0 = this.ctx.currentTime) {
    if (this.started) return;
    this.started = true;
    this.t0 = t0;
    this.bus.gain.setValueAtTime(0.0001, t0);
    this.bus.gain.linearRampToValueAtTime(1, t0 + 3);
    if (this.m) this._startMusic(t0);
    for (const [name, level] of Object.entries(this.amb)) {
      if (level > 0 && AMBIENCE[name]) AMBIENCE[name](this, level, t0);
    }
  }

  _startMusic(t0) {
    const m = this.m, ctx = this.ctx;
    this.beat = 60 / m.tempo; this.bar = this.beat * 4;
    const seven = (SCALES[m.scale] || SCALES.gong).length === 7;
    this.prog = m.prog || PROGRESSIONS[m.scale] || (seven ? [0, 5, 3, 4] : [0, 3, 0, 4]);
    // a drone: the keynote and its fifth, low and almost still
    if (m.drone) {
      const v = this.voice(this.musicBus, 0, 0.3);
      v.gain.setValueAtTime(0.0001, t0); v.gain.linearRampToValueAtTime(0.22 * m.drone, t0 + 6);
      const lp = this.filter('lowpass', 420, 0.5); lp.connect(v);
      for (const [semi, type, g] of [[-12, 'sine', 0.2], [-12, 'triangle', 0.07], [-5, 'sine', 0.085], [0, 'sine', 0.05]]) {
        let midi = m.root + semi; while (midi < 34) midi += 12;
        const o = ctx.createOscillator(), og = ctx.createGain(); o.type = type; o.frequency.value = mtof(midi); o.detune.value = this.between(-4, 4);
        og.gain.value = g; o.connect(og); og.connect(lp); o.start(t0); this.keep(o);
        this.lfo(this.between(0.04, 0.09), g * 0.35, og.gain, t0);
      }
    }
    this.barIndex = 0; this.pos = 2; this.rest = 1; this.lastNote = null;
    this.every(t0 + 1.5, (t) => { this._bar(t, this.barIndex++); return this.bar; });
  }

  /** Everything that happens in one bar of music. */
  _bar(t, i) {
    const m = this.m, cb = m.chordBars;
    const degree = this.prog[Math.floor(i / cb) % this.prog.length];
    this.chord = [degree, degree + 2, degree + 4];
    if (m.pad && i % cb === 0) this._pad(t, this.bar * cb, this.chord);
    if (m.bell && i % m.bellEvery === (m.bellEvery > 2 ? 2 : 0)) {
      const low = m.bell === 'bonsho';
      let midi = this.note(low ? 0 : this.pick(this.chord), low ? 0 : 1); if (low) while (midi > 50) midi -= 12;
      this.bell(m.bell, t + this.between(0, 0.05), midi, low ? 0.32 : 0.2, this.between(-0.3, 0.3));
    }
    if (m.drum) this._drums(t, i);
    if (!m.lead) return;
    if (m.style === 'arp') return this._arp(t, i);
    if (this.rest > 0) { this.rest--; return; }
    // a phrase: now and then the second instrument takes it instead
    const inst = m.answer && this.rng() < 0.32 ? m.answer : m.lead;
    const bars = this._phrase(t + this.pick([0, 0, this.beat, this.beat * 2]), inst);
    const gap = (1 - m.density) * 2.6;
    this.rest = Math.max(0, Math.round(bars - 1 + this.between(gap * 0.4, gap * 1.3)));
  }

  _pad(t, dur, chord) {
    const ctx = this.ctx, kind = this.m.pad, fade = Math.min(3.2, dur * 0.4), end = t + dur;
    const v = this.voice(this.musicBus, 0, 0.5);
    const top = { strings: 0.13, warm: 0.085, glass: 0.075, air: 0.09 }[kind] ?? 0.13;
    v.gain.setValueAtTime(0.0001, t - 0.05); v.gain.linearRampToValueAtTime(top, t + fade); v.gain.setValueAtTime(top, end); v.gain.linearRampToValueAtTime(0.0001, end + fade);
    const stop = end + fade + 0.2;
    const midis = chord.map((s, k) => { let n = this.note(s, 0); while (n > this.m.root + 16) n -= 12; return n + (k === 0 ? 0 : 0); });
    midis.push(midis[0] + 12);
    const lp = this.filter('lowpass', kind === 'glass' ? 2400 : kind === 'warm' ? 620 : kind === 'air' ? 1100 : 900, 0.6);
    lp.frequency.setValueAtTime(lp.frequency.value * 0.7, t); lp.frequency.linearRampToValueAtTime(lp.frequency.value * 1.25, t + dur * 0.55); lp.frequency.linearRampToValueAtTime(lp.frequency.value * 0.75, end + fade);
    lp.connect(v);
    for (const midi of midis) {
      const f = mtof(midi);
      const parts = kind === 'glass' ? [['sine', 1, 0.5, 0], ['sine', 2, 0.16, 3], ['sine', 3.01, 0.05, 0]]
        : kind === 'air' ? [['sine', 1, 0.3, -4], ['sine', 1, 0.3, 4], ['triangle', 2, 0.035, 0]]      // a soft, hollow, flute-like chord
        : kind === 'warm' ? [['triangle', 1, 0.5, -5], ['sawtooth', 1, 0.14, 6]]
          : [['sawtooth', 1, 0.3, -7], ['sawtooth', 1, 0.3, 7], ['sawtooth', 0.5, 0.12, 2]];
      for (const [type, k, g, cents] of parts) {
        const o = ctx.createOscillator(), og = ctx.createGain(); o.type = type; o.frequency.value = f * k; o.detune.value = cents + this.between(-2, 2); og.gain.value = g;
        o.connect(og); og.connect(lp); o.start(t - 0.05); o.stop(stop);
      }
    }
  }

  // Drums keep strict, simple time: nothing here is left to chance, so a stroke never comes as a surprise.
  _drums(t, i) {
    const b = this.beat, kind = this.m.drum;
    if (kind === 'taiko') {                                        // a great drum, far off: one stroke every fourth bar
      if (i % 4 === 0) this.drum(t, 0.5, { pitch: 52, ring: 1.4, slap: 0.3 });
    } else if (kind === 'march') {                                 // war drums: strong beat, weak beat
      this.drum(t, 0.5, { pitch: 52, ring: 1.1, slap: 0.35 }); this.drum(t + b * 2, 0.3, { pitch: 52, ring: 0.9, slap: 0.35 });
    } else if (kind === 'heartbeat') {                             // two soft strokes close together, every other bar
      if (i % 2 === 0) { this.drum(t, 0.45, { pitch: 46, ring: 0.9, slap: 0.2 }); this.drum(t + b * 0.75, 0.3, { pitch: 44, ring: 0.9, slap: 0.2 }); }
    } else if (kind === 'hand') {                                  // a small hand drum keeping light time
      for (const [at, vel, pitch] of [[0, 0.36, 150], [2, 0.28, 150], [3, 0.2, 210], [3.5, 0.17, 210]]) {
        this.drum(t + b * at, vel, { pitch, ring: 0.16, slap: 0.8, pan: pitch > 160 ? 0.25 : -0.2 });
      }
    }
  }

  /** A melodic phrase of a few notes that wanders by step and comes to rest on a note of the chord. Returns its length in bars. */
  _phrase(t, name) {
    const def = INSTRUMENTS[name]; if (!def) return 1;
    const b = this.beat, n = (SCALES[this.m.scale] || SCALES.gong).length;
    // A tune needs repetition to sound meant: most phrases bring back the last idea (same rhythm, same
    // shape, ending wherever the chord now asks), and only now and then is a new one invented.
    let motif = this.motif;
    if (!motif || motif.uses >= 3 || this.rng() < 0.3) {
      const rhythm = this.pick([[1, 1, 2], [0.5, 0.5, 1, 2], [1.5, 0.5, 1, 1, 4], [2, 2, 4], [1, 0.5, 0.5, 1, 1, 4], [1, 1, 1, 1, 0.5, 0.5, 3], [3, 1, 4], [0.5, 0.5, 0.5, 0.5, 2, 4]]);
      motif = this.motif = {
        rhythm, uses: 0, start: clamp(this.pos + this.pick([-2, -1, 0, 1, 2]), -2, n + 1),
        steps: rhythm.map(() => this.pick([-2, -1, -1, 1, 1, 1, 2, this.rng() < 0.5 ? 3 : -3])),
      };
    }
    motif.uses++;
    const rhythm = motif.rhythm;
    const pan = name === this.m.lead ? -0.2 : 0.25;                // each player keeps to one side
    let at = t, pos = motif.start;
    if (def.gliss && this.rng() < def.gliss) {                     // a sweep across the strings to begin
      const count = this.pick([5, 6, 7]);
      for (let k = 0; k < count; k++) this.play(def, at - (count - k) * 0.055, this.note(pos - count + k, 1), 0.3, 0.3 + k * 0.05, { pan });
    }
    rhythm.forEach((beats, k) => {
      const last = k === rhythm.length - 1, dur = beats * b;
      if (last) {                                                   // come to rest on the nearest note of the chord
        let best = pos, far = 99;
        for (let s = pos - 2; s <= pos + 2; s++) { const d = Math.abs(s - pos) + (this.chord.some((c) => ((s - c) % n + n) % n === 0) ? 0 : 9); if (d < far) { far = d; best = s; } }
        pos = best;
      }
      const midi = this.note(pos, 1), vel = (0.55 + 0.35 * Math.sin(((k + 1) / rhythm.length) * Math.PI)) * this.between(0.85, 1.05);
      const when = at + this.between(-0.012, 0.012);
      if (def.tremolo && beats >= 1.5 && this.rng() < def.tremolo) {  // the pipa's rolled note
        const count = Math.floor(Math.min(dur, 1.5) / 0.078);
        for (let j = 0; j < count; j++) this.play(def, when + j * 0.078, midi, j === count - 1 ? dur : 0.2, vel * (0.5 + 0.5 * Math.sin((j / count) * Math.PI)), { pan });
      } else this.play(def, when, midi, dur * (def.kind === 'pluck' ? 1 : 0.94), vel, { pan, prev: this.lastNote });
      this.lastNote = midi;
      at += dur;
      pos = clamp(pos + motif.steps[k], -2, n + 2);
      if (pos > n && this.rng() < 0.6) pos -= 2;                   // do not stay high for long
    });
    this.pos = pos;
    return Math.ceil((at - t) / this.bar);
  }

  /** Broken chords in a steady pulse, for the arcade and the modern skyline. */
  _arp(t, i) {
    const m = this.m, def = INSTRUMENTS[m.lead], b = this.beat;
    if (i % 4 === 0) this.playing = this.rng() < 0.35 + m.density * 0.6;
    if (!this.playing) return;
    const pattern = this.pick([[0, 1, 2, 1, 3, 2, 1, 2], [0, 2, 1, 2, 3, 2, 1, 2], [3, 2, 1, 0, 1, 2, 3, 2]]);
    const tones = [this.chord[0], this.chord[1], this.chord[2], this.chord[0] + (SCALES[m.scale] || SCALES.gong).length];
    const division = def.kind === 'chip' ? 0.5 : 1, count = Math.round(4 / division);
    for (let k = 0; k < count; k++) {
      if (this.rng() < 0.08) continue;
      this.play(def, t + k * b * division, this.note(tones[pattern[k % 8]], 1), b * division * 1.6, (k % 2 ? 0.55 : 0.8) * this.between(0.9, 1.05), { pan: (k % 2 ? 0.25 : -0.25) });
    }
    if (def.kind === 'chip' && i % 2 === 0) this.play(def, t, this.note(this.chord[0], -1), b * 2, 1, {});
  }

  // --- time -----------------------------------------------------------------------------------------
  /** Schedule everything that begins before `until` (a time on the audio clock). */
  schedule(until) {
    for (const e of this.events) {
      let guard = 0;
      while (e.next < until && guard++ < 400) { const step = e.run(e.next); e.next += Math.max(0.02, step || 1); }
    }
  }

  /** Fade out and let go of everything. */
  stop(fade = 1.5) {
    const ctx = this.ctx, t = ctx.currentTime;
    this.events = [];
    try { this.bus.gain.cancelScheduledValues(t); this.bus.gain.setValueAtTime(this.bus.gain.value, t); this.bus.gain.linearRampToValueAtTime(0.0001, t + fade); } catch { /* context closed */ }
    const nodes = this.nodes, bus = this.bus; this.nodes = [];
    const release = () => { for (const n of nodes) { try { n.stop(); } catch { /* never started */ } } try { bus.disconnect(); } catch { /* gone */ } };
    if (typeof setTimeout === 'function') setTimeout(release, (fade + 0.3) * 1000); else release();
  }
}

// ---------------------------------------------------------------------------------------------
// The sounds of places. Each takes the score, a level 0 … 1 and the start time, and builds its layer.
export const AMBIENCE = {
  /** Moving air: a soft low rush. Now and then a slow gust lifts it, louder and a little brighter, and lets it fall again. */
  wind(s, level, t) {
    const n = s.noise('pink', 0.7), lp = s.filter('lowpass', 360, 0.3), v = s.voice(s.ambBus, 0, 0.05), base = 0.3 * level;
    v.gain.value = base;
    n.connect(lp); lp.connect(v); n.start(t, s.rng() * 4); s.keep(n);
    s.every(t + s.between(3, 8), (at) => {
      const rise = s.between(3, 5), fall = s.between(4, 7), gust = s.between(0.4, 1);
      v.gain.setTargetAtTime(base * (1 + 0.7 * gust), at, rise / 3); v.gain.setTargetAtTime(base, at + rise, fall / 3);
      lp.frequency.setTargetAtTime(360 + 300 * gust, at, rise / 3); lp.frequency.setTargetAtTime(360, at + rise, fall / 3);
      return rise + fall + s.between(2, 9);
    });
  },
  /** Running or lapping water: bright, restless noise. */
  water(s, level, t) {
    for (const [freq, q, g, pan, r1, r2] of [[1300, 1.1, 0.16, -0.3, 0.9, 1.7], [2700, 1.6, 0.07, 0.35, 1.3, 2.3], [600, 0.8, 0.09, 0, 0.4, 0.7]]) {
      const n = s.noise('white', s.between(0.8, 1.2)), bp = s.filter('bandpass', freq, q), v = s.voice(s.ambBus, pan, 0.08);
      v.gain.value = g * level;
      n.connect(bp); bp.connect(v); n.start(t, s.rng() * 2); s.keep(n);
      s.lfo(r1, g * level * 0.3, v.gain, t); s.lfo(r2, g * level * 0.2, v.gain, t);
    }
  },
  /** The sea: long swells that gather, break with a hiss and draw back. */
  waves(s, level, t) {
    const n = s.noise('pink', 0.7), lp = s.filter('lowpass', 700, 0.4), v = s.voice(s.ambBus, 0, 0.12);
    v.gain.value = 0.16 * level;
    n.connect(lp); lp.connect(v); n.start(t, s.rng() * 4); s.keep(n);
    const n2 = s.noise('white'), hp = s.filter('highpass', 1800, 0.5), v2 = s.voice(s.ambBus, 0, 0.1);
    v2.gain.value = 0.0001;
    n2.connect(hp); hp.connect(v2); n2.start(t, s.rng() * 2); s.keep(n2);
    s.every(t + 1, (at) => {
      const rise = s.between(2.2, 3.4), fall = s.between(3, 4.5), pan = s.between(-0.5, 0.5), peak = s.between(0.6, 1) * level;
      v.gain.setTargetAtTime(0.16 * level + 0.3 * peak, at, rise / 3); v.gain.setTargetAtTime(0.16 * level, at + rise, fall / 3);
      lp.frequency.setTargetAtTime(1500, at, rise / 3); lp.frequency.setTargetAtTime(600, at + rise, fall / 3);
      v2.gain.setTargetAtTime(0.06 * peak, at + rise * 0.7, 0.5); v2.gain.setTargetAtTime(0.0001, at + rise + 0.6, fall / 3);
      void pan;
      return rise + fall + s.between(0.5, 2.5);
    });
  },
  /** Rain: a steady hiss and many small drops. */
  rain(s, level, t) {
    const n = s.noise('white'), hp = s.filter('highpass', 2200, 0.5), lp = s.filter('lowpass', 9000, 0.5), v = s.voice(s.ambBus, 0, 0.1);
    v.gain.value = 0.085 * level;
    n.connect(hp); hp.connect(lp); lp.connect(v); n.start(t, s.rng() * 2); s.keep(n);
    s.lfo(0.17, 0.02 * level, v.gain, t);
    const n2 = s.noise('pink'), bp = s.filter('bandpass', 500, 0.6), v2 = s.voice(s.ambBus, 0, 0.1);
    v2.gain.value = 0.1 * level; n2.connect(bp); bp.connect(v2); n2.start(t, s.rng() * 4); s.keep(n2);
    s.every(t + 0.2, (at) => { s.tick(at, s.between(2500, 6000), s.between(0.02, 0.07) * level, s.between(-0.9, 0.9), s.ambBus, { q: 3, rate: s.between(0.8, 1.6) }); return s.between(0.06, 0.3) / Math.max(0.3, level); });
  },
  /** Songbirds: short rising and falling whistles, a few at a time, from different sides. */
  birds(s, level, t) {
    s.every(t + s.between(0.5, 3), (at) => {
      const ctx = s.ctx, pan = s.between(-0.9, 0.9), base = s.between(2300, 4600), count = s.pick([1, 2, 3, 3, 4, 6]), shape = s.pick([0, 1, 2]);
      const gap = s.between(0.09, 0.2), far = s.between(0.35, 1);
      for (let k = 0; k < count; k++) {
        const a = at + k * gap, len = s.between(0.05, 0.13);
        const o = ctx.createOscillator(), v = s.voice(s.ambBus, pan, 0.35);
        const f0 = base * (shape === 2 ? 1 + k * 0.05 : 1), f1 = f0 * (shape === 0 ? 1.35 : shape === 1 ? 0.72 : 1.18);
        o.frequency.setValueAtTime(f0, a); o.frequency.exponentialRampToValueAtTime(f1, a + len * 0.6); o.frequency.exponentialRampToValueAtTime(f0 * 0.95, a + len);
        v.gain.setValueAtTime(0.0001, a); v.gain.linearRampToValueAtTime(0.07 * level * far, a + len * 0.3); v.gain.linearRampToValueAtTime(0.0001, a + len);
        o.connect(v); o.start(a); o.stop(a + len + 0.05);
      }
      return s.between(1.2, 7) / Math.max(0.25, level * 1.4);
    });
  },
  /** Night insects: a high pulsing trill that comes and goes. */
  crickets(s, level, t) {
    const ctx = s.ctx;
    for (const [freq, pulse, pan] of [[4300, 38, -0.6], [4720, 31, 0.5], [3900, 44, 0.1]]) {
      const o = ctx.createOscillator(), am = ctx.createGain(), gate = ctx.createGain(), v = s.voice(s.ambBus, pan, 0.2);
      o.frequency.value = freq; am.gain.value = 0.5; gate.gain.value = 0.5; v.gain.value = 0.03 * level;
      o.connect(am); am.connect(gate); gate.connect(v); o.start(t); s.keep(o);
      s.lfo(pulse, 0.5, am.gain, t); s.lfo(s.between(0.6, 1.1), 0.5, gate.gain, t, s.rng());
    }
  },
  /** A fire: a low breathing roar and sharp crackles. */
  fire(s, level, t) {
    const n = s.noise('brown'), lp = s.filter('lowpass', 420, 0.5), v = s.voice(s.ambBus, 0, 0.12);
    v.gain.value = 0.2 * level;
    n.connect(lp); lp.connect(v); n.start(t, s.rng() * 3); s.keep(n);
    s.lfo(2.3, 0.045 * level, v.gain, t); s.lfo(0.7, 0.055 * level, v.gain, t); s.lfo(5.1, 0.027 * level, v.gain, t);
    s.every(t + 0.3, (at) => {
      s.tick(at, s.between(1400, 5200), s.between(0.03, 0.14) * level, s.between(-0.4, 0.4), s.ambBus, { q: 1.5, rate: s.between(0.5, 1.8), type: 'highpass' });
      return s.rng() < 0.3 ? s.between(0.02, 0.06) : s.between(0.08, 0.5);
    });
  },
  /** Food on hot iron: a constant fizz. */
  sizzle(s, level, t) {
    const n = s.noise('white'), hp = s.filter('highpass', 4200, 0.6), v = s.voice(s.ambBus, 0.2, 0.05);
    v.gain.value = 0.035 * level;
    n.connect(hp); hp.connect(v); n.start(t, s.rng() * 2); s.keep(n);
    s.lfo(7, 0.012 * level, v.gain, t); s.lfo(0.31, 0.014 * level, v.gain, t);
    s.every(t + 0.2, (at) => { s.tick(at, s.between(3000, 7000), s.between(0.015, 0.05) * level, s.between(-0.2, 0.6), s.ambBus, { q: 2, rate: s.between(1, 2), type: 'highpass' }); return s.between(0.06, 0.4); });
  },
  /** Many people talking, too far away to make out: several bands of noise, each with the rhythm of speech. */
  crowd(s, level, t) {
    for (const [freq, pan, r1, r2] of [[380, -0.5, 2.3, 3.7], [640, 0.4, 2.9, 4.3], [980, -0.1, 3.4, 5.1], [1500, 0.6, 2.1, 4.9]]) {
      const n = s.noise('pink', s.between(0.85, 1.15)), bp = s.filter('bandpass', freq, 2.2), v = s.voice(s.ambBus, pan, 0.25);
      v.gain.value = 0.32 * level;
      n.connect(bp); bp.connect(v); n.start(t, s.rng() * 4); s.keep(n);
      s.lfo(r1, 0.14 * level, v.gain, t, s.rng()); s.lfo(r2, 0.12 * level, v.gain, t, s.rng());
    }
  },
  /** Electricity and a city far off: mains hum and a low rumble. */
  hum(s, level, t) {
    const ctx = s.ctx, v = s.voice(s.ambBus, 0, 0.05);
    v.gain.value = level;
    for (const [f, g] of [[100, 0.022], [200, 0.009], [300, 0.004]]) { const o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.value = f; og.gain.value = g; o.connect(og); og.connect(v); o.start(t); s.keep(o); }
    const n = s.noise('brown'), lp = s.filter('lowpass', 140, 0.5), ng = ctx.createGain(); ng.gain.value = 0.2;
    n.connect(lp); lp.connect(ng); ng.connect(v); n.start(t, s.rng() * 3); s.keep(n);
    s.lfo(0.08, 0.06, ng.gain, t);
  },
  /** A steam engine at rest: a hiss, and a slow panting from the cylinders. */
  steam(s, level, t) {
    const n = s.noise('white'), hp = s.filter('highpass', 2600, 0.5), v = s.voice(s.ambBus, -0.3, 0.2);
    v.gain.value = 0.02 * level;
    n.connect(hp); hp.connect(v); n.start(t, s.rng() * 2); s.keep(n);
    s.every(t + 1, (at) => { v.gain.setTargetAtTime(0.07 * level, at, 0.05); v.gain.setTargetAtTime(0.02 * level, at + 0.25, 0.3); return s.between(1.6, 2.4); });
  },
  /** Iron on iron: hammers and drills at a distance. */
  hammer(s, level, t) {
    s.every(t + s.between(1, 3), (at) => {
      const pan = s.between(-0.7, 0.7), pitch = s.between(84, 96), count = s.pick([1, 1, 2, 3]);
      for (let k = 0; k < count; k++) s.bell('chime', at + k * s.between(0.42, 0.5), pitch + s.between(-0.3, 0.3), 0.09 * level * s.between(0.6, 1), pan, s.ambBus);
      return s.between(1.5, 5);
    });
  },
  /** Small bells stirred by the wind. */
  chimes(s, level, t) {
    s.every(t + s.between(2, 6), (at) => {
      const count = s.pick([1, 2, 2, 3]), pan = s.between(-0.6, 0.6);
      for (let k = 0; k < count; k++) s.bell('chime', at + k * s.between(0.18, 0.5), (s.m ? s.note(s.pick([0, 1, 2, 3, 4]), 3) : 86 + s.pick([0, 2, 5, 7])), 0.09 * level, pan, s.ambBus);
      return s.between(5, 16);
    });
  },
  /** An arcade: coin drops, jingles and bleeps from machines down the alley. */
  arcade(s, level, t) {
    s.every(t + s.between(1, 3), (at) => {
      const ctx = s.ctx, pan = s.between(-0.8, 0.8), kind = s.pick(['coin', 'jingle', 'zap', 'jingle']);
      const blip = (a, f, len, g, f2) => {
        const o = ctx.createOscillator(), v = s.voice(s.ambBus, pan, 0.3); o.type = 'square';
        o.frequency.setValueAtTime(f, a); if (f2) o.frequency.exponentialRampToValueAtTime(f2, a + len);
        v.gain.setValueAtTime(g * level, a); v.gain.setTargetAtTime(0, a + len * 0.6, len * 0.2);
        o.connect(v); o.start(a); o.stop(a + len + 0.2);
      };
      if (kind === 'coin') { blip(at, 988, 0.07, 0.045); blip(at + 0.07, 1319, 0.3, 0.045); }
      else if (kind === 'zap') blip(at, s.between(900, 1400), 0.22, 0.04, s.between(150, 300));
      else { const root = s.pick([523, 587, 659, 784]); [0, 4, 7, 12, 7, 12].slice(0, s.pick([3, 4, 6])).forEach((semi, k) => blip(at + k * 0.09, root * Math.pow(2, semi / 12), 0.08, 0.035)); }
      return s.between(2.5, 9);
    });
  },
  /** Someone at work at a desk: short runs of key taps. */
  keys(s, level, t) {
    s.every(t + s.between(2, 5), (at) => {
      const count = s.pick([3, 5, 8, 12, 2]); let a = at;
      for (let k = 0; k < count; k++) { s.tick(a, s.between(1500, 2600), s.between(0.1, 0.22) * level, 0.25, s.ambBus, { q: 2, rate: s.between(0.7, 1.1), send: 0.05 }); a += s.between(0.09, 0.26); }
      return (a - at) + s.between(1.5, 7);
    });
  },
  /** A clock in a quiet room. */
  clock(s, level, t) {
    let tock = false;
    s.every(t + 1, (at) => { tock = !tock; s.tick(at, tock ? 1500 : 2100, 0.25 * level, 0.5, s.ambBus, { q: 4, rate: 0.9, send: 0.3 }); return 1; });
  },
  /** A ship's horn, far across the water, once in a long while. */
  horn(s, level, t) {
    s.every(t + s.between(14, 30), (at) => {
      const ctx = s.ctx, len = s.between(2.2, 3.4), v = s.voice(s.ambBus, s.between(-0.6, 0.6), 0.8), lp = s.filter('lowpass', 420, 0.7);
      v.gain.setValueAtTime(0.0001, at); v.gain.linearRampToValueAtTime(0.022 * level, at + 0.4); v.gain.setValueAtTime(0.022 * level, at + len); v.gain.setTargetAtTime(0, at + len, 0.3);
      lp.connect(v);
      for (const f of [110, 138.6, 164.8]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start(at); o.stop(at + len + 1.5); }
      return s.between(35, 80);
    });
  },
  /** Cranes or geese calling as they pass over. */
  cranes(s, level, t) {
    s.every(t + s.between(6, 14), (at) => {
      const ctx = s.ctx, pan0 = s.between(-0.8, 0.8), count = s.pick([2, 3, 4, 5]);
      for (let k = 0; k < count; k++) {
        const a = at + k * s.between(0.5, 0.9), len = s.between(0.22, 0.34), f = s.between(620, 760);
        const o = ctx.createOscillator(), bp = s.filter('bandpass', 1500, 2), v = s.voice(s.ambBus, clamp(pan0 + k * 0.12, -1, 1), 0.6);
        o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.82, a); o.frequency.linearRampToValueAtTime(f, a + len * 0.3); o.frequency.linearRampToValueAtTime(f * 0.9, a + len);
        v.gain.setValueAtTime(0.0001, a); v.gain.linearRampToValueAtTime(0.09 * level, a + 0.04); v.gain.setTargetAtTime(0, a + len * 0.7, 0.05);
        o.connect(bp); bp.connect(v); o.start(a); o.stop(a + len + 0.3);
      }
      return s.between(14, 40);
    });
  },
};

// what a footstep sounds like on each kind of ground: [filter type, frequency, sharpness, speed of the click, loudness]
const STEPS = {
  stone: ['bandpass', 950, 1.1, 0.5, 0.5],
  wood: ['bandpass', 300, 2.4, 0.32, 0.75],
  grass: ['highpass', 2400, 0.6, 0.22, 0.3],
  snow: ['bandpass', 1900, 0.8, 0.16, 0.42],
  water: ['bandpass', 1300, 0.9, 0.12, 0.42],
  soft: ['lowpass', 420, 0.7, 0.3, 0.55],
};

// ---------------------------------------------------------------------------------------------
// The player: owns the audio context, the on/off switch, and the score of the current scene.
export const sound = {
  on: false, ctx: null, score: null, pending: null, button: null,

  /** Wire up the on/off button (its label and pressed state are kept up to date). */
  init(button) {
    this.button = button;
    try { this.on = localStorage.getItem('sfx') === '1'; } catch { /* private mode */ }
    this._paint();
    button?.addEventListener('click', () => this.toggle());
    document.addEventListener('pointerover', (e) => { if (e.target.closest?.('.menu-item, .btn, .quest, .marker, .rail button, .tabs button, .chip')) this.play('hover'); });
    document.addEventListener('click', (e) => { if (e.target.closest?.('button, a')) this.play('select'); });
    // sound left on from an earlier visit can only begin once the visitor has touched the page
    const unlock = () => { if (this.on) this._wake(); };
    for (const type of ['pointerdown', 'keydown']) addEventListener(type, unlock, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) this.ctx.suspend?.(); else if (this.on) this.ctx.resume?.();
    });
  },
  _paint() { const b = this.button; if (b) { b.textContent = this.on ? 'Sound on' : 'Sound off'; b.setAttribute('aria-pressed', this.on); } },

  toggle(on = !this.on) {
    this.on = on;
    try { localStorage.setItem('sfx', on ? '1' : '0'); } catch { /* ignore */ }
    this._paint();
    if (on) { this._wake(); this.play('select'); }
    else if (this.ctx) {
      this.score?.stop(0.6); this.score = null;
      const ctx = this.ctx; setTimeout(() => { if (!this.on) ctx.suspend?.(); }, 900);
    }
  },

  _wake() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        const ctx = this.ctx = new AC({ latencyHint: 'playback' });
        this.mat = materials(ctx);
        this.master = ctx.createGain(); this.master.gain.value = 0.9;
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -16; limiter.knee.value = 12; limiter.ratio.value = 5; limiter.attack.value = 0.01; limiter.release.value = 0.3;
        this.master.connect(limiter); limiter.connect(ctx.destination);
        this.fx = ctx.createGain(); this.fx.connect(this.master);     // interface sounds and footsteps
        setInterval(() => this._tick(), 350);
      }
      if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume();
      if (!this.score && this.pending) this._begin();
    } catch { /* audio unavailable */ }
  },

  /** Tell the player which scene is showing: pass the scene definition (its `sound` block is used). */
  scene(def) {
    this.pending = def ? { id: def.id || 'scene', config: def.sound } : null;
    if (this.score) { this.score.stop(1.6); this.score = null; }
    this.mat?.strings.clear();
    if (this.on && this.ctx) this._begin();
  },
  _begin() {
    const p = this.pending;
    if (!p || p.config === false || !p.config) return;
    try {
      this.score = new Score(this.ctx, this.master, p.config, { seed: hashText(p.id) ^ (Date.now() & 0xffff), mat: this.mat });
      this.score.start(this.ctx.currentTime + 0.25);
      this._tick();
    } catch (e) { console.warn('sound', e); this.score = null; }
  },
  _tick() { if (this.on && this.score && this.ctx.state === 'running') { try { this.score.schedule(this.ctx.currentTime + 1.8); } catch (e) { console.warn('sound', e); } } },

  /** Small interface sounds. */
  play(kind) {
    if (!this.on || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const ctx = this.ctx, t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      const [f0, f1, dur, vol] = { hover: [740, 880, 0.05, 0.02], select: [520, 1040, 0.12, 0.04], open: [330, 660, 0.2, 0.04] }[kind] || [600, 600, 0.05, 0.03];
      o.type = 'triangle';
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.fx); o.start(t); o.stop(t + dur + 0.02);
    } catch { /* audio unavailable */ }
  },

  /** One footfall in walk mode; `side` alternates −1 / 1. */
  step(side = 0, running = false) {
    if (!this.on || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const ctx = this.ctx, t = ctx.currentTime, kind = this.pending?.config?.steps || 'stone';
      const [type, freq, q, rate, vol] = STEPS[kind] || STEPS.stone;
      // no two steps alike: each differs a little in weight and tone. At a walk the heel is followed by the
      // softer, lighter sound of the sole coming down; at a run the foot lands all at once.
      const weight = (running ? 1.25 : 1) * (0.75 + Math.random() * 0.5);
      const tap = (at, level, tone) => {
        const src = ctx.createBufferSource(); src.buffer = this.mat.click; src.playbackRate.value = rate * (0.85 + Math.random() * 0.3);
        const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq * tone * (0.85 + Math.random() * 0.3); f.Q.value = q;
        const g = ctx.createGain(); g.gain.value = vol * 0.16 * level;
        src.connect(f); f.connect(g);
        if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = side * 0.18; g.connect(p); p.connect(this.fx); } else g.connect(this.fx);
        src.start(at);
      };
      tap(t, weight, 1);
      if (!running) tap(t + 0.07 + Math.random() * 0.035, weight * 0.3, 1.35);
      if (kind === 'water' || kind === 'snow') {                     // a splash or a crunch follows the footfall
        const tail = ctx.createBufferSource(); tail.buffer = this.mat.white;
        const tf = ctx.createBiquadFilter(); tf.type = 'bandpass'; tf.frequency.value = kind === 'water' ? 1700 : 2600; tf.Q.value = 0.8;
        const tg = ctx.createGain(); tg.gain.setValueAtTime(0.0001, t); tg.gain.linearRampToValueAtTime(vol * 0.06, t + 0.03); tg.gain.setTargetAtTime(0, t + 0.05, kind === 'water' ? 0.09 : 0.04);
        tail.connect(tf); tf.connect(tg); tg.connect(this.fx); tail.start(t, Math.random()); tail.stop(t + 0.6);
      }
    } catch { /* audio unavailable */ }
  },
};

/**
 * Render a scene's sound without playing it and measure the result (used to check levels while tuning).
 * Returns loudness figures, or the raw samples if `samples` is true.
 */
export async function preview(config, { seconds = 40, seed = 7, samples = false } = {}) {
  const sr = 44100, ctx = new OfflineAudioContext(2, sr * seconds, sr);
  const master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
  const score = new Score(ctx, master, config, { seed });
  // schedule a little at a time, as the live player does, so the cost measured here is the real one
  score.start(0.05); score.schedule(1.8);
  for (let t = 1; t < seconds; t++) ctx.suspend(t).then(() => { score.schedule(t + 1.8); ctx.resume(); });
  const began = performance.now();
  const buf = await ctx.startRendering();
  const cost = +((performance.now() - began) / (seconds * 10)).toFixed(1);   // processor time, as a percentage of real time
  if (samples) return buf;
  const L = buf.getChannelData(0), R = buf.getChannelData(1);
  let peak = 0, sum = 0, lo = 0, mid = 0, hi = 0, a = 0, b = 0, bad = 0;
  const from = Math.floor(sr * 6);
  for (let i = 0; i < L.length; i++) {
    const x = (L[i] + R[i]) * 0.5;
    if (!Number.isFinite(x)) { bad++; continue; }
    peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
    if (i < from) continue;
    sum += x * x;
    a += (x - a) * 0.035; b += (x - b) * 0.3;                         // one-pole splits at about 250 Hz and 2.5 kHz
    lo += a * a; mid += (b - a) * (b - a); hi += (x - b) * (x - b);
  }
  const n = L.length - from, db = (v) => +(10 * Math.log10(v / n + 1e-12)).toFixed(1);
  return { peak: +peak.toFixed(3), rms: db(sum), low: db(lo), mid: db(mid), high: db(hi), bad, cost };
}
