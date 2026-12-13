// THE GREAT WALL — Ming dynasty, c. 1570. Dawn over the brick wall north of Beijing.
//
// Anatomy of a scene file (every scene on the site follows this shape):
//   info        text shown on the page: title, summary and the numbered points of interest
//   atmosphere  ALL the mood settings: tone, fog, sky, light, colour grade
//   camera      where the visitor starts and how far they can roam
//   steps       the build list — one entry per component, which also drives the loading bar
import * as THREE from 'three';
import { fbm2, ridged2, smoothstep } from '../core/rng.js';
import { createMist, createParticles } from '../core/atmosphere.js';
import { createTerrain, distanceToPath, TERRAIN_PALETTES } from '../components/Terrain.js';
import { createForest } from '../components/Trees.js';
import { createDistantMountains } from '../components/DistantMountains.js';
import { createGreatWall } from '../components/GreatWall.js';
import { createBanner } from '../components/Banner.js';

// The line the wall follows, west to east. Move these points to re-route the wall.
const WALL = [[-230, 34], [-170, 6], [-118, 30], [-70, -8], [-22, 14], [26, -10], [72, 16], [122, -12], [176, 14], [240, -16]];
const CREST = new THREE.CatmullRomCurve3(WALL.map(([x, z]) => new THREE.Vector3(x, 0, z))).getSpacedPoints(90).map((p) => [p.x, p.z]);

// A mountain ridge is raised under the wall so it always runs along a crest.
function heightAt(x, z) {
  const d = distanceToPath(x, z, CREST);
  const crest = 36 + 15 * Math.sin(x * 0.031 + 0.5) + 9 * Math.sin(x * 0.073 + 2.1) + 4 * Math.sin(x * 0.16);
  const rough = fbm2(x * 0.03, z * 0.03, { seed: 9 });
  const ridge = crest - Math.pow(Math.max(0, d - 2.5), 1.1) * (0.7 + rough * 0.55) + (rough - 0.5) * Math.min(d, 14) * 0.9;
  const far = ridged2(x * 0.0075 + 3, z * 0.0075 + 7, { seed: 5 }) * 78 - 20 + fbm2(x * 0.05, z * 0.05, { seed: 2 }) * 6;
  return Math.max(ridge, far * smoothstep(30, 90, d), -12);
}

const info = {
  title: 'The Great Wall',
  cn: '明長城',
  era: 'Ming dynasty · c. 1570',
  place: 'The frontier north of Beijing',
  summary: 'Dawn on the brick wall north of the capital. The wall visitors climb today is mostly Ming work of the 1400s–1500s: after Mongol riders reached the suburbs of Beijing in 1550, the dynasty rebuilt this frontier in brick and stone and lined it with towers, beacons and garrisons.',
  hotspots: [
    {
      title: 'The hollow watchtower', cn: '空心敵臺', position: [0, 0, 0],
      text: 'From 1569 the general Qi Jiguang had more than a thousand of these two-storey “hollow enemy towers” built along the wall east and north of Beijing. Each sheltered a few dozen soldiers and stored grain, gunpowder and firearms, so defenders could live on the line instead of marching to it.',
    },
    {
      title: 'Signal fire', cn: '烽火', position: [0, 0, 0],
      text: 'Beacons relayed warnings faster than any horse: smoke by day, fire by night. Ming regulations paired fires with cannon shots to report the size of a raid — one of each for about a hundred riders, up to five for ten thousand.',
    },
    {
      title: 'Battlements face the steppe', cn: '垛口', position: [0, 0, 0],
      text: 'The tall, notched parapet runs along the outer, northern side; the inner side has only a low wall. Bricks were fired in kilns near the line and laid in lime mortar, and many were stamped with the unit and year responsible — quality control by signature.',
    },
    {
      title: 'A frontier, not a single wall', cn: '九邊', position: [0, 0, 0],
      text: 'There is no one “Great Wall”. Qin and Han emperors built earthen walls far to the north; the Ming line, some 8,850 km of walls, trenches and natural barriers, was managed through nine garrison commands. It worked together with diplomacy and trade: after peace with Altan Khan in 1571, border horse markets opened beneath walls like this one.',
    },
  ],
};

export default {
  id: 'great-wall',
  info,

  atmosphere: {
    exposure: 1.05,
    fog: { color: 0xc3a9ae, density: 0.0038 },
    sky: { top: 0x27406f, horizon: 0xf8b98c, bottom: 0x7a7896, sunGlow: 1.3, stars: 0.12, curve: 0.5 },
    hemi: { sky: 0x93aee8, ground: 0x4b3a33, intensity: 0.85 },
    sun: { color: 0xffc890, intensity: 4.6, position: [170, 62, 120], shadowSize: 190, shadowMap: 2048 },
    grade: { color: '#ffb27a', opacity: 0.12 },
  },

  camera: {
    position: [-92, 76, 74], target: [-4, 40, 2], fov: 42,
    minDistance: 16, maxDistance: 260, maxPolar: Math.PI / 2 - 0.02, autoRotate: 0.12,
  },

  // what you hear (see js/core/audio.js): a lone vertical flute answered by a zither, a far-off drum; wind on the ridge
  sound: {
    music: { root: 50, scale: 'yu', tempo: 50, pad: 'strings', lead: 'xiao', answer: 'guzheng', density: 0.6, drum: 'taiko' },
    ambience: { wind: 0.4 },
    steps: 'stone',
  },

  steps: [
    {
      label: 'Raising the ridges',
      run(ctx) {
        ctx.add(createTerrain({
          size: 640, segments: ctx.lowPower ? 130 : 190, heightFn: heightAt, palette: TERRAIN_PALETTES.dawn,
          levels: { sand: -14, grass: 30, rock: 64, snow: 150 }, seed: 6,
        }));
        ctx.add(createDistantMountains({ radius: 340, spacing: 120, rings: 3, height: 95, base: -14, near: 0x6f6a8c, far: 0xb7a3b3, seed: 14 }));
      },
    },
    {
      label: 'Laying brick: the wall',
      run(ctx) {
        const wall = createGreatWall({ points: WALL, heightAt, towerEvery: 47, towerOffset: 0.3, beacons: [2, 7], color: 0xbfb39d, width: 4.8, height: 5.6 });
        ctx.add(wall);
        const towers = wall.userData.towers, S = wall.userData.samples;
        // banners on the nearer towers
        towers.forEach((t, i) => {
          if (i % 2) return;
          const b = createBanner({ glyph: i % 4 ? '令' : '明', height: 5.5, length: 2.8, width: 1.9 });
          b.position.set(t.position.x + 2.6, t.position.y + t.userData.top, t.position.z + 2.6);
          b.rotation.y = -0.4;
          ctx.add(b);
        });
        // pin the points of interest to real places on the wall
        const near = towers.reduce((a, t) => (Math.abs(t.position.x + 4) < Math.abs(a.position.x + 4) ? t : a));
        const fire = towers[7] ?? towers[towers.length - 1];
        const mid = S[Math.round(S.length * 0.44)];
        info.hotspots[0].position = [near.position.x, near.position.y + 9, near.position.z];
        info.hotspots[0].view = { position: [near.position.x - 26, near.position.y + 24, near.position.z + 30], target: [near.position.x, near.position.y + 8, near.position.z] };
        info.hotspots[1].position = [fire.position.x, fire.position.y + 17, fire.position.z];
        info.hotspots[1].view = { position: [fire.position.x - 34, fire.position.y + 26, fire.position.z + 34], target: [fire.position.x, fire.position.y + 12, fire.position.z] };
        info.hotspots[2].position = [mid.p.x, mid.top + 2.5, mid.p.z];
        info.hotspots[2].view = { position: [mid.p.x - 10, mid.top + 8, mid.p.z + 15], target: [mid.p.x + 3, mid.top + 0.5, mid.p.z] };
        info.hotspots[3].position = [near.position.x + 60, near.position.y + 30, near.position.z - 50];
        info.hotspots[3].view = { position: [-150, 120, 150], target: [10, 30, 0] };
        // first-person walk mode starts on the wall-walk, facing the nearest tower (see js/core/walk.js)
        ctx.def.walk = { start: [mid.p.x, mid.top + 1.5, mid.p.z], look: [near.position.x, near.position.y + 3, near.position.z] };
      },
    },
    {
      label: 'Planting pines and autumn maples',
      run(ctx) {
        const wallD = (x, z) => distanceToPath(x, z, CREST);
        ctx.add(createForest({
          kind: 'pine', count: ctx.lowPower ? 900 : 2000, area: 560, heightAt, seed: 3, scale: [0.9, 2.1],
          accept: (x, y, z) => y > 2 && y < 70 && wallD(x, z) > 6.5 && fbm2(x * 0.035, z * 0.035, { seed: 31 }) > 0.42,
        }));
        ctx.add(createForest({
          kind: 'autumn', count: ctx.lowPower ? 300 : 700, area: 420, heightAt, seed: 12, scale: [0.9, 1.7],
          accept: (x, y, z) => y > 4 && y < 58 && wallD(x, z) > 7 && wallD(x, z) < 90 && fbm2(x * 0.05, z * 0.05, { seed: 77 }) > 0.5,
        }));
      },
    },
    {
      label: 'Filling the valleys with mist',
      run(ctx) {
        ctx.add(createMist({ size: 760, y: 4, layers: 4, spacing: 3.5, color: 0xf3e4e2, opacity: 0.5, scale: 2.6, speed: 0.008 }));
        ctx.add(createMist({ size: 520, y: 30, layers: 2, spacing: 9, color: 0xffe2cf, opacity: 0.12, scale: 2, speed: 0.012, seed: 7 }));
        ctx.add(createParticles({ count: ctx.lowPower ? 150 : 320, box: [240, 70, 240], center: [0, 50, 0], color: 0xffe3bf, size: 0.42, opacity: 0.55, velocity: [0.8, 0.1, 0.3], sway: 1.4, twinkle: 0.6, additive: true }));
      },
    },
  ],
};
