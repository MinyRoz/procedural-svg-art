#!/usr/bin/env node
// Headless renderer: produce SVG files without a browser.
// The core modules are DOM-free, so they import straight into Node.
//
// Usage:
//   node scripts/render.mjs                       -> random art to ./out
//   node scripts/render.mjs flowField ember SEED  -> specific piece
//   node scripts/render.mjs --all                 -> one of every generator
import { writeFileSync, mkdirSync } from "node:fs";
import { Rng, ValueNoise } from "../js/rng.js";
import { PALETTES, PALETTE_KEYS } from "../js/palettes.js";
import { GENERATORS, GENERATOR_KEYS } from "../js/generators.js";
import { Svg } from "../js/svg.js";

const SIZE = 900;

function render(generator, paletteKey, seed, density = 0.6) {
  const palette = PALETTES[paletteKey];
  const svg = new Svg(SIZE, SIZE, palette.bg);
  const rng = new Rng(`${generator}:${seed}`);
  const noise = new ValueNoise(new Rng(`noise:${seed}`));
  GENERATORS[generator].fn({ svg, rng, noise, palette, w: SIZE, h: SIZE, density });
  return svg.toString();
}

const args = process.argv.slice(2);
mkdirSync("out", { recursive: true });

if (args[0] === "--all") {
  for (const g of GENERATOR_KEYS) {
    const pal = PALETTE_KEYS[Math.floor(Math.random() * PALETTE_KEYS.length)];
    const seed = Math.random().toString(36).slice(2, 8).toUpperCase();
    writeFileSync(`out/${g}-${seed}.svg`, render(g, pal, seed));
    console.log(`out/${g}-${seed}.svg  (${pal})`);
  }
} else {
  const generator = args[0] || GENERATOR_KEYS[Math.floor(Math.random() * GENERATOR_KEYS.length)];
  const palette = args[1] || PALETTE_KEYS[Math.floor(Math.random() * PALETTE_KEYS.length)];
  const seed = args[2] || Math.random().toString(36).slice(2, 8).toUpperCase();
  if (!GENERATORS[generator]) {
    console.error(`Unknown generator "${generator}". Options: ${GENERATOR_KEYS.join(", ")}`);
    process.exit(1);
  }
  const file = `out/${generator}-${seed}.svg`;
  writeFileSync(file, render(generator, palette, seed));
  console.log(`Wrote ${file}  (palette: ${palette})`);
}
