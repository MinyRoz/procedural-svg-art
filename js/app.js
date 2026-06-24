// Wires the UI controls to the generators and handles rendering + export.
import { Rng, ValueNoise } from "./rng.js";
import { PALETTES, PALETTE_KEYS } from "./palettes.js";
import { GENERATORS, GENERATOR_KEYS } from "./generators.js";
import { Svg } from "./svg.js";

const SIZE = 900; // internal SVG coordinate space (square)

const state = {
  generator: "flowField",
  palette: "ember",
  seed: randomSeed(),
  density: 0.6,
};

let lastSvgString = "";

const el = (id) => document.getElementById(id);

function randomSeed() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

// Build the SVG for the current state and inject it into the preview.
function render() {
  const palette = PALETTES[state.palette];
  const svg = new Svg(SIZE, SIZE, palette.bg);
  const rng = new Rng(`${state.generator}:${state.seed}`);
  const noise = new ValueNoise(new Rng(`noise:${state.seed}`));

  GENERATORS[state.generator].fn({
    svg,
    rng,
    noise,
    palette,
    w: SIZE,
    h: SIZE,
    density: state.density,
  });

  lastSvgString = svg.toString();
  el("stage").innerHTML = lastSvgString;
  el("seed-input").value = state.seed;
}

function download() {
  const blob = new Blob([lastSvgString], { type: "image/svg+xml" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `art-${state.generator}-${state.seed}.svg`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function copySvg() {
  try {
    await navigator.clipboard.writeText(lastSvgString);
    flash(el("copy-btn"), "Copied!");
  } catch {
    flash(el("copy-btn"), "Copy failed");
  }
}

function flash(button, text) {
  const original = button.textContent;
  button.textContent = text;
  button.disabled = true;
  setTimeout(() => {
    button.textContent = original;
    button.disabled = false;
  }, 1100);
}

// --- UI construction -------------------------------------------------------
function buildControls() {
  const genWrap = el("generators");
  GENERATOR_KEYS.forEach((key) => {
    const b = document.createElement("button");
    b.className = "chip";
    b.textContent = GENERATORS[key].name;
    b.dataset.key = key;
    b.addEventListener("click", () => {
      state.generator = key;
      syncActive(genWrap, key);
      render();
    });
    genWrap.appendChild(b);
  });
  syncActive(genWrap, state.generator);

  const palWrap = el("palettes");
  PALETTE_KEYS.forEach((key) => {
    const p = PALETTES[key];
    const b = document.createElement("button");
    b.className = "swatch";
    b.dataset.key = key;
    b.title = p.name;
    b.style.background = p.bg;
    p.colors.slice(0, 4).forEach((c) => {
      const dot = document.createElement("span");
      dot.style.background = c;
      b.appendChild(dot);
    });
    b.addEventListener("click", () => {
      state.palette = key;
      syncActive(palWrap, key);
      render();
    });
    palWrap.appendChild(b);
  });
  syncActive(palWrap, state.palette);
}

function syncActive(wrap, key) {
  [...wrap.children].forEach((c) => c.classList.toggle("active", c.dataset.key === key));
}

function bindActions() {
  el("randomize-btn").addEventListener("click", () => {
    state.seed = randomSeed();
    render();
  });
  el("download-btn").addEventListener("click", download);
  el("copy-btn").addEventListener("click", copySvg);
  el("seed-input").addEventListener("change", (e) => {
    const v = e.target.value.trim();
    state.seed = v || randomSeed();
    render();
  });
  const slider = el("density");
  slider.addEventListener("input", (e) => {
    state.density = Number(e.target.value) / 100;
    el("density-value").textContent = `${e.target.value}%`;
    render();
  });
  // keyboard: space = randomize, s = save
  document.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT") return;
    if (e.code === "Space") {
      e.preventDefault();
      state.seed = randomSeed();
      render();
    } else if (e.key.toLowerCase() === "s") {
      download();
    }
  });
}

buildControls();
bindActions();
render();
