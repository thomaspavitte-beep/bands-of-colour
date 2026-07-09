// Pure generative engine for LeWitt "Bands of Color".
// generate(seed, params) -> composition tree. No DOM, no side effects.
// Panels are convex POLYGONS, split by axis-aligned OR diagonal guillotine cuts.

import { polyArea, polyBBox, centroid, clipHalf } from "./geom.js";

export const CANVAS = 1000; // working unit square

// --- seeded RNG (mulberry32) ---
export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DEFAULT_PARAMS = {
  complexity: 3,          // target panel count (2..6)
  bandWidth: 26,          // band thickness in canvas units
  gutter: 22,             // black line between panels
  border: 30,             // outer black frame
  palette: "classic",
  diagonalChance: 0.35,   // 0..1 chance a cut is diagonal (triangular panels)
  weights: { straight: 1, arc: 1, concentric: 1 }, // relative mode likelihood
};

const SPLIT_FRACTIONS = [1 / 2, 1 / 3, 2 / 3, 2 / 5, 3 / 5];
const MIN_AREA = 130 * 130;  // reject sliver panels
const MIN_DIM = 110;         // reject thin panels (bbox min side)

function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }

function weightedMode(rng, weights) {
  const entries = Object.entries(weights).filter(([, w]) => w > 0);
  const total = entries.reduce((s, [, w]) => s + w, 0);
  if (total <= 0) return "straight";
  let r = rng() * total;
  for (const [mode, w] of entries) { if ((r -= w) <= 0) return mode; }
  return entries[entries.length - 1][0];
}

function bigEnough(poly) {
  if (poly.length < 3) return false;
  const bb = polyBBox(poly);
  return polyArea(poly) >= MIN_AREA && Math.min(bb.w, bb.h) >= MIN_DIM;
}

// Guillotine-subdivide a starting polygon into `target` convex polygons.
function subdivide(rng, start, target, diagChance) {
  let polys = [start];
  let guard = 0;
  while (polys.length < target && guard++ < 500) {
    // choose a polygon to split, weighted by area
    const areas = polys.map(polyArea);
    const totalA = areas.reduce((s, a) => s + a, 0);
    let r = rng() * totalA, idx = 0;
    for (; idx < polys.length; idx++) { if ((r -= areas[idx]) <= 0) break; }
    idx = Math.min(idx, polys.length - 1);
    const poly = polys[idx];
    const bb = polyBBox(poly);
    const c = centroid(poly);

    let P, n;
    if (rng() < diagChance) {
      // diagonal cut ("/" or "\"), through a point biased toward centre
      n = rng() < 0.5 ? [1, 1] : [1, -1];
      const corner = [bb.x + (rng() < 0.5 ? 0 : bb.w), bb.y + (rng() < 0.5 ? 0 : bb.h)];
      const g = rng() * 0.4; // 0 = through centroid, up to 0.4 toward a corner
      P = [c[0] + (corner[0] - c[0]) * g, c[1] + (corner[1] - c[1]) * g];
    } else {
      // axis-aligned cut, orientation biased by aspect
      const ar = bb.w / bb.h;
      const vertical = ar > 1.4 ? true : ar < 0.7 ? false : rng() < 0.5;
      const f = pick(rng, SPLIT_FRACTIONS);
      if (vertical) { n = [1, 0]; P = [bb.x + f * bb.w, c[1]]; }
      else { n = [0, 1]; P = [c[0], bb.y + f * bb.h]; }
    }

    const a = clipHalf(poly, P, n, true);
    const b = clipHalf(poly, P, n, false);
    if (!bigEnough(a) || !bigEnough(b)) continue;
    polys.splice(idx, 1, a, b);
  }
  return polys;
}

// Pick the anchor point for a radial (arc / concentric) field.
function radialAnchor(rng, poly, mode) {
  if (mode === "arc") return pick(rng, poly); // a vertex (corner)
  // concentric: a vertex, an edge midpoint, or the centroid
  const mids = poly.map((v, i) => {
    const w = poly[(i + 1) % poly.length];
    return [(v[0] + w[0]) / 2, (v[1] + w[1]) / 2];
  });
  return pick(rng, [...poly, ...mids, centroid(poly)]);
}

function assignField(rng, poly, weights, paletteLen) {
  const mode = weightedMode(rng, weights);
  const phase = Math.floor(rng() * paletteLen);
  const field = { mode, phase };
  if (mode === "straight") {
    field.orient = pick(rng, ["h", "v", "d1", "d2"]); // d1 = "/", d2 = "\"
  } else {
    field.anchor = radialAnchor(rng, poly, mode);
  }
  return field;
}

export function generate(seed, params = {}) {
  const p = { ...DEFAULT_PARAMS, ...params, weights: { ...DEFAULT_PARAMS.weights, ...(params.weights || {}) } };
  const rng = mulberry32(seed >>> 0);

  const B = p.border;
  const square = [[B, B], [CANVAS - B, B], [CANVAS - B, CANVAS - B], [B, CANVAS - B]];
  const target = Math.max(1, Math.min(6, Math.round(p.complexity)));
  const paletteLen = 6;

  const polys = subdivide(rng, square, target, p.diagonalChance);
  const panels = polys.map((poly) => ({ poly, ...assignField(rng, poly, p.weights, paletteLen) }));

  return {
    seed: seed >>> 0,
    canvas: CANVAS,
    border: B,
    gutter: p.gutter,
    bandWidth: p.bandWidth,
    palette: p.palette,
    params: p,
    panels,
  };
}
