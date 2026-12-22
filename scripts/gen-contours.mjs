// Generates the decorative topographic contour SVGs in public/art/.
// Run once (output is committed): node scripts/gen-contours.mjs
import { contours } from 'd3-contour';
import { line, curveBasisClosed } from 'd3-shape';
import { mkdirSync, writeFileSync } from 'node:fs';

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeNoise(seed) {
  const r = rng(seed);
  const p = new Uint8Array(512);
  const perm = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
  const grad = (h, x, y) => {
    const a = (h & 7) * (Math.PI / 4);
    return Math.cos(a) * x + Math.sin(a) * y;
  };
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x, y) => {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255;
    const xf = x - Math.floor(x), yf = y - Math.floor(y);
    const u = fade(xf), v = fade(yf);
    const aa = p[p[X] + Y], ab = p[p[X] + Y + 1], ba = p[p[X + 1] + Y], bb = p[p[X + 1] + Y + 1];
    const x1 = grad(aa, xf, yf) + u * (grad(ba, xf - 1, yf) - grad(aa, xf, yf));
    const x2 = grad(ab, xf, yf - 1) + u * (grad(bb, xf - 1, yf - 1) - grad(ab, xf, yf - 1));
    return x1 + v * (x2 - x1);
  };
}

function field({ w, h, seed, scale, peaks }) {
  const n = makeNoise(seed);
  const values = new Float64Array(w * h);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      let v = 0, amp = 1, f = scale;
      for (let o = 0; o < 3; o++) {
        v += n(i * f, j * f) * amp;
        amp *= 0.5;
        f *= 2;
      }
      for (const pk of peaks) {
        const dx = (i - pk.x * w) / (pk.r * w), dy = (j - pk.y * h) / (pk.r * w);
        v += pk.a * Math.exp(-(dx * dx + dy * dy));
      }
      values[j * w + i] = v;
    }
  }
  return values;
}

function svgFor({ w, h, seed, scale, peaks, levels, out, stroke, major }) {
  const values = field({ w, h, seed, scale, peaks });
  let min = Infinity, max = -Infinity;
  for (const v of values) { if (v < min) min = v; if (v > max) max = v; }
  const thresholds = Array.from({ length: levels }, (_, k) => min + ((k + 0.5) * (max - min)) / levels);
  const gen = contours().size([w, h]).smooth(true).thresholds(thresholds)(Array.from(values));
  const ln = line().curve(curveBasisClosed).digits(0);
  const k = 8; // grid -> svg units
  const pad = 6; // drop the cells near the edge (d3 closes rings along the border)
  let paths = '';
  gen.forEach((c, idx) => {
    const isMajor = idx % major === major - 1;
    let d = '';
    for (const poly of c.coordinates) {
      for (const ring of poly) {
        if (ring.length < 10) continue;
        const pts = ring.slice(0, -1).filter((_, i) => i % 2 === 0).map(([x, y]) => [(x - pad) * k, (y - pad) * k]);
        d += ln(pts);
      }
    }
    if (d) paths += `<path d="${d}" stroke-width="${isMajor ? 1.6 : 0.8}" opacity="${isMajor ? 1 : 0.7}"/>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${(w - pad * 2) * k} ${(h - pad * 2) * k}" preserveAspectRatio="xMidYMid slice"><g fill="none" stroke="${stroke}" stroke-linejoin="round">${paths}</g></svg>`;
  writeFileSync(out, svg);
  console.log(out, (svg.length / 1024).toFixed(1) + ' KB');
}

mkdirSync('public/art', { recursive: true });

svgFor({
  w: 132, h: 92, seed: 7, scale: 0.022, levels: 22, major: 5,
  peaks: [
    { x: 0.72, y: 0.3, r: 0.16, a: 1.4 },
    { x: 0.22, y: 0.62, r: 0.14, a: 1.1 },
    { x: 0.85, y: 0.85, r: 0.12, a: 0.9 },
  ],
  out: 'public/art/contours-wide.svg', stroke: '#23322b',
});

svgFor({
  w: 92, h: 112, seed: 21, scale: 0.03, levels: 18, major: 5,
  peaks: [
    { x: 0.7, y: 0.22, r: 0.22, a: 1.3 },
    { x: 0.18, y: 0.55, r: 0.2, a: 1.1 },
    { x: 0.78, y: 0.88, r: 0.2, a: 1.0 },
  ],
  out: 'public/art/contours-tall.svg', stroke: '#23322b',
});
