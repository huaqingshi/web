// THE SHRINE PATH — blue hour on a wooded mountainside. Stone steps climb through a tunnel of
// vermilion torii toward a shrine hall, in the manner of Fushimi Inari in Kyoto.
//
// info = page text · atmosphere = mood · camera = start view · steps = build list (one per component)
import * as THREE from 'three';
import { fbm2, ridged2, smoothstep, lerp, clamp } from '../core/rng.js';
import { createMist, createParticles, createGlow, createPlume, flicker } from '../core/atmosphere.js';
import { createTerrain, distanceToPath } from '../components/Terrain.js';
import { createForest } from '../components/Trees.js';
import { createDistantMountains } from '../components/DistantMountains.js';
import { createTorii } from '../components/Torii.js';
import { createHall } from '../components/Hall.js';
import { createPagoda } from '../components/Pagoda.js';
import { createShrineSteps, pathSampler } from '../components/ShrineSteps.js';
import { createShrineToriiTunnel } from '../components/ShrineToriiTunnel.js';
import { createShrineLanterns } from '../components/ShrineLanterns.js';
import { createShrineFox } from '../components/ShrineFox.js';

// The stairway, bottom (plaza) to top (shrine hall). Move these points to re-route it.
const PATH = [[8, 66], [3, 48], [-9, 30], [-8, 10], [5, -7], [11, -25], [3, -43], [-7, -57], [-8, -70]];
const TRAIL = new THREE.CatmullRomCurve3(PATH.map(([x, z]) => new THREE.Vector3(x, 0, z))).getSpacedPoints(70).map((p) => [p.x, p.z]);
const TOP = 40; // height of the shrine terrace
const FLATS = [
  { x: 8, z: 72, r: 13, y: 0 },        // entrance plaza
  { x: -8, z: -84, r: 17, y: TOP },    // shrine terrace
  { x: 30, z: -74, r: 9, y: TOP + 7 }, // pagoda knoll
];

const rise = (z) => { const u = clamp((60 - z) / 128, 0, 1); return TOP * u * u * (3 - 2 * u); };
function heightAt(x, z) {
  const d = distanceToPath(x, z, TRAIL);
  const bumps = (fbm2(x * 0.045, z * 0.045, { seed: 3 }) - 0.42) * 15 + ridged2(x * 0.013, z * 0.013, { seed: 8 }) * 20;
  const back = smoothstep(-70, -170, z) * 46;
  const open = smoothstep(100, 46, z); // keep the foreground low so the camera has room
  let h = rise(z) + (bumps * open + back) * smoothstep(3.2, 26, d);
  for (const s of FLATS) {
    const k = smoothstep(s.r * 1.7, s.r * 0.85, Math.hypot(x - s.x, z - s.z));
    if (k > 0) h = lerp(h, s.y, k);
  }
  return h;
}
const sample = pathSampler(PATH, heightAt);
const at = (t, side = 0, lift = 0) => { // a point beside the path
  const s = sample(t);
  const x = s.p.x + s.tan.z * side, z = s.p.z - s.tan.x * side;
  return [x, heightAt(x, z) + lift, z];
};

const PAGODA_VIEW = [FLATS[2].x - 21, TOP + 15, FLATS[2].z + 27];
const HOME = [21, 8.5, 91]; // where the camera starts

const info = {
  title: 'The Shrine Path',
  cn: '千本鳥居',
  era: 'Blue hour · a timeless evening',
  place: 'A mountain shrine in the manner of Fushimi Inari, Kyoto',
  summary: 'A stone stairway climbs a cedar-covered mountainside through a tunnel of vermilion gates, past fox guardians and lanterns, to a shrine hall with a pagoda beyond. In one walk it gathers several threads of Japanese history: the worship of kami, the arrival of Buddhism from the continent, merchant piety in the Edo period and the modern state’s reshaping of religion.',
  hotspots: [
    {
      title: 'Torii: the threshold', cn: '鳥居', position: at(0.17, 0, 5.4),
      view: { position: at(0.1, 0.4, 2.1), target: at(0.165, 0, 2.7) },
      text: 'A torii marks the boundary between the everyday world and the precinct of a kami, the deities of Shinto. There are no doors and no walls — only a frame to pass through. The vermilion colour, especially common at Inari shrines, was long believed to ward off harm, and its traditional cinnabar pigment also helps protect the timber.',
    },
    {
      title: 'Inari and the fox messengers', cn: '稲荷・狐', position: at(0.078, 0, 4.6),
      view: { position: at(0.022, 1.2, 2.7), target: at(0.1, 0, 2.3) },
      text: 'Inari, the kami of rice, prosperity and business, is among the most widely worshipped in Japan; foxes (kitsune) are Inari’s messengers, not the deity itself. At Fushimi Inari in Kyoto, the head shrine, thousands of gates line the mountain paths, each one donated by a worshipper or a company in thanks or in hope — a custom that spread during the Edo period (1603–1868). The donor’s name is carved on the back of each gate.',
    },
    {
      title: 'Kami and buddhas, joined and parted', cn: '神仏習合・神仏分離', position: [FLATS[1].x, TOP + 9.5, FLATS[1].z],
      view: { position: [FLATS[1].x + 8, TOP + 4.5, FLATS[1].z + 20], target: [FLATS[1].x, TOP + 4, FLATS[1].z - 2] },
      text: 'For more than a thousand years kami and buddhas were worshipped together: shrines stood in temple grounds, monks chanted sutras before kami, and many kami were understood as local forms of buddhas. In 1868 the new Meiji government ordered the two separated (shinbutsu bunri) as it built a state-centred Shinto, and in the upheaval that followed many temples, images and texts were destroyed. The sharp line between “Shinto shrine” and “Buddhist temple” is largely a modern creation.',
    },
    {
      title: 'The pagoda: a continental import', cn: '五重塔', position: [FLATS[2].x, TOP + 30, FLATS[2].z],
      view: { position: PAGODA_VIEW, target: [FLATS[2].x, TOP + 18, FLATS[2].z] },
      text: 'Buddhism reached the Japanese court from the Korean kingdom of Baekje in the mid-sixth century (traditionally dated 538 or 552), bringing scripture, sculpture and continental building methods. The multi-storey pagoda descends from the Indian stupa by way of China and Korea and enshrines relics rather than rooms. The five-storey pagoda at Hōryū-ji near Nara, built around 700, is among the oldest wooden buildings in the world.',
    },
  ],
};

export default {
  id: 'shrine-path',
  info,

  atmosphere: {
    exposure: 1.18,
    fog: { color: 0x1a2c44, density: 0.0068 },
    sky: { top: 0x070d24, horizon: 0x40608f, bottom: 0x16233a, sunColor: 0xc9d6ff, sunGlow: 0.5, stars: 0.55, curve: 0.42 },
    hemi: { sky: 0x6486c8, ground: 0x1c2a26, intensity: 1.0 },
    sun: { color: 0x9fb6ee, intensity: 1.5, position: [-70, 90, 60], shadowSize: 110, shadowMap: 2048 }, // cool afterglow / moonlight
    grade: { color: '#2d6aa0', opacity: 0.14 },
    bloom: { strength: 0.9, threshold: 0.6, knee: 0.24, radius: 1.15, saturation: 1.08 }, // lanterns, hall windows and fireflies glow into the dusk
  },

  camera: {
    position: HOME, target: [1, 12, 34], fov: 46, near: 0.3, far: 900,
    minDistance: 5, maxDistance: 190, maxPolar: Math.PI / 2 + 0.25, autoRotate: 0.1,
  },

  // first-person walk mode: where you start and what you face (see js/core/walk.js)
  walk: { start: [9, 8, 72], look: [3, 6, 48] }, // in the plaza at the foot of the stairway

  // what you hear (see js/core/audio.js): a bamboo flute and koto in the dark scale, a temple bell; insects and wind-bells at dusk
  sound: {
    music: { root: 50, scale: 'in', tempo: 42, pad: 'air', lead: 'shakuhachi', answer: 'koto', density: 0.5, bell: 'bonsho', bellEvery: 8 },
    ambience: { crickets: 0.3, chimes: 0.3 },
    steps: 'stone',
  },

  steps: [
    {
      label: 'Shaping the mountainside',
      run(ctx) {
        ctx.add(createTerrain({
          size: 420, segments: ctx.lowPower ? 120 : 140, heightFn: heightAt, seed: 5,
          palette: { sand: 0x4b463c, grass: 0x33452f, forest: 0x1f3226, rock: 0x4a4d52, snow: 0x6f7780, path: 0x6d675a },
          levels: { sand: -6, grass: 30, rock: 96, snow: 170 },
          pathFn: (x, z) => smoothstep(13, 6, Math.hypot(x - FLATS[0].x, z - FLATS[0].z)) + smoothstep(16, 9, Math.hypot(x - FLATS[1].x, z - FLATS[1].z)),
        }));
        ctx.add(createDistantMountains({ radius: 250, spacing: 80, rings: 3, height: 90, base: -10, near: 0x14233a, far: 0x2c4466, seed: 21 }));
      },
    },
    {
      label: 'Cutting the stone steps',
      run(ctx) { ctx.add(createShrineSteps({ points: PATH, heightAt })); },
    },
    {
      label: 'Raising a thousand gates',
      run(ctx) {
        const tunnel = createShrineToriiTunnel({ sample, spans: [[0.15, 0.47], [0.55, 0.87]], spacing: ctx.lowPower ? 2.1 : 1.55, poolSize: 16, poolOpacity: 0.3 });
        ctx.add(tunnel);
        // the great gate at the foot of the mountain
        const gate = createTorii({ width: 8.5, height: 9.2, color: 0xd23a1c });
        const g = sample(0.045);
        gate.position.copy(g.p); gate.position.y -= 0.1;
        gate.rotation.y = g.yaw;
        ctx.add(gate);
      },
    },
    {
      label: 'Setting foxes and lanterns',
      run(ctx) {
        const p = FLATS[0];
        for (const s of [-1, 1]) {
          const fox = createShrineFox({ mirror: s > 0, scale: 1.25 });
          const a = sample(0.078), [x, y, z] = at(0.078, 3.3 * s);
          fox.position.set(x, y - 0.05, z);
          fox.rotation.y = a.yaw + Math.PI + s * 0.25; // facing down the hill, turned toward each other
          ctx.add(fox);
        }
        const spots = [];
        for (const t of [0.012, 0.12, 0.49, 0.515, 0.9, 0.955]) for (const s of [-1, 1]) spots.push(at(t, 3.4 * s));
        for (let t = 0.2; t < 0.86; t += 0.11) for (const s of [-1, 1]) spots.push(at(t + (s > 0 ? 0.03 : 0), 3.6 * s));
        for (const [dx, dz] of [[-9, 9], [9, 9], [-11, -2], [11, -2]]) { const x = FLATS[1].x + dx, z = FLATS[1].z + dz; spots.push([x, heightAt(x, z), z]); }
        ctx.add(createShrineLanterns({ positions: spots }));

        // four real lights make warm pools; everything else only glows
        const pool = (pos, intensity, distance, color = 0xffa050) => {
          const l = new THREE.PointLight(color, intensity, distance, 2);
          l.position.set(...pos);
          ctx.scene.add(l);
          ctx.onUpdate(flicker(l, { amount: 0.12, speed: 5, seed: pos[2] })); // lantern flames are never quite steady
        };
        pool(at(0.06, 0, 3.6), 90, 34);
        pool(at(0.3, 0, 3.2), 70, 30);
        pool(at(0.51, 0, 3.4), 70, 30);
        pool([FLATS[1].x, TOP + 4, FLATS[1].z + 8], 120, 44);
      },
    },
    {
      label: 'Building the shrine and pagoda',
      run(ctx) {
        const s = FLATS[1];
        const hall = createHall({ width: 12, depth: 7.5, height: 4.2, base: 1.1, eave: 2.3, roofHeight: 3.6, roofColor: 0x2c3a37, columnColor: 0xc8371f, beamColor: 0xc8371f, wallColor: 0xe9e1d0 });
        hall.position.set(s.x, TOP, s.z - 2);
        ctx.add(hall);
        // soft beacons that stay faintly visible through the fog, so the goal can be glimpsed from below
        const beacon = (x, y, z, size, opacity) => {
          const g = createGlow(0xffa050, size, opacity);
          g.material.fog = false;
          g.position.set(x, y, z);
          ctx.add(g);
        };
        beacon(s.x, TOP + 4, s.z + 3, 30, 0.3);
        if (!ctx.lowPower) { // a thread of incense smoke drifting up before the hall
          const smoke = createPlume({ count: 36, color: 0xc9d4ea, size: 2.6, opacity: 0.22, rise: 9, spread: 1.1, rate: 0.1, wind: [0.9, 0, 0.4], seed: 7 });
          smoke.position.set(s.x, TOP + 1.3, s.z + 7.5);
          ctx.add(smoke);
        }
        const k = FLATS[2];
        const pagoda = createPagoda({ tiers: 5, width: 5.6, tierHeight: 2.7, bodyColor: 0xb8351f, roofColor: 0x2c3a37 });
        pagoda.position.set(k.x, k.y, k.z);
        pagoda.scale.setScalar(1.25);
        ctx.add(pagoda);
        beacon(k.x, k.y + 10, k.z, 34, 0.22);
      },
    },
    {
      label: 'Growing cedars and cherry trees',
      run(ctx) {
        const flat = (x, z, pad = 1) => FLATS.some((s) => Math.hypot(x - s.x, z - s.z) < s.r * pad);
        const d = (x, z) => distanceToPath(x, z, TRAIL);
        ctx.add(createForest({
          kind: 'cedar', count: ctx.lowPower ? 600 : 1050, area: 380, center: [0, -10], heightAt, seed: 9, scale: [1.3, 2.7],
          colors: [0x1d3a30, 0x234436, 0x183229, 0x2a4a3a],
          accept: (x, y, z) => d(x, z) > 4.6 && !flat(x, z, 1.4) && z < 84 && Math.hypot(x - HOME[0], z - HOME[2]) > 16
            && distanceToPath(x, z, [[PAGODA_VIEW[0], PAGODA_VIEW[2]], [FLATS[2].x, FLATS[2].z]]) > 9 && fbm2(x * 0.05, z * 0.05, { seed: 61 }) > 0.3,
        }));
        ctx.add(createForest({
          kind: 'sakura', count: 30, heightAt, seed: 4, scale: [1.0, 1.7],
          place: (rng) => {
            const s = rng.pick([FLATS[0], FLATS[0], FLATS[1], { x: -9, z: 20, r: 8 }]);
            const a = rng() * 6.28, r = rng.range(s.r * 0.8, s.r * 1.45);
            return [s.x + Math.cos(a) * r, s.z + Math.sin(a) * r];
          },
          accept: (x, y, z) => d(x, z) > 6 && z < 84 && Math.hypot(x - HOME[0], z - HOME[2]) > 20 && Math.hypot(x - FLATS[1].x, z - FLATS[1].z + 6) > 15,
        }));
      },
    },
    {
      label: 'Mist, petals and fireflies',
      run(ctx) {
        ctx.add(createMist({ size: 260, y: 2.5, layers: 2, spacing: 3, color: 0x8fb0d8, opacity: 0.26, scale: 2.6, speed: 0.012, center: [0, 50] }));
        ctx.add(createMist({ size: 300, y: 18, layers: 2, spacing: 9, color: 0x7fa0cc, opacity: 0.13, scale: 2.2, speed: 0.009, center: [0, 0], seed: 5 }));
        ctx.add(createMist({ size: 300, y: 44, layers: 2, spacing: 8, color: 0x7f9cc8, opacity: 0.12, scale: 2.4, speed: 0.008, center: [0, -70], seed: 9 }));
        ctx.add(createParticles({ count: ctx.lowPower ? 90 : 200, box: [70, 16, 90], center: [4, 9, 50], color: 0xd8ff8a, size: 0.34, opacity: 0.95, velocity: [0.12, 0.05, 0.08], sway: 1.6, twinkle: 0.95, additive: true, seed: 3 }));
        ctx.add(createParticles({ count: ctx.lowPower ? 80 : 180, box: [60, 26, 60], center: [6, 12, 64], color: 0xffc4d6, size: 0.26, opacity: 0.85, velocity: [0.7, -1.0, 0.3], sway: 1.3, seed: 12 }));
        ctx.add(createParticles({ count: 90, box: [50, 22, 44], center: [FLATS[1].x, TOP + 10, FLATS[1].z + 4], color: 0xffc4d6, size: 0.26, opacity: 0.85, velocity: [0.7, -1.0, 0.3], sway: 1.3, seed: 15 }));
      },
    },
  ],
};
