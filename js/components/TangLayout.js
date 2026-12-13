// TangLayout — the street plan of Tang Chang'an as numbers (no 3D here).
// Everything in the Chang'an scene is placed from this one description, so changing the plan
// (city size, street widths, where the markets or pagodas sit) happens in one place.
//
// Orientation: north is −Z, east is +X. The city is centred on the origin.
//   • a central enclosure in the north (Palace City above Imperial City)
//   • 13 rows × 3 columns of wards on either side of it       (78 wards)
//   • 9 rows × 4 narrower columns south of it, split by Vermilion Bird Avenue (36 wards)
//   • each market takes two ward plots, Qujiang Pond takes the south-east corner  → about 108 wards

export function changanLayout({ width = 300, depth = 270, central = 88, palaceRows = 4, northRow = 26 } = {}) {
  const hw = width / 2, hd = depth / 2, hc = central / 2;
  const side = (hw - hc) / 3;                     // width of one side column
  const southRow = (depth - palaceRows * northRow) / 9;

  // column boundaries (x) with the width of the street running along each
  const xs = [
    { x: -hw, w: 2.4 }, { x: -hw + side, w: 3.4 }, { x: -hw + side * 2, w: 5 }, { x: -hc, w: 4.2 },
    { x: -hc / 2 - 2, w: 3.4 }, { x: 0, w: 8.5 }, { x: hc / 2 + 2, w: 3.4 },
    { x: hc, w: 4.2 }, { x: hw - side * 2, w: 5 }, { x: hw - side, w: 3.4 }, { x: hw, w: 2.4 },
  ];
  // row boundaries (z), north to south
  const zs = [{ z: -hd, w: 2.4 }];
  for (let r = 1; r <= 13; r++) {
    const z = r <= palaceRows ? -hd + r * northRow : -hd + palaceRows * northRow + (r - palaceRows) * southRow;
    zs.push({ z, w: r === 13 ? 2.4 : r === 2 || r === 7 ? 5 : r === palaceRows ? 6 : 3.4 });
  }

  const cell = (c, r) => {
    const x0 = xs[c].x + xs[c].w / 2, x1 = xs[c + 1].x - xs[c + 1].w / 2;
    const z0 = zs[r].z + zs[r].w / 2, z1 = zs[r + 1].z - zs[r + 1].w / 2;
    return { col: c, row: r, x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 };
  };
  const span = (c0, r0, c1, r1) => { // rectangle covering several plots
    const a = cell(c0, r0), b = cell(c1, r1);
    const x0 = a.x - a.w / 2, x1 = b.x + b.w / 2, z0 = a.z - a.d / 2, z1 = b.z + b.d / 2;
    return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 };
  };

  // special plots
  const westMarket = span(1, 4, 1, 5), eastMarket = span(8, 4, 8, 5);
  const qujiang = span(9, 11, 9, 12);
  const palaceCity = { x: 0, z: -hd + northRow, w: central - 4.2, d: northRow * 2 - 4 };
  palaceCity.z = -hd + northRow + 0.6;
  const imperialCity = { x: 0, z: -hd + northRow * 3, w: central - 4.2, d: northRow * 2 - 7 };
  const daming = { x: hc + 30, z: -hd - 34, w: 62, d: 66 }; // projects beyond the north wall
  const giantPagoda = cell(7, 10), smallPagoda = cell(5, 6);

  const wards = [];
  for (let r = 0; r < 13; r++) {
    for (let c = 0; c < 10; c++) {
      const centralCol = c >= 3 && c <= 6;
      if (centralCol && r < palaceRows) continue;                 // palace + imperial city
      if ((c === 1 || c === 8) && (r === 4 || r === 5)) continue; // markets
      if (c === 9 && r >= 11) continue;                           // Qujiang Pond
      const w = cell(c, r);
      if (c === 7 && r === 10) w.clear = { x: w.x + w.w * 0.2, z: w.z, r: 7.5 };   // Ci'en Temple precinct
      if (c === 5 && r === 6) w.clear = { x: w.x + 1, z: w.z, r: 5 };              // Jianfu Temple precinct
      wards.push(w);
    }
  }

  const gateZ = [zs[2].z, zs[palaceRows].z, zs[7].z];   // E–W avenues that end at gates
  const gates = [
    { side: 'S', at: 0, name: 'Mingde Gate', doors: 5, size: 1.5 },
    { side: 'S', at: xs[2].x, name: 'Anhua Gate', doors: 3 }, { side: 'S', at: xs[8].x, name: 'Qixia Gate', doors: 3 },
    { side: 'W', at: gateZ[0], name: 'Kaiyuan Gate', doors: 3 }, { side: 'W', at: gateZ[1], name: 'Jinguang Gate', doors: 3 }, { side: 'W', at: gateZ[2], name: 'Yanping Gate', doors: 3 },
    { side: 'E', at: gateZ[0], name: 'Tonghua Gate', doors: 3 }, { side: 'E', at: gateZ[1], name: 'Chunming Gate', doors: 3 }, { side: 'E', at: gateZ[2], name: 'Yanxing Gate', doors: 3 },
    { side: 'N', at: -hw + side * 0.9, name: 'Guanghua Gate', doors: 3 }, { side: 'N', at: xs[2].x, name: 'Jingyao Gate', doors: 3 }, { side: 'N', at: -hc - 10, name: 'Fanglin Gate', doors: 3 },
  ];

  return {
    width, depth, xs, zs, cell, span, wards, gates,
    westMarket, eastMarket, qujiang, palaceCity, imperialCity, daming, giantPagoda, smallPagoda,
    avenueX: [xs[2].x, 0, xs[8].x], avenueZ: gateZ,
  };
}
