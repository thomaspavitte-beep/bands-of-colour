# Bands of Colour

A generative engine after Sol LeWitt's late *Bands of Color / Arcs and Bands* screenprints.

**Live:** https://thomaspavitte-beep.github.io/bands-of-colour/

LeWitt never executed these works himself — he wrote *instructions* and assistants realised them. So a code engine is the truest possible homage: you author the grammar, the machine executes an instance. Every generated piece is paired with its own auto-written LeWitt-style **instruction certificate**.

## The grammar

- A square in a black border, split by black gutters into a few convex panels (rectangular **and** diagonal cuts).
- Each panel is filled with equal-width colour bands in one of three modes:
  - **Straight** — horizontal, vertical, or diagonal
  - **Corner arcs** — quarter-circle bands from a corner
  - **Concentric** — rings from a corner, edge-midpoint, or centre
- Bands cycle a fixed palette (classic LeWitt six, plus ink / CMYK / warm / cool).

## Features

- Seeded and reproducible; seed nav, re-roll, ✦ Surprise me
- Controls for panels, band width, diagonal-cut ratio, gutter, border, palette, per-mode weighting
- Draw-on reveal animation (bands paint in one at a time)
- Export retina **PNG** and vector **SVG** (print-ready)
- Shareable permalinks and a saved-favourites collection

## Running locally

Plain ES modules, no build step. Serve the folder over HTTP (modules don't load over `file://`):

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Structure

- `js/geom.js` — convex-polygon toolkit (split, area, bbox)
- `js/engine.js` — pure `generate(seed, params) → composition`
- `js/render.js` — composition → SVG
- `js/certificate.js` — composition → written instruction
- `js/palettes.js` — colour sets
- `js/app.js` — UI, animation, export, permalinks, collection

---

Made after Sol LeWitt (1928–2007). The original artworks are © the LeWitt estate and are not included in this repository.
