// WarTablePieces — everything that stands or moves on the war-table map:
//   createWarTableCities()   the miniature cities, castles, forts, camps and ports (one mesh)
//   createWarTableArmies()   banner tokens that bob in place or march along a path
//   createWarTableFleets()   little junks that sail the sea lanes
//   createWarTableRoutes()   trade routes drawn as pulsing lines of light
//   createWarTableFog()      the "fog of war": dark cloud that creeps over the edges of the known world
//   createWarTableGeneral()  one oversized commander piece (for the "great man" point of interest)
// All of them take `project(lon, lat, lift)` from the map (see WarTableMap.js) so they sit on the relief.
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { noiseTexture } from '../core/textures.js';

const REALM_COLORS = { crimson: 0xd8402e, jade: 0x35b071, gold: 0xe6b032, azure: 0x3f86e0, violet: 0x9a62dc, steppe: 0xc8823a, none: 0xb8b0a0 };
export const warRealmColor = (id) => REALM_COLORS[id] ?? 0xb8b0a0;

// --- cities ------------------------------------------------------------------------------------------
const WALL = 0xb8a68a, ROOF = 0x39424c, TIMBER = 0x9a2f22, STONE = 0x8a8478, WHITE = 0xece6d8, THATCH = 0xb89a5a;
function roof(pb, x, y, z, w, d, h, color = ROOF) { // a little hip roof: a squashed four-sided cone
  pb.cone(0.72, h, 4, { pos: [x, y + h / 2, z], rot: [0, Math.PI / 4, 0], scale: [w, 1, d], color });
}
const BUILD = {
  walled(pb, p, s, flag) {
    const w = 0.5 * s, h = 0.11 * s;
    for (const [dx, dz, lw, ld] of [[0, -w, 2 * w, 0.07], [0, w, 2 * w, 0.07], [-w, 0, 0.07, 2 * w], [w, 0, 0.07, 2 * w]]) pb.box(lw + 0.07, h, ld + 0.0, { pos: [p.x + dx, p.y + h / 2, p.z + dz], color: WALL });
    for (const [dx, dz] of [[0, -w], [0, w], [-w, 0], [w, 0]]) { // gate towers
      pb.box(0.16 * s, h * 1.7, 0.16 * s, { pos: [p.x + dx, p.y + h * 0.85, p.z + dz], color: TIMBER });
      roof(pb, p.x + dx, p.y + h * 1.7, p.z + dz, 0.2 * s, 0.2 * s, 0.09 * s);
    }
    pb.box(0.36 * s, 0.1 * s, 0.26 * s, { pos: [p.x, p.y + 0.05 * s, p.z - 0.08 * s], color: WHITE });   // palace terrace + hall
    pb.box(0.28 * s, 0.11 * s, 0.18 * s, { pos: [p.x, p.y + 0.155 * s, p.z - 0.08 * s], color: TIMBER });
    roof(pb, p.x, p.y + 0.21 * s, p.z - 0.08 * s, 0.36 * s, 0.24 * s, 0.13 * s, 0xc9a23a);
    for (const [dx, dz] of [[-0.25, 0.22], [0.22, 0.26], [-0.22, -0.3], [0.27, -0.2], [0.05, 0.3]]) { // wards
      pb.box(0.14 * s, 0.05 * s, 0.1 * s, { pos: [p.x + dx * s, p.y + 0.025 * s, p.z + dz * s], color: 0xd8c8a8 });
      roof(pb, p.x + dx * s, p.y + 0.05 * s, p.z + dz * s, 0.15 * s, 0.11 * s, 0.05 * s);
    }
    flag(0.3 * s, 0, 0.62 * s);
  },
  castle(pb, p, s, flag) {
    pb.cyl(0.36 * s, 0.46 * s, 0.14 * s, 4, { pos: [p.x, p.y + 0.07 * s, p.z], rot: [0, Math.PI / 4, 0], color: STONE });   // stone base
    let y = p.y + 0.14 * s, w = 0.42 * s;
    for (let i = 0; i < 3; i++) { // stacked storeys, each with its own eaves
      pb.box(w, 0.13 * s, w * 0.8, { pos: [p.x, y + 0.065 * s, p.z], color: WHITE });
      roof(pb, p.x, y + 0.13 * s, p.z, w * 0.95, w * 0.8, 0.09 * s, 0x2f3a44);
      y += 0.17 * s; w *= 0.72;
    }
    pb.box(0.04 * s, 0.02 * s, 0.16 * s, { pos: [p.x, y + 0.03 * s, p.z], color: 0xe3b450 });   // gilded ridge ornament
    flag(0.36 * s, 0.1 * s, 0.6 * s);
  },
  fortress(pb, p, s, flag) {
    pb.cyl(0.42 * s, 0.56 * s, 0.14 * s, 9, { pos: [p.x, p.y + 0.06 * s, p.z], color: 0x7d8a62 });         // the hill
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; pb.box(0.3 * s, 0.08 * s, 0.05 * s, { pos: [p.x + Math.cos(a) * 0.4 * s, p.y + 0.17 * s, p.z + Math.sin(a) * 0.4 * s], rot: [0, -a + Math.PI / 2, 0], color: STONE }); }
    pb.box(0.3 * s, 0.1 * s, 0.2 * s, { pos: [p.x, p.y + 0.19 * s, p.z], color: 0x7a3a2a });
    roof(pb, p.x, p.y + 0.24 * s, p.z, 0.4 * s, 0.28 * s, 0.12 * s, 0x3a4a5a);
    pb.box(0.14 * s, 0.14 * s, 0.1 * s, { pos: [p.x, p.y + 0.2 * s, p.z + 0.4 * s], color: 0x7a3a2a });         // gate pavilion
    roof(pb, p.x, p.y + 0.27 * s, p.z + 0.4 * s, 0.2 * s, 0.14 * s, 0.07 * s, 0x3a4a5a);
    flag(-0.3 * s, 0.1 * s, 0.6 * s);
  },
  camp(pb, p, s, flag) {
    for (const [dx, dz, k] of [[0, 0, 1.3], [-0.34, 0.16, 0.8], [0.32, 0.2, 0.85], [0.1, -0.34, 0.75], [-0.26, -0.24, 0.7], [0.4, -0.16, 0.6]]) {
      pb.cyl(0.13 * s * k, 0.14 * s * k, 0.08 * s * k, 10, { pos: [p.x + dx * s, p.y + 0.04 * s * k, p.z + dz * s], color: 0xe8e0cc });     // felt tent wall
      pb.cone(0.145 * s * k, 0.08 * s * k, 10, { pos: [p.x + dx * s, p.y + 0.12 * s * k, p.z + dz * s], color: 0xd0c4a4 });
      pb.cyl(0.03 * s * k, 0.03 * s * k, 0.012, 6, { pos: [p.x + dx * s, p.y + 0.162 * s * k, p.z + dz * s], color: 0x4a3626 });               // smoke ring
    }
    flag(0, 0.02, 0.7 * s);
  },
  port(pb, p, s, flag) {
    for (const [dx, dz, w, h] of [[-0.18, -0.1, 0.22, 0.09], [0.12, -0.16, 0.2, 0.07], [0.02, 0.1, 0.26, 0.08], [-0.26, 0.16, 0.16, 0.06], [0.3, 0.08, 0.14, 0.06]]) {
      pb.box(w * s, h * s, 0.14 * s, { pos: [p.x + dx * s, p.y + (h * s) / 2, p.z + dz * s], color: 0xdccfb2 });
      roof(pb, p.x + dx * s, p.y + h * s, p.z + dz * s, (w + 0.03) * s, 0.17 * s, 0.06 * s);
    }
    pb.cyl(0.05 * s, 0.07 * s, 0.34 * s, 6, { pos: [p.x + 0.34 * s, p.y + 0.17 * s, p.z - 0.3 * s], color: 0xe6ddc8 });     // beacon tower
    pb.cone(0.08 * s, 0.07 * s, 6, { pos: [p.x + 0.34 * s, p.y + 0.375 * s, p.z - 0.3 * s], color: 0x9a2f22 });
    pb.box(0.5 * s, 0.02 * s, 0.06 * s, { pos: [p.x, p.y + 0.015, p.z + 0.36 * s], color: THATCH });                         // jetty
    flag(-0.36 * s, 0, 0.5 * s);
  },
};

/**
 * @param {object} o
 * @param {Array}  o.cities   [{ lon, lat, kind, size, realm }]
 * @param {Function} o.project map.userData.project
 * @param {number} o.scale    overall size of the miniatures
 */
export function createWarTableCities({ cities, project, scale = 0.85 }) {
  const pb = new PartBuilder();
  for (const c of cities) {
    const p = project(c.lon, c.lat, 0.01), s = (c.size ?? 1) * scale;
    const flag = (dx, dz, h) => { // every city flies its realm's colour
      pb.cyl(0.012, 0.012, h, 5, { pos: [p.x + dx, p.y + h / 2, p.z + dz], color: 0x2a2018 });
      pb.box(0.2 * s, 0.11 * s, 0.012, { pos: [p.x + dx + 0.1 * s, p.y + h - 0.06 * s, p.z + dz], color: warRealmColor(c.realm) });
    };
    (BUILD[c.kind] ?? BUILD.walled)(pb, p, s, flag);
  }
  const mesh = pb.build(paintMaterial({ roughness: 0.6, flatShading: true }));
  mesh.name = 'WarTableCities';
  return mesh;
}

// --- moving tokens (shared machinery) ----------------------------------------------------------------------
// units: [{ at: [lon, lat] }                      stands and bobs
//         { path: [[lon, lat], …], speed, ping }  travels the path; ping = turn round at the end (default) or loop
//         plus realm (colour) and size ]
function createTokens({ geometry, units, project, heightAt = null, lift, bob, name, tilt = 0 }) {
  const mesh = new THREE.InstancedMesh(geometry, paintMaterial({ roughness: 0.5, metalness: 0.1 }), units.length);
  mesh.name = name;
  mesh.castShadow = true;
  const dummy = new THREE.Object3D(), color = new THREE.Color(), a = new THREE.Vector3(), b = new THREE.Vector3();
  const paths = units.map((un) => (un.path ? un.path.map(([lo, la]) => project(lo, la, 0)) : null));
  const homes = units.map((un) => (un.at ? project(un.at[0], un.at[1], 0) : null));
  const lengths = paths.map((p) => (p ? p.slice(1).reduce((acc, q, i) => { acc.push(acc[i] + q.distanceTo(p[i])); return acc; }, [0]) : null));
  units.forEach((un, i) => mesh.setColorAt(i, color.set(warRealmColor(un.realm))));
  mesh.instanceColor.needsUpdate = true;
  const place = (t) => {
    units.forEach((un, i) => {
      const s = un.size ?? 1;
      let heading = un.heading ?? 0;
      if (paths[i]) {
        const len = lengths[i], total = len[len.length - 1];
        let k = ((t * (un.speed ?? 0.25) + (un.offset ?? i * 0.37)) / total) % (un.ping === false ? 1 : 2);
        let back = false;
        if (k > 1) { k = 2 - k; back = true; }
        const dist = k * total;
        let j = 1; while (j < len.length - 1 && len[j] < dist) j++;
        const f = (dist - len[j - 1]) / Math.max(1e-5, len[j] - len[j - 1]);
        a.copy(paths[i][j - 1]); b.copy(paths[i][j]);
        dummy.position.lerpVectors(a, b, f);
        if (heightAt) dummy.position.y = heightAt(dummy.position.x, dummy.position.z);   // march over the hills, not through them
        heading = Math.atan2(b.x - a.x, b.z - a.z) + (back ? Math.PI : 0);
      } else dummy.position.copy(homes[i]);
      dummy.position.y += lift + bob * (0.5 + 0.5 * Math.sin(t * 1.7 + i * 1.9));
      dummy.rotation.set(tilt * Math.sin(t * 1.3 + i), heading, tilt * Math.cos(t * 1.1 + i * 2));
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  place(0);
  mesh.frustumCulled = false;
  mesh.userData.update = place;
  return mesh;
}

export function createWarTableArmies({ units, project, heightAt = null, lift = 0.05, bob = 0.07 }) {
  const pb = new PartBuilder(); // white = takes the realm colour; grey parts stay darker
  pb.cyl(0.16, 0.19, 0.07, 14, { pos: [0, 0.035, 0], color: 0xffffff });                 // base disc
  pb.cyl(0.11, 0.11, 0.012, 14, { pos: [0, 0.076, 0], color: 0x3a3a3a });
  pb.cyl(0.014, 0.014, 0.62, 6, { pos: [0, 0.38, 0], color: 0x4a4a4a });                 // pole
  pb.sphere(0.03, { pos: [0, 0.7, 0], color: 0xbcbcbc }, 8, 6);
  pb.box(0.012, 0.3, 0.26, { pos: [0, 0.52, 0.14], color: 0xffffff });                   // banner
  pb.box(0.014, 0.05, 0.27, { pos: [0, 0.65, 0.14], color: 0x8a8a8a });
  pb.cone(0.05, 0.14, 8, { pos: [0.07, 0.15, -0.04], color: 0xe8e8e8 });                 // three spear-carriers, very abstract
  pb.cone(0.05, 0.14, 8, { pos: [-0.07, 0.15, -0.04], color: 0xe8e8e8 });
  pb.cone(0.05, 0.14, 8, { pos: [0, 0.15, 0.08], color: 0xe8e8e8 });
  return createTokens({ geometry: pb.geometry(), units, project, heightAt, lift, bob, name: 'WarTableArmies' });
}

export function createWarTableFleets({ units, project, lift = 0.05, bob = 0.035 }) {
  const pb = new PartBuilder();
  const hull = new THREE.Shape([[-0.16, 0], [-0.2, 0.07], [0.24, 0.09], [0.17, 0]].map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(hull, { depth: 0.11, bevelEnabled: false });
  g.translate(0, 0, -0.055); g.rotateY(-Math.PI / 2);                                    // bow towards +Z
  pb.add(g, { color: 0x6a6a6a });
  pb.cyl(0.008, 0.008, 0.36, 5, { pos: [0, 0.26, 0.03], color: 0x3a3a3a });
  pb.box(0.2, 0.22, 0.012, { pos: [0, 0.3, 0.04], rot: [0, 0.25, 0], color: 0xffffff });  // main sail
  pb.cyl(0.006, 0.006, 0.24, 5, { pos: [0, 0.2, -0.11], color: 0x3a3a3a });
  pb.box(0.12, 0.13, 0.01, { pos: [0, 0.22, -0.1], rot: [0, 0.25, 0], color: 0xffffff });
  return createTokens({ geometry: pb.geometry(), units, project, lift, bob, name: 'WarTableFleets', tilt: 0.07 });
}

// One big commander on horseback, for the "great man" hotspot. Returns a group; userData.top = head height.
export function createWarTableGeneral({ realm = 'crimson', scale = 1 } = {}) {
  const c = warRealmColor(realm), dark = 0x2a2420, gold = 0xe3b450;
  const pb = new PartBuilder();
  pb.cyl(0.3, 0.34, 0.08, 20, { pos: [0, 0.04, 0], color: dark });
  pb.cyl(0.27, 0.27, 0.014, 20, { pos: [0, 0.087, 0], color: gold });
  pb.sphere(0.17, { pos: [0, 0.42, 0], scale: [0.75, 0.8, 1.5], color: 0x4a3a30 });           // horse body
  for (const [x, z] of [[-0.07, 0.17], [0.07, 0.17], [-0.07, -0.17], [0.07, -0.17]]) pb.cyl(0.028, 0.022, 0.3, 6, { pos: [x, 0.23, z], color: 0x3a2c24 });
  pb.cyl(0.06, 0.085, 0.26, 7, { pos: [0, 0.58, 0.24], rot: [0.75, 0, 0], color: 0x4a3a30 });   // neck
  pb.sphere(0.065, { pos: [0, 0.68, 0.36], scale: [0.8, 0.85, 1.5], color: 0x4a3a30 });         // head
  pb.cone(0.03, 0.24, 5, { pos: [0, 0.42, -0.3], rot: [-2.3, 0, 0], color: 0x1a1512 });         // tail
  pb.cyl(0.085, 0.1, 0.26, 8, { pos: [0, 0.68, -0.02], color: c });                              // rider
  pb.sphere(0.06, { pos: [0, 0.86, -0.02], color: 0xe0c09a }, 8, 6);
  pb.cone(0.075, 0.07, 8, { pos: [0, 0.93, -0.02], color: gold });                               // helmet
  pb.cyl(0.006, 0.006, 0.13, 4, { pos: [0, 1.02, -0.02], color: 0xc0392b });
  pb.box(0.012, 0.3, 0.32, { pos: [0.1, 0.7, -0.14], rot: [0, 0, -0.1], color: c });             // cloak
  pb.cyl(0.01, 0.01, 0.95, 5, { pos: [-0.12, 0.75, 0.02], color: dark });                        // standard
  pb.box(0.012, 0.3, 0.22, { pos: [-0.12, 1.06, 0.14], color: c });
  pb.box(0.014, 0.05, 0.23, { pos: [-0.12, 1.19, 0.14], color: gold });
  const mesh = pb.build(paintMaterial({ roughness: 0.45, metalness: 0.15 }));
  const group = new THREE.Group();
  group.name = 'WarTableGeneral';
  group.add(mesh);
  group.scale.setScalar(scale);
  group.userData.top = 1.25 * scale;
  return group;
}

// --- trade routes -------------------------------------------------------------------------------------------
// routes: [{ points: [[lon, lat], …], color, width }]
export function createWarTableRoutes({ routes, project, heightAt = null, lift = 0.09, width = 0.2, speed = 0.55 }) {
  const pos = [], uv = [], col = [], idx = [];
  const c = new THREE.Color(), side = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
  routes.forEach((r, ri) => {
    const curve = new THREE.CatmullRomCurve3(r.points.map(([lo, la]) => project(lo, la, 0)), false, 'centripetal');
    const n = Math.max(12, Math.round(curve.getLength() * 5)), pts = curve.getSpacedPoints(n), w = (r.width ?? 1) * width;
    c.set(r.color ?? 0xffc46a);
    let dist = 0;
    const base = pos.length / 3;
    pts.forEach((p, i) => {
      if (i) dist += p.distanceTo(pts[i - 1]);
      dir.subVectors(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)]).setY(0).normalize();
      side.crossVectors(dir, up).multiplyScalar(w / 2);
      const q = p.clone();
      q.y = (heightAt ? heightAt(p.x, p.z) : p.y) + lift;   // hug the relief between the control points
      pos.push(q.x - side.x, q.y, q.z - side.z, q.x + side.x, q.y, q.z + side.z);
      uv.push(dist + ri * 3.1, 0, dist + ri * 3.1, 1);
      col.push(c.r, c.g, c.b, c.r, c.g, c.b);
      if (i) { const k = base + i * 2; idx.push(k - 2, k - 1, k, k, k - 1, k + 1); }
    });
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, vertexColors: true,
    uniforms: { uTime: { value: 0 }, uSpeed: { value: speed } },
    vertexShader: /* glsl */`
      varying vec2 vUv; varying vec3 vColor;
      void main() { vUv = uv; vColor = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform float uTime, uSpeed; varying vec2 vUv; varying vec3 vColor;
      void main() {
        float across = 1.0 - abs(vUv.y - 0.5) * 2.0;                 // bright core, soft edges
        float p = fract(vUv.x * 0.42 - uTime * uSpeed);               // a bead of light travelling the route
        float bead = smoothstep(0.0, 0.12, p) * smoothstep(0.42, 0.12, p);
        float dash = 0.55 + 0.45 * step(0.5, fract(vUv.x * 3.0));
        float core = smoothstep(0.55, 1.0, across);
        float a = across * (0.5 * dash + 1.4 * bead) + core * 0.5;
        gl_FragColor = vec4(vColor * (1.3 + bead * 1.2) + vec3(core * 0.5), a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'WarTableRoutes';
  mesh.renderOrder = 6;
  mesh.userData.update = (t) => { mat.uniforms.uTime.value = t; };
  return mesh;
}

// --- fog of war -----------------------------------------------------------------------------------------------
// A sheet of slow cloud just above the mountains. It is thickest over the map's edges — the places the
// "player" has not explored — and it breathes in and out over the frontier.
export function createWarTableFog({ width = 24, depth = 18, y = 1.7, color = 0x0a1018, opacity = 0.86, reach = 0.7 } = {}) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { uNoise: { value: noiseTexture(256, 3) }, uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uReach: { value: reach } },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uNoise; uniform float uTime, uOpacity, uReach; uniform vec3 uColor; varying vec2 vUv;
      void main() {
        float n = texture2D(uNoise, vUv * vec2(1.3, 1.0) + vec2(uTime * 0.008, uTime * 0.004)).r * 0.6
                + texture2D(uNoise, vUv * vec2(2.9, 2.2) - vec2(uTime * 0.013, -uTime * 0.006)).r * 0.4;
        // the "known world" is an ellipse around the middle of the board; beyond it the cloud closes in
        vec2 q = (vUv - vec2(0.5, 0.5)) / vec2(0.5, 0.5);
        float edge = length(q * vec2(0.92, 1.0));
        float creep = uReach + 0.05 * sin(uTime * 0.23) + 0.03 * sin(uTime * 0.11 + 2.0);
        float a = smoothstep(creep, creep + 0.5, edge + (n - 0.5) * 0.6);
        float rim = smoothstep(0.0, 0.25, a) * (1.0 - smoothstep(0.25, 0.7, a));     // a faintly lit edge to the cloud
        vec3 c = uColor + vec3(0.04, 0.07, 0.11) * rim + vec3(0.02, 0.03, 0.05) * n;
        gl_FragColor = vec4(c, a * uOpacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  mesh.renderOrder = 8;
  mesh.name = 'WarTableFog';
  mesh.userData.update = (t) => { mat.uniforms.uTime.value = t; };
  return mesh;
}
