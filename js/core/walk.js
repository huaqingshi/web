// Walk — first-person exploring for any scene: stand on the ground and walk around at eye level.
//
//   keyboard   W A S D or arrow keys to move, Shift to run
//   mouse      click the picture to capture the mouse, then move it to look (Esc frees it again)
//   touch      drag the left half of the screen to move, the right half to look
//
// Nothing has to be prepared per object: when walk mode starts, the walker reads every solid mesh
// in the scene once (the "ground map" below) and afterwards asks it two questions each frame —
// "how high is the ground here?" and "is there a wall in front of me?".
//
// Per scene, in the scene file (all optional — see README, "Walk mode"):
//   walk: {
//     start: [x, y, z],   where you appear (y is only a hint: you land on the first surface at or below it)
//     look: [x, y, z],    the point you face at the start
//     eye: 1.7,           eye height in scene units — this sets the scale of everything else
//     speed: 3 × eye,     walking speed in units per second (running is 2.2 × faster)
//     radius: 150,        how far from the start you may roam
//     fov: 62,            lens angle
//     minY: number,       ground lower than this cannot be walked on (water does this automatically)
//     maxDrop: 1.2 × eye  the highest ledge you can step off
//     probes: [0.32, 0.8] heights (as shares of eye height) at which walls are felt for: knee and chest
//     climb: number       lets you scramble up banks this high (in scene units), e.g. from one rice terrace to the next;
//                         without it you can only step up a third of your eye height
//   }
//   walk: false           → no walk mode for this scene
// Any object with `userData.noWalk = true` is ignored (you walk straight through it).
import * as THREE from 'three';

const SKIP_NAME = /^(Sky|Mist|Water|Particles|Plume|Glow)/;
const MAX_TRIANGLES = 900000;

// ---------------------------------------------------------------------------------------------
// The ground map: every solid triangle near the start, sorted into a grid of square cells so a
// question about one spot only has to look at the handful of triangles in that cell.
class GroundMap {
  constructor(scene, cx, cz, radius, cellHint, still = null, tolerance = 1) {
    const t0 = performance.now();
    this.x0 = cx - radius; this.z0 = cz - radius; this.size = radius * 2;
    this.waterY = -Infinity;
    this.still = still; this.tolerance = tolerance;
    this._collect(scene, cx - radius, cz - radius, cx + radius, cz + radius);
    this._buildGrid(cellHint);
    this.buildMs = performance.now() - t0;
  }

  _collect(scene, x0, z0, x1, z1) {
    let buf = new Float32Array(9 * 65536), n = 0, scratch = new Float32Array(3 * 4096);
    const world = new THREE.Matrix4(), inst = new THREE.Matrix4(), box = new THREE.Box3();
    const addGeometry = (geo, m) => {
      const pos = geo.attributes.position;
      if (!pos) return;
      const e = m.elements, vc = pos.count;
      if (scratch.length < vc * 3) scratch = new Float32Array(vc * 3);
      const fast = !pos.isInterleavedBufferAttribute && pos.itemSize === 3 && !pos.normalized;
      const a = pos.array;
      for (let v = 0; v < vc; v++) {
        const x = fast ? a[v * 3] : pos.getX(v), y = fast ? a[v * 3 + 1] : pos.getY(v), z = fast ? a[v * 3 + 2] : pos.getZ(v);
        scratch[v * 3] = e[0] * x + e[4] * y + e[8] * z + e[12];
        scratch[v * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
        scratch[v * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      }
      const idx = geo.index ? geo.index.array : null;
      const tc = Math.floor((idx ? idx.length : vc) / 3);
      for (let t = 0; t < tc; t++) {
        const ia = (idx ? idx[t * 3] : t * 3) * 3, ib = (idx ? idx[t * 3 + 1] : t * 3 + 1) * 3, ic = (idx ? idx[t * 3 + 2] : t * 3 + 2) * 3;
        const ax = scratch[ia], az = scratch[ia + 2], bx = scratch[ib], bz = scratch[ib + 2], cx = scratch[ic], cz = scratch[ic + 2];
        if ((ax < x0 && bx < x0 && cx < x0) || (ax > x1 && bx > x1 && cx > x1) || (az < z0 && bz < z0 && cz < z0) || (az > z1 && bz > z1 && cz > z1)) continue;
        if (n + 9 > buf.length) { const bigger = new Float32Array(buf.length * 2); bigger.set(buf); buf = bigger; }
        buf[n++] = ax; buf[n++] = scratch[ia + 1]; buf[n++] = az;
        buf[n++] = bx; buf[n++] = scratch[ib + 1]; buf[n++] = bz;
        buf[n++] = cx; buf[n++] = scratch[ic + 1]; buf[n++] = cz;
      }
    };
    const solid = (o) => {
      const mat = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!mat || mat.visible === false) return false;
      if (mat.transparent && mat.depthWrite === false) return false;   // mist, halos, light shafts
      if (mat.blending === THREE.AdditiveBlending) return false;
      return true;
    };
    // Things that have moved since the scene opened (trams, boats, passers-by) are left out, so they
    // never become invisible walls standing where they happened to be when you started walking.
    const moving = (o) => {
      const was = this.still?.get(o);
      if (!was) return false;
      const e = o.matrixWorld.elements;
      if (Math.hypot(e[12] - was[0], e[13] - was[1], e[14] - was[2]) > this.tolerance) return true;
      return o.isInstancedMesh && o.instanceMatrix.version !== was[3];
    };
    const visit = (o) => {
      if (!o.visible || o.userData.noWalk) return;
      if (o.isMesh && SKIP_NAME.test(o.name)) {
        if (o.name.startsWith('Water')) { box.setFromObject(o); this.waterY = Math.max(this.waterY, box.max.y); }
        return;
      }
      if (o.isMesh && o.geometry && solid(o) && !moving(o) && n / 9 < MAX_TRIANGLES) {
        if (o.isInstancedMesh) {
          const per = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position?.count || 0) / 3;
          if (n / 9 + per * o.count < MAX_TRIANGLES) {
            for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, inst); world.multiplyMatrices(o.matrixWorld, inst); addGeometry(o.geometry, world); }
          }
        } else if (!o.isSkinnedMesh) addGeometry(o.geometry, o.matrixWorld);
      }
      for (const c of o.children) visit(c);
    };
    scene.updateMatrixWorld(true);
    visit(scene);
    this.tris = buf.subarray(0, n);
    this.count = n / 9;
  }

  _buildGrid(cellHint) {
    const T = this.tris, count = this.count;
    let N = Math.max(8, Math.min(256, Math.ceil(this.size / cellHint)));
    for (;;) {
      const cs = this.size / N, starts = new Uint32Array(N * N + 1);
      const range = (t, out) => {
        const o = t * 9;
        out[0] = Math.max(0, Math.floor((Math.min(T[o], T[o + 3], T[o + 6]) - this.x0) / cs));
        out[1] = Math.min(N - 1, Math.floor((Math.max(T[o], T[o + 3], T[o + 6]) - this.x0) / cs));
        out[2] = Math.max(0, Math.floor((Math.min(T[o + 2], T[o + 5], T[o + 8]) - this.z0) / cs));
        out[3] = Math.min(N - 1, Math.floor((Math.max(T[o + 2], T[o + 5], T[o + 8]) - this.z0) / cs));
      };
      const r = [0, 0, 0, 0];
      let total = 0;
      for (let t = 0; t < count; t++) {
        range(t, r);
        for (let j = r[2]; j <= r[3]; j++) for (let i = r[0]; i <= r[1]; i++) { starts[j * N + i + 1]++; total++; }
      }
      if (total > 7e6 && N > 16) { N = Math.ceil(N / 2); continue; } // too many big triangles: use coarser cells
      for (let c = 0; c < N * N; c++) starts[c + 1] += starts[c];
      const fill = starts.slice(0, N * N), items = new Uint32Array(total);
      for (let t = 0; t < count; t++) {
        range(t, r);
        for (let j = r[2]; j <= r[3]; j++) for (let i = r[0]; i <= r[1]; i++) items[fill[j * N + i]++] = t;
      }
      this.N = N; this.cs = cs; this.starts = starts; this.items = items;
      return;
    }
  }

  /** Highest surface at (x, z) that lies between yMin and yMax. Fills out.y and out.ny (1 = level, 0 = vertical). */
  ground(x, z, yMax, yMin, out) {
    const i = Math.floor((x - this.x0) / this.cs), j = Math.floor((z - this.z0) / this.cs), N = this.N;
    if (i < 0 || j < 0 || i >= N || j >= N) return false;
    const T = this.tris, items = this.items;
    let best = -Infinity, bestT = -1;
    for (let k = this.starts[j * N + i], end = this.starts[j * N + i + 1]; k < end; k++) {
      const o = items[k] * 9;
      const ax = T[o], az = T[o + 2], bx = T[o + 3], bz = T[o + 5], cx = T[o + 6], cz = T[o + 8];
      const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (d > -1e-9 && d < 1e-9) continue; // seen edge-on from above
      const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d;
      const v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
      if (u < -1e-5 || v < -1e-5 || u + v > 1.00001) continue;
      const y = u * T[o + 1] + v * T[o + 4] + (1 - u - v) * T[o + 7];
      if (y > best && y <= yMax && y >= yMin) { best = y; bestT = o; }
    }
    if (bestT < 0) return false;
    const o = bestT;
    const e1x = T[o + 3] - T[o], e1y = T[o + 4] - T[o + 1], e1z = T[o + 5] - T[o + 2];
    const e2x = T[o + 6] - T[o], e2y = T[o + 7] - T[o + 1], e2z = T[o + 8] - T[o + 2];
    const nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
    out.y = best;
    out.ny = Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1);
    return true;
  }

  /** Level ray from (ox, oy, oz) along the unit direction (dx, dz). Fills out.t, out.nx, out.nz for the nearest wall within len. */
  ray(ox, oy, oz, dx, dz, len, out) {
    const N = this.N, cs = this.cs, T = this.tris, items = this.items;
    const ex = ox + dx * len, ez = oz + dz * len;
    const i0 = Math.max(0, Math.floor((Math.min(ox, ex) - this.x0) / cs)), i1 = Math.min(N - 1, Math.floor((Math.max(ox, ex) - this.x0) / cs));
    const j0 = Math.max(0, Math.floor((Math.min(oz, ez) - this.z0) / cs)), j1 = Math.min(N - 1, Math.floor((Math.max(oz, ez) - this.z0) / cs));
    let best = len, hit = false;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      for (let k = this.starts[j * N + i], end = this.starts[j * N + i + 1]; k < end; k++) {
        const o = items[k] * 9;
        const ay = T[o + 1], by = T[o + 4], cy = T[o + 7];
        if ((ay < oy && by < oy && cy < oy) || (ay > oy && by > oy && cy > oy)) continue; // entirely below or above the ray
        const ax = T[o], az = T[o + 2];
        const e1x = T[o + 3] - ax, e1y = by - ay, e1z = T[o + 5] - az;
        const e2x = T[o + 6] - ax, e2y = cy - ay, e2z = T[o + 8] - az;
        const px = -dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y;
        const det = e1x * px + e1y * py + e1z * pz;
        if (det > -1e-10 && det < 1e-10) continue;
        const inv = 1 / det, tx = ox - ax, ty = oy - ay, tz = oz - az;
        const u = (tx * px + ty * py + tz * pz) * inv;
        if (u < 0 || u > 1) continue;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x;
        const v = (dx * qx + dz * qz) * inv;
        if (v < 0 || u + v > 1) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) * inv;
        if (t > 1e-5 && t < best) {
          best = t; hit = true;
          let nx = e1y * e2z - e1z * e2y, nz = e1x * e2y - e1y * e2x;
          const l = Math.hypot(nx, nz) || 1;
          nx /= l; nz /= l;
          if (nx * dx + nz * dz > 0) { nx = -nx; nz = -nz; } // make the normal face the walker
          out.nx = nx; out.nz = nz;
        }
      }
    }
    out.t = best;
    return hit;
  }
}

// ---------------------------------------------------------------------------------------------
export class Walker {
  /** @param {import('./stage.js').Stage} stage */
  constructor(stage) {
    this.stage = stage;
    this.active = false;
    this.locked = false;          // true while the mouse is captured
    this.keys = new Set();
    this.pos = new THREE.Vector3(); // feet
    this.vel = new THREE.Vector2();
    this.yaw = 0; this.pitch = 0;
    this.stick = { x: 0, y: 0 };  // touch: analogue move, −1 … 1
    this._g = { y: 0, ny: 1 }; this._h = { t: 0, nx: 0, nz: 0 };
    this._gait = 0; this._gaitAmp = 0; this._rest = 1; this._foot = 1;   // the walking rhythm (see _place)
    this._bind();
  }

  /** Does this scene allow walking? */
  get available() { return !!this.stage.def && this.stage.def.walk !== false; }

  _settings() {
    const def = this.stage.def, w = (def.walk && typeof def.walk === 'object') ? def.walk : {}, cam = def.camera || {};
    const eye = w.eye ?? 1.7;
    const target = new THREE.Vector3(...(cam.target ?? [0, 0, 0])), home = new THREE.Vector3(...(cam.position ?? [40, 30, 60]));
    // default start: on the ground part-way between the opening camera and what it looks at
    const flat = new THREE.Vector3(home.x - target.x, 0, home.z - target.z);
    const dist = Math.min(flat.length() * 0.45, eye * 14);
    const auto = target.clone().add(flat.setLength(dist || 0.001));
    const start = w.start ? [w.start[0], w.start.length > 2 ? w.start[1] : home.y, w.start[w.start.length - 1]] : [auto.x, Math.max(home.y, target.y), auto.z];
    return {
      eye, start,
      look: w.look ?? cam.target ?? [0, 0, 0],
      speed: w.speed ?? eye * 3,
      radius: w.radius ?? Math.min(cam.maxDistance ?? 300, eye * 150),
      fov: w.fov ?? 62,
      minY: w.minY ?? -Infinity,
      maxDrop: w.maxDrop ?? eye * 1.2,
      // a scene that sets `climb` lets you scramble up banks that high: walls are then felt for only above it
      climb: w.climb ?? eye * 0.34,
      scramble: w.climb != null,
      probes: w.climb != null ? [(w.climb + eye * 0.15) / eye] : (w.probes ?? [0.32, 0.8]),
    };
  }

  enter() {
    const stage = this.stage;
    if (this.active || !this.available || !stage.running) return false;
    const s = this.s = this._settings();
    this.map = new GroundMap(stage.scene, s.start[0], s.start[2], s.radius, Math.max(s.eye * 1.4, s.radius / 128), stage.stillness, s.eye * 0.5);
    this.floorMin = Math.max(s.minY, this.map.waterY > -Infinity ? this.map.waterY + s.eye * 0.02 : -Infinity);
    if (!this._spawn()) { this.map = null; return false; }

    const cam = stage.camera, c = stage.controls;
    this.saved = { position: cam.position.clone(), target: c.target.clone(), fov: cam.fov, near: cam.near, autoRotate: c.autoRotate };
    stage._fly = null;
    c.enabled = false; c.autoRotate = false;
    cam.fov = s.fov; cam.near = s.eye * 0.1; cam.updateProjectionMatrix();
    cam.rotation.order = 'YXZ';
    this.vel.set(0, 0); this.keys.clear(); this.stick.x = this.stick.y = 0;
    this.active = true;
    this._place(0);
    stage.hooks.onWalk?.(true);
    return true;
  }

  exit() {
    if (!this.active) return;
    const stage = this.stage, cam = stage.camera, c = stage.controls, sv = this.saved;
    this.active = false;
    this.map = null;
    if (document.pointerLockElement === stage.renderer.domElement) document.exitPointerLock();
    cam.fov = sv.fov; cam.near = sv.near; cam.updateProjectionMatrix();
    // hand the camera back to the orbit view and glide to where it was
    const ahead = new THREE.Vector3(0, 0, -1).applyEuler(cam.rotation).multiplyScalar(this.s.eye * 6).add(cam.position);
    c.target.copy(ahead);
    c.enabled = true;
    stage.flyTo({ position: sv.position, target: sv.target, duration: 1.3 });
    stage.hooks.onWalk?.(false);
  }

  toggle() { return this.active ? (this.exit(), false) : this.enter(); }

  /** Go back to the starting spot. */
  respawn() { if (this.active && this._spawn()) { this.vel.set(0, 0); this._place(0); } }

  _spawn() {
    const s = this.s, map = this.map, g = this._g;
    const [sx, sy, sz] = s.start;
    // the spot asked for, then rings around it until solid, level, dry ground turns up
    for (let ring = 0; ring <= 30; ring++) {
      const n = ring ? 12 : 1, r = ring * s.eye * 0.7;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + ring * 0.6, x = sx + Math.cos(a) * r, z = sz + Math.sin(a) * r;
        // the first surface at or below the hint; where the land is higher than the hint, its top
        if ((map.ground(x, z, sy + s.eye * 0.5, -Infinity, g) || map.ground(x, z, Infinity, -Infinity, g)) && g.ny > 0.6 && g.y >= this.floorMin) {
          this.pos.set(x, g.y, z);
          this.feetY = g.y;
          const dx = s.look[0] - x, dy = s.look[1] - (g.y + s.eye), dz = s.look[2] - z;
          this.yaw = Math.atan2(-dx, -dz);
          this.pitch = Math.max(-0.12, Math.min(0.22, Math.atan2(dy, Math.hypot(dx, dz) || 1)));
          return true;
        }
      }
    }
    return false;
  }

  // --- input -------------------------------------------------------------------------------
  _bind() {
    const canvas = this.stage.renderer.domElement;
    const typing = (e) => e.target?.matches?.('input, textarea, select');
    addEventListener('keydown', (e) => {
      if (!this.active || typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^(Key[WASD]|Arrow(Up|Down|Left|Right)|Shift(Left|Right)|Space)$/.test(e.code)) { this.keys.add(e.code); e.preventDefault(); }
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === canvas;
      if (!this.locked) this.keys.clear();
      this.stage.hooks.onWalkLock?.(this.locked);
    });
    document.addEventListener('mousemove', (e) => { if (this.active && this.locked) this.turn(e.movementX, e.movementY, 0.0022); });

    // mouse: a click captures the pointer; touch and pen: drag left half to move, right half to look
    const touches = new Map();
    canvas.addEventListener('pointerdown', (e) => {
      if (!this.active) return;
      if (e.pointerType === 'mouse') {
        if (!this.locked) { try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* not allowed right now */ } }
        touches.set(e.pointerId, { look: true, x: e.clientX, y: e.clientY }); // until the capture arrives, dragging looks too
      } else {
        const left = e.clientX < innerWidth * 0.45 && ![...touches.values()].some((t) => !t.look);
        touches.set(e.pointerId, { look: !left, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY });
        if (left) this.stage.hooks.onWalkStick?.(e.clientX, e.clientY, 0, 0);
      }
      try { canvas.setPointerCapture(e.pointerId); } catch { /* fine */ }
    });
    canvas.addEventListener('pointermove', (e) => {
      const t = touches.get(e.pointerId);
      if (!t || !this.active) return;
      if (t.look) {
        if (!this.locked) this.turn(e.clientX - t.x, e.clientY - t.y, e.pointerType === 'mouse' ? 0.004 : 0.006);
        t.x = e.clientX; t.y = e.clientY;
      } else {
        const R = 56, dx = Math.max(-R, Math.min(R, e.clientX - t.x0)), dy = Math.max(-R, Math.min(R, e.clientY - t.y0));
        this.stick.x = dx / R; this.stick.y = -dy / R;
        this.stage.hooks.onWalkStick?.(t.x0, t.y0, dx, dy);
      }
    });
    const end = (e) => {
      const t = touches.get(e.pointerId);
      if (!t) return;
      touches.delete(e.pointerId);
      if (!t.look) { this.stick.x = this.stick.y = 0; this.stage.hooks.onWalkStick?.(null); }
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
  }

  turn(dx, dy, k) {
    this.yaw -= dx * k;
    this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch - dy * k));
  }

  // --- each frame --------------------------------------------------------------------------
  update(dt) {
    const s = this.s, K = this.keys;
    // arrow keys left/right turn; everything else is movement relative to where you face
    const turn = (K.has('ArrowLeft') ? 1 : 0) - (K.has('ArrowRight') ? 1 : 0);
    if (turn) this.yaw += turn * dt * 1.9;
    let f = (K.has('KeyW') || K.has('ArrowUp') ? 1 : 0) - (K.has('KeyS') || K.has('ArrowDown') ? 1 : 0) + this.stick.y;
    let r = (K.has('KeyD') ? 1 : 0) - (K.has('KeyA') ? 1 : 0) + this.stick.x;
    const l = Math.hypot(f, r);
    if (l > 1) { f /= l; r /= l; }
    const run = K.has('ShiftLeft') || K.has('ShiftRight') || Math.hypot(this.stick.x, this.stick.y) > 0.92;
    this.running = run && l > 0;
    const speed = s.speed * (run ? 2.2 : 1);
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    const wx = (-sin * f + cos * r) * speed, wz = (-cos * f - sin * r) * speed;
    const k = Math.min(1, dt * 10);
    this.vel.x += (wx - this.vel.x) * k; this.vel.y += (wz - this.vel.y) * k;

    let dx = this.vel.x * dt, dz = this.vel.y * dt;
    const len = Math.hypot(dx, dz), x0 = this.pos.x, z0 = this.pos.z;
    if (len > s.eye * 1e-4) {
      // long steps (a slow frame, running) are taken in pieces so nothing thin is skipped over
      const pieces = Math.min(6, Math.ceil(len / (s.eye * 0.2)));
      dx /= pieces; dz /= pieces;
      for (let i = 0; i < pieces; i++) if (!this._step(dx, dz)) { this.vel.multiplyScalar(0.5); break; }
    }
    this._place(dt, Math.hypot(this.pos.x - x0, this.pos.z - z0));   // the distance really covered: none against a wall
  }

  /** Try to move the feet by (dx, dz). Slides along walls; refuses water, cliffs and the edge of the map. */
  _step(dx, dz) {
    const s = this.s, map = this.map, h = this._h, g = this._g, p = this.pos;
    const body = s.eye * 0.28;                 // how close you may get to a wall
    for (let pass = 0; pass < 2; pass++) {
      const len = Math.hypot(dx, dz);
      if (len < 1e-7) return false;
      const ux = dx / len, uz = dz / len;
      let wall = false;
      for (const height of s.probes) {           // knee and chest by default
        if (map.ray(p.x, this.feetY + s.eye * height, p.z, ux, uz, len + body, h)) { wall = true; break; }
      }
      if (!wall) break;
      if (pass === 1) return false;
      const along = dx * h.nx + dz * h.nz;       // slide: drop the part of the step that goes into the wall
      dx -= along * h.nx; dz -= along * h.nz;
    }
    const nx = p.x + dx, nz = p.z + dz;
    if (Math.hypot(nx - s.start[0], nz - s.start[2]) > s.radius * 0.96) return false;
    if (!map.ground(nx, nz, this.feetY + s.climb, this.feetY - s.maxDrop, g)) return false;        // nothing to stand on
    if (g.y < this.floorMin) return false;                                                        // water
    if (g.ny < 0.42 && g.y > this.feetY && !s.scramble) return false;                             // too steep to climb
    p.x = nx; p.z = nz; this.feetY = g.y;
    return true;
  }

  _place(dt, moved = 0) {
    const s = this.s, cam = this.stage.camera, p = this.pos;
    p.y += (this.feetY - p.y) * (dt ? Math.min(1, dt * 12) : 1); // steps and kerbs are smoothed
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // The walking rhythm goes by time, not by distance: scenes differ greatly in scale and you cover ground
    // faster than a person would, so counting distance gave a patter of tiny steps. A person takes about two
    // steps a second at a walk and nearly three at a run; slower when held up, none when stopped by a wall.
    // The view dips once per step and the footfall (js/core/audio.js makes the sound) comes at the bottom.
    if (dt) {
      const pace = moved / (s.speed * dt);                       // 1 = walking speed, 2.2 = running
      const going = pace > 0.2;
      if (going) {
        if (this._rest > 0.3) this._gait = 0.55;                 // setting off: the first foot comes down soon
        this._rest = 0;
        const cadence = pace <= 1 ? 1.9 * Math.sqrt(pace) : 1.9 + (Math.min(pace, 2.2) - 1) * 0.75;
        const before = Math.floor(this._gait);
        this._gait += cadence * Math.min(dt, 0.25);
        if (Math.floor(this._gait) > before) { this._foot = -this._foot; this.stage.hooks.onFootstep?.(this._foot, pace > 1.5); }
      } else this._rest += dt;
      this._gaitAmp += ((going ? 1 : 0) - this._gaitAmp) * Math.min(1, dt * 8);
    }
    const bob = still ? 0 : -Math.cos(this._gait * Math.PI * 2) * s.eye * 0.012 * this._gaitAmp;
    cam.position.set(p.x, p.y + s.eye + bob, p.z);
    cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }
}
