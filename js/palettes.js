// Palette sets for the LeWitt bands engine.
// Each palette is an ordered array of hex colours; bands cycle band[i] = palette[i % n].
// The classic LeWitt "Bands of Color" set is the six saturated screenprint inks.

export const PALETTES = {
  classic: {
    name: "Classic (LeWitt 6)",
    colors: ["#e0201b", "#f07c1e", "#f6d915", "#3aa63a", "#1f6fd6", "#7b3fa0"],
    // red, orange, yellow, green, blue, violet
  },
  ink: {
    name: "India Ink (grey)",
    colors: ["#111111", "#3a3a3a", "#6a6a6a", "#9a9a9a", "#c8c8c8", "#ededed"],
  },
  cmyk: {
    name: "CMYK",
    colors: ["#22b6d6", "#e0329a", "#f6df1e", "#1a1a1a"],
  },
  warm: {
    name: "Warm",
    colors: ["#7a1420", "#d0201b", "#f0631e", "#f6b41e", "#f6df6a", "#f4ede0"],
  },
  cool: {
    name: "Cool",
    colors: ["#0b2545", "#134e8e", "#1f88c9", "#4fb0d6", "#8fd0d6", "#e5f2ef"],
  },
};

export const PALETTE_KEYS = Object.keys(PALETTES);

export function paletteColors(key) {
  return (PALETTES[key] || PALETTES.classic).colors;
}
