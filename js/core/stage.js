// Stage — the small engine every 3D view on the site runs on.
//   • one WebGL renderer + orbit camera (drag to rotate, wheel/pinch to zoom, right-drag to pan)
//   • a first-person walk mode for every scene (walk.js)
//   • loads a scene definition step by step and reports real progress
//   • pauses when off-screen / tab hidden, and lowers resolution automatically on slow machines
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildAtmosphere } from './atmosphere.js';
import { Post } from './post.js';
import { Walker } from './walk.js';
import { lighten, cheapToneMapping } from './lite.js';

const breathe = () => new Promise((resolve) => {
  const id = setTimeout(resolve, 60); // rAF never fires in a background tab; don't hang the loader
  requestAnimationFrame(() => { clearTimeout(id); resolve(); });
});
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Quality rungs, best first. `scale` multiplies the picture resolution, `samples` is edge smoothing,
// `glow` the halo pass, `ao` contact shading. The stage starts at the top and climbs down while the frame rate is poor.
const QUALITY = [
  { scale: 1.0, samples: 4, glow: true, ao: true },
  { scale: 0.8, samples: 4, glow: true },
  { scale: 0.65, samples: 4, glow: true },
  { scale: 0.55, samples: 2, glow: false },
  { scale: 0.42, samples: 0, glow: false },
];
// Without a graphics card the browser draws on the processor, where the cost of a frame is mostly per
// pixel. Those machines work to a pixel budget instead: a half-second speed test after each scene loads
// (see _calibrate) sets how many pixels this processor can draw at SOFT_FPS, so a fast one gets a sharp
// picture and a slow one a smooth one. If that rate then does not hold, the budget is trimmed (see
// _measure); the rungs below are shares of the budget, used only once it has reached its floor.
// While the camera is at rest the picture is redrawn sharper, at SOFT_STILL_FPS.
const SOFT = [1, 0.72, 0.52, 0.37].map((share) => ({ share, samples: 0, glow: false }));
const SOFT_FPS = 30, SOFT_STILL_FPS = 12, SOFT_STILL_GAIN = 3;
const SOFT_PIXELS = { start: 0.5e6, low: 0.25e6, min: 0.14e6, max: 1.1e6 };
const SOFT_KEY = 'hs-soft-pixels';
const PIXEL_BUDGET = 2.4e6;          // most pixels ever drawn per frame (about 2070 × 1160)
const LEVEL_KEY = 'hs-quality-level'; // rung reached on this visit (sessionStorage)
const MODE_KEY = 'hs-graphics';       // visitor's choice: auto | high | low (localStorage)

export const GRAPHICS_MODES = ['auto', 'high', 'low'];
export function readGraphicsMode() {
  const fromUrl = /[?&]graphics=(auto|high|low)\b/.exec(location.search)?.[1]; // e.g. page.html?graphics=low
  if (fromUrl) return fromUrl;
  try { const m = localStorage.getItem(MODE_KEY); return GRAPHICS_MODES.includes(m) ? m : 'auto'; } catch { return 'auto'; }
}
export function writeGraphicsMode(mode) {
  try { localStorage.setItem(MODE_KEY, mode); sessionStorage.removeItem(LEVEL_KEY); } catch { /* private mode */ }
}
function isSoftwareRenderer(renderer) {
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    return /basic render|swiftshader|llvmpipe|softpipe|software/i.test(name);
  } catch { return false; }
}

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch { return false; }
}

export class Stage {
  /**
   * @param {HTMLElement} container  element the canvas fills
   * @param {object} hooks           { onProgress(fraction, label), onReady(def), onFrame(t, dt) }
   */
  constructor(container, hooks = {}) {
    this.container = container;
    this.hooks = hooks;
    // --- how much this machine can take ---------------------------------------------------------
    // The visitor's choice (Graphics button) wins; otherwise we guess, then adapt while running.
    const mode = this.mode = readGraphicsMode();
    const weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4
      || /Mobi|Android/i.test(navigator.userAgent);

    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.info.autoReset = false; // several passes per frame; counted together in _render()
    this.renderer = renderer;
    container.appendChild(renderer.domElement);

    // No graphics card (or it is switched off): the browser draws 3D on the CPU. Go as light as possible.
    this.software = isSoftwareRenderer(renderer);
    const soft = this.software && mode !== 'high';
    this.ladder = soft ? SOFT : QUALITY;
    this.levelKey = LEVEL_KEY + (soft ? '-soft' : '');
    let stored = -1;
    if (mode === 'auto') { try { stored = +(sessionStorage.getItem(this.levelKey) ?? -1); } catch { /* private mode */ } }
    this.level = mode === 'high' || soft ? 0 : mode === 'low' ? 3 : Math.max(0, Math.min(stored, this.ladder.length - 1));
    this.soft = soft;
    this.softPixels = mode === 'low' ? SOFT_PIXELS.low : SOFT_PIXELS.start;
    if (soft && mode === 'auto') { try { this.softPixels = Math.max(SOFT_PIXELS.min, Math.min(SOFT_PIXELS.max, +sessionStorage.getItem(SOFT_KEY) || this.softPixels)); } catch { /* private mode */ } }
    if (soft) cheapToneMapping(renderer);
    // Sky reflections (see atmosphere.js) should add highlights only: every scene's fill light is already
    // tuned by hand, so the sky's contribution to matte shading is switched off.
    THREE.ShaderChunk.envmap_physical_pars_fragment = THREE.ShaderChunk.envmap_physical_pars_fragment
      .replace('return PI * envMapColor.rgb * envMapIntensity;', 'return vec3( 0.0 );');
    /** true → scenes build fewer objects and skip shadows (see ctx.lowPower in the scene files) */
    this.lowPower = mode !== 'high' && (weak || this.software || mode === 'low' || this.level >= 3);
    this.adaptive = mode !== 'high';
    this.maxFps = this.software ? SOFT_FPS : 0; // leave the CPU some room for the page itself

    // Glow pass + edge smoothing (see post.js). Skipped where it would cost more than it gives.
    // Add ?glow=off to any page address to compare without it.
    const glowOff = /[?&]glow=off\b/.test(location.search);
    this.post = this.lowPower || glowOff ? null : new Post(renderer);
    if (this.post && !this.post.supported) this.post = null;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.5, 2000);
    this.controls = new OrbitControls(this.camera, renderer.domElement);
    Object.assign(this.controls, { enableDamping: true, dampingFactor: 0.07, rotateSpeed: 0.55, zoomSpeed: 0.8, panSpeed: 0.6 });
    this.controls.addEventListener('start', () => { this.controls.autoRotate = false; this.userMoved = true; });

    /** first-person exploring: stage.walker.enter() / .exit() / .toggle()  (see walk.js) */
    this.walker = new Walker(this);

    this.updaters = [];
    this.clock = new THREE.Clock();
    this.time = 0;
    this.raycaster = new THREE.Raycaster();
    this._frames = 0; this._acc = 0; this._settle = 1.5; this._slow = 0; this._since = 0;
    this._tick = this._tick.bind(this);

    // how fast does this screen refresh? (some laptops run at 30 or 48 Hz on battery; do not mistake that for slowness)
    this.refreshFps = 60;
    { let n = 0, t0 = 0; const probe = (t) => { if (n === 0) t0 = t; if (++n <= 20) requestAnimationFrame(probe); else this.refreshFps = Math.min(240, Math.max(20, 20000 / (t - t0))); }; requestAnimationFrame(probe); }

    new ResizeObserver(() => this.resize()).observe(container);
    this.resize();

    this.visible = true;
    new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; this._sync(); }).observe(container);
    document.addEventListener('visibilitychange', () => this._sync());
  }

  resize() {
    const w = this.container.clientWidth || 1, h = this.container.clientHeight || 1;
    // Never draw more pixels than PIXEL_BUDGET, however dense or large the screen is; then apply the
    // current quality rung on top of that.
    const q = this.ladder[this.level];
    const base = Math.min(window.devicePixelRatio || 1, this.lowPower ? 1.25 : 1.5, Math.sqrt(PIXEL_BUDGET / (w * h)));
    const softPixels = this.softPixels * (q.share || 1) * (this._sharp ? SOFT_STILL_GAIN : 1);
    this.renderer.setPixelRatio(this.soft ? Math.min(1, window.devicePixelRatio || 1, Math.sqrt(softPixels / (w * h))) : Math.max(0.3, base * q.scale));
    this.renderer.setSize(w, h, false);
    if (this.post) {
      this.post.glow = q.glow;
      this.post.ao = !!q.ao && !/[?&]ao=off\b/.test(location.search);
      this.post.setSamples(q.samples);
      this.post.resize();
    }
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this._shiftDirty = true;
    this._applyShift(null);
  }

  /** Load a scene definition (see js/scenes/*.js). Resolves when the first frame is ready. */
  async load(def) {
    const token = (this._token = (this._token || 0) + 1);
    this.walker.exit();
    this.running = false;
    this._sync();
    this._dispose();
    this.def = def;
    this.time = 0;
    this.userMoved = false;

    const ctx = this.ctx = {
      THREE, stage: this, def, scene: this.scene, camera: this.camera, renderer: this.renderer, controls: this.controls,
      lowPower: this.lowPower, state: {},
      add: (obj) => { this.scene.add(obj); this.track(obj); return obj; },
      onUpdate: (fn) => { this.updaters.push(fn); },
    };

    const steps = [
      { label: 'Setting the light', run: () => { ctx.atmo = buildAtmosphere(ctx, def.atmosphere);
        this.post?.configure(def.atmosphere?.bloom);
        this.post?.configureAO(def.atmosphere?.ao);
        this.post?.setGrade(def.atmosphere?.grade?.color, def.atmosphere?.grade?.opacity);
      } },
      ...def.steps,
      { label: 'Compiling shaders', run: () => {
        if (this.soft) lighten(this.scene, this.renderer, (o) => this.track(o)); // cheaper pixels where there is no graphics card
        this._applyCamera(def.camera);
        if (this.post) this.renderer.setRenderTarget(this.post.sceneTarget); // compile for where it is really drawn
        this.renderer.compile(this.scene, this.camera);
        if (this.post) this.renderer.setRenderTarget(null);
      } },
    ];
    for (let i = 0; i < steps.length; i++) {
      this.hooks.onProgress?.(i / steps.length, steps[i].label);
      await breathe();
      if (token !== this._token) return false; // a newer load() superseded this one
      await steps[i].run(ctx);
    }
    this.hooks.onProgress?.(1, 'Ready');

    // where everything stands as the scene opens — walk mode uses it to tell moving things from fixed ones
    this.stillness = new WeakMap();
    this.scene.updateMatrixWorld(true);
    this.scene.traverse((o) => { if (o.isMesh) { const e = o.matrixWorld.elements; this.stillness.set(o, [e[12], e[13], e[14], o.isInstancedMesh ? o.instanceMatrix.version : 0]); } });

    this.renderer.shadowMap.autoUpdate = !!ctx.dynamicShadows;
    this.renderer.shadowMap.needsUpdate = true;
    this._frames = 0; this._acc = 0; this._settle = 1.5; this._slow = 0;
    this._probe = this.soft && this.mode === 'auto' ? { n: 0, t: 0, skip: 2 } : null;
    this.maxFps = this.software ? SOFT_FPS : 0;
    this._idle = 0;
    if (this._sharp) { this._sharp = false; this.resize(); }
    this.running = true;
    this.clock.getDelta();
    this._sync();
    this._render();
    await breathe();
    this.hooks.onReady?.(def);
    return true;
  }

  /** Register userData.update(t, dt, ctx) for an object and everything inside it. */
  track(obj) {
    obj.traverse((o) => { if (o.userData?.update) this.updaters.push(o.userData.update); });
    return obj;
  }

  _applyCamera(cam = {}) {
    const c = this.controls, camera = this.camera;
    camera.fov = cam.fov ?? 45;
    camera.near = cam.near ?? 0.5;
    camera.far = cam.far ?? 1500;
    camera.updateProjectionMatrix();
    const target = new THREE.Vector3(...(cam.target ?? [0, 0, 0]));
    const pos = new THREE.Vector3(...(cam.position ?? [40, 30, 60]));
    c.target.copy(target);
    c.minDistance = cam.minDistance ?? 5;
    c.maxDistance = cam.maxDistance ?? 300;
    c.minPolarAngle = cam.minPolar ?? 0.15;
    c.maxPolarAngle = cam.maxPolar ?? Math.PI / 2 - 0.04;
    c.minAzimuthAngle = cam.minAzimuth ?? -Infinity; // optional: limit how far the view can swing sideways (radians)
    c.maxAzimuthAngle = cam.maxAzimuth ?? Infinity;
    c.enablePan = cam.pan ?? true;
    // (not when drawing on the processor: a still camera is what lets those machines show a sharp picture)
    c.autoRotate = !!cam.autoRotate && !this.soft && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    c.autoRotateSpeed = cam.autoRotate || 0;
    this.home = { position: pos.clone(), target: target.clone() };
    // establishing shot: start further out and glide in
    const from = cam.from ? new THREE.Vector3(...cam.from)
      : pos.clone().sub(target).multiplyScalar(1.45).add(target).add(new THREE.Vector3(0, pos.distanceTo(target) * 0.12, 0));
    camera.position.copy(matchMedia('(prefers-reduced-motion: reduce)').matches ? pos : from);
    camera.lookAt(target);
    c.update();
    if (!camera.position.equals(pos)) this.flyTo({ position: pos, target, duration: cam.introDuration ?? 2.6, lock: false });
  }

  /** Glide the camera. Any user drag cancels the move. */
  flyTo({ position, target, duration = 1.6, lock = false }) {
    const p0 = this.camera.position.clone(), t0 = this.controls.target.clone();
    const p1 = new THREE.Vector3().copy(Array.isArray(position) ? new THREE.Vector3(...position) : position);
    const t1 = new THREE.Vector3().copy(Array.isArray(target) ? new THREE.Vector3(...target) : target);
    this.userMoved = false;
    this._fly = { p0, t0, p1, t1, duration, elapsed: 0, lock };
  }
  resetView() { if (this.home) this.flyTo({ ...this.home, duration: 1.4 }); }

  /** Slide the picture sideways/up (fractions of the view) to make room for interface panels. */
  setViewShift(x = 0, y = 0) { this._shiftTo = [x, y]; }
  _applyShift(dt) {
    const s = (this._shift ||= [0, 0]), to = this._shiftTo || s;
    if (Math.abs(to[0] - s[0]) + Math.abs(to[1] - s[1]) < 0.0005 && !this._shiftDirty) return;
    const k = dt === null ? 1 : Math.min(1, dt * 3.2);
    s[0] += (to[0] - s[0]) * k; s[1] += (to[1] - s[1]) * k;
    const w = this.container.clientWidth || 1, h = this.container.clientHeight || 1;
    if (Math.abs(s[0]) + Math.abs(s[1]) < 0.0005) this.camera.clearViewOffset();
    else this.camera.setViewOffset(w, h, -s[0] * w, -s[1] * h, w, h);
    this._shiftDirty = false;
  }

  /** Project a world position to CSS pixels inside the container. */
  toScreen(v, out = {}) {
    const p = (this._proj ||= new THREE.Vector3()).copy(v).project(this.camera);
    out.x = (p.x * 0.5 + 0.5) * this.container.clientWidth;
    out.y = (-p.y * 0.5 + 0.5) * this.container.clientHeight;
    out.visible = p.z < 1 && p.z > -1 && Math.abs(p.x) < 1.1 && Math.abs(p.y) < 1.1;
    out.distance = this.camera.position.distanceTo(v);
    return out;
  }

  /** Ray-pick against a list of objects from a pointer event. */
  pick(event, objects) {
    const r = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((event.clientX - r.left) / r.width) * 2 - 1, -((event.clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    return this.raycaster.intersectObjects(objects, true)[0] || null;
  }

  _render() {
    this.renderer.info.reset();
    // contact shading reaches about a twenty-fifth of the viewing distance (an arm's length when walking)
    if (this.post) this.post.aoRadius = this.walker.active ? this.walker.s.eye * 0.8 : Math.max(0.05, this.camera.position.distanceTo(this.controls.target) * 0.04);
    if (this.post) this.post.render(this.scene, this.camera);
    else this.renderer.render(this.scene, this.camera);
  }

  _sync() {
    const on = this.running && this.visible && !document.hidden;
    if (on === this._looping) return;
    this._looping = on;
    this.clock.getDelta();
    this._since = 0; this._settle = Math.max(this._settle, 0.5);
    this.renderer.setAnimationLoop(on ? this._tick : null);
  }

  _tick() {
    const raw = this.clock.getDelta();
    if (this.maxFps) { // frame limiter (software rendering only)
      this._since += raw;
      if (this._since < 1 / this.maxFps - 0.004) return;
    }
    const real = this.maxFps ? this._since : raw;
    this._since = 0;
    const dt = Math.min(real, 0.1);
    this.time += dt;
    const t = this.time;

    if (this.walker.active) this.walker.update(dt);
    else if (this._fly) {
      const f = this._fly;
      if (this.userMoved && !f.lock) this._fly = null;
      else {
        f.elapsed += dt;
        const k = ease(Math.min(1, f.elapsed / f.duration));
        this.camera.position.lerpVectors(f.p0, f.p1, k);
        this.controls.target.lerpVectors(f.t0, f.t1, k);
        if (k >= 1) this._fly = null;
      }
    }
    if (!this.walker.active) this.controls.update(dt);
    this._applyShift(dt);
    for (const u of this.updaters) u(t, dt, this.ctx);
    if (this.soft) this._rest(dt);
    this._render();
    this.hooks.onFrame?.(t, dt);

    this._measure(real);
  }

  /** Watch the frame rate and step the quality down a rung when the machine cannot keep up. */
  _measure(real) {
    if (this._settle > 0) { this._settle -= real; this._acc = 0; this._frames = 0; return; }
    if (this._probe) return this._calibrate(real);
    if (this._sharp) { this._acc = 0; this._frames = 0; return; } // at rest the slower, sharper redraw is deliberate
    this._acc += real; this._frames++;
    if (this._acc < 0.6 || this._frames < 2) return;
    const fps = this.fps = this._frames / this._acc;
    this._acc = 0; this._frames = 0;
    if (this.soft && this.adaptive && this.softPixels > SOFT_PIXELS.min) {
      // The speed test runs before the page's panels are up, so it can be optimistic. Trim the pixel budget
      // until the limiter's rate really holds (the rate it can reach depends on the screen's refresh rate).
      const reach = this.refreshFps / Math.ceil(this.refreshFps * (1 / SOFT_FPS - 0.004));
      if (fps < Math.min(SOFT_FPS, reach) * 0.92) {
        if (++this._slow >= 2) {
          this.softPixels = Math.max(SOFT_PIXELS.min, this.softPixels * Math.max(0.7, Math.min(0.9, fps / SOFT_FPS)));
          try { sessionStorage.setItem(SOFT_KEY, Math.round(this.softPixels)); } catch { /* private mode */ }
          this._slow = 0; this._settle = 0.8;
          this.resize();
        }
      } else this._slow = 0;
      return;
    }
    if (!this.adaptive || this.level >= this.ladder.length - 1) return;
    const target = this.maxFps ? this.maxFps * 0.7 : Math.min(42, this.refreshFps * 0.72);
    if (fps < target * 0.55) this.setLevel(this.level + 2);       // far too slow: drop two rungs at once
    else if (fps < target) { if (++this._slow >= 2) this.setLevel(this.level + 1); }
    else this._slow = 0;
  }

  /**
   * Software rendering only: time a short burst of frames without the frame limiter, then jump straight
   * to the sharpest rung this processor can draw at about the limiter's rate. Runs once per scene.
   */
  _calibrate(real) {
    const p = this._probe;
    this.maxFps = 0;
    if (p.skip-- > 0) return;
    p.t += real; p.n++;
    if (p.t < 0.5 && p.n < 24) return;
    this._probe = null;
    this.maxFps = SOFT_FPS;
    const ms = (p.t / p.n) * 1000, size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    // a frame costs a fixed part (geometry, page compositing) plus a part that grows with the pixel count;
    // measured, the fixed part is 25-40%: assume 30%, and aim a little faster than the limiter so the result holds
    const afford = size.x * size.y * ((1000 / (SOFT_FPS * 1.15)) / ms - 0.3) / 0.7;
    this.softPixels = Math.max(SOFT_PIXELS.min, Math.min(SOFT_PIXELS.max, afford));
    this.calibration = { ms: +ms.toFixed(1), pixels: size.x * size.y, afford: Math.round(afford) };
    try { sessionStorage.setItem(SOFT_KEY, Math.round(this.softPixels)); } catch { /* private mode */ }
    this.level = 0; this._slow = 0; this._settle = 0.8;
    this.resize();
  }

  /** Software rendering only: when the camera has come to rest, redraw sharper and less often. */
  _rest(dt) {
    const e = this.camera.matrixWorld.elements, was = (this._camWas ||= new Float32Array(16));
    let moved = false;
    for (let i = 0; i < 16; i++) { if (Math.abs(e[i] - was[i]) > 1e-5) moved = true; was[i] = e[i]; }
    this._idle = moved ? 0 : this._idle + dt;
    const sharp = !this._probe && this._idle > 0.5;
    if (sharp === !!this._sharp) return;
    this._sharp = sharp;
    this.maxFps = sharp ? SOFT_STILL_FPS : SOFT_FPS;
    this._settle = Math.max(this._settle, 0.5);
    this.resize();
  }

  /** Quality rung 0 (best) … last (lightest). Remembered for the rest of the visit. */
  setLevel(level) {
    level = Math.max(0, Math.min(this.ladder.length - 1, level));
    if (level === this.level) return;
    this.level = level;
    this._slow = 0; this._settle = 0.8;
    if (this.mode === 'auto') { try { sessionStorage.setItem(this.levelKey, level); } catch { /* private mode */ } }
    this.resize();
    this.hooks.onQuality?.(this.quality);
  }
  get quality() { return { mode: this.mode, level: this.level, software: this.software, lowPower: this.lowPower, glow: !!this.post && !!this.ladder[this.level].glow }; }

  _dispose() {
    this._fly = null;
    this.updaters.length = 0;
    const seenTex = new Set();
    this.scene.traverse((o) => {
      o.geometry?.dispose?.();
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of mats) {
        for (const v of Object.values(m)) if (v?.isTexture && !v.userData.cached && !seenTex.has(v)) { seenTex.add(v); v.dispose(); }
        if (m.uniforms) for (const u of Object.values(m.uniforms)) if (u.value?.isTexture && !u.value.userData.cached) u.value.dispose();
        m.dispose();
      }
      o.dispose?.();
      o.userData?.dispose?.();
    });
    this.scene.clear();
    this.scene.fog = null;
    this.scene.environment?.dispose();
    this.scene.environment = null;
  }
}
