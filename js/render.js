// Render a composition (from engine.generate) to an SVG string.
// Panels are convex polygons. Gutters are made by stroking each panel outline
// with a gutter-width black line (shared edges read as one black gap).

import { paletteColors } from "./palettes.js";

function esc(n) { return Math.round(n * 100) / 100; }

const ANGLE = { h: 0, v: 90, d1: -45, d2: 45 };
const BLEED = 0.4; // sub-unit overlap so abutting bands never show a ground seam

// Straight bands, tiled EXACTLY across the panel: the panel's extent perpendicular
// to the band direction is divided into a whole number of equal bands, aligned to
// the panel edges — so no band is an awkward partial sliver. `seq` = per-panel
// palette-index sequence (mixed, no two adjacent alike).
function straightBands(poly, orient, bw, seq, colors) {
  const deg = ANGLE[orient] ?? 0;
  const th = (deg * Math.PI) / 180;
  const c = Math.cos(th), s = Math.sin(th);
  // project vertices into the band's local frame (local y = perpendicular axis)
  let xmin = Infinity, xmax = -Infinity, ymin = Infinity, ymax = -Infinity;
  for (const [x, y] of poly) {
    const lx = c * x + s * y;
    const ly = -s * x + c * y;
    if (lx < xmin) xmin = lx; if (lx > xmax) xmax = lx;
    if (ly < ymin) ymin = ly; if (ly > ymax) ymax = ly;
  }
  const extent = ymax - ymin;
  const N = Math.max(1, Math.round(extent / bw));
  const aw = extent / N;                 // exact band width for this panel
  const pad = aw;                         // cover fully along the band direction
  const x = xmin - pad, w = (xmax - xmin) + 2 * pad;
  let out = `<g transform="rotate(${deg})">`;
  for (let k = 0; k < N; k++) {
    const y = ymin + k * aw;
    const color = colors[seq[k % seq.length]];
    out += `<rect class="band" x="${esc(x)}" y="${esc(y - BLEED)}" width="${esc(w)}" height="${esc(aw + 2 * BLEED)}" fill="${color}"/>`;
  }
  return out + "</g>";
}

// Concentric filled discs, tiled EXACTLY: the radius from the anchor to the panel's
// farthest vertex is divided into a whole number of equal rings, so the outermost
// ring lands precisely on that far point (no partial outer ring). Largest drawn
// first so inner rings overpaint.
function radialBands(anchor, poly, bw, seq, colors) {
  const [ax, ay] = anchor;
  const R = Math.max(...poly.map(([x, y]) => Math.hypot(x - ax, y - ay)));
  const N = Math.max(1, Math.round(R / bw));
  const aw = R / N;
  let out = "";
  for (let i = 0; i < N; i++) {           // i = 0 is the outermost ring
    const r = (N - i) * aw;
    const color = colors[seq[i % seq.length]];
    out += `<circle class="band" cx="${esc(ax)}" cy="${esc(ay)}" r="${esc(r)}" fill="${color}"/>`;
  }
  return out;
}

function pointsAttr(poly) {
  return poly.map(([x, y]) => `${esc(x)},${esc(y)}`).join(" ");
}

export function renderSVG(comp) {
  const colors = paletteColors(comp.palette);
  const S = comp.canvas;
  const bw = comp.bandWidth;

  let defs = "";
  let body = "";
  let strokes = "";

  comp.panels.forEach((panel, idx) => {
    const poly = panel.poly;
    const pts = pointsAttr(poly);
    const clipId = `clip${idx}`;
    defs += `<clipPath id="${clipId}"><polygon points="${pts}"/></clipPath>`;

    const field = panel.mode === "straight"
      ? straightBands(poly, panel.orient, bw, panel.colors, colors)
      : radialBands(panel.anchor, poly, bw, panel.colors, colors);

    body += `<g clip-path="url(#${clipId})">${field}</g>`;
    // second-pass outline creates the black gutter between panels + inner frame
    strokes += `<polygon points="${pts}" fill="none" stroke="#0a0a0a" stroke-width="${esc(comp.gutter)}" stroke-linejoin="round"/>`;
  });

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}">` +
    `<defs>${defs}</defs>` +
    `<rect x="0" y="0" width="${S}" height="${S}" fill="#0a0a0a"/>` +
    body +
    strokes +
    `</svg>`
  );
}
