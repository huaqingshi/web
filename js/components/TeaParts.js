// TeaParts — small shared helpers for the tableware in the tea-table scene (not a visible object itself).
//   lathe(profile)          turn a 2D outline [[radius, y], …] into a pot, cup or bowl
//   rod(pb, a, b, rA, rB)   a tapered stick between two points (spouts, chopsticks, twigs)
//   ceramic() / liquid()    the glazed-clay and tea/broth materials every vessel shares
//   createTeaEnvironment()  a tiny procedural "room" that glazes and liquids reflect (window + lamp)
// Sizes in this scene are in units of 10 cm (a teacup is about 0.65 across).
import * as THREE from 'three';

const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color();
let envMap = null;

// profile: [[r, y], …] from the centre of the base, up the outside, over the rim and back down the inside.
// colorAt(index, [r, y]) can paint each ring of the outline a different colour.
export function lathe(profile, { segments = 36, colorAt = null } = {}) {
  const geo = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), segments);
  if (colorAt) {
    const n = profile.length, count = geo.attributes.position.count, col = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) { _c.set(colorAt(i % n, profile[i % n])); col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  return geo;
}

// Add a (tapered) cylinder from point a to point b to a PartBuilder.
export function rod(pb, a, b, rA, rB = rA, color = 0xffffff, seg = 6) {
  _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = _d.length();
  _e.setFromQuaternion(_q.setFromUnitVectors(_up, _d.normalize()));
  pb.cyl(rB, rA, len, seg, { pos: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], rot: [_e.x, _e.y, _e.z], color });
  return pb;
}

export function setTeaEnvironment(texture) { envMap = texture; }

// Glazed or bare clay, coloured per vertex (use with PartBuilder). Lower roughness = shinier glaze.
export function ceramic({ roughness = 0.3, env = 0.9, ...opts } = {}) {
  return new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness: 0, envMap, envMapIntensity: env, ...opts });
}

// Tea, broth, soy sauce: a glossy surface with a little inner glow so it reads in dim light.
export function liquid(color, { roughness = 0.06, glow = 0.12, env = 0.6, ...opts } = {}) {
  const c = new THREE.Color(color);
  return new THREE.MeshStandardMaterial({ color: c, roughness, metalness: 0, envMap, envMapIntensity: env, emissive: c, emissiveIntensity: glow, ...opts });
}

// A disc of liquid at height y.
export function liquidDisc(radius, y, material, segments = 28) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(radius, segments), material);
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  m.receiveShadow = true;
  return m;
}

// What the shiny things "see": a warm window with a dusky top, a lamp, and a dark room.
// `size` is the resolution of the reflection picture; the shapes in it are big and soft, so 64 is plenty
// (256, the three.js default, takes whole seconds to prepare on machines without a graphics card).
export function createTeaEnvironment(renderer, { warm = 0xffb070, cool = 0x44558c, dark = 0x120e0c, lamp = 0xff9a40, size = 64 } = {}) {
  try {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(dark);
    const card = (w, h, color, k, pos) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
      m.position.set(...pos); m.lookAt(0, 0, 0); scene.add(m);
    };
    card(13, 7, warm, 2.4, [-5, 2.5, -10]);    // the shoji window, warm lower half
    card(13, 4, cool, 1.3, [-5, 8.5, -10]);    // its dusky upper half
    card(2.6, 4, lamp, 3.2, [10, 0.5, 2]);     // the floor lamp
    card(30, 30, cool, 0.1, [0, 12, 0]);       // faint cool bounce from above
    card(30, 30, 0x4a3018, 0.45, [0, -8, 0]);  // warm bounce from table and mats
    const pmrem = new THREE.PMREMGenerator(renderer);
    const texture = pmrem.fromScene(scene, 0.03, 0.1, 100, { size }).texture;
    pmrem.dispose();
    scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
    return texture;
  } catch {
    return null; // no reflections on this device; everything still renders
  }
}
