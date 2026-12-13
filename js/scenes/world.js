// WORLD MAP — the home-page scene. A misty valley at dusk where every course is a place:
// the Long Wall (China to 1644), the Arcade Pavilion (video games), the Shrine Path (Japan),
// the Tea House (food history), the Custom House (modern China) and the Black Ship (U.S. & East Asia).
//
// To restyle the mood, edit `atmosphere`. To move a landmark, edit SITES.
import * as THREE from 'three';
import { fbm2, ridged2, smoothstep, lerp } from '../core/rng.js';
import { createMist, createParticles, createGlow } from '../core/atmosphere.js';
import { textTexture } from '../core/textures.js';
import { createTerrain, distanceToPath, TERRAIN_PALETTES } from '../components/Terrain.js';
import { createForest } from '../components/Trees.js';
import { createWater } from '../components/Water.js';
import { createDistantMountains } from '../components/DistantMountains.js';
import { createHall } from '../components/Hall.js';
import { createPagoda } from '../components/Pagoda.js';
import { createTorii } from '../components/Torii.js';
import { createStoneLantern, createPaperLantern } from '../components/Lanterns.js';
import { createGreatWall } from '../components/GreatWall.js';
import { createArcadeCabinet } from '../components/ArcadeCabinet.js';
import { createClockTower } from '../components/ClockTower.js';
import { createBlackShip } from '../components/BlackShip.js';
import { createQuestMarker } from '../components/QuestMarker.js';
import { createPlume } from '../core/atmosphere.js';
import { COURSES } from '../data/courses.js';

// --- layout -----------------------------------------------------------------
const SITES = {
  games:          { x: 2,   z: 4,   r: 16 },
  taste:          { x: -30, z: 44,  r: 13 },
  japan:          { x: -66, z: 6,   r: 14 },
  'modern-china': { x: 50,  z: -10, r: 18 },
  'us-east-asia': { x: 40,  z: 61,  r: 0 },   // at sea
};
const PAGODA = { x: -86, z: -10, r: 10 };
const WALL = [[-190, -62], [-140, -48], [-104, -66], [-66, -58], [-30, -76], [8, -66], [44, -84], [86, -72], [128, -92], [190, -80]];
const PATHS = [
  [[2, 4], [-12, 22], [-30, 44]],
  [[2, 4], [-30, 0], [-66, 6], [-84, -8]],
  [[2, 4], [26, -2], [50, -10]],
  [[2, 4], [0, -30], [-12, -52], [-30, -72]],
  [[-30, 44], [-4, 52], [22, 44]],
];

function rawHeight(x, z) {
  const d = x * 0.6 + z * 0.8;                                        // grows toward the south-east sea
  const coast = smoothstep(78, 14, d + (fbm2(x * 0.012, z * 0.012, { seed: 2 }) - 0.5) * 60);
  let h = -7 + coast * 10.5;
  h += coast * fbm2(x * 0.022 + 5, z * 0.022 + 9, { octaves: 4, seed: 6 }) * 9;
  const m = smoothstep(18, 130, -z * 0.85 - x * 0.35 + (fbm2(x * 0.01, z * 0.01, { seed: 12 }) - 0.5) * 40); // mountains to the north-west
  h += m * (ridged2(x * 0.011, z * 0.011, { seed: 3, octaves: 5 }) * 62 + 10);
  return h;
}
const FLATS = [...Object.values(SITES).filter((s) => s.r), PAGODA].map((s) => ({ ...s, y: Math.max(2.6, rawHeight(s.x, s.z)) }));
function heightAt(x, z) {
  let h = rawHeight(x, z);
  for (const s of FLATS) {
    const k = smoothstep(s.r * 1.9, s.r * 0.9, Math.hypot(x - s.x, z - s.z));
    if (k > 0) h = lerp(h, s.y, k);
  }
  return h;
}
const pathDistance = (x, z) => Math.min(...PATHS.map((p) => distanceToPath(x, z, p)));
const siteY = (id) => heightAt(SITES[id].x, SITES[id].z);
const courseColor = (id) => COURSES.find((c) => c.id === id)?.color ?? '#ffffff';

export default {
  id: 'world',
  title: 'World Map',

  atmosphere: {
    exposure: 1.08,
    fog: { color: 0x7d7699, density: 0.0031 },
    sky: { top: 0x151c3a, horizon: 0xf3a877, bottom: 0x39344f, sunGlow: 1.15, stars: 0.55, curve: 0.5 },
    hemi: { sky: 0x7f97dc, ground: 0x3b2c30, intensity: 0.85 },
    sun: { color: 0xffb880, intensity: 4.4, position: [-150, 70, -170], shadowSize: 170, shadowMap: 2048 },
    grade: { color: '#ff9a66', opacity: 0.1 },
  },

  camera: {
    position: [84, 44, 122], target: [-4, 9, 0], fov: 42,
    minDistance: 28, maxDistance: 250, maxPolar: Math.PI / 2 - 0.09, autoRotate: 0.22, pan: false,
  },

  // first-person walk mode: you start in front of the Arcade Pavilion (see js/core/walk.js)
  walk: { start: [SITES.games.x + 5, 30, SITES.games.z + 12.5], look: [SITES.games.x, siteY('games') + 3, SITES.games.z], speed: 8 },

  // what you hear (see js/core/audio.js): the site's theme: zither and flute over strings; dusk in the valley
  sound: {
    music: { root: 50, scale: 'gong', tempo: 56, pad: 'strings', lead: 'guzheng', answer: 'xiao', density: 0.6 },
    ambience: { wind: 0.15, crickets: 0.12 },
    steps: 'grass',
  },

  steps: [
    {
      label: 'Raising the mountains',
      run(ctx) {
        const terrain = createTerrain({
          size: 620, segments: ctx.lowPower ? 130 : 180, heightFn: heightAt, palette: TERRAIN_PALETTES.dusk,
          levels: { sand: 1.2, grass: 8, rock: 30, snow: 58 },
          pathFn: (x, z) => smoothstep(2.8, 1.1, pathDistance(x, z)),
        });
        ctx.add(terrain);
        ctx.state.heightAt = heightAt;
        ctx.add(createDistantMountains({ radius: 330, spacing: 110, rings: 3, height: 80, near: 0x4a4868, far: 0x8f88a8, gap: { angle: Math.PI * 0.28, width: 1.1 } }));
      },
    },
    {
      label: 'Filling the sea',
      run(ctx) {
        ctx.add(createWater({ size: 1400, segments: ctx.lowPower ? 80 : 120, level: 0, deep: 0x0d2233, shallow: 0x1f5562, sky: 0xd9987a, sunDir: ctx.atmo.sunDir, sunColor: 0xffd0a0, waveHeight: 0.55 }));
      },
    },
    {
      label: 'Planting forests',
      run(ctx) {
        const nearSite = (x, z, pad = 1) => FLATS.some((s) => Math.hypot(x - s.x, z - s.z) < s.r * pad);
        const wallD = (x, z) => distanceToPath(x, z, WALL);
        ctx.add(createForest({
          kind: 'pine', count: ctx.lowPower ? 1000 : 2200, area: 520, heightAt, seed: 21, scale: [0.9, 1.9],
          accept: (x, y, z) => y > 1.6 && y < 50 && !nearSite(x, z) && pathDistance(x, z) > 3.5 && wallD(x, z) > 7
            && fbm2(x * 0.03, z * 0.03, { seed: 40 }) > 0.4,
        }));
        ctx.add(createForest({
          kind: 'broadleaf', count: ctx.lowPower ? 120 : 260, area: 210, center: [-6, 12], heightAt, seed: 5, scale: [0.9, 1.6],
          accept: (x, y, z) => y > 1.8 && y < 14 && !nearSite(x, z, 0.9) && pathDistance(x, z) > 3,
        }));
        const j = SITES.japan;
        ctx.add(createForest({
          kind: 'sakura', count: 46, heightAt, seed: 8, scale: [1.3, 2.1],
          place: (rng) => { const a = rng() * 6.28, d = rng.range(7, 24); return [j.x + Math.cos(a) * d, j.z + Math.sin(a) * d]; },
          accept: (x, y, z) => y > 2 && pathDistance(x, z) > 2.6 && Math.hypot(x - PAGODA.x, z - PAGODA.z) > 7,
        }));
      },
    },
    {
      label: 'Laying the Long Wall',
      run(ctx) {
        const wall = createGreatWall({ points: WALL, heightAt, towerEvery: 52, towerOffset: 0.42, beacons: [3], litTowers: true });
        ctx.add(wall);
        ctx.state.wallTower = wall.userData.towers[3] ?? wall.userData.towers[0];
      },
    },
    {
      label: 'Raising halls and gates',
      run(ctx) {
        // Arcade Pavilion (video games)
        const g = SITES.games, gy = siteY('games');
        const pav = createHall({ width: 12, depth: 8, height: 5, eave: 2.4, roofHeight: 3.6, open: true, roofColor: 0x2b3350, columnColor: 0x7a2740, beamColor: 0x35e0d0 });
        pav.position.set(g.x, gy, g.z);
        pav.rotation.y = 0.5;
        pav.scale.setScalar(1.45);
        [-3.2, 0, 3.2].forEach((x, i) => {
          const cab = createArcadeCabinet({ height: 3.3, accent: [0xff3d81, 0x35e0d0, 0xffb02e][i], trim: [0x35e0d0, 0xffd23f, 0xff3d81][i], title: ['歴史', '遊戯', '三国'][i] });
          cab.position.set(x, 1, -0.6);
          pav.add(cab);
        });
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.5), new THREE.MeshBasicMaterial({
          map: textTexture('ARCADE', { width: 320, height: 112, font: '700 64px "Chakra Petch","Segoe UI",sans-serif', color: '#ffe3f0', glow: '#ff3d81' }),
          transparent: true, color: new THREE.Color(1.8, 1.4, 1.6), fog: false, side: THREE.DoubleSide,
        }));
        sign.position.set(0, 6.4, 4.4);
        pav.add(sign);
        const neon = new THREE.PointLight(0xff4f9b, 260, 46, 2); neon.position.set(0, 4, 2); pav.add(neon);
        const cyan = new THREE.PointLight(0x35e0d0, 120, 34, 2); cyan.position.set(0, 3, -5); pav.add(cyan);
        const halo = createGlow(0xff4f9b, 26, 0.38); halo.position.set(0, 4, 0); pav.add(halo);
        ctx.add(pav);

        // Tea House (food history)
        const t = SITES.taste, ty = siteY('taste');
        const tea = createHall({ width: 10, depth: 7, height: 3.8, eave: 2, roofHeight: 3, roofColor: 0x5b4a3c, columnColor: 0x5a3324, wallColor: 0xd8c9a8, beamColor: 0x4a3a2a });
        tea.position.set(t.x, ty, t.z);
        tea.rotation.y = -0.5;
        tea.scale.setScalar(1.4);
        for (const s of [-1, 1]) { const l = createPaperLantern({ size: 0.55 }); l.position.set(s * 3, 4.3, 5.2); tea.add(l); }
        const steam = createPlume({ count: 40, color: 0xe8e4f0, size: 5, opacity: 0.3, rise: 16, spread: 1.6, rate: 0.09, wind: [3, 0, 1] });
        steam.position.set(2.5, 7.5, -1); tea.add(steam);
        const warm = new THREE.PointLight(0xffa65a, 110, 34, 2); warm.position.set(0, 3, 7); tea.add(warm);
        ctx.add(tea);
        for (const [dx, dz] of [[13, 5], [15, -8]]) {
          const hut = createHall({ width: 6, depth: 5, height: 3, base: 0.5, eave: 1.4, roofHeight: 2.2, roofColor: 0x4f463e, columnColor: 0x5a3324, steps: false });
          hut.position.set(t.x + dx, heightAt(t.x + dx, t.z + dz), t.z + dz);
          hut.rotation.y = dx * 0.3;
          hut.scale.setScalar(1.3);
          ctx.add(hut);
        }

        // Shrine Path (Japan): torii, lanterns, pagoda among cherry trees
        const j = SITES.japan, jy = siteY('japan');
        const torii = createTorii({ width: 10, height: 11 });
        torii.position.set(j.x + 8, heightAt(j.x + 8, j.z - 1), j.z - 1);
        torii.rotation.y = Math.PI / 2 - 0.2;
        ctx.add(torii);
        const torii2 = createTorii({ width: 8, height: 8.6 });
        torii2.position.set(j.x - 3, jy, j.z + 1);
        torii2.rotation.y = Math.PI / 2 - 0.35;
        ctx.add(torii2);
        for (const [dx, dz] of [[5, 3.5], [5, -5.5], [-6, 5], [-7, -3]]) {
          const l = createStoneLantern({ scale: 2.2 });
          l.position.set(j.x + dx, heightAt(j.x + dx, j.z + dz), j.z + dz);
          ctx.add(l);
        }
        const pagoda = createPagoda({ tiers: 5, width: 6.5, tierHeight: 3 });
        pagoda.position.set(PAGODA.x, heightAt(PAGODA.x, PAGODA.z), PAGODA.z);
        pagoda.scale.setScalar(1.5);
        ctx.add(pagoda);

        // Custom House (modern China)
        const m = SITES['modern-china'], my = siteY('modern-china');
        const tower = createClockTower({});
        tower.position.set(m.x, my, m.z);
        tower.rotation.y = 0.9;
        tower.scale.setScalar(1.35);
        ctx.add(tower);
        for (const [dx, dz, w] of [[-17, 12, 8], [16, -14, 9]]) {
          const b = createClockTower({ width: w, depth: 7, height: 7, towerHeight: 0.01 });
          b.position.set(m.x + dx, heightAt(m.x + dx, m.z + dz) - 0.3, m.z + dz);
          b.rotation.y = 0.9;
          b.scale.setScalar(1.1);
          ctx.add(b);
        }
      },
    },
    {
      label: 'Launching the black ship',
      run(ctx) {
        const s = SITES['us-east-asia'];
        const ship = createBlackShip({ waveHeight: 0.55 });
        ship.position.set(s.x, 0, s.z);
        ship.rotation.y = 0.35;
        ship.scale.setScalar(0.72);
        ctx.add(ship);
      },
    },
    {
      label: 'Lighting the beacons',
      run(ctx) {
        // quest markers: one per course
        const anchor = {
          games: [SITES.games.x, siteY('games') + 1, SITES.games.z + 9],
          taste: [SITES.taste.x + 2, siteY('taste') + 1, SITES.taste.z + 8],
          japan: [SITES.japan.x + 2, siteY('japan') + 1, SITES.japan.z + 5],
          'modern-china': [SITES['modern-china'].x - 6, siteY('modern-china') + 1, SITES['modern-china'].z + 9],
          'us-east-asia': [SITES['us-east-asia'].x + 2, 1, SITES['us-east-asia'].z + 12],
        };
        const wt = ctx.state.wallTower.position;
        anchor.china1644 = [wt.x + 4, heightAt(wt.x + 4, wt.z + 12) + 1, wt.z + 12];
        ctx.state.landmarks = COURSES.map((course) => {
          const [x, y, z] = anchor[course.id];
          const marker = createQuestMarker({ color: course.color, height: 26, radius: 2.6 });
          marker.position.set(x, y, z);
          ctx.add(marker);
          const p = new THREE.Vector3(x, y, z);
          // a pleasant three-quarter view of each place
          const dir = new THREE.Vector3(0.62, 0.42, 0.78).normalize();
          const dist = course.id === 'china1644' ? 70 : 52;
          return {
            id: course.id, marker, hit: marker.userData.hit,
            label: p.clone().add(new THREE.Vector3(0, 15, 0)),
            focus: { position: p.clone().addScaledVector(dir, dist), target: p.clone().add(new THREE.Vector3(0, 5, -4)) },
          };
        });
      },
    },
    {
      label: 'Letting the mist roll in',
      run(ctx) {
        ctx.add(createMist({ size: 640, y: 2.5, layers: 2, spacing: 4, color: 0xd9d4ea, opacity: 0.2, scale: 3.2, speed: 0.01 }));
        ctx.add(createMist({ size: 420, y: 22, layers: 2, spacing: 10, color: 0xe9d2cc, opacity: 0.13, scale: 2.2, speed: 0.006, center: [-40, -70], seed: 4 }));
        ctx.add(createParticles({ count: ctx.lowPower ? 120 : 260, box: [260, 40, 260], center: [0, 22, 10], color: 0xffd9a0, size: 0.5, opacity: 0.7, velocity: [0.6, 0.15, 0.2], sway: 1.2, twinkle: 0.8, additive: true }));
        ctx.add(createParticles({ count: 90, box: [46, 22, 46], center: [SITES.japan.x, 16, SITES.japan.z], color: 0xffc9d8, size: 0.34, opacity: 0.9, velocity: [0.9, -1.1, 0.4], sway: 1.4, seed: 14 }));
      },
    },
  ],
};
