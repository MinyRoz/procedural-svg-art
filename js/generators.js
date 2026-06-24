// Each generator receives a context { svg, rng, noise, palette, w, h, density }
// and draws into the shared Svg builder. All randomness flows through `rng`
// so output is fully reproducible from a seed.
import { mix } from "./palettes.js";

const TAU = Math.PI * 2;

// Smooth Catmull-Rom -> Bezier path through a list of points.
function smoothPath(points) {
  if (points.length < 2) return "";
  let d = `M ${r(points[0][0])} ${r(points[0][1])}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${r(c1x)} ${r(c1y)}, ${r(c2x)} ${r(c2y)}, ${r(p2[0])} ${r(p2[1])}`;
  }
  return d;
}
const r = (n) => Math.round(n * 100) / 100;

// ---------------------------------------------------------------------------
// Flow field: trace particles through a noise-driven vector field.
function flowField(ctx) {
  const { svg, rng, noise, palette, w, h, density } = ctx;
  const scale = rng.range(0.0015, 0.004);
  const step = 4;
  const maxLen = 220;
  const lines = Math.floor(260 * density);
  const margin = -40;
  for (let i = 0; i < lines; i++) {
    let x = rng.range(margin, w - margin);
    let y = rng.range(margin, h - margin);
    const pts = [[x, y]];
    for (let s = 0; s < maxLen; s++) {
      const a = noise.fbm(x * scale, y * scale, 4) * TAU * 2;
      x += Math.cos(a) * step;
      y += Math.sin(a) * step;
      if (x < margin || x > w - margin || y < margin || y > h - margin) break;
      pts.push([x, y]);
    }
    if (pts.length < 4) continue;
    const col = rng.pick(palette.colors);
    svg.path(smoothPath(pts), {
      fill: "none",
      stroke: col,
      "stroke-width": r(rng.range(0.6, 2.4)),
      "stroke-linecap": "round",
      opacity: r(rng.range(0.35, 0.85)),
    });
  }
}

// ---------------------------------------------------------------------------
// Circle packing: drop circles, grow each until it touches a neighbour.
function circlePacking(ctx) {
  const { svg, rng, palette, w, h, density } = ctx;
  const circles = [];
  const attempts = Math.floor(1400 * density);
  const minR = 3;
  const maxR = Math.min(w, h) * 0.16;
  const pad = 2;
  for (let i = 0; i < attempts; i++) {
    const x = rng.range(0, w);
    const y = rng.range(0, h);
    let radius = maxR;
    let ok = true;
    for (const c of circles) {
      const d = Math.hypot(c.x - x, c.y - y) - c.r - pad;
      if (d < minR) {
        ok = false;
        break;
      }
      if (d < radius) radius = d;
    }
    if (!ok) continue;
    radius = Math.min(radius, maxR);
    if (radius < minR) continue;
    circles.push({ x, y, r: radius });
  }
  for (const c of circles) {
    const col = rng.pick(palette.colors);
    const ring = rng.bool(0.45);
    svg.circle(c.x, c.y, c.r, {
      fill: ring ? "none" : col,
      stroke: ring ? col : "none",
      "stroke-width": ring ? r(rng.range(1, 3)) : 0,
      opacity: r(rng.range(0.7, 1)),
    });
    if (!ring && c.r > 14 && rng.bool(0.5)) {
      svg.circle(c.x, c.y, c.r * rng.range(0.3, 0.6), {
        fill: rng.pick(palette.colors),
        opacity: 0.9,
      });
    }
  }
}

// ---------------------------------------------------------------------------
// Recursive subdivision: split the canvas into nested coloured panels.
function subdivision(ctx) {
  const { svg, rng, palette, w, h, density } = ctx;
  const minSize = Math.min(w, h) * (0.16 - 0.07 * density);
  function split(x, y, ww, hh, depth) {
    const canSplit = (ww > minSize || hh > minSize) && depth < 9;
    if (canSplit && rng.bool(0.82)) {
      if (ww > hh) {
        const cut = ww * rng.range(0.3, 0.7);
        split(x, y, cut, hh, depth + 1);
        split(x + cut, y, ww - cut, hh, depth + 1);
      } else {
        const cut = hh * rng.range(0.3, 0.7);
        split(x, y, ww, cut, depth + 1);
        split(x, y + cut, ww, hh - cut, depth + 1);
      }
      return;
    }
    const g = rng.range(3, 8);
    const col = rng.bool(0.85) ? rng.pick(palette.colors) : palette.bg;
    svg.rect(x + g / 2, y + g / 2, ww - g, hh - g, {
      fill: col,
      rx: rng.bool(0.3) ? r(Math.min(ww, hh) * 0.12) : 0,
      opacity: r(rng.range(0.85, 1)),
    });
    if (rng.bool(0.35) && Math.min(ww, hh) > 24) {
      svg.circle(x + ww / 2, y + hh / 2, Math.min(ww, hh) * rng.range(0.12, 0.3), {
        fill: rng.pick(palette.colors),
        opacity: 0.9,
      });
    }
  }
  split(0, 0, w, h, 0);
}

// ---------------------------------------------------------------------------
// Truchet tiles: a grid of quarter-arc tiles forming continuous mazes.
function truchet(ctx) {
  const { svg, rng, noise, palette, w, h, density } = ctx;
  const cells = Math.floor(8 + 22 * density);
  const size = Math.min(w, h) / cells;
  const cols = Math.ceil(w / size);
  const rows = Math.ceil(h / size);
  const sw = size * rng.range(0.12, 0.26);
  const scale = 0.05;
  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      const x = gx * size;
      const y = gy * size;
      const col = rng.pick(palette.colors);
      const flip = noise.noise(gx * scale * 6, gy * scale * 6) > 0;
      const rad = size / 2;
      if (flip) {
        arc(svg, x, y, rad, 90, 180, col, sw);
        arc(svg, x + size, y + size, rad, 270, 360, col, sw);
      } else {
        arc(svg, x + size, y, rad, 180, 270, col, sw);
        arc(svg, x, y + size, rad, 0, 90, col, sw);
      }
    }
  }
}
function arc(svg, cx, cy, rad, a0, a1, col, sw) {
  const p0 = polar(cx, cy, rad, a0);
  const p1 = polar(cx, cy, rad, a1);
  svg.path(`M ${r(p0[0])} ${r(p0[1])} A ${r(rad)} ${r(rad)} 0 0 1 ${r(p1[0])} ${r(p1[1])}`, {
    fill: "none",
    stroke: col,
    "stroke-width": r(sw),
    "stroke-linecap": "round",
  });
}
function polar(cx, cy, rad, deg) {
  const a = (deg * Math.PI) / 180;
  return [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad];
}

// ---------------------------------------------------------------------------
// Layered waves: stacked horizontal bands displaced by noise, like ridges.
function waves(ctx) {
  const { svg, rng, noise, palette, w, h, density } = ctx;
  const layers = Math.floor(10 + 40 * density);
  const scale = rng.range(0.002, 0.005);
  const amp = h * rng.range(0.04, 0.12);
  const stepX = Math.max(4, w / 160);
  for (let i = layers; i >= 0; i--) {
    const t = i / layers;
    const baseY = h * 0.08 + t * h * 0.9;
    const pts = [];
    for (let x = -stepX; x <= w + stepX; x += stepX) {
      const n = noise.fbm(x * scale, i * 0.35, 3);
      const y = baseY + n * amp * (0.4 + t);
      pts.push([x, y]);
    }
    // close the band down to the bottom for a filled ridge silhouette
    const fill = mix(rng.pick(palette.colors), palette.bg, t * 0.5);
    const d = smoothPath(pts) + ` L ${r(w + stepX)} ${r(h + 20)} L ${r(-stepX)} ${r(h + 20)} Z`;
    svg.path(d, { fill, stroke: mix(fill, "#000000", 0.25), "stroke-width": 1, opacity: 0.96 });
  }
}

// ---------------------------------------------------------------------------
// Orbits: concentric rings of dots, a generative star map.
function orbits(ctx) {
  const { svg, rng, noise, palette, w, h, density } = ctx;
  const cx = w / 2 + rng.range(-w * 0.1, w * 0.1);
  const cy = h / 2 + rng.range(-h * 0.1, h * 0.1);
  const rings = Math.floor(14 + 40 * density);
  const maxR = Math.hypot(w, h) * 0.55;
  for (let i = 1; i <= rings; i++) {
    const rad = (i / rings) * maxR;
    const dots = Math.floor(6 + rad * 0.12);
    const phase = rng.range(0, TAU);
    const col = rng.pick(palette.colors);
    svg.circle(cx, cy, rad, {
      fill: "none",
      stroke: mix(col, palette.bg, 0.5),
      "stroke-width": 0.6,
      opacity: 0.4,
    });
    for (let j = 0; j < dots; j++) {
      const a = phase + (j / dots) * TAU;
      const wob = noise.fbm(Math.cos(a) * 1.5 + i * 0.2, Math.sin(a) * 1.5, 3) * rad * 0.05;
      const x = cx + Math.cos(a) * (rad + wob);
      const y = cy + Math.sin(a) * (rad + wob);
      svg.circle(x, y, rng.range(0.8, 3.2), { fill: col, opacity: r(rng.range(0.5, 1)) });
    }
  }
}

export const GENERATORS = {
  flowField: { name: "Flow Field", fn: flowField },
  circlePacking: { name: "Circle Packing", fn: circlePacking },
  subdivision: { name: "Subdivision", fn: subdivision },
  truchet: { name: "Truchet Tiles", fn: truchet },
  waves: { name: "Layered Waves", fn: waves },
  orbits: { name: "Orbits", fn: orbits },
};

export const GENERATOR_KEYS = Object.keys(GENERATORS);
