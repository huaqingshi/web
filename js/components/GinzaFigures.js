// GinzaFigures — the small low-poly people of the Meiji street, and the walking motion they share.
// Every figure is one merged geometry (about 200 triangles), faces +Z and stands on y = 0.
//   figureGeometry(kind, colors)   kind: 'kimono' | 'kimono-woman' | 'western' | 'western-woman' | 'worker'
//     colors: { robe, coat, obi, hat, skin } — any may be left out
//   addGait(material, { speed, instanced })   makes legs / hems swing in the vertex shader
//   setGaitAttribute(geometry, weightFn)      marks which vertices swing (done for you by figureGeometry)
//   gaitTime                                  shared clock; any component may set gaitTime.value = t
import * as THREE from 'three';
import { PartBuilder } from '../core/geo.js';

export const gaitTime = { value: 0 };
const SKIN = 0xd6a57c, HAIR = 0x17130f;

// weightFn(x, y, z) -> how far (metres, signed) this vertex swings forward and back
export function setGaitAttribute(geometry, weightFn) {
  const p = geometry.attributes.position, w = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) w[i] = weightFn(p.getX(i), p.getY(i), p.getZ(i));
  geometry.setAttribute('aGait', new THREE.BufferAttribute(w, 1));
  return geometry;
}

// Instanced meshes need an InstancedBufferAttribute 'aWalk' (x: 1 walking / 0 standing, y: phase).
export function addGait(material, { speed = 7, instanced = false } = {}) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGaitTime = gaitTime;
    shader.vertexShader = 'uniform float uGaitTime;\nattribute float aGait;\n' + (instanced ? 'attribute vec2 aWalk;\n' : '')
      + shader.vertexShader.replace('#include <begin_vertex>', /* glsl */`#include <begin_vertex>
      transformed.z += sin(uGaitTime * ${speed.toFixed(2)} + ${instanced ? 'aWalk.y' : '0.0'}) * aGait${instanced ? ' * aWalk.x' : ''};`);
  };
  material.customProgramCacheKey = () => `gait:${speed}:${instanced}`;
  return material;
}

const head = (pb, y, skin) => pb.sphere(0.125, { pos: [0, y, 0.01], color: skin }, 6, 4);

export function figureGeometry(kind = 'kimono', colors = {}) {
  const pb = new PartBuilder();
  const skin = colors.skin ?? SKIN;
  let hip = 0.85, amp = 0.14;
  if (kind === 'kimono' || kind === 'kimono-woman') {
    const woman = kind === 'kimono-woman';
    const robe = colors.robe ?? (woman ? 0x9a4a5c : 0x39445c), coat = colors.coat ?? (woman ? robe : 0x23262e), obi = colors.obi ?? (woman ? 0xd9b35a : 0x6b5a3a);
    const k = woman ? 0.93 : 1;
    pb.box(0.26, 0.05, 0.2, { pos: [0, 0.025, 0.04], color: 0xcfc6b4 });                              // tabi and sandals
    pb.cyl(0.19 * k, 0.26 * k, 0.94 * k, 7, { pos: [0, 0.05 + 0.47 * k, 0], color: robe });           // skirt of the robe
    pb.cyl(0.205 * k, 0.2 * k, 0.5 * k, 7, { pos: [0, (0.99 + 0.25) * k, 0], color: coat });          // body
    pb.cyl(0.21 * k, 0.21 * k, woman ? 0.2 : 0.1, 7, { pos: [0, 1.02 * k, 0], color: obi });
    if (woman) pb.box(0.26, 0.2, 0.1, { pos: [0, 1.06 * k, -0.2], color: obi });                      // the bow of the obi
    for (const s of [-1, 1]) pb.box(0.13, 0.5 * k, 0.25, { pos: [s * 0.29 * k, 1.16 * k, 0.02], rot: [0, 0, s * 0.1], color: coat }); // hanging sleeves
    head(pb, 1.63 * k, skin);
    if (woman) {
      pb.sphere(0.14, { pos: [0, 1.67 * k, -0.035], scale: [1.08, 0.86, 1], color: HAIR }, 6, 4);     // dressed hair
      pb.sphere(0.075, { pos: [0, 1.8 * k, -0.05], color: HAIR }, 5, 3);
    } else if (colors.hat) {                                                                          // kimono and a bowler hat: the look of the 1870s
      pb.cyl(0.115, 0.125, 0.11, 7, { pos: [0, 1.76, 0], color: colors.hat });
      pb.cyl(0.19, 0.19, 0.02, 8, { pos: [0, 1.705, 0], color: colors.hat });
    } else pb.sphere(0.132, { pos: [0, 1.66, -0.03], scale: [1, 0.8, 1], color: HAIR }, 6, 4);
    hip = 0.8; amp = 0.12;
  } else if (kind === 'western') {
    const coat = colors.coat ?? 0x1e2026, trousers = colors.robe ?? 0x2e3038, hat = colors.hat ?? 0x121214;
    for (const s of [-1, 1]) {
      pb.cyl(0.075, 0.065, 0.82, 6, { pos: [s * 0.095, 0.43, 0], color: trousers });
      pb.box(0.1, 0.05, 0.24, { pos: [s * 0.095, 0.025, 0.04], color: 0x14110f });
      pb.cyl(0.055, 0.05, 0.56, 5, { pos: [s * 0.27, 1.13, 0], rot: [0, 0, s * 0.08], color: coat });
    }
    pb.cyl(0.19, 0.235, 0.68, 7, { pos: [0, 1.09, 0], color: coat });                                 // frock coat
    pb.box(0.1, 0.2, 0.02, { pos: [0, 1.32, 0.19], color: 0xe8e2d6 });                                // shirt front
    head(pb, 1.6, skin);
    pb.cyl(0.105, 0.1, 0.2, 7, { pos: [0, 1.79, 0], color: hat });                                    // top hat
    pb.cyl(0.18, 0.18, 0.02, 8, { pos: [0, 1.695, 0], color: hat });
    hip = 0.84; amp = 0.34;
  } else if (kind === 'western-woman') {
    const dress = colors.robe ?? 0x5a3550, trim = colors.coat ?? 0x3c2236, hat = colors.hat ?? 0x2a2026;
    pb.cyl(0.19, 0.4, 0.98, 8, { pos: [0, 0.49, -0.02], color: dress });                              // skirt
    pb.sphere(0.2, { pos: [0, 0.9, -0.2], scale: [1, 0.9, 1], color: trim }, 6, 4);                   // bustle
    pb.cyl(0.165, 0.185, 0.44, 7, { pos: [0, 1.17, 0], color: dress });
    for (const s of [-1, 1]) pb.cyl(0.05, 0.045, 0.5, 5, { pos: [s * 0.23, 1.14, 0.03], rot: [0.15, 0, s * 0.12], color: dress });
    head(pb, 1.55, skin);
    pb.cyl(0.11, 0.13, 0.09, 7, { pos: [0, 1.7, -0.01], color: hat });
    pb.cyl(0.2, 0.2, 0.02, 8, { pos: [0, 1.655, 0], rot: [0.12, 0, 0], color: hat });
    hip = 0.8; amp = 0.1;
  } else { // worker: short coat, bare legs, sedge hat
    const coat = colors.coat ?? 0x27365a, hat = colors.hat ?? 0xb9a36c;
    for (const s of [-1, 1]) {
      pb.cyl(0.062, 0.05, 0.8, 5, { pos: [s * 0.09, 0.4, 0], color: skin });
      pb.cyl(0.05, 0.045, 0.52, 5, { pos: [s * 0.26, 1.1, 0.04], rot: [0.2, 0, s * 0.08], color: coat });
    }
    pb.cyl(0.19, 0.22, 0.56, 7, { pos: [0, 1.06, 0], color: coat });
    pb.cyl(0.2, 0.2, 0.07, 7, { pos: [0, 0.92, 0], color: 0xd8d2c2 });
    head(pb, 1.53, skin);
    pb.cone(0.27, 0.13, 8, { pos: [0, 1.68, 0], color: hat });
    hip = 0.82; amp = 0.38;
  }
  const g = pb.geometry();
  return setGaitAttribute(g, (x, y) => (y < hip && Math.abs(x) > 0.015 ? (hip - y) * amp * Math.sign(x) : 0));
}
