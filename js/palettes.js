// Curated colour palettes. Each palette has a background and a set of inks.
export const PALETTES = {
  ember: {
    name: "Ember",
    bg: "#1a1014",
    colors: ["#ff6b35", "#f7c59f", "#efefd0", "#ff9505", "#e54b4b"],
  },
  glacier: {
    name: "Glacier",
    bg: "#0d1b2a",
    colors: ["#e0fbfc", "#98c1d9", "#3d5a80", "#5fa8d3", "#cae9ff"],
  },
  meadow: {
    name: "Meadow",
    bg: "#1b231b",
    colors: ["#a3b18a", "#588157", "#3a5a40", "#dad7cd", "#e9c46a"],
  },
  neon: {
    name: "Neon",
    bg: "#0b0014",
    colors: ["#ff2079", "#7122fa", "#00e5ff", "#f9f871", "#ff8b8b"],
  },
  sand: {
    name: "Sand",
    bg: "#f4efe6",
    colors: ["#c08552", "#5e3023", "#895737", "#dab49d", "#774936"],
  },
  mono: {
    name: "Mono",
    bg: "#f7f7f5",
    colors: ["#111111", "#3a3a3a", "#6e6e6e", "#9a9a9a", "#1c1c1c"],
  },
  candy: {
    name: "Candy",
    bg: "#fff0f6",
    colors: ["#ff6392", "#ffa9c8", "#7bdff2", "#b2f7ef", "#f7d6e0"],
  },
  dusk: {
    name: "Dusk",
    bg: "#1f1147",
    colors: ["#f72585", "#b5179e", "#7209b7", "#4cc9f0", "#4895ef"],
  },
};

export const PALETTE_KEYS = Object.keys(PALETTES);

// Hex -> {r,g,b}
export function hexToRgb(hex) {
  const h = hex.replace("#", "");
  return {
    r: parseInt(h.substring(0, 2), 16),
    g: parseInt(h.substring(2, 4), 16),
    b: parseInt(h.substring(4, 6), 16),
  };
}

export function rgbToHex(r, g, b) {
  const c = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

// Linear blend between two hex colours, t in [0,1].
export function mix(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  return rgbToHex(
    ca.r + (cb.r - ca.r) * t,
    ca.g + (cb.g - ca.g) * t,
    ca.b + (cb.b - ca.b) * t
  );
}
