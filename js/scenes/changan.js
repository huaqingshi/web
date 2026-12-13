// CHANG'AN — Tang dynasty, c. 750 CE. The planned capital seen from the air in late-afternoon light.
//
// Anatomy of a scene file (every scene on the site follows this shape):
//   info        text shown on the page: title, summary and the numbered points of interest
//   atmosphere  ALL the mood settings: tone, fog, sky, light, colour grade
//   camera      where the visitor starts and how far they can roam
//   steps       the build list — one entry per component, which also drives the loading bar
//
// North is −Z, east is +X. One unit is roughly 32 m on the ground; heights are exaggerated
// several times so that walls, halls and pagodas read from the air.
import * as THREE from 'three';
import { fbm2, ridged2, smoothstep, makeRng } from '../core/rng.js';
import { createMist, createParticles, createPlume } from '../core/atmosphere.js';
import { createTerrain } from '../components/Terrain.js';
import { createDistantMountains } from '../components/DistantMountains.js';
import { createBanner } from '../components/Banner.js';
import { changanLayout } from '../components/TangLayout.js';
import { createTangGround, fieldsTexture } from '../components/TangGround.js';
import { createTangCityWall } from '../components/TangCityWall.js';
import { createTangWards } from '../components/TangWards.js';
import { createTaijiPalace, createImperialCity, createDamingPalace } from '../components/TangPalace.js';
import { createTangMarket } from '../components/TangMarket.js';
import { createBrickPagoda } from '../components/BrickPagoda.js';
import { CityHallBatch } from '../components/CityHalls.js';
import { createCityTrees } from '../components/CityTrees.js';
import { createCityLights } from '../components/CityLights.js';
import { createTangWaterways } from '../components/TangWaterways.js';

// The whole street plan lives in TangLayout.js — change the city there.
const L = changanLayout();
const HW = L.width / 2, HD = L.depth / 2;
const GROUND = -0.3;      // the plain sits a little below the city floor (y = 0)
// colours of the loess plain and the hills around it
const PLAIN = { sand: 0xd0b384, grass: 0xb3ab6e, forest: 0x848a54, rock: 0x9a7f62, snow: 0xd9c9a8, path: 0xd3b98e };

// The Wei River winds past to the north; the Zhongnan mountains (Qinling) rise to the south.
const riverZ = (x) => -318 + 26 * Math.sin(x * 0.006 + 1) + 10 * Math.sin(x * 0.017);
function heightAt(x, z) {
  const nearCity = Math.max(Math.abs(x) - HW - 30, Math.abs(z + 30) - HD - 60, 0);
  const roll = (fbm2(x * 0.012, z * 0.012, { seed: 4 }) - 0.5) * 7 * smoothstep(0, 90, nearCity);
  const hills = smoothstep(250, 680, z + 40 * Math.sin(x * 0.006));
  const south = hills * (24 + ridged2(x * 0.003 + 2, z * 0.003 + 9, { seed: 6 }) * 135 * hills);
  const north = smoothstep(430, 700, -z) * (10 + fbm2(x * 0.006, z * 0.006, { seed: 9 }) * 46);
  const river = -4.2 * smoothstep(20, 5, Math.abs(z - riverZ(x)));
  return GROUND + roll + south + north + river;
}

// The shadow map is rendered once. Fit it snugly round the city box so that even small houses
// get crisp shadows (the default square frustum wastes most of the map on a flat city).
function fitShadow(sun, min, max) {
  if (!sun?.castShadow) return;
  const view = new THREE.Matrix4().lookAt(sun.position, sun.target.position, new THREE.Vector3(0, 1, 0)).setPosition(sun.position).invert();
  const box = new THREE.Box3(), p = new THREE.Vector3();
  for (const x of [min[0], max[0]]) for (const y of [min[1], max[1]]) for (const z of [min[2], max[2]]) box.expandByPoint(p.set(x, y, z).applyMatrix4(view));
  Object.assign(sun.shadow.camera, { left: box.min.x - 4, right: box.max.x + 4, bottom: box.min.y - 4, top: box.max.y + 4, near: Math.max(1, -box.max.z - 30), far: -box.min.z + 30 });
  sun.shadow.camera.updateProjectionMatrix();
}

const info = {
  title: 'Chang’an',
  cn: '長安',
  era: 'Tang dynasty · c. 750 CE',
  place: 'The Guanzhong plain (modern Xi’an)',
  summary: 'Late afternoon over the Tang capital at its height, shown as a city model (heights are exaggerated so the plan reads clearly). Laid out in the 580s for the Sui and inherited by the Tang, Chang’an was a walled rectangle of about 84 square kilometres: a strict grid of more than a hundred walled wards, home to perhaps a million people in and around the walls — one of the largest cities in the world in its day.',
  hotspots: [
    {
      title: 'The ward system', cn: '里坊', position: [0, 0, 0],
      text: 'People lived inside some 108 walled wards (fang), each with its own gates, cross-streets, houses, gardens and temples. At dusk drums sounded, the ward gates were shut, and anyone found on the avenues before the morning drums risked a beating — though life went on inside the wards. The southernmost wards were thinly settled, with room for gardens and vegetable plots.',
    },
    {
      title: 'Vermilion Bird Avenue', cn: '朱雀大街', position: [0, 0, 0],
      text: 'The city’s spine ran about five kilometres from Mingde Gate in the south wall to the gate of the Imperial City and was roughly 150 metres wide — more a ceremonial way and firebreak than a street. The emperor sat in the north facing south, with wards, markets and gates mirrored on either side. The plan became a model for other East Asian capitals, among them Heijō-kyō (Nara) and Heian-kyō (Kyoto) in Japan.',
    },
    {
      title: 'The West Market', cn: '西市', position: [0, 0, 0],
      text: 'Trade was confined to two walled, officially supervised markets that opened at midday and closed before dusk. The West Market, near the gates where the roads from Central Asia entered the city, was the cosmopolitan one: Sogdian and Persian merchants dealt here in horses, gems, glass, spices and wine. Nearby wards held Zoroastrian shrines and a Church of the East (“Nestorian”) monastery alongside Buddhist and Daoist temples.',
    },
    {
      title: 'Daming Palace', cn: '大明宮', position: [0, 0, 0],
      text: 'The original Palace City stood inside the walls at the head of the central axis, but from the 660s the court mostly worked from Daming Palace, built on higher ground just outside the north-east wall. Great state ceremonies were staged before Hanyuan Hall on its tall terrace, and foreign envoys were feasted at Linde Hall. From these halls an empire reaching into Central Asia was governed by officials, some of them recruited through written examinations.',
    },
    {
      title: 'Giant Wild Goose Pagoda', cn: '大雁塔', position: [0, 0, 0],
      text: 'First built in 652 at Ci’en Monastery at the request of the monk Xuanzang, to keep safe the scriptures and images he had carried back from some sixteen years of travel to India. The first tower soon decayed and was rebuilt in brick in the early 700s; the seven-storey form shown here is the one that survives in Xi’an today. Chang’an held well over a hundred Buddhist monasteries and convents — the close-eaved Small Wild Goose Pagoda (707–709) stands a few wards to the north-west.',
    },
  ],
};

export default {
  id: 'changan',
  info,

  atmosphere: {
    exposure: 1.08,
    fog: { color: 0xdcc3a8, density: 0.00135 },
    sky: { top: 0x3f5f9e, horizon: 0xffd2a0, bottom: 0xb59a82, sunGlow: 1.6, stars: 0, curve: 0.5 },
    hemi: { sky: 0x9fbcff, ground: 0x6a5440, intensity: 1.12 },
    // a summer-evening sun low in the west-north-west: long shadows reach across the avenues
    sun: { color: 0xffbf7c, intensity: 4.9, position: [-240, 66, -105], target: [0, 0, -25], shadowSize: 225, shadowMap: 4096, bias: -0.0004, normalBias: 0.1 },
    grade: { color: '#ffad6b', opacity: 0.11 },
  },

  camera: {
    position: [212, 60, 160], target: [-6, 0, -30], fov: 40, near: 1, far: 2600,
    minDistance: 22, maxDistance: 520, maxPolar: Math.PI / 2 - 0.07, pan: true, autoRotate: 0.08,
  },

  // first-person walk mode: where you start and what you face (see js/core/walk.js)
  walk: { start: [0, 2, 80], look: [0, 2, -100], eye: 0.9, speed: 7, radius: 330 }, // on Vermilion Bird Avenue, facing the palace

  // what you hear (see js/core/audio.js): the lute and bamboo flute of a Tang banquet; a city of a million below
  sound: {
    music: { root: 50, scale: 'gong', tempo: 66, pad: 'strings', lead: 'pipa', answer: 'dizi', density: 0.75 },
    ambience: { crowd: 0.2, birds: 0.12 },
    steps: 'stone',
  },

  steps: [
    {
      label: 'Levelling the Guanzhong plain',
      run(ctx) {
        // tighten the shadow frustum round the (flat) city so shadows stay crisp
        fitShadow(ctx.atmo?.sun, [-HW - 6, 0, L.daming.z - L.daming.d / 2 - 4], [HW + 6, 16, HD + 6]);

        const terrain = createTerrain({
          size: 1700, segments: ctx.lowPower ? 96 : 124, heightFn: heightAt, palette: PLAIN,
          levels: { sand: -3, grass: 5, rock: 70, snow: 400 }, seed: 8,
        });
        terrain.material.map = fieldsTexture({ repeat: [18, 18] });   // patchwork of fields over the plain
        terrain.castShadow = false;
        ctx.add(terrain);
        ctx.add(createTangGround(L));
        // far ranges: high to the south (Zhongnan / Qinling), low toward the Wei valley in the north
        ctx.add(createDistantMountains({
          radius: 760, spacing: 150, rings: 3, height: 105, base: -12, near: 0x8d7f88, far: 0xd4b5a0, seed: 21,
          gap: { angle: Math.PI * 1.5, width: 1.25 },
        }));
        // the Wei River
        const pts = [];
        for (let x = -850; x <= 850; x += 50) pts.push([x, riverZ(x)]);
        ctx.add(createTangWaterways({ canals: [{ points: pts, width: 26, y: GROUND - 1.5 }], color: 0x8fa3a6 }));
      },
    },
    {
      label: 'Ramming earth: city wall and gates',
      run(ctx) {
        const wall = createTangCityWall({ width: L.width, depth: L.depth, gates: L.gates });
        ctx.add(wall);
        ctx.state.gates = wall.userData.gates;
        const mingde = wall.userData.gates.find((g) => g.name === 'Mingde Gate');
        for (const s of [-1, 1]) {
          const b = createBanner({ glyph: '唐', height: 5.2, length: 2.6, width: 1.8 });
          b.position.set(mingde.position.x + s * 7.5, 3.2, mingde.position.z + 0.4);
          b.rotation.y = 0.5;
          ctx.add(b);
        }
      },
    },
    {
      label: 'Laying out 108 wards',
      run(ctx) {
        const wards = createTangWards({ wards: L.wards, density: ctx.lowPower ? 0.75 : 1 });
        ctx.add(wards);
        const w = L.cell(8, 7);
        info.hotspots[0].position = [w.x, 4.5, w.z];
        info.hotspots[0].view = { position: [w.x + 23, 20, w.z + 33], target: [w.x - 2, 0, w.z - 2] };
        info.hotspots[1].position = [0, 6, 62];
        info.hotspots[1].view = { position: [9, 30, 176], target: [0, 0, 44] };
      },
    },
    {
      label: 'Raising the palaces',
      run(ctx) {
        const lights = (ctx.state.lights = []);
        const taiji = createTaijiPalace(L.palaceCity), imperial = createImperialCity(L.imperialCity), daming = createDamingPalace(L.daming, { ground: GROUND });
        for (const p of [taiji, imperial, daming]) { ctx.add(p); lights.push(...p.userData.lights); }
        const hy = daming.userData.spots.hanyuanHall, gate = daming.userData.spots.danfengGate;
        info.hotspots[3].position = [hy.x, hy.y, hy.z];
        info.hotspots[3].view = { position: [hy.x - 46, 27, gate.z + 34], target: [hy.x - 2, 3, hy.z - 4] };
        for (const s of [-1, 1]) {
          const b = createBanner({ glyph: '唐', color: '#c8a23a', trim: '#7a1f16', height: 4.6, length: 2.3, width: 1.6 });
          b.position.set(gate.x + s * 8.5, 3.3, gate.z + 1.2);
          b.rotation.y = 0.5;
          ctx.add(b);
        }
      },
    },
    {
      label: 'Opening the markets',
      run(ctx) {
        const wm = L.westMarket, em = L.eastMarket;
        const avenue = L.zs[4].z;      // the avenue from Jinguang Gate runs along the market's north side
        const west = createTangMarket({ rect: wm, seed: 21, name: 'WestMarket', caravan: { from: [-HW + 4, avenue + 1.3], to: [wm.x - wm.w / 6 - 3, avenue + 1.3], count: 14 } });
        const east = createTangMarket({ rect: em, seed: 34, name: 'EastMarket' });
        ctx.add(west); ctx.add(east);
        ctx.state.lights.push(...west.userData.lights, ...east.userData.lights);
        ctx.state.smoke = [...west.userData.smoke.slice(0, 3), ...east.userData.smoke.slice(0, 2)];
        info.hotspots[2].position = [wm.x, 5, wm.z];
        info.hotspots[2].view = { position: [wm.x - 30, 23, wm.z + 36], target: [wm.x + 1, 0, wm.z - 3] };
      },
    },
    {
      label: 'Building pagodas and monasteries',
      run(ctx) {
        const batch = new CityHallBatch({ name: 'Monasteries' });
        const trees = [];
        // Ci'en Monastery and the Giant Wild Goose Pagoda
        const c = L.wards.find((w) => w.col === 7 && w.row === 10).clear;
        const giant = createBrickPagoda({ style: 'tower', tiers: 7, width: 3.9, height: 12.5 });
        giant.position.set(c.x, 0, c.z - 1.2);
        ctx.add(giant);
        batch.enclosure({ x: c.x, z: c.z, w: c.r * 2 - 0.8, d: c.r * 1.7 - 0.6, h: 0.9, t: 0.35, color: 0xb25a41, gaps: [{ side: 'S', at: 0, width: 2.4 }] });
        batch.hall({ x: c.x, z: c.z + c.r * 0.85 - 0.3, w: 3.2, d: 1.4, h: 1.2, base: 0.2, eave: 0.6, roofH: 0.9 });
        batch.hall({ x: c.x, z: c.z + 3.3, w: 6, d: 2.4, h: 1.4, base: 0.35, eave: 0.9, roofH: 1.2, detail: true, lit: true });
        for (const s of [-1, 1]) {
          batch.hall({ x: c.x + s * 5.4, z: c.z + 1, w: 5, d: 1.6, h: 1, base: 0.2, eave: 0.5, roofH: 0.7, rot: Math.PI / 2 });
          batch.hall({ x: c.x + s * 4.6, z: c.z - 4.4, w: 3.4, d: 1.8, h: 1.1, base: 0.2, eave: 0.6, roofH: 0.8 });
          trees.push([c.x + s * 3.2, c.z + 4.9, 1.2], [c.x + s * 3.4, c.z - 1.5, 1.4], [c.x + s * 2.2, c.z - 5.2, 1.3]);
        }
        ctx.state.lights.push([c.x - 1.2, 1.3, c.z + 4.7], [c.x + 1.2, 1.3, c.z + 4.7]);
        const top = giant.userData.top;
        info.hotspots[4].position = [c.x, top + 1.5, c.z - 1.2];
        info.hotspots[4].view = { position: [c.x + 27, 13, c.z + 25], target: [c.x - 3, 5.5, c.z - 4] };

        // Jianfu Monastery's Small Wild Goose Pagoda
        const j = L.wards.find((w) => w.col === 5 && w.row === 6).clear;
        const small = createBrickPagoda({ style: 'dense', tiers: 15, width: 2.6, height: 9, platform: 0.4 });
        small.position.set(j.x, 0, j.z - 0.8);
        ctx.add(small);
        batch.enclosure({ x: j.x, z: j.z, w: j.r * 2 - 0.8, d: j.r * 1.7 - 0.5, h: 0.85, t: 0.3, color: 0xb25a41, gaps: [{ side: 'S', at: 0, width: 2 }] });
        batch.hall({ x: j.x, z: j.z + 2.4, w: 4.4, d: 1.9, h: 1.2, base: 0.3, eave: 0.7, roofH: 1, detail: true });
        for (const s of [-1, 1]) trees.push([j.x + s * 3.2, j.z - 2.4, 1.2], [j.x + s * 3.4, j.z + 1, 1.1]);

        // pleasure pavilions round Qujiang Pond
        const q = L.qujiang;
        batch.hall({ x: q.x - q.w * 0.3, z: q.z - q.d * 0.28, w: 4.6, d: 2.6, h: 1.5, base: 0.5, eave: 0.9, roofH: 1.2, tiers: 2, detail: true, lit: true });   // Ziyun Tower
        batch.hall({ x: q.x + q.w * 0.33, z: q.z + q.d * 0.3, w: 3.6, d: 2.2, h: 1.2, base: 0.3, eave: 0.8, roofH: 1 });
        batch.hall({ x: q.x - q.w * 0.34, z: q.z + q.d * 0.25, w: 2.2, d: 2.2, h: 1.2, base: 0.3, eave: 0.8, roofH: 1.2 });
        batch.hall({ x: q.x + q.w * 0.3, z: q.z - q.d * 0.36, w: 2.2, d: 2.2, h: 1.2, base: 0.3, eave: 0.8, roofH: 1.2 });
        ctx.add(batch.build());
        ctx.state.trees = trees;
      },
    },
    {
      label: 'Filling canals, planting the avenues',
      run(ctx) {
        const q = L.qujiang, xs = L.xs, zs = L.zs;
        const south = L.imperialCity.z + L.imperialCity.d / 2;
        const pond = { x: q.x + 1.5, z: q.z, w: q.w * 0.5, d: q.d * 0.84, seed: 12, bend: 0.2 };
        const beside = (c, s) => xs[c].x + s * (xs[c].w / 2 - 0.45);
        ctx.add(createTangWaterways({
          ponds: [pond],
          canals: [
            { points: [[beside(2, -1), HD - 1.5], [beside(2, -1), -HD + 1.5]], width: 0.8 },                       // Yong'an Canal
            { points: [[beside(4, 1), HD - 1.5], [beside(4, 1), south + 2]], width: 0.75 },                         // Qingming Canal
            { points: [[HW - 1.5, zs[3].z + 1.2], [beside(8, 1), zs[3].z + 1.2], [beside(8, 1), -HD + 1.5]], width: 0.8 },   // Longshou Canal
            { points: [[pond.x, HD - 1.5], [pond.x, q.z + q.d * 0.3]], width: 1 },                                  // Huang Canal feeds the pond
            { points: [[-HW + 1.5, L.westMarket.z + 0.9], [L.westMarket.x - L.westMarket.w / 2 - 1.2, L.westMarket.z + 0.9]], width: 0.8 }, // Cao Canal
          ],
          moat: { size: [L.width, L.depth], offset: 5, width: 2.6, level: GROUND + 0.1, skipNorthEast: [L.daming.x - L.daming.w / 2 - 3, L.daming.x + L.daming.w / 2 + 3] },
        }));

        // street trees: a row down each side of every street, closer together on the great avenues
        const rng = makeRng(17), trees = ctx.state.trees;
        const thin = ctx.lowPower ? 0.6 : 1;
        const inCentre = (x, z) => Math.abs(x) < xs[7].x + 1 && z < south - 1;
        xs.forEach((c, i) => {
          if (i === 0 || i === xs.length - 1) return;
          const wide = c.w >= 4.2, step = wide ? 3.1 : 5.2;
          for (let z = -HD + 4; z < HD - 3; z += step) {
            if (zs.some((r) => Math.abs(z - r.z) < r.w / 2 + 0.9) || inCentre(c.x, z) || rng() > (wide ? 0.94 : 0.34) * thin) continue;
            for (const s of [-1, 1]) trees.push([c.x + s * (c.w / 2 - (wide ? 1.0 : 0.55)), z + rng.range(-0.4, 0.4), wide ? rng.range(1.15, 1.6) : rng.range(0.8, 1.2)]);
          }
        });
        zs.forEach((r, i) => {
          if (i === 0 || i === zs.length - 1) return;
          const wide = r.w >= 5, step = wide ? 3.1 : 5.2;
          for (let x = -HW + 4; x < HW - 3; x += step) {
            if (xs.some((c) => Math.abs(x - c.x) < c.w / 2 + 0.9) || inCentre(x, r.z - 2) || rng() > (wide ? 0.94 : 0.34) * thin) continue;
            for (const s of [-1, 1]) trees.push([x + rng.range(-0.4, 0.4), r.z + s * (r.w / 2 - (wide ? 1.0 : 0.55)), wide ? rng.range(1.15, 1.6) : rng.range(0.8, 1.2)]);
          }
        });
        // willows and orchards round Qujiang Pond
        for (let i = 0; i < 150 * thin; i++) {
          const x = q.x + rng.range(-q.w / 2 + 0.6, q.w / 2 - 0.6), z = q.z + rng.range(-q.d / 2 + 0.6, q.d / 2 - 0.6);
          const d = Math.hypot((x - pond.x) / (pond.w * 0.62), (z - pond.z) / (pond.d * 0.56));
          if (d > 1 && Math.hypot(x - (q.x - q.w * 0.3), z - (q.z - q.d * 0.28)) > 3.4) trees.push([x, z, rng.range(1, 1.8)]);
        }
        // groves outside the walls
        for (let i = 0; i < 260 * thin; i++) {
          const a = rng() * Math.PI * 2, r = rng.range(1.06, 1.9);
          const x = Math.cos(a) * HW * r * 1.15, z = Math.sin(a) * HD * r * 1.2 - 10;
          if (Math.abs(x) < HW + 9 && Math.abs(z) < HD + 9) continue;
          if (x > L.daming.x - L.daming.w / 2 - 4 && x < L.daming.x + L.daming.w / 2 + 4 && z < -HD + 9 && z > L.daming.z - L.daming.d / 2 - 4) continue;
          const y = heightAt(x, z);
          if (y > GROUND - 0.6) for (let k = 0; k < 3; k++) trees.push([x + rng.range(-4, 4), z + rng.range(-4, 4), rng.range(1.3, 2.4), y]);
        }
        ctx.add(createCityTrees(trees, { seed: 9, name: 'AvenueTrees' }));
      },
    },
    {
      label: 'Cooking smoke, dust and evening haze',
      run(ctx) {
        const rng = makeRng(5);
        // lanterns at the gates and a scatter of early lamps in the wards
        const lights = ctx.state.lights;
        for (const g of ctx.state.gates) lights.push([g.position.x, g.position.y - 2.6, g.position.z]);
        for (const w of L.wards) if (w.row < 9 && rng() < 0.8) lights.push([w.x + rng.range(-0.4, 0.4) * w.w, 0.7, w.z + rng.range(-0.4, 0.4) * w.d]);
        ctx.add(createCityLights(lights, { color: 0xffb25e, size: 2.3, opacity: 0.85 }));

        // cooking smoke drifting north-east on the evening breeze
        const smoke = [...ctx.state.smoke];
        for (let i = 0; i < (ctx.lowPower ? 3 : 7); i++) { const w = rng.pick(L.wards.filter((k) => k.row < 9)); smoke.push([w.x + rng.range(-5, 5), 0.9, w.z + rng.range(-3, 3)]); }
        smoke.forEach((p, i) => {
          const plume = createPlume({ count: 22, color: 0xf2e2cf, size: 5.5, opacity: 0.2, rise: 9, spread: 2.2, rate: 0.06, wind: [9, 0, -5], seed: 3 + i });
          plume.position.set(...p);
          ctx.add(plume);
        });

        ctx.add(createMist({ size: 620, y: 2.2, layers: 2, spacing: 2.4, color: 0xffe3c2, opacity: 0.15, scale: 3.2, speed: 0.006, center: [0, -20] }));
        ctx.add(createMist({ size: 1500, y: 9, layers: 2, spacing: 9, color: 0xffd9b4, opacity: 0.1, scale: 2.2, speed: 0.005, seed: 8 }));
        ctx.add(createParticles({ count: ctx.lowPower ? 120 : 260, box: [360, 30, 330], center: [0, 17, -10], color: 0xffe2b8, size: 0.34, opacity: 0.36, velocity: [0.9, 0.05, -0.4], sway: 1.2, twinkle: 0.5, additive: true }));
      },
    },
  ],
};
