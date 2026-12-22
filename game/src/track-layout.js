// Track geometry for Citrus Circuit GP: a sunny orchard loop with one dirt
// shortcut. Everything is derived from a closed Catmull-Rom centreline so the
// renderer, physics, AI and minimap all agree on where the road is.

export const ROAD_HALF = 148;          // half the paved width (296 total), world units
export const WORLD = { w: 2600, h: 1750 };

// Centreline control points. The start straight runs east along the bottom,
// the loop climbs the east side, crosses the top, and dives back down west.
const CONTROL = [
  [350, 1400], [900, 1400], [1450, 1380], [1900, 1250], [2200, 950],
  [2250, 600], [2050, 320], [1650, 220], [1250, 300], [950, 520],
  [650, 430], [380, 260], [180, 520], [200, 950], [260, 1250],
];

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

// Sampled centreline: SAMPLES[i] = {x, y, angle} with angle = direction of travel.
export const SAMPLES = (() => {
  const pts = [];
  const per = 26;
  for (let i = 0; i < CONTROL.length; i++) {
    const p0 = CONTROL[(i - 1 + CONTROL.length) % CONTROL.length];
    const p1 = CONTROL[i], p2 = CONTROL[(i + 1) % CONTROL.length];
    const p3 = CONTROL[(i + 2) % CONTROL.length];
    for (let j = 0; j < per; j++) {
      const [x, y] = catmull(p0, p1, p2, p3, j / per);
      pts.push({ x, y, angle: 0 });
    }
  }
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    a.angle = Math.atan2(b.y - a.y, b.x - a.x);
  }
  return pts;
})();

export const N = SAMPLES.length;
export const wrapIdx = (i) => ((Math.round(i) % N) + N) % N;
export const sampleAt = (i) => SAMPLES[wrapIdx(i)];

// Start/finish line sits on the bottom straight.
export const START = { x: 980, y: 1397 };
export const START_IDX = (() => {
  let best = 0, bd = 1e18;
  SAMPLES.forEach((s, i) => {
    const d = (s.x - START.x) ** 2 + (s.y - START.y) ** 2;
    if (d < bd) { bd = d; best = i; }
  });
  return best;
})();

// Dirt shortcut: cuts the south-east corner. Narrower and bumpier than the
// paved road, but shorter — classic risk/reward. Signposted at its mouth.
export const SHORTCUT = { ax: 1560, ay: 1365, bx: 2145, by: 1010, half: 82 };

export function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + dx * t, cy = ay + dy * t;
  return Math.hypot(px - cx, py - cy);
}

export function onShortcut(x, y) {
  return distToSegment(x, y, SHORTCUT.ax, SHORTCUT.ay, SHORTCUT.bx, SHORTCUT.by) < SHORTCUT.half;
}

// Nearest centreline sample (brute force is fine: ~390 samples, 8 karts).
export function nearestSample(x, y) {
  let best = 0, bd = 1e18;
  for (let i = 0; i < N; i++) {
    const s = SAMPLES[i];
    const d = (s.x - x) ** 2 + (s.y - y) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return { idx: best, dist: Math.sqrt(bd) };
}

// Item-box rows: fractions around the lap, three boxes abreast each.
export const ITEM_ROWS = [0.045, 0.22, 0.42, 0.62, 0.82];
export function itemBoxSpots() {
  const spots = [];
  for (const f of ITEM_ROWS) {
    const s = sampleAt(START_IDX + f * N);
    const nx = Math.cos(s.angle + Math.PI / 2), ny = Math.sin(s.angle + Math.PI / 2);
    for (const lat of [-82, 0, 82]) spots.push({ x: s.x + nx * lat, y: s.y + ny * lat, angle: s.angle });
  }
  return spots;
}

// Boost pads on straights and at the shortcut exit.
export const BOOST_PADS = (() => {
  const pads = [];
  for (const f of [0.13, 0.36, 0.55, 0.74, 0.93]) {
    const s = sampleAt(START_IDX + f * N);
    pads.push({ x: s.x, y: s.y, angle: s.angle });
  }
  pads.push({ x: 2075, y: 1065, angle: Math.atan2(SHORTCUT.by - SHORTCUT.ay, SHORTCUT.bx - SHORTCUT.ax) });
  return pads;
})();

// Deterministic orchard decoration: citrus trees, flower beds, tents, crates.
// Seeded so screenshots and every visit show the same grove.
export function makeDecor(seed) {
  let s = seed >>> 0 || 1;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const trees = [], flowers = [], crates = [];
  let guard = 0;
  while (trees.length < 150 && guard++ < 4000) {
    const x = 60 + rnd() * (WORLD.w - 120), y = 60 + rnd() * (WORLD.h - 120);
    if (nearestSample(x, y).dist < ROAD_HALF + 95) continue;
    if (onShortcut(x, y)) continue;
    trees.push({ x, y, r: 34 + rnd() * 30, hue: rnd(), fruit: 5 + Math.floor(rnd() * 6), seed: rnd() * 9 });
  }
  guard = 0;
  while (flowers.length < 96 && guard++ < 3000) {
    const x = 40 + rnd() * (WORLD.w - 80), y = 40 + rnd() * (WORLD.h - 80);
    if (nearestSample(x, y).dist < ROAD_HALF + 26) continue;
    flowers.push({ x, y, c: ['#ff5d8f', '#ffd23f', '#ffffff', '#ff8c42'][Math.floor(rnd() * 4)], r: 5 + rnd() * 6 });
  }
  for (let i = 0; i < 26; i++) {
    const sIdx = Math.floor(rnd() * N), smp = SAMPLES[sIdx];
    const side = rnd() < 0.5 ? -1 : 1;
    const nx = Math.cos(smp.angle + Math.PI / 2) * side, ny = Math.sin(smp.angle + Math.PI / 2) * side;
    crates.push({ x: smp.x + nx * (ROAD_HALF + 46), y: smp.y + ny * (ROAD_HALF + 46), rot: rnd() * 0.8 - 0.4 });
  }
  return { trees, flowers, crates };
}
