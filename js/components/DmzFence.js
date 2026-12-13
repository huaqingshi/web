// DmzFence — wire fences that follow the ground over the hills: steel posts with angled arms,
// taut strands, a coil of barbed wire along the top and a faint chain-link mesh between the posts.
// However many fence lines there are, the result is 3 draw calls (posts, wires, mesh).
//
//   createDmzFence({ lines: [[[x, z], [x, z], ...], ...], heightAt })
//
//   lines     one or more polylines on the ground plan        heightAt  (x, z) => ground height
//   height    of the fence          postSpacing  distance between posts
//   mesh      false leaves out the chain-link panels          coil      false leaves out the barbed coil
import * as THREE from 'three';
import { PartBuilder, ribbonGeometry } from '../core/geo.js';
import { paintMaterial } from '../core/materials.js';
import { cached, makeCanvas, canvasTexture } from '../core/textures.js';

function chainLinkTexture() {
  return cached('dmz-chainlink', () => {
    const s = 64, c = makeCanvas(s), g = c.getContext('2d');
    g.clearRect(0, 0, s, s);
    g.strokeStyle = '#ffffff'; g.lineWidth = 2.4;
    for (let i = -s; i <= s * 2; i += 16) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i + s, s); g.stroke();
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i - s, s); g.stroke();
    }
    return canvasTexture(c);
  });
}

export function createDmzFence({
  lines = [], heightAt = () => 0, height = 3.1, postSpacing = 5, post = 0x565c5f, wire = 0x4b5054, mesh = true, coil = true, meshOpacity = 0.5,
} = {}) {
  const group = new THREE.Group();
  group.name = 'DmzFence';
  const pb = new PartBuilder(), wires = [], panels = [];

  for (const line of lines) {
    // walk the polyline, dropping a post every `postSpacing`
    const posts = [];
    for (let i = 0; i < line.length - 1; i++) {
      const [ax, az] = line[i], [bx, bz] = line[i + 1], len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / postSpacing));
      for (let k = i === 0 ? 0 : 1; k <= n; k++) {
        const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n;
        posts.push({ x, z, y: heightAt(x, z) - 0.15, yaw: Math.atan2(-(bz - az), bx - ax) });
      }
    }
    const pairs = [];
    posts.forEach((p, i) => {
      // the outward arm leans to the fence's left-hand side
      const nx = Math.sin(p.yaw), nz = Math.cos(p.yaw);
      pb.box(0.13, height + 0.15, 0.13, { pos: [p.x, p.y + (height + 0.15) / 2, p.z], color: post });
      pb.box(0.09, 0.84, 0.09, { pos: [p.x + nx * 0.2, p.y + height + 0.36, p.z + nz * 0.2], rot: [0, p.yaw - Math.PI / 2, -0.5], color: post });
      p.top = new THREE.Vector3(p.x, p.y + height, p.z);
      p.arm = new THREE.Vector3(p.x + nx * 0.4, p.y + height + 0.72, p.z + nz * 0.4);
      pairs.push([new THREE.Vector3(p.x, p.y, p.z), p.top]);
      if (!i) return;
      const q = posts[i - 1];
      // three taut strands: mid height, top rail and the arm
      wires.push(q.x, q.y + height * 0.5, q.z, p.x, p.y + height * 0.5, p.z, q.top.x, q.top.y, q.top.z, p.top.x, p.top.y, p.top.z, q.arm.x, q.arm.y, q.arm.z, p.arm.x, p.arm.y, p.arm.z);
      if (coil) { // a zigzag that reads as a coil of barbed wire
        const turns = 10;
        let px = q.top.x, py = q.top.y + 0.1, pz = q.top.z;
        for (let k = 1; k <= turns; k++) {
          const t = k / turns, x = q.top.x + (p.top.x - q.top.x) * t, z = q.top.z + (p.top.z - q.top.z) * t;
          const y = q.top.y + (p.top.y - q.top.y) * t + (k % 2 ? 0.62 : 0.1);
          wires.push(px, py, pz, x, y, z);
          px = x; py = y; pz = z;
        }
      }
    });
    if (mesh && pairs.length > 1) panels.push(ribbonGeometry(pairs, { uScale: 1 / 1.4, vScale: 1 / 1.4 }));
  }

  const posts = pb.build(paintMaterial({ roughness: 0.7 }));
  posts.receiveShadow = false;
  group.add(posts);
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3));
  group.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: wire, fog: true })));
  if (panels.length) {
    const pg = new PartBuilder();
    panels.forEach((g) => pg.add(g, { color: 0xffffff }));
    const link = new THREE.Mesh(pg.geometry(), new THREE.MeshBasicMaterial({
      map: chainLinkTexture(), color: 0x6d7479, transparent: true, opacity: meshOpacity, depthWrite: false, side: THREE.DoubleSide, fog: true,
    }));
    link.renderOrder = 3;
    group.add(link);
  }
  return group;
}
