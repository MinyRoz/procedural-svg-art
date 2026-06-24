// A minimal SVG document builder. Generators push primitives into it,
// then we serialise to a string for both live preview and file export.
export class Svg {
  constructor(width, height, bg) {
    this.width = width;
    this.height = height;
    this.bg = bg;
    this.parts = [];
  }

  _attrs(obj) {
    return Object.entries(obj)
      .filter(([, v]) => v !== undefined && v !== null)
      .map(([k, v]) => `${k}="${typeof v === "number" ? round(v) : v}"`)
      .join(" ");
  }

  rect(x, y, w, h, attrs = {}) {
    this.parts.push(`<rect x="${round(x)}" y="${round(y)}" width="${round(w)}" height="${round(h)}" ${this._attrs(attrs)}/>`);
  }

  circle(cx, cy, r, attrs = {}) {
    this.parts.push(`<circle cx="${round(cx)}" cy="${round(cy)}" r="${round(r)}" ${this._attrs(attrs)}/>`);
  }

  line(x1, y1, x2, y2, attrs = {}) {
    this.parts.push(`<line x1="${round(x1)}" y1="${round(y1)}" x2="${round(x2)}" y2="${round(y2)}" ${this._attrs(attrs)}/>`);
  }

  polygon(points, attrs = {}) {
    const p = points.map(([x, y]) => `${round(x)},${round(y)}`).join(" ");
    this.parts.push(`<polygon points="${p}" ${this._attrs(attrs)}/>`);
  }

  // points: array of [x,y]; if smooth, render as a flowing path.
  path(d, attrs = {}) {
    this.parts.push(`<path d="${d}" ${this._attrs(attrs)}/>`);
  }

  polyline(points, attrs = {}) {
    const p = points.map(([x, y]) => `${round(x)},${round(y)}`).join(" ");
    this.parts.push(`<polyline points="${p}" ${this._attrs(attrs)}/>`);
  }

  group(attrs, fn) {
    this.parts.push(`<g ${this._attrs(attrs)}>`);
    fn();
    this.parts.push(`</g>`);
  }

  toString() {
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${this.width}" height="${this.height}" viewBox="0 0 ${this.width} ${this.height}">`,
      `<rect x="0" y="0" width="${this.width}" height="${this.height}" fill="${this.bg}"/>`,
      ...this.parts,
      `</svg>`,
    ].join("\n");
  }
}

function round(n) {
  return Math.round(n * 100) / 100;
}
