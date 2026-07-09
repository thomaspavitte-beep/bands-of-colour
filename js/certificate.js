// Turn a composition into a written LeWitt-style instruction ("certificate").
// composition -> string. This is the conceptual heart: the work is the instruction.

import { polyBBox, centroid } from "./geom.js";

const ORDINALS = ["one part", "two parts", "three parts", "four parts", "five parts", "six parts"];

const STRAIGHT = {
  h: "horizontal bands of colour",
  v: "vertical bands of colour",
  d1: "diagonal bands of colour rising to the right",
  d2: "diagonal bands of colour falling to the right",
};

// Describe a point by its position within the panel's bounding box.
function describeAnchor(anchor, bb) {
  const rx = bb.w ? (anchor[0] - bb.x) / bb.w : 0.5;
  const ry = bb.h ? (anchor[1] - bb.y) / bb.h : 0.5;
  const v = ry < 0.28 ? "top" : ry > 0.72 ? "bottom" : "mid";
  const h = rx < 0.28 ? "left" : rx > 0.72 ? "right" : "mid";
  if (v !== "mid" && h !== "mid") {
    const vw = v === "top" ? "upper" : "lower";
    return `the ${vw}-${h} corner`;
  }
  if (v === "top") return "the midpoint of the top edge";
  if (v === "bottom") return "the midpoint of the base";
  if (h === "left") return "the midpoint of the left edge";
  if (h === "right") return "the midpoint of the right edge";
  return "the centre";
}

// Where the panel sits within the whole square, from its centroid.
function locate(poly, canvas, border) {
  const inner = canvas - 2 * border;
  const c = centroid(poly);
  const cx = (c[0] - border) / inner;
  const cy = (c[1] - border) / inner;
  const v = cy < 0.38 ? "upper" : cy > 0.62 ? "lower" : "middle";
  const h = cx < 0.38 ? "left" : cx > 0.62 ? "right" : "centre";
  if (v === "middle" && h === "centre") return "the central part";
  if (v === "middle") return `the ${h} part`;
  if (h === "centre") return `the ${v} part`;
  return `the ${v}-${h} part`;
}

function describeField(panel) {
  if (panel.mode === "straight") return STRAIGHT[panel.orient] || "bands of colour";
  const where = describeAnchor(panel.anchor, polyBBox(panel.poly));
  if (panel.mode === "arc") return `bands of colour from ${where}`;
  return `concentric bands of colour from ${where}`;
}

export function certificate(comp) {
  const n = comp.panels.length;
  if (n === 1) {
    return `Within a black border, a square filled with ${describeField(comp.panels[0])}.`;
  }
  const head = `Within a black border, a square divided by black lines into ${ORDINALS[Math.min(n - 1, 5)]}.`;
  const clauses = comp.panels.map((p) => `In ${locate(p.poly, comp.canvas, comp.border)}, ${describeField(p)}`);
  return `${head} ${clauses.join(". ")}.`;
}

// A short title for gallery labels / filenames.
export function shortTitle(comp) {
  return `Bands of Colour — no. ${comp.seed}`;
}
