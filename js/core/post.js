// Post — the "glow" pass. The brightest things in a picture (lanterns, neon, fire, lit windows, the sun
// on water) bleed a soft halo into their surroundings, the way a camera lens does.
//
// The scene is drawn into an off-screen picture exactly as it would appear on screen, the bright parts
// are shrunk and blurred through a chain of smaller pictures, and the result is laid back over it.
//
// Per scene, in a scene file's `atmosphere` block (all optional):
//   bloom: { strength: 0.7, threshold: 0.72, knee: 0.18, radius: 1.0, saturation: 1.06 }
//     strength   how strong the halo is (0 = none)
//     threshold  how bright a pixel must be to glow, 0–1 of screen brightness (lower = more things glow)
//     knee       how gradually glow starts around the threshold
//     radius     how wide the halo spreads
//     saturation overall colour richness (1 = unchanged)
//   bloom: false            → switch the glow off for that scene
//
// The same pass adds "contact shading" (ambient occlusion): corners, eaves, the gaps between things and
// the ground under them are darkened a little, as they are in real light. It is worked out from the
// depth of the picture alone, on full and near-full quality only. Per scene (optional):
//   ao: { strength: 0.7, radius: 1 }    strength 0 = none; radius scales how far the shading reaches
//   ao: false                           → off for that scene
import * as THREE from 'three';

export const BLOOM_DEFAULTS = { strength: 0.7, threshold: 0.72, knee: 0.18, radius: 1.0, saturation: 1.06 };
export const AO_DEFAULTS = { strength: 0.7, radius: 1 };

const VERT = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// first shrink: keep only what is brighter than the threshold (with a soft knee)
const PREFILTER = /* glsl */`
  uniform sampler2D tMap; uniform vec2 uTexel; uniform float uThreshold, uKnee; varying vec2 vUv;
  vec3 bright(vec2 uv) {
    vec3 c = clamp(texture2D(tMap, uv).rgb, 0.0, 1.0);
    float l = max(c.r, max(c.g, c.b));
    float soft = clamp(l - uThreshold + uKnee, 0.0, 2.0 * uKnee);
    soft = soft * soft / (4.0 * uKnee + 1e-4);
    return c * max(soft, l - uThreshold) / max(l, 1e-4);
  }
  void main() {
    vec3 c = bright(vUv) * 0.5;
    c += (bright(vUv + uTexel * vec2(-1.0, -1.0)) + bright(vUv + uTexel * vec2(1.0, -1.0))
        + bright(vUv + uTexel * vec2(-1.0, 1.0)) + bright(vUv + uTexel * vec2(1.0, 1.0))) * 0.125;
    gl_FragColor = vec4(c, 1.0);
  }`;
const DOWN = /* glsl */`
  uniform sampler2D tMap; uniform vec2 uTexel; varying vec2 vUv;
  void main() {
    vec3 c = texture2D(tMap, vUv).rgb * 0.5;
    c += (texture2D(tMap, vUv + uTexel * vec2(-1.0, -1.0)).rgb + texture2D(tMap, vUv + uTexel * vec2(1.0, -1.0)).rgb
        + texture2D(tMap, vUv + uTexel * vec2(-1.0, 1.0)).rgb + texture2D(tMap, vUv + uTexel * vec2(1.0, 1.0)).rgb) * 0.125;
    gl_FragColor = vec4(c, 1.0);
  }`;
// grow back: blur the smaller picture and add the sharper one on top
const UP = /* glsl */`
  uniform sampler2D tMap, tAdd; uniform vec2 uTexel; uniform float uRadius; varying vec2 vUv;
  void main() {
    vec2 d = uTexel * uRadius;
    vec3 c = (texture2D(tMap, vUv + vec2(-2.0, 0.0) * d).rgb + texture2D(tMap, vUv + vec2(2.0, 0.0) * d).rgb
            + texture2D(tMap, vUv + vec2(0.0, -2.0) * d).rgb + texture2D(tMap, vUv + vec2(0.0, 2.0) * d).rgb) / 12.0;
    c += (texture2D(tMap, vUv + vec2(-1.0, 1.0) * d).rgb + texture2D(tMap, vUv + vec2(1.0, 1.0) * d).rgb
        + texture2D(tMap, vUv + vec2(-1.0, -1.0) * d).rgb + texture2D(tMap, vUv + vec2(1.0, -1.0) * d).rgb) / 6.0;
    gl_FragColor = vec4(c + texture2D(tAdd, vUv).rgb, 1.0);
  }`;
// contact shading, half size: how much of the hemisphere above each point is blocked by nearby surfaces
const AO = /* glsl */`
  uniform sampler2D tDepth; uniform mat4 uProj, uProjInv; uniform vec2 uTexel; uniform float uRadius, uAspect; varying vec2 vUv;
  vec3 viewPos(vec2 uv) {
    vec4 v = uProjInv * vec4(uv * 2.0 - 1.0, texture2D(tDepth, uv).x * 2.0 - 1.0, 1.0);
    return v.xyz / v.w;
  }
  void main() {
    float depth = texture2D(tDepth, vUv).x;
    if (depth >= 0.99999) { gl_FragColor = vec4(1.0); return; } // sky
    vec3 p = viewPos(vUv);
    // the surface direction, rebuilt from neighbouring depths (taking the nearer neighbour keeps edges clean)
    vec3 r = viewPos(vUv + vec2(uTexel.x, 0.0)), l = viewPos(vUv - vec2(uTexel.x, 0.0));
    vec3 u = viewPos(vUv + vec2(0.0, uTexel.y)), d = viewPos(vUv - vec2(0.0, uTexel.y));
    vec3 dx = abs(r.z - p.z) < abs(p.z - l.z) ? r - p : p - l;
    vec3 dy = abs(u.z - p.z) < abs(p.z - d.z) ? u - p : p - d;
    vec3 n = normalize(cross(dx, dy));
    float reach = min(uRadius * uProj[1][1] * 0.5 / max(-p.z, 0.001), 0.14); // radius on screen
    float spin = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
    float occ = 0.0;
    for (int i = 0; i < 10; i++) {
      float t = (float(i) + 0.5) / 10.0, a = spin + float(i) * 2.3999632;
      vec2 uv = vUv + vec2(cos(a) / uAspect, sin(a)) * sqrt(t) * reach;
      vec3 v = viewPos(uv) - p;
      float vv = dot(v, v) + 1e-5;
      occ += max(0.0, dot(v, n) * inversesqrt(vv) - 0.1) * max(0.0, 1.0 - sqrt(vv) / uRadius);
    }
    gl_FragColor = vec4(vec3(clamp(1.0 - occ / 10.0 * 12.0, 0.0, 1.0)), 1.0);
  }`;
// smooth the speckle away without smearing across edges
const AO_BLUR = /* glsl */`
  uniform sampler2D tMap, tDepth; uniform vec2 uTexel; uniform float uNear, uFar; varying vec2 vUv;
  float lin(float d) { return uNear * uFar / (uFar - d * (uFar - uNear)); }
  void main() {
    float z = lin(texture2D(tDepth, vUv).x), sum = 0.0, wsum = 0.0;
    for (int y = -2; y <= 1; y++) for (int x = -2; x <= 1; x++) {
      vec2 uv = vUv + (vec2(float(x), float(y)) + 0.5) * uTexel;
      float w = max(0.0, 1.0 - abs(lin(texture2D(tDepth, uv).x) - z) / (0.06 * z + 0.02));
      sum += texture2D(tMap, uv).r * w; wsum += w;
    }
    gl_FragColor = vec4(vec3(wsum > 0.0 ? sum / wsum : 1.0), 1.0);
  }`;
const FINAL = /* glsl */`
  uniform sampler2D tMap, tBloom, tAO, tDepth; uniform float uStrength, uSaturation, uGradeAmount, uAO, uFog, uNear, uFar; uniform vec3 uGrade; varying vec2 vUv;
  vec3 softLight(vec3 b, vec3 s) { // the "soft light" layer blend of image editors
    vec3 d = mix(sqrt(b), ((16.0 * b - 12.0) * b + 4.0) * b, step(b, vec3(0.25)));
    return mix(b - (1.0 - 2.0 * s) * b * (1.0 - b), b + (2.0 * s - 1.0) * (d - b), step(vec3(0.5), s));
  }
  void main() {
    vec3 c = clamp(texture2D(tMap, vUv).rgb, 0.0, 1.0);
    if (uAO > 0.0) {
      // contact shading: fades into the fog with distance and leaves glowing things alone
      float z = uNear * uFar / (uFar - texture2D(tDepth, vUv).x * (uFar - uNear));
      float keep = exp(-uFog * uFog * z * z) * (1.0 - smoothstep(0.7, 0.98, max(c.r, max(c.g, c.b))));
      c *= mix(1.0, texture2D(tAO, vUv).r, uAO * keep);
    }
    vec3 b = clamp(texture2D(tBloom, vUv).rgb * uStrength, 0.0, 1.0);
    c = 1.0 - (1.0 - c) * (1.0 - b); // "screen" blend: brightens without burning out
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = clamp(mix(vec3(l), c, uSaturation), 0.0, 1.0);
    c = mix(c, softLight(c, uGrade), uGradeAmount); // the scene's colour grade (atmosphere.grade)
    // a whisper of noise hides banding in smooth skies and fog
    c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
    #ifdef AO_DEBUG
      c = vec3(texture2D(tAO, vUv).r);
    #endif
    gl_FragColor = vec4(c, 1.0);
  }`;

export class Post {
  /** @param {THREE.WebGLRenderer} renderer  @param {{ samples?: number, levels?: number }} options */
  constructor(renderer, { samples = 4, levels = 5 } = {}) {
    this.renderer = renderer;
    this.supported = renderer.capabilities.isWebGL2 !== false;
    const floats = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
    this.glow = true;        // quality switch: the stage turns this off on slow machines
    this.wanted = true;      // scene switch: atmosphere.bloom === false
    this.settings = { ...BLOOM_DEFAULTS };
    this.ao = true;          // quality switch for contact shading
    this.aoSettings = { ...AO_DEFAULTS };
    this.aoRadius = 1;       // world units; the stage sets it from how close the camera is
    if (!this.supported) return;

    // the blur chain is smoother in half-float where the GPU can render to it
    const rt = (opts = {}) => new THREE.WebGLRenderTarget(4, 4, { type: floats ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: false, ...opts });
    // the scene picture is a plain 8-bit surface, like the screen itself (same clamping, same blending)
    this.sceneTarget = rt({ type: THREE.UnsignedByteType, depthBuffer: true, samples });
    this.sceneTarget.texture.internalFormat = 'RGBA8';
    // Draw the scene into this picture exactly as it would be drawn to the screen (tone mapping, sRGB and
    // screen-space fog included). three.js only does that for targets it believes are display surfaces,
    // which is what the flag below says; without it every scene's fog and colour would shift.
    this.sceneTarget.texture.colorSpace = THREE.SRGBColorSpace;
    this.sceneTarget.isXRRenderTarget = true;
    // the depth of the picture, kept for contact shading
    this.sceneTarget.depthTexture = new THREE.DepthTexture(4, 4);
    this.sceneTarget.depthTexture.minFilter = this.sceneTarget.depthTexture.magFilter = THREE.NearestFilter;
    this.aoTarget = rt({ type: THREE.UnsignedByteType }); this.aoBlur = rt({ type: THREE.UnsignedByteType });
    this.down = Array.from({ length: levels }, () => rt());
    this.up = Array.from({ length: levels - 1 }, () => rt());

    const mat = (fragmentShader, uniforms, extra = {}) => new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, fog: false, ...extra,
    });
    const texel = () => ({ value: new THREE.Vector2() });
    this.mPre = mat(PREFILTER, { tMap: { value: null }, uTexel: texel(), uThreshold: { value: 1 }, uKnee: { value: 0.5 } });
    this.mDown = mat(DOWN, { tMap: { value: null }, uTexel: texel() });
    this.mUp = mat(UP, { tMap: { value: null }, tAdd: { value: null }, uTexel: texel(), uRadius: { value: 1 } });
    this.mFinal = mat(FINAL, { tMap: { value: null }, tBloom: { value: null }, tAO: { value: null }, tDepth: { value: null }, uAO: { value: 0 }, uFog: { value: 0 }, uNear: { value: 0.5 }, uFar: { value: 1500 },
      uStrength: { value: 0.5 }, uSaturation: { value: 1 }, uGrade: { value: new THREE.Vector3(0.5, 0.5, 0.5) }, uGradeAmount: { value: 0 } });
    if (/[?&]ao=debug\b/.test(location.search)) this.mFinal.defines = { AO_DEBUG: 1 }; // show the contact shading alone
    this.mAO = mat(AO, { tDepth: { value: null }, uProj: { value: new THREE.Matrix4() }, uProjInv: { value: new THREE.Matrix4() }, uTexel: texel(), uRadius: { value: 1 }, uAspect: { value: 1 } });
    this.mAOBlur = mat(AO_BLUR, { tMap: { value: null }, tDepth: { value: null }, uTexel: texel(), uNear: { value: 0.5 }, uFar: { value: 1500 } });
    this.levels = levels;

    // one big triangle that covers the screen
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
    this.quad = new THREE.Mesh(geo, this.mFinal);
    this.quad.frustumCulled = false;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this._size = new THREE.Vector2();
  }

  /** Apply a scene's `atmosphere.bloom` setting (object, true/undefined for defaults, or false for off). */
  configure(cfg) {
    this.wanted = cfg !== false;
    this.settings = { ...BLOOM_DEFAULTS, ...(cfg && typeof cfg === 'object' ? cfg : {}) };
  }

  /** Apply a scene's `atmosphere.ao` setting (object, true/undefined for defaults, or false for off). */
  configureAO(cfg) {
    this.aoSettings = cfg === false ? { strength: 0, radius: 1 } : { ...AO_DEFAULTS, ...(cfg && typeof cfg === 'object' ? cfg : {}) };
  }

  /** The scene's colour grade: a CSS colour laid over the picture as a soft-light layer. */
  setGrade(color, opacity = 0) {
    if (!this.supported) return;
    const c = new THREE.Color(color || '#808080');
    const u = this.mFinal.uniforms;
    c.getRGB(c, THREE.SRGBColorSpace); // the pass works in screen colours
    u.uGrade.value.set(c.r, c.g, c.b);
    u.uGradeAmount.value = color ? opacity : 0;
  }

  /** Edge smoothing (MSAA) samples for the scene picture: 4, 2 or 0. */
  setSamples(n) {
    if (!this.supported || this.sceneTarget.samples === n) return;
    this.sceneTarget.samples = n;
    this.sceneTarget.dispose(); // rebuilt at the new setting on the next frame
  }

  /** Match the off-screen pictures to the canvas. Call after the renderer is resized. */
  resize() {
    if (!this.supported) return;
    const s = this.renderer.getDrawingBufferSize(this._size);
    const w = Math.max(2, s.x), h = Math.max(2, s.y);
    this.sceneTarget.setSize(w, h);
    this.aoTarget.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)); this.aoBlur.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1));
    let bw = w, bh = h;
    for (let i = 0; i < this.down.length; i++) {
      bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1);
      this.down[i].setSize(bw, bh);
      if (this.up[i]) this.up[i].setSize(bw, bh);
    }
  }

  _pass(material, target) {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.quad, this.cam);
  }

  render(scene, camera) {
    const r = this.renderer;
    if (!this.supported) { r.setRenderTarget(null); r.render(scene, camera); return; }
    const s = this.settings;
    const f = this.mFinal.uniforms;

    r.setRenderTarget(this.sceneTarget);
    r.render(scene, camera);

    // contact shading
    const useAO = this.ao && this.aoSettings.strength > 0;
    f.uAO.value = useAO ? this.aoSettings.strength : 0;
    if (useAO) {
      const depth = this.sceneTarget.depthTexture, a = this.mAO.uniforms, b = this.mAOBlur.uniforms;
      a.tDepth.value = depth; a.uProj.value.copy(camera.projectionMatrix); a.uProjInv.value.copy(camera.projectionMatrixInverse);
      a.uTexel.value.set(1 / this.sceneTarget.width, 1 / this.sceneTarget.height);
      a.uRadius.value = this.aoRadius * this.aoSettings.radius; a.uAspect.value = this.sceneTarget.width / this.sceneTarget.height;
      this._pass(this.mAO, this.aoTarget);
      b.tMap.value = this.aoTarget.texture; b.tDepth.value = depth; b.uTexel.value.set(1 / this.aoTarget.width, 1 / this.aoTarget.height);
      b.uNear.value = camera.near; b.uFar.value = camera.far;
      this._pass(this.mAOBlur, this.aoBlur);
      f.tAO.value = this.aoBlur.texture; f.tDepth.value = depth;
      f.uNear.value = camera.near; f.uFar.value = camera.far; f.uFog.value = scene.fog?.density || 0;
    }

    if (!(this.glow && this.wanted && s.strength > 0)) { // no halo: just grade and show the picture
      f.tMap.value = this.sceneTarget.texture; f.tBloom.value = this.sceneTarget.texture;
      f.uStrength.value = 0; f.uSaturation.value = s.saturation;
      this._pass(this.mFinal, null);
      return;
    }

    // shrink …
    const pre = this.mPre.uniforms;
    pre.tMap.value = this.sceneTarget.texture;
    pre.uTexel.value.set(1 / this.sceneTarget.width, 1 / this.sceneTarget.height);
    pre.uThreshold.value = s.threshold; pre.uKnee.value = s.knee;
    this._pass(this.mPre, this.down[0]);
    for (let i = 1; i < this.down.length; i++) {
      this.mDown.uniforms.tMap.value = this.down[i - 1].texture;
      this.mDown.uniforms.uTexel.value.set(1 / this.down[i - 1].width, 1 / this.down[i - 1].height);
      this._pass(this.mDown, this.down[i]);
    }
    // … and grow back, adding each sharper level on the way
    let src = this.down[this.down.length - 1];
    for (let i = this.up.length - 1; i >= 0; i--) {
      const u = this.mUp.uniforms;
      u.tMap.value = src.texture; u.tAdd.value = this.down[i].texture;
      u.uTexel.value.set(1 / src.width, 1 / src.height); u.uRadius.value = s.radius;
      this._pass(this.mUp, this.up[i]);
      src = this.up[i];
    }

    f.tMap.value = this.sceneTarget.texture; f.tBloom.value = src.texture;
    f.uStrength.value = s.strength / this.levels * 2.0; f.uSaturation.value = s.saturation;
    this._pass(this.mFinal, null);
  }
}
