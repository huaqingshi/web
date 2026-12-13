// Lite — what changes when a browser has to draw 3D on the processor (no graphics card).
// There, nearly all the cost of a frame is per pixel, so every pixel is made cheaper and the saving is
// spent on drawing more of them: the picture gets sharper at the same frame rate.
//   • physically-based materials become plain matte ones (same colours and textures, no highlights)
//   • stacked mist layers collapse into one thicker layer
//   • the sky is painted once onto a picture and shown from that, drawn last so hidden sky costs nothing
//   • the film-style tone curve is swapped for a close, cheaper fit
import * as THREE from 'three';

/** A cheaper stand-in for the ACES tone curve (Narkowicz's fit). Call once, before any scene is built. */
export function cheapToneMapping(renderer) {
  THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
    'vec3 CustomToneMapping( vec3 color ) { return color; }',
    'vec3 CustomToneMapping( vec3 x ) { x *= toneMappingExposure; return clamp( ( x * ( 2.51 * x + 0.03 ) ) / ( x * ( 2.43 * x + 0.59 ) + 0.14 ), 0.0, 1.0 ); }');
  if (THREE.ShaderChunk.tonemapping_pars_fragment.includes('2.51')) renderer.toneMapping = THREE.CustomToneMapping;
}

/** Paint the sky dome's shader into a flat picture once and show that instead (no twinkling stars). */
function bakeSky(renderer, sky) {
  const target = new THREE.WebGLRenderTarget(1536, 768, { depthBuffer: false, generateMipmaps: false });
  target.texture.colorSpace = THREE.SRGBColorSpace; // store it exactly as it would look on screen …
  target.isXRRenderTarget = true;                   // … tone curve included (same trick as post.js)
  target.texture.wrapS = THREE.RepeatWrapping;
  const paint = sky.material.clone();
  paint.defines = { ...(paint.defines || {}), BAKE: 1 };
  paint.side = THREE.DoubleSide;
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  tri.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  const quad = new THREE.Mesh(tri, paint);
  quad.frustumCulled = false;
  const before = renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  renderer.render(quad, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1));
  renderer.setRenderTarget(before);
  tri.dispose(); paint.dispose();

  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
    uniforms: { tSky: { value: target.texture } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D tSky; varying vec2 vUv; void main() { gl_FragColor = texture2D(tSky, vUv); }',
  }));
  dome.name = 'Sky';
  dome.renderOrder = 999;       // after everything solid, so only the sky you can actually see is drawn
  dome.frustumCulled = false;
  dome.userData.update = (t, dt, ctx) => { dome.position.copy(ctx.camera.position); dome.scale.setScalar(ctx.camera.far * 0.9); };
  dome.userData.dispose = () => target.dispose();
  return dome;
}

const COPY = ['name', 'color', 'map', 'lightMap', 'lightMapIntensity', 'aoMap', 'aoMapIntensity', 'emissive', 'emissiveMap',
  'emissiveIntensity', 'alphaMap', 'vertexColors', 'side', 'transparent', 'opacity', 'alphaTest', 'depthWrite', 'depthTest',
  'blending', 'flatShading', 'fog', 'visible', 'wireframe', 'toneMapped', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits'];

function matte(m) {
  const out = new THREE.MeshLambertMaterial();
  for (const k of COPY) {
    if (m[k] === undefined) continue;
    if (m[k]?.isColor) out[k].copy(m[k]); else out[k] = m[k];
  }
  if (m.metalness > 0) out.color.multiplyScalar(1 - 0.5 * m.metalness); // metal without reflections reads darker
  out.userData = m.userData;
  return out;
}

export function lighten(scene, renderer, track) {
  const sky = scene.children.find((o) => o.name === 'Sky' && o.material?.uniforms?.uSunDir);
  if (sky && renderer) {
    const dome = bakeSky(renderer, sky);
    sky.visible = false; // kept (hidden) in case a scene animates its colours
    scene.add(dome);
    track?.(dome);
  }
  const swapped = new Map();
  const swap = (m) => {
    if (!m?.isMeshStandardMaterial || Object.hasOwn(m, 'onBeforeCompile')) return m; // hand-patched shaders stay as they are
    if (!swapped.has(m)) { swapped.set(m, matte(m)); m.dispose(); }
    return swapped.get(m);
  };
  scene.traverse((o) => {
    if (o.name === 'Mist') {
      o.children.forEach((layer, i) => {
        if (i) layer.visible = false;
        else if (layer.material?.uniforms?.uOpacity && o.children.length > 1) layer.material.uniforms.uOpacity.value *= 1.7;
      });
    }
    if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material);
  });
  return swapped.size;
}
