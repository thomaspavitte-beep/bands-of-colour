// Render a composition (from engine.generate) to an SVG string.
// Panels are convex polygons. Gutters are made by stroking each panel outline
// with a gutter-width black line (shared edges read as one black gap).

import { paletteColors } from "./palettes.js";
import { polyBBox, centroid } from "./geom.js";

function esc(n) { return Math.round(n * 100) / 100; }

const ANGLE = { h: 0, v: 90, d1: -45, d2: 45 };

function pointsAttr(poly) {
  return poly.map(([x, y]) => `${esc(x)},${esc(y)}`).join(" ");
}

// Parallel stripes covering a span x span square centred at (cx,cy), rotated `deg`.
// `seq` = per-panel palette-index sequence (mixed, no two adjacent alike).
function straightBands(cx, cy, span, bw, deg, seq, colors) {
  const half = span / 2;
  const count = Math.ceil(span / bw) + 2;
  const start = -Math.ceil(count / 2);
  let out = `<g transform="translate(${esc(cx)},${esc(cy)}) rotate(${deg})">`;
  for (let k = 0; k < count; k++) {
    const y = (start + k) * bw;
    const color = colors[seq[k % seq.length]];
    out += `<rect class="band" x="${esc(-half)}" y="${esc(y)}" width="${esc(span)}" height="${esc(bw)}" fill="${color}"/>`;
  }
  return out + "</g>";
}

// Concentric filled discs from largest to smallest (annuli show through).
function radialBands(ax, ay, maxR, bw, seq, colors) {
  const rings = Math.ceil(maxR / bw) + 1;
  let out = "";
  for (let i = 0; i < rings; i++) {
    const r = maxR - i * bw;
    if (r <= 0) break;
    const color = colors[seq[i % seq.length]];
    out += `<circle class="band" cx="${esc(ax)}" cy="${esc(ay)}" r="${esc(r)}" fill="${color}"/>`;
  }
  return out;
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
    const bb = polyBBox(poly);
    const clipId = `clip${idx}`;
    defs += `<clipPath id="${clipId}"><polygon points="${pts}"/></clipPath>`;

    let field = "";
    if (panel.mode === "straight") {
      const [cx, cy] = centroid(poly);
      const span = Math.hypot(bb.w, bb.h) + bw * 2;
      field = straightBands(cx, cy, span, bw, ANGLE[panel.orient] ?? 0, panel.colors, colors);
    } else {
      const [ax, ay] = panel.anchor;
      const maxR = Math.max(...poly.map(([x, y]) => Math.hypot(x - ax, y - ay))) + bw;
      field = radialBands(ax, ay, maxR, bw, panel.colors, colors);
    }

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
