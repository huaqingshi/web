// Atmosphere toolkit: sky, fog, light rig, mist, particles, glows.
// Each scene describes its mood in one `atmosphere` object (see any file in js/scenes/),
// so lighting, fog and colour grade can be tuned in one place.
import * as THREE from 'three';
import { noiseTexture, glowTexture } from './textures.js';
import { makeRng } from './rng.js';

const col = (c) => new THREE.Color(c);

// --- Sky dome ---------------------------------------------------------------
export function createSky({
  top = 0x16233f, horizon = 0xf2b279, bottom = 0x2a2f45,
  sunDir = new THREE.Vector3(0.5, 0.2, -0.6), sunColor = 0xffd9a8, sunGlow = 1, stars = 0, curve = 0.55,
  haze = null, hazeAmount = 0.85, // haze: colour of the band hugging the horizon (defaults to the scene fog)
} = {}) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: {
      uTop: { value: col(top) }, uHorizon: { value: col(horizon) }, uBottom: { value: col(bottom) },
      uSunDir: { value: sunDir.clone().normalize() }, uSunColor: { value: col(sunColor) },
      uSunGlow: { value: sunGlow }, uStars: { value: stars }, uCurve: { value: curve }, uTime: { value: 0 },
      uHaze: { value: col(haze ?? horizon) }, uHazeAmount: { value: haze === null ? 0 : hazeAmount },
    },
    vertexShader: /* glsl */`
      varying vec3 vDir; varying vec2 vUv;
      void main() {
        vUv = uv;
        vDir = normalize(position);
        #ifdef BAKE
          gl_Position = vec4(position.xy, 0.0, 1.0); // painting the whole sky onto a flat picture (see lite.js)
        #else
          vec4 p = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * p;
        #endif
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uTop, uHorizon, uBottom, uSunDir, uSunColor;
      uniform float uSunGlow, uStars, uCurve, uTime, uHazeAmount;
      uniform vec3 uHaze;
      varying vec3 vDir; varying vec2 vUv;
      float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      void main() {
        #ifdef BAKE
          float phi = vUv.x * 6.2831853, theta = (1.0 - vUv.y) * 3.14159265;
          vec3 d = vec3(-cos(phi) * sin(theta), cos(theta), sin(phi) * sin(theta));
        #else
          vec3 d = normalize(vDir);
        #endif
        float h = d.y;
        vec3 c = mix(uHorizon, uTop, pow(clamp(h, 0.0, 1.0), uCurve));
        c = mix(c, uBottom, smoothstep(0.0, -0.35, h));
        c = mix(c, uHaze, exp(-abs(h) * 14.0) * uHazeAmount);
        float s = max(dot(d, uSunDir), 0.0);
        c += uSunColor * (pow(s, 420.0) * 2.2 + pow(s, 48.0) * 0.5 + pow(s, 6.0) * 0.22) * uSunGlow;
        if (uStars > 0.0) {
          vec3 g = floor(d * 190.0);
          float st = step(0.9965, hash(g));
          float tw = 0.6 + 0.4 * sin(uTime * 1.7 + hash(g + 3.0) * 40.0);
          c += vec3(st * tw) * uStars * smoothstep(0.02, 0.4, h);
        }
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), mat);
  mesh.name = 'Sky';
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  mesh.userData.update = (t, dt, ctx) => {
    mesh.position.copy(ctx.camera.position);
    mesh.scale.setScalar(ctx.camera.far * 0.9);
    mat.uniforms.uTime.value = t;
  };
  return mesh;
}

// --- Mist -------------------------------------------------------------------
// Layers of drifting ground fog. Cheap: a few big translucent planes with scrolling noise.
export function createMist({
  size = 300, y = 2, layers = 3, spacing = 2.5, color = 0xdfe3f0, opacity = 0.35,
  scale = 3, speed = 0.012, seed = 1, center = [0, 0],
} = {}) {
  const group = new THREE.Group();
  group.name = 'Mist';
  const rng = makeRng(seed);
  const tex = noiseTexture(256, 3);
  const mats = [];
  for (let i = 0; i < layers; i++) {
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
        uTex: { value: null }, uColor: { value: col(color) }, uOpacity: { value: opacity * (0.7 + rng() * 0.5) },
        uScale: { value: scale * (0.8 + rng() * 0.6) }, uOffset: { value: new THREE.Vector2(rng(), rng()) },
        uDrift: { value: new THREE.Vector2((rng() - 0.3) * speed, (rng() - 0.5) * speed) }, uTime: { value: 0 },
      }]),
      vertexShader: /* glsl */`
        varying vec2 vUv;
        #include <fog_pars_vertex>
        void main() {
          vUv = uv;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: /* glsl */`
        uniform sampler2D uTex; uniform vec3 uColor; uniform float uOpacity, uScale, uTime;
        uniform vec2 uOffset, uDrift;
        varying vec2 vUv;
        #include <fog_pars_fragment>
        void main() {
          vec2 p = vUv * uScale + uOffset;
          float a = texture2D(uTex, p + uDrift * uTime).r;
          float b = texture2D(uTex, p * 2.3 - uDrift * uTime * 1.7 + 0.37).r;
          float n = a * (0.55 + 0.75 * b);
          float edge = 1.0 - smoothstep(0.28, 0.5, length(vUv - 0.5));
          gl_FragColor = vec4(uColor, n * edge * uOpacity);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
    });
    mat.uniforms.uTex.value = tex;
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(center[0], y + i * spacing, center[1]);
    plane.renderOrder = 5 + i;
    group.add(plane);
    mats.push(mat);
  }
  group.userData.update = (t) => { for (const m of mats) m.uniforms.uTime.value = t; };
  return group;
}

// --- Particles --------------------------------------------------------------
// Snow, dust, petals, embers, fireflies, rain. Animated entirely on the GPU.
export function createParticles({
  count = 400, box = [100, 40, 100], center = [0, 20, 0], color = 0xffffff, size = 0.6, opacity = 0.8,
  velocity = [0, -1, 0], sway = 0.6, twinkle = 0, additive = false, seed = 5, stretch = 0,
} = {}) {
  const rng = makeRng(seed);
  const pos = new Float32Array(count * 3), rnd = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = rng() * box[0]; pos[i * 3 + 1] = rng() * box[1]; pos[i * 3 + 2] = rng() * box[2];
    rnd[i * 3] = rng(); rnd[i * 3 + 1] = rng(); rnd[i * 3 + 2] = rng();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 3));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(...center), Math.hypot(...box));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 }, uBox: { value: new THREE.Vector3(...box) }, uCenter: { value: new THREE.Vector3(...center) },
      uVel: { value: new THREE.Vector3(...velocity) }, uSway: { value: sway }, uSize: { value: size },
      uColor: { value: col(color) }, uOpacity: { value: opacity }, uTwinkle: { value: twinkle },
      uScale: { value: 600 }, uStretch: { value: stretch },
    },
    vertexShader: /* glsl */`
      uniform float uTime, uSway, uSize, uScale, uTwinkle;
      uniform vec3 uBox, uCenter, uVel;
      attribute vec3 aRnd;
      varying float vAlpha;
      void main() {
        vec3 p = position + uVel * uTime * (0.6 + aRnd.x * 0.8);
        p.x += sin(uTime * (0.4 + aRnd.y) + aRnd.z * 6.28) * uSway;
        p.z += cos(uTime * (0.3 + aRnd.z) + aRnd.x * 6.28) * uSway;
        p = mod(p, uBox) - uBox * 0.5 + uCenter;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * (0.5 + aRnd.y) * uScale / max(1.0, -mv.z);
        float edge = smoothstep(0.5, 0.38, abs((p.y - uCenter.y) / uBox.y));
        vAlpha = edge * (1.0 - uTwinkle + uTwinkle * (0.5 + 0.5 * sin(uTime * (1.0 + aRnd.x * 3.0) + aRnd.z * 20.0)));
        vAlpha *= smoothstep(1.0, 6.0, -mv.z);
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor; uniform float uOpacity, uStretch;
      varying float vAlpha;
      void main() {
        vec2 q = gl_PointCoord - 0.5;
        q.x *= 1.0 + uStretch * 6.0;
        float d = length(q);
        float a = smoothstep(0.5, 0.12, d) * vAlpha * uOpacity;
        if (a < 0.01) discard;
        gl_FragColor = vec4(uColor, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(geo, mat);
  points.name = 'Particles';
  points.frustumCulled = false;
  points.renderOrder = 20;
  points.userData.update = (t, dt, ctx) => {
    mat.uniforms.uTime.value = t;
    if (ctx) mat.uniforms.uScale.value = ctx.renderer.domElement.height * 0.5;
  };
  return points;
}

// --- Plume (smoke, steam, incense, embers) -----------------------------------
// Particles are born at the origin of the returned object, rise, spread and fade.
export function createPlume({
  count = 60, color = 0xcfd3dc, size = 5, opacity = 0.35, rise = 14, spread = 2, rate = 0.12,
  wind = [3, 0, 1], additive = false, seed = 3,
} = {}) {
  const rng = makeRng(seed);
  const rnd = new Float32Array(count * 3);
  for (let i = 0; i < rnd.length; i++) rnd[i] = rng();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geo.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 3));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 }, uRise: { value: rise }, uSpread: { value: spread }, uRate: { value: rate },
      uWind: { value: new THREE.Vector3(...wind) }, uSize: { value: size }, uScale: { value: 600 },
      uColor: { value: col(color) }, uOpacity: { value: opacity },
    },
    vertexShader: /* glsl */`
      uniform float uTime, uRise, uSpread, uRate, uSize, uScale;
      uniform vec3 uWind;
      attribute vec3 aRnd;
      varying float vAlpha;
      void main() {
        float life = fract(uTime * uRate * (0.7 + 0.6 * aRnd.x) + aRnd.y);
        vec3 p = vec3(aRnd.x - 0.5, 0.0, aRnd.z - 0.5) * uSpread * (0.25 + life * 1.7);
        p.y = life * uRise * (0.75 + 0.5 * aRnd.z);
        p += uWind * life * life;
        p.x += sin(uTime * 0.7 + aRnd.z * 6.28 + life * 4.0) * uSpread * 0.3 * life;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * (0.35 + life * 1.5) * uScale / max(1.0, -mv.z);
        vAlpha = smoothstep(0.0, 0.12, life) * (1.0 - life) * (1.0 - life);
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor; uniform float uOpacity;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.05, d) * vAlpha * uOpacity;
        if (a < 0.004) discard;
        gl_FragColor = vec4(uColor, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(geo, mat);
  points.name = 'Plume';
  points.frustumCulled = false;
  points.renderOrder = 18;
  points.userData.update = (t, dt, ctx) => {
    mat.uniforms.uTime.value = t;
    if (ctx) mat.uniforms.uScale.value = ctx.renderer.domElement.height * 0.5;
  };
  return points;
}

// --- Glow sprite (lantern halo, fire, neon bloom) ---------------------------
export function createGlow(color = 0xffb060, size = 4, opacity = 0.8) {
  const mat = new THREE.SpriteMaterial({
    map: glowTexture(), color, transparent: true, opacity, depthWrite: false,
    blending: THREE.AdditiveBlending, fog: true,
  });
  const s = new THREE.Sprite(mat);
  s.scale.setScalar(size);
  s.renderOrder = 15;
  return s;
}

// Make a point light (and optional glow sprite) flicker like a flame.
export function flicker(light, { base = light.intensity, amount = 0.25, speed = 9, glow = null, seed = Math.random() * 100 } = {}) {
  const glowBase = glow ? glow.material.opacity : 0;
  return (t) => {
    const k = 1 + amount * (Math.sin(t * speed + seed) * 0.5 + Math.sin(t * speed * 2.31 + seed * 1.7) * 0.3 + Math.sin(t * speed * 0.43 + seed) * 0.2);
    light.intensity = base * k;
    if (glow) glow.material.opacity = glowBase * (0.85 + 0.15 * k);
  };
}

// --- Whole-scene rig --------------------------------------------------------
// Applies a scene's `atmosphere` config: tone, fog, sky, hemisphere + sun (with one shadow map).
export function buildAtmosphere(ctx, cfg = {}) {
  const { scene, renderer } = ctx;
  const out = {};
  renderer.toneMappingExposure = cfg.exposure ?? 1;

  const fog = cfg.fog ?? { color: 0x8d8fa8, density: 0.006 };
  scene.fog = new THREE.FogExp2(fog.color, fog.density);
  scene.background = col(cfg.background ?? fog.color);

  const sunPos = new THREE.Vector3(...(cfg.sun?.position ?? [60, 50, -40]));
  out.sunDir = sunPos.clone().normalize();

  if (cfg.sky !== false) {
    out.sky = createSky({ haze: fog.color, ...(cfg.sky ?? {}), sunDir: out.sunDir, sunColor: cfg.sky?.sunColor ?? cfg.sun?.color ?? 0xffd9a8 });
    ctx.add(out.sky);
    // Glossy and metal surfaces (glazed tiles, bronze, lacquer, wet stone, glass) mirror this sky.
    // Full quality only; `reflections: 0.5` in a scene's atmosphere sets the strength, `false` turns it off.
    if (!ctx.lowPower && cfg.reflections !== false && ctx.stage?.post && !/[?&]reflect=off\b/.test(location.search)) {
      const probe = new THREE.Scene();
      const dome = new THREE.Mesh(out.sky.geometry, out.sky.material);
      dome.scale.setScalar(50);
      probe.add(dome);
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(probe, 0, 1, 200).texture;
      scene.environmentIntensity = typeof cfg.reflections === 'number' ? cfg.reflections : 0.55;
      pmrem.dispose();
    }
  }

  const h = cfg.hemi ?? { sky: 0x9fb7ff, ground: 0x3a2e2a, intensity: 1.2 };
  out.hemi = new THREE.HemisphereLight(h.sky, h.ground, h.intensity);
  scene.add(out.hemi);

  if (cfg.ambient) {
    out.ambient = new THREE.AmbientLight(cfg.ambient.color, cfg.ambient.intensity);
    scene.add(out.ambient);
  }

  if (cfg.sun !== false) {
    const s = cfg.sun ?? {};
    const sun = new THREE.DirectionalLight(s.color ?? 0xffd2a0, s.intensity ?? 3);
    sun.position.copy(sunPos);
    const target = new THREE.Vector3(...(s.target ?? ctx.def?.camera?.target ?? [0, 0, 0]));
    sun.target.position.copy(target);
    sun.position.add(target);
    if (s.shadow !== false && !ctx.lowPower) {
      const e = s.shadowSize ?? 120;
      sun.castShadow = true;
      // shadows are drawn once per scene, so full quality can afford a map twice as fine (crisper edges)
      const fine = ctx.stage?.post && ctx.stage.level === 0 && !s.dynamic ? 2 : 1;
      sun.shadow.mapSize.setScalar(Math.min((s.shadowMap ?? 2048) * fine, 4096, renderer.capabilities.maxTextureSize));
      Object.assign(sun.shadow.camera, { left: -e, right: e, top: e, bottom: -e, near: 1, far: sunPos.length() + e * 2.5 });
      sun.shadow.bias = s.bias ?? -0.0006;
      sun.shadow.normalBias = s.normalBias ?? 0.4;
      sun.shadow.radius = 3;
    }
    scene.add(sun, sun.target);
    out.sun = sun;
  }
  // static scenes render their shadow map once; set sun.dynamic = true for moving shadow casters
  ctx.dynamicShadows = !!cfg.sun?.dynamic;
  return out;
}
