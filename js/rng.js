// Seeded pseudo-random number generation and value noise.
// Everything here is deterministic: the same seed always yields the same art.

// Hash a string seed into a 32-bit integer.
export function hashSeed(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^= h >>> 16) >>> 0;
}

// mulberry32: a tiny, fast, decent-quality PRNG.
export function mulberry32(seedInt) {
  let a = seedInt >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A small wrapper that bundles common random helpers around a generator fn.
export class Rng {
  constructor(seed) {
    this.seed = typeof seed === "string" ? seed : String(seed);
    this._next = mulberry32(hashSeed(this.seed));
  }
  next() {
    return this._next();
  }
  range(min, max) {
    return min + (max - min) * this.next();
  }
  int(min, max) {
    return Math.floor(this.range(min, max + 1));
  }
  bool(p = 0.5) {
    return this.next() < p;
  }
  pick(arr) {
    return arr[Math.floor(this.next() * arr.length)];
  }
  // Gaussian-ish value via summing for nicer distributions.
  gauss(mean = 0, sd = 1) {
    let s = 0;
    for (let i = 0; i < 6; i++) s += this.next();
    return mean + (s - 3) * (sd / 1.5);
  }
}

// 2D value noise built on a hashed gradient grid. Returns roughly [-1, 1].
export class ValueNoise {
  constructor(rng, size = 256) {
    this.size = size;
    this.perm = new Uint8Array(size * 2);
    const p = new Uint8Array(size);
    for (let i = 0; i < size; i++) p[i] = i;
    for (let i = size - 1; i > 0; i--) {
      const j = Math.floor(rng.next() * (i + 1));
      [p[i], p[j]] = [p[j], p[i]];
    }
    for (let i = 0; i < size * 2; i++) this.perm[i] = p[i % size];
    this.grad = new Float32Array(size * 2);
    for (let i = 0; i < size; i++) {
      const a = rng.next() * Math.PI * 2;
      this.grad[i * 2] = Math.cos(a);
      this.grad[i * 2 + 1] = Math.sin(a);
    }
  }
  _fade(t) {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }
  _dot(ix, iy, x, y) {
    const idx = this.perm[(this.perm[ix & (this.size - 1)] + iy) & (this.size - 1)];
    return this.grad[idx * 2] * x + this.grad[idx * 2 + 1] * y;
  }
  noise(x, y) {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const xf = x - x0;
    const yf = y - y0;
    const u = this._fade(xf);
    const v = this._fade(yf);
    const n00 = this._dot(x0, y0, xf, yf);
    const n10 = this._dot(x0 + 1, y0, xf - 1, yf);
    const n01 = this._dot(x0, y0 + 1, xf, yf - 1);
    const n11 = this._dot(x0 + 1, y0 + 1, xf - 1, yf - 1);
    const nx0 = n00 + u * (n10 - n00);
    const nx1 = n01 + u * (n11 - n01);
    return nx0 + v * (nx1 - nx0);
  }
  // Fractal Brownian motion: layered noise for richer detail.
  fbm(x, y, octaves = 4, lacunarity = 2, gain = 0.5) {
    let amp = 1;
    let freq = 1;
    let sum = 0;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      sum += amp * this.noise(x * freq, y * freq);
      norm += amp;
      amp *= gain;
      freq *= lacunarity;
    }
    return sum / norm;
  }
}
