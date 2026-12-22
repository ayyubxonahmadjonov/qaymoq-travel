import { hashString } from './format';

export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function ridge(r: () => number, w: number, base: number, amp: number, rough: number, steps = 48): [number, number][] {
  // Midpoint displacement gives believable, jagged mountain silhouettes.
  let pts: number[] = [base + (r() - 0.5) * amp, base + (r() - 0.5) * amp];
  let a = amp;
  while (pts.length < steps) {
    const next: number[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      next.push(pts[i], (pts[i] + pts[i + 1]) / 2 + (r() - 0.5) * a);
    }
    next.push(pts[pts.length - 1]);
    pts = next;
    a *= rough;
  }
  // One dominant peak so every cover has a "summit".
  const px = 0.2 + r() * 0.6;
  return pts.map((y, i) => {
    const x = (i / (pts.length - 1)) * w;
    const d = (x / w - px) / 0.22;
    return [x, y - Math.exp(-d * d) * amp * 0.9];
  });
}

const f1 = (n: number) => Math.round(n * 10) / 10;

/** Layered ridgeline illustration used as a tour cover when no photo is uploaded. */
export function ridgeArt(seedKey: string, opts: { w?: number; h?: number; snow?: boolean; label?: string } = {}): string {
  const w = opts.w ?? 800, h = opts.h ?? 600;
  const r = rng(hashString(seedKey));
  const id = 'r' + hashString(seedKey).toString(36);
  const sunX = f1(w * (0.18 + r() * 0.64)), sunY = f1(h * (0.26 + r() * 0.14)), sunR = f1(h * (0.09 + r() * 0.05));
  const layers = [
    { c: '#d9dccf', base: 0.46, amp: 0.2 },
    { c: '#a8b4a2', base: 0.56, amp: 0.2 },
    { c: '#5f7766', base: 0.68, amp: 0.18 },
    { c: '#2c4236', base: 0.8, amp: 0.14 },
    { c: '#18221c', base: 0.92, amp: 0.08 },
  ];
  let paths = '';
  layers.forEach((L, i) => {
    const pts = ridge(r, w, h * L.base, h * L.amp, 0.56 + r() * 0.08);
    const d = `M0 ${h}L` + pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L') + `L${w} ${h}Z`;
    paths += `<path d="${d}" fill="${L.c}"/>`;
    if (opts.snow && i < 3) {
      // Snow caps: the part of the ridge above a jagged snow line.
      const top = Math.min(...pts.map((p) => p[1]));
      const sl = top + h * (0.035 + 0.02 * (2 - i));
      let snow = `M0 0H${w}V${f1(sl)}`;
      for (let x = w; x >= 0; x -= w / 40) snow += `L${f1(x)} ${f1(sl + (r() - 0.5) * h * 0.025)}`;
      paths += `<clipPath id="${id}c${i}"><path d="${d}"/></clipPath>`;
      paths += `<path d="${snow}Z" fill="#fbf8f1" opacity="${0.9 - i * 0.2}" clip-path="url(#${id}c${i})"/>`;
    }
    if (i === 2) {
      // Thin contour hatching on the mid ridge, a nod to topographic maps.
      for (let k = 1; k <= 5; k++) {
        const off = k * h * 0.022;
        const dd = 'M' + pts.map(([x, y]) => `${f1(x)} ${f1(y + off)}`).join('L');
        paths += `<path d="${dd}" fill="none" stroke="#f2f0ea" stroke-width="1" opacity="${0.16 - k * 0.02}"/>`;
      }
    }
  });
  return `<svg class="art" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#efe7d6"/><stop offset=".7" stop-color="#f6efe2"/></linearGradient></defs>
<rect width="${w}" height="${h}" fill="url(#${id}s)"/>
<circle cx="${sunX}" cy="${sunY}" r="${sunR}" fill="#e8692c" opacity=".92"/>
<circle cx="${sunX}" cy="${sunY}" r="${f1(sunR * 1.7)}" fill="none" stroke="#e8692c" stroke-width="1" opacity=".35"/>
<circle cx="${sunX}" cy="${sunY}" r="${f1(sunR * 2.5)}" fill="none" stroke="#e8692c" stroke-width="1" opacity=".18"/>
${paths}</svg>`;
}
