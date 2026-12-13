// THE DMZ — the Joint Security Area at Panmunjom on a misty late-autumn morning: the sky-blue
// conference huts astride the Military Demarcation Line, a hall facing them from each side, guard
// towers, wire running into the hills, a marsh full of mist and cranes overhead.
//
// info = page text · atmosphere = mood · camera = start view · steps = build list (one per component)
// Compass: −Z is north, +Z is south; the demarcation line runs east–west along z = 0. The sun rises in the east (+X).
// The layout is a composite: the buildings are placed as at Panmunjom, the wider landscape is compressed.
import { makeRng, fbm2, ridged2, smoothstep, lerp } from '../core/rng.js';
import { createMist } from '../core/atmosphere.js';
import { createTerrain } from '../components/Terrain.js';
import { createForest } from '../components/Trees.js';
import { createWater } from '../components/Water.js';
import { createDistantMountains } from '../components/DistantMountains.js';
import { createDmzConferenceRow } from '../components/DmzConferenceRow.js';
import { createDmzNorthHall } from '../components/DmzNorthHall.js';
import { createDmzSouthHall } from '../components/DmzSouthHall.js';
import { createDmzWatchtowers } from '../components/DmzWatchtower.js';
import { createDmzFence } from '../components/DmzFence.js';
import { createDmzFlagpole } from '../components/DmzFlagpole.js';
import { createDmzGuards } from '../components/DmzGuards.js';
import { createDmzBridge } from '../components/DmzBridge.js';
import { createDmzCranes } from '../components/DmzCranes.js';
import { createBirdFlock } from '../components/BirdFlock.js';

const FOG = 0xecdcc6;

// --- the lie of the land -------------------------------------------------------
const JSA = { hx: 72, hz: 58 };                        // half-size of the level compound
const NORTH_Z = -38, SOUTH_Z = 38;                     // the two halls
const ROAD_Z = 18;                                     // the road west to the bridge
const WATER = -3.4;                                    // water level in the marsh
const streamX = (z) => -108 + 6 * Math.sin((z - ROAD_Z) * 0.02);
const valleyX = (z) => -205 + 34 * Math.sin(z * 0.007 + 1);
const BRIDGE = { x: streamX(ROAD_Z), z: ROAD_Z, length: 24 };
const sdJsa = (x, z) => Math.hypot(Math.max(0, Math.abs(x) - JSA.hx), Math.max(0, Math.abs(z) - JSA.hz));

function heightAt(x, z) {
  const sd = sdJsa(x, z);
  let h = smoothstep(6, 120, sd) * (5 + fbm2(x * 0.011, z * 0.011, { seed: 3 }) * 30 + ridged2(x * 0.006, z * 0.006, { seed: 8 }) * 30);
  h += (fbm2(x * 0.05, z * 0.05, { seed: 5 }) - 0.5) * 2.2 * smoothstep(2, 20, sd);
  // the wide marshy valley to the west
  const v = smoothstep(125, 40, Math.abs(x - valleyX(z))) * smoothstep(0, 30, sd);
  h = lerp(h, -4.3 + fbm2(x * 0.03, z * 0.03, { seed: 12 }) * 2.2, v);
  // the stream that bounds the compound, the causeway to the bridge, and the stream bed
  const ds = x - streamX(z);
  h = lerp(h, -1.6, Math.exp(-((ds / 15) ** 2)));
  h = lerp(h, 0, smoothstep(8.5, 4, Math.abs(z - ROAD_Z)) * smoothstep(-136, -124, x) * smoothstep(-58, -72, x));
  h -= 4.6 * Math.exp(-((ds / 5.5) ** 2));
  return h;
}
// roads and paved yards, painted onto the ground
function pavedAt(x, z) {
  const strip = (d, w) => smoothstep(w + 1.2, w, Math.abs(d));
  const inside = smoothstep(JSA.hz + 2, JSA.hz - 4, Math.abs(z));
  return Math.max(
    strip(z - ROAD_Z, 3) * smoothstep(-136, -128, x) * smoothstep(-36, -40, x),
    strip(x + 40, 2.6) * inside, strip(x - 40, 2.6) * inside,
    strip(z - 24, 2.4) * smoothstep(43, 40, Math.abs(x)), strip(z + 24, 2.4) * smoothstep(43, 40, Math.abs(x)),
  );
}

// wire, on the ground plan
const FENCES = [
  [[84, 60], [110, 66], [140, 56], [170, 68], [205, 54], [250, 68], [300, 54]],
  [[-92, -86], [-50, -92], [0, -84], [50, -96], [100, -88], [160, -104], [230, -92], [300, -110]],
  [[-76, 52], [-94, 78], [-88, 120], [-118, 160], [-108, 220]],
];

const info = {
  title: 'The DMZ',
  cn: '판문점',
  era: 'Since 27 July 1953',
  place: 'Joint Security Area, Panmunjom · Korean Demilitarized Zone',
  summary: 'A misty morning at Panmunjom, the one place in the Demilitarized Zone where the two sides of the Korean War still meet face to face. Sky-blue conference huts sit astride the Military Demarcation Line, and a hall faces them from each side. The armistice signed at Panmunjom in 1953 stopped the fighting without ending the war, and the United States has kept troops in South Korea ever since.',
  hotspots: [
    {
      title: 'Divided at the 38th parallel', cn: '삼팔선', position: [92, heightAt(92, 57) + 15.5, 57],
      view: { position: [131, heightAt(131, 49) + 6.5, 49], target: [90, heightAt(92, 57) + 7, 60] },
      text: 'In August 1945, as Japan surrendered, two American colonels were given about half an hour and a map to propose a line for dividing the occupation of Korea. They chose the 38th parallel: Soviet forces took the north, American forces the south. By 1948 two rival states had been founded, each claiming the whole peninsula. Today’s boundary is not the parallel but the front where the fighting stopped, and Panmunjom lies just south of 38° north.',
    },
    {
      title: 'War, and the Bridge of No Return', cn: '한국전쟁', position: [BRIDGE.x, 4, BRIDGE.z],
      view: { position: [-80, 6.5, 37], target: [BRIDGE.x - 2, -1, BRIDGE.z] },
      text: 'North Korean forces crossed the parallel on 25 June 1950. A United Nations force led by the United States drove them back almost to the Chinese border, and China then entered the war. By mid-1951 the front had settled close to where it began, but fighting went on for two more years while truce talks stalled over the return of prisoners. Perhaps three million people died. In 1953 prisoners were exchanged across this bridge; those who crossed could not go back.',
    },
    {
      title: 'A ceasefire, not a peace', cn: '정전협정', position: [5.5, 3, 0],
      view: { position: [8.6, 7.6, 19], target: [5.3, 0.8, -2] },
      text: 'The armistice was signed on 27 July 1953 in a hall about a kilometre north of here, by an American general for the UN Command and a North Korean general for his army and the Chinese volunteers. South Korea did not sign. It was a ceasefire, not a peace treaty, and no treaty has followed. The blue huts were built astride the line for the commission that supervises the truce; the low concrete kerb between them is the border.',
    },
    {
      title: 'The alliance', cn: '한미동맹', position: [0, 18, SOUTH_Z],
      view: { position: [47, 9, 3], target: [-2, 7, SOUTH_Z - 3] },
      text: 'In October 1953 the United States and South Korea signed a mutual defence treaty, and American troops have been stationed in the South ever since — about 28,500 today. The UN Command, headed by an American general, still administers the southern half of this compound. In 1976 two U.S. officers were killed here by North Korean soldiers in a dispute over pruning a tree. Only then was the line marked inside the compound and the two sides kept apart.',
    },
    {
      title: 'No man’s land, sanctuary', cn: '비무장지대', position: [-134, 3, 40],
      view: { position: [-97, 4.2, 26.5], target: [-140, -2.2, 42] },
      text: 'The Demilitarized Zone runs about 250 kilometres from coast to coast and is four kilometres wide. Closed to almost everyone for seventy years, it has become an accidental refuge for wildlife, among them the red-crowned and white-naped cranes that winter here. On 27 April 2018 the leaders of the two Koreas stepped across the kerb hand in hand, and on 30 June 2019 Donald Trump became the first sitting U.S. president to set foot in the North. The line remains.',
    },
  ],
};

export default {
  id: 'dmz',
  info,

  atmosphere: {
    exposure: 1.0,
    fog: { color: FOG, density: 0.003 },
    sky: { top: 0x5a8ed2, horizon: 0xf8e0c2, bottom: 0xdcd2c2, sunColor: 0xffe2b4, sunGlow: 0.95, stars: 0, curve: 0.42 },
    hemi: { sky: 0xb4c9f0, ground: 0x8a7c62, intensity: 0.82 },
    sun: { color: 0xffcc92, intensity: 3.1, position: [250, 54, 46], target: [0, 0, 0], shadowSize: 150, shadowMap: 2048 }, // low in the east
    grade: { color: '#ffd4a4', opacity: 0.08 },
    bloom: { strength: 0.5, threshold: 0.86, knee: 0.12, radius: 1.1 },
  },

  camera: {
    position: [88, 27, 30], target: [-14, 3, 11], fov: 44, near: 0.5, far: 2600,   // looking west along the line: north to the right, south to the left
    minDistance: 10, maxDistance: 260, maxPolar: Math.PI / 2 - 0.03, autoRotate: 0.045,
  },

  // what you hear (see js/core/audio.js): a Korean zither and bamboo flute in the sorrowful mode; wind and cranes over the marsh
  sound: {
    music: { root: 47, scale: 'gyemyeon', tempo: 42, pad: 'strings', lead: 'gayageum', answer: 'daegeum', density: 0.45 },
    ambience: { wind: 0.3, cranes: 0.5 },
    steps: 'grass',
  },

  steps: [
    {
      label: 'Raising the hills',
      run(ctx) {
        ctx.add(createDistantMountains({ rings: 3, radius: 370, spacing: 120, height: 50, base: -8, near: 0x9aa0a8, far: 0xcfcdd0, seed: 21 }));
        ctx.add(createTerrain({
          size: 720, segments: ctx.lowPower ? 110 : 160, heightFn: heightAt, pathFn: pavedAt, seed: 9,
          palette: { sand: 0x8f8a66, grass: 0x9c9f5e, forest: 0x7d7444, rock: 0x86806f, snow: 0xffffff, path: 0xb7b3a6 },
          levels: { sand: -3.4, grass: 9, rock: 90, snow: 900 },
        }));
      },
    },
    {
      label: 'Flooding the marsh',
      run(ctx) {
        ctx.add(createWater({
          size: 720, segments: 16, level: WATER, deep: 0x64808c, shallow: 0x9db4bb, sky: 0xf3e6d2,
          sunDir: ctx.atmo.sunDir, sunColor: 0xffe2b8, waveHeight: 0.04, opacity: 0.94, glint: 1.2,
        }));
        const bridge = createDmzBridge({ length: BRIDGE.length });
        bridge.position.set(BRIDGE.x, 0.05, BRIDGE.z);
        ctx.add(bridge);
      },
    },
    {
      label: 'Drawing the line',
      run(ctx) {
        ctx.add(createDmzConferenceRow({ lit: 2 }));
      },
    },
    {
      label: 'The hall to the north',
      run(ctx) {
        const hall = createDmzNorthHall({ lit: ctx.lowPower ? 0 : 3 });
        hall.position.set(0, 0, NORTH_Z);
        ctx.add(hall);
      },
    },
    {
      label: 'The hall to the south',
      run(ctx) {
        const hall = createDmzSouthHall({ lit: ctx.lowPower ? 0 : 4 });
        hall.position.set(0, 0, SOUTH_Z);
        hall.rotation.y = Math.PI;                              // it looks north, across the line
        ctx.add(hall);
      },
    },
    {
      label: 'Manning the watchtowers',
      run(ctx) {
        const at = (x, z, yaw, kind, height) => ({ x, z, y: heightAt(x, z) - 0.1, yaw, kind, height });
        const towers = [
          at(92, 57, Math.PI, 'steel', 11), at(-70, 53, Math.PI, 'steel', 10), at(170, 71, Math.PI, 'steel', 12),
          at(-52, -63, 0, 'concrete', 10), at(60, -64, 0, 'concrete', 11), at(100, -91, 0, 'concrete', 12),
          at(-58, 26, -Math.PI / 2, 'post'), at(-47, -22, Math.PI / 2, 'post'), at(47, 27, Math.PI, 'post'),
        ];
        if (!ctx.lowPower) towers.push(at(-90, 122, Math.PI, 'steel', 12), at(250, 71, Math.PI, 'steel', 12), at(-50, -95, 0, 'concrete', 12), at(230, -95, 0, 'concrete', 12));
        ctx.add(createDmzWatchtowers(towers));
      },
    },
    {
      label: 'Stringing the wire',
      run(ctx) {
        ctx.add(createDmzFence({ lines: FENCES, heightAt, postSpacing: ctx.lowPower ? 7 : 5, coil: !ctx.lowPower }));
      },
    },
    {
      label: 'Raising the flags',
      run(ctx) {
        // the two great flag towers of the villages inside the zone, far off across the marsh
        const north = createDmzFlagpole({ height: 80, base: 9, flag: 'north', flagSize: [14, 9], wave: 0.35, seed: 1 });
        north.position.set(-214, heightAt(-214, -136) - 0.5, -136);
        ctx.add(north);
        const south = createDmzFlagpole({ height: 54, base: 7, flag: 'south', flagSize: [11, 7], wave: 0.35, seed: 4 });
        south.position.set(-220, heightAt(-220, 122) - 0.5, 122);
        ctx.add(south);
      },
    },
    {
      label: 'Posting the guards',
      run(ctx) {
        const S = 'south', N = 'north', PI = Math.PI;
        const people = [
          { x: -2.95, z: 8.75, yaw: PI, side: S }, { x: 2.95, z: 8.75, yaw: PI, side: S }, { x: -5.5, z: 11.5, yaw: PI, side: S },
          { x: -6.7, z: -1.1, yaw: PI / 2, side: N, pose: 'attention' }, { x: -4.3, z: -1.1, yaw: -PI / 2, side: N, pose: 'attention' },
          { x: 5.5, z: -7, yaw: 0, side: N, pose: 'attention' }, { x: 0, y: 1.4, z: NORTH_Z + 10.4, yaw: 0, side: N, pose: 'attention' },
        ];
        if (!ctx.lowPower) people.push({ x: 8.05, z: 8.75, yaw: PI, side: S }, { x: -3, y: 0.5, z: SOUTH_Z - 15, yaw: PI, side: S, pose: 'attention' }, { x: -56, z: 23, yaw: -PI / 2, side: S, pose: 'attention' });
        const guards = createDmzGuards({ people });
        guards.castShadow = true;
        ctx.add(guards);
      },
    },
    {
      label: 'Letting the forest grow back',
      run(ctx) {
        const open = (x, y, z) => sdJsa(x, z) > 5 && y > -1.2 && !(Math.abs(z - ROAD_Z) < 9 && x > -140 && x < -60);
        ctx.add(createForest({
          kind: 'pine', count: ctx.lowPower ? 320 : 620, area: 700, heightAt, seed: 14, scale: [1.8, 3.6],
          colors: [0x3d5a40, 0x47654a, 0x33503c, 0x5a7150],
          accept: (x, y, z) => open(x, y, z) && fbm2(x * 0.016, z * 0.016, { seed: 31 }) > 0.4,
        }));
        ctx.add(createForest({
          kind: 'autumn', count: ctx.lowPower ? 90 : 170, area: 520, heightAt, seed: 27, scale: [2.0, 3.6],
          colors: [0xc2673a, 0xd59a48, 0xa84f34, 0xe0b55c, 0x8f8c4c],
          accept: (x, y, z) => open(x, y, z) && y < 34 && fbm2(x * 0.02, z * 0.02, { seed: 44 }) > 0.3,
        }));
      },
    },
    {
      label: 'Morning mist and cranes',
      run(ctx) {
        ctx.add(createMist({ size: 620, y: -1.4, layers: ctx.lowPower ? 2 : 3, spacing: 2.4, color: 0xf6efe4, opacity: 0.5, scale: 2.4, speed: 0.008, center: [-215, 0] }));
        ctx.add(createMist({ size: 520, y: 1.3, layers: ctx.lowPower ? 1 : 2, spacing: 1.6, color: 0xf4ece0, opacity: 0.1, scale: 3.2, speed: 0.01, center: [20, 0], seed: 5 }));
        // cranes feeding at the edge of the marsh …
        const rng = makeRng(6), birds = [];
        for (let tries = 0; birds.length < (ctx.lowPower ? 5 : 9) && tries < 400; tries++) {
          const x = rng.range(-156, -116), z = rng.range(24, 66), y = heightAt(x, z);
          if (y > WATER + 0.9 || y < WATER - 0.35 || birds.some((b) => Math.hypot(b.x - x, b.z - z) < 3)) continue;
          birds.push({ x, z, y: Math.max(y, WATER - 0.3), yaw: rng.range(0, 6.28), pose: rng() < 0.45 ? 'feed' : 'stand', scale: rng.range(0.92, 1.08) });
        }
        ctx.add(createDmzCranes({ birds, scale: 1.5 }));
        // … and a skein of them crossing the line, as they do every winter
        ctx.add(createBirdFlock({ pattern: 'skein', count: ctx.lowPower ? 7 : 11, center: [-30, 33, -30], radius: [100, 62], period: 84, phase: 3.75, size: 3.1 }));
      },
    },
  ],
};
