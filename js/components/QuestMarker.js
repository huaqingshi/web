// QuestMarker — the glowing beacon that marks a clickable place on the world map:
// a pillar of light, a pulsing ground ring and a floating diamond.
import * as THREE from 'three';
import { createGlow } from '../core/atmosphere.js';

export function createQuestMarker({ color = 0xffc857, height = 22, radius = 2.4 } = {}) {
  const group = new THREE.Group();
  group.name = 'QuestMarker';
  const c = new THREE.Color(color);

  const pillarMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uColor: { value: c }, uTime: { value: 0 }, uPower: { value: 0.5 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`
      uniform vec3 uColor; uniform float uTime, uPower; varying vec2 vUv;
      void main() {
        float a = pow(1.0 - vUv.y, 2.2) * (0.75 + 0.25 * sin(vUv.y * 30.0 - uTime * 3.0));
        gl_FragColor = vec4(uColor * 1.4, a * uPower);
      }`,
  });
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.22, radius * 0.5, height, 16, 1, true), pillarMat);
  pillar.position.y = height / 2;
  pillar.renderOrder = 30;

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.82, radius, 40),
    new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.25;
  ring.renderOrder = 30;

  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(radius * 0.42), new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(1.8), fog: false }));
  gem.scale.y = 1.5;
  const halo = createGlow(color, radius * 4, 0.7);
  halo.material.fog = false;

  // invisible, generous click target
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(radius * 2.6, radius * 2.6, height * 0.9, 8), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = height * 0.45;
  hit.userData.marker = group;

  group.add(pillar, ring, gem, halo, hit);
  group.userData.hit = hit;
  let active = 0, target = 0;
  group.userData.setActive = (on) => { target = on ? 1 : 0; };
  const seed = Math.random() * 6;
  group.userData.update = (t, dt) => {
    active += (target - active) * Math.min(1, dt * 8);
    pillarMat.uniforms.uTime.value = t;
    pillarMat.uniforms.uPower.value = 0.42 + active * 0.5;
    const y = height * 0.32 + Math.sin(t * 1.6 + seed) * 0.7;
    gem.position.y = halo.position.y = y;
    gem.rotation.y = t * (1.2 + active * 2);
    gem.scale.setScalar(1 + active * 0.35); gem.scale.y *= 1.5;
    const pulse = (t * 0.5 + seed) % 1;
    ring.scale.setScalar(0.7 + pulse * 0.9 + active * 0.3);
    ring.material.opacity = (1 - pulse) * (0.55 + active * 0.4);
  };
  return group;
}
