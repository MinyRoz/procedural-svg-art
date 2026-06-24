# Procedural SVG Art Generator

An open-source, zero-dependency procedural art generator that produces clean,
infinitely scalable **SVG** artwork from a seed. Everything runs in the browser —
no build step, no server, no tracking. Pick an algorithm, a palette, a density,
and a seed; the same seed always reproduces the same artwork.

**▶ Live demo: https://minyroz.github.io/procedural-svg-art/**

![Six generators: flow field, circle packing, subdivision, truchet tiles, layered waves, orbits](docs/preview.svg)

## ✨ Features

- **6 generative algorithms** — Flow Field, Circle Packing, Recursive
  Subdivision, Truchet Tiles, Layered Waves, and Orbits.
- **8 hand-tuned palettes** plus an adjustable density control.
- **Fully deterministic** — driven by a seeded PRNG (`mulberry32`) and value
  noise (fBm), so any artwork is reproducible from its seed.
- **True vector output** — exports real SVG you can scale, print, laser-cut,
  or drop into a design tool. Download or copy to clipboard in one click.
- **No dependencies** — plain ES modules, runs from any static host.
- **Keyboard friendly** — <kbd>Space</kbd> to randomize, <kbd>S</kbd> to save.

## 🚀 Usage

### Run locally

Because it uses ES modules, serve the folder over HTTP (opening `index.html`
directly via `file://` will be blocked by the browser):

```bash
# any static server works, e.g.:
python -m http.server 8000
# then open http://localhost:8000
```

### Deploy

It's a static site — push to **GitHub Pages**, Netlify, Vercel, or any static
host. For GitHub Pages: repo **Settings → Pages → Deploy from branch → `main` / root**.

## 🧠 How it works

| Module | Responsibility |
| --- | --- |
| [`js/rng.js`](js/rng.js) | Seeded PRNG (`mulberry32`), seed hashing, and value/fBm noise. |
| [`js/palettes.js`](js/palettes.js) | Colour palettes and colour-mixing helpers. |
| [`js/svg.js`](js/svg.js) | A tiny SVG document builder + serialiser. |
| [`js/generators.js`](js/generators.js) | The six art algorithms, each drawing into the SVG builder. |
| [`js/app.js`](js/app.js) | UI wiring, rendering, and export (download / copy). |

Each generator is a pure function of `{ svg, rng, noise, palette, w, h, density }`,
so adding your own is straightforward.

### Add a new generator

```js
// in js/generators.js
function myGenerator({ svg, rng, palette, w, h }) {
  for (let i = 0; i < 100; i++) {
    svg.circle(rng.range(0, w), rng.range(0, h), rng.range(2, 20), {
      fill: rng.pick(palette.colors),
      opacity: 0.8,
    });
  }
}

export const GENERATORS = {
  // ...existing,
  myGenerator: { name: "My Generator", fn: myGenerator },
};
```

It automatically gets a button in the UI.

## 🤝 Contributing

Issues and pull requests are welcome — new generators and palettes especially.
Keep it dependency-free and deterministic (all randomness must flow through the
provided `rng`).

## 📄 License

[MIT](LICENSE) © 2026 MinyRoz
