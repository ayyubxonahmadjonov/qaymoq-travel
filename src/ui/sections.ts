import { icon } from '../lib/icons';
import { gsap, reduced, revealBatch, ScrollTrigger, splitReveal } from './motion';

export function injectIcons(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>('[data-icon]').forEach((el) => {
    if (!el.firstElementChild) el.innerHTML = icon(el.dataset.icon!, 'ico', 24);
  });
}

export function initTitles() {
  document.querySelectorAll<HTMLElement>('[data-split]').forEach((el) => splitReveal(el));
  if (reduced) return;
  // Contact title: big rise
  const ct = document.querySelector<HTMLElement>('.contact__title');
  if (ct) splitReveal(ct);
}

// ---------- About: words fill with ink as you scroll ----------
let statementST: ScrollTrigger | null = null;
export function initStatement() {
  const el = document.getElementById('statement');
  if (!el) return;
  statementST?.kill();
  if (reduced) {
    el.classList.add('is-static');
    return;
  }
  const text = el.textContent || '';
  el.innerHTML = text
    .split(/(\s+)/)
    .map((w) => (/^\s+$/.test(w) ? w : `<span class="w">${w.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span>`))
    .join('');
  const words = el.querySelectorAll<HTMLElement>('.w');
  const tween = gsap.to(words, { color: '#121412', stagger: 0.1, ease: 'none', paused: true });
  statementST = ScrollTrigger.create({
    trigger: el,
    start: 'top 82%',
    end: 'bottom 45%',
    scrub: 0.6,
    animation: tween,
  });
}

// ---------- SVG paths drawn in real pixels ----------
// Paths are authored in a fixed design box (data-fit="W H"). We rescale their coordinates to the
// element's pixel size so strokes stay uniform and DrawSVG can measure true lengths.
function scalePath(d: string, sx: number, sy: number) {
  let i = 0;
  return d.replace(/-?\d*\.?\d+/g, (n) => {
    const v = parseFloat(n) * (i++ % 2 === 0 ? sx : sy);
    return v.toFixed(1);
  });
}

function fitSvg(svg: SVGSVGElement, onFit?: (w: number, h: number) => void) {
  const [bw, bh] = (svg.dataset.fit || '1000 100').split(' ').map(Number);
  const paths = [...svg.querySelectorAll<SVGPathElement>('path')];
  paths.forEach((p) => (p.dataset.d = p.dataset.d || p.getAttribute('d') || ''));
  const apply = () => {
    const r = svg.getBoundingClientRect();
    if (!r.width || !r.height) return;
    svg.setAttribute('viewBox', `0 0 ${r.width.toFixed(1)} ${r.height.toFixed(1)}`);
    paths.forEach((p) => p.setAttribute('d', scalePath(p.dataset.d!, r.width / bw, r.height / bh)));
    onFit?.(r.width, r.height);
  };
  apply();
  new ResizeObserver(apply).observe(svg);
}

/** Length along `path` where its x first reaches `x` (binary search). */
function lengthAtX(path: SVGPathElement, x: number) {
  let lo = 0, hi = path.getTotalLength();
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (path.getPointAtLength(mid).x < x) lo = mid;
    else hi = mid;
  }
  return lo;
}

// ---------- About: the "one day in the mountains" profile ----------
export function initDayChart() {
  const chart = document.querySelector<HTMLElement>('.day__chart');
  if (!chart) return;
  const svg = chart.querySelector<SVGSVGElement>('.day__svg')!;
  const line = chart.querySelector<SVGPathElement>('.day__line')!;
  const area = chart.querySelector<SVGPathElement>('.day__area')!;
  const steps = [...chart.querySelectorAll<HTMLElement>('.day__steps li')];
  const xs = steps.map((s) => parseFloat(s.style.getPropertyValue('--x')) / 100 || 0);
  let thresholds: number[] = xs;

  fitSvg(svg, (w, h) => {
    const len = line.getTotalLength();
    thresholds = xs.map((x) => lengthAtX(line, x * w) / len);
    // Sit each marker exactly on the profile line.
    steps.forEach((s, i) => {
      const y = line.getPointAtLength(lengthAtX(line, xs[i] * w)).y;
      s.style.setProperty('--y', ((y / h) * 100).toFixed(2) + '%');
    });
    ScrollTrigger.refresh();
  });

  if (reduced) {
    steps.forEach((s) => s.classList.add('is-on'));
    return;
  }
  gsap.set(area, { opacity: 0 });
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: chart,
      start: 'top 78%',
      end: 'bottom 55%',
      scrub: 0.8,
      onUpdate: (self) => steps.forEach((s, i) => s.classList.toggle('is-on', self.progress >= thresholds[i] - 0.015)),
    },
  });
  tl.fromTo(line, { drawSVG: '0%' }, { drawSVG: '100%', ease: 'none' }).to(area, { opacity: 1, ease: 'none' }, 0.2);
  gsap.from(steps, { y: 30, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: chart, start: 'top 80%', once: true } });
}

// ---------- How it works: trail draws and a hiker dot follows ----------
export function initSteps() {
  const steps = document.getElementById('steps');
  if (!steps) return;
  revealBatch([...steps.querySelectorAll<HTMLElement>('.step')], { y: 80 });
  const svg = steps.querySelector<SVGSVGElement>('.steps__trail--h')!;
  const path = svg.querySelector<SVGPathElement>('.trail-draw')!;
  let progress = 0;
  const dot = document.createElement('span');
  dot.className = 'hiker-dot';
  steps.appendChild(dot);
  const place = () => {
    if (getComputedStyle(svg).display === 'none') {
      dot.style.display = 'none';
      return;
    }
    dot.style.display = '';
    const pt = path.getPointAtLength(path.getTotalLength() * progress);
    const sr = svg.getBoundingClientRect(), hr = steps.getBoundingClientRect();
    dot.style.transform = `translate(${(pt.x + sr.left - hr.left).toFixed(1)}px, ${(pt.y + sr.top - hr.top).toFixed(1)}px)`;
  };
  fitSvg(svg, () => {
    place();
    ScrollTrigger.refresh();
  });
  if (reduced) {
    progress = 1;
    place();
    return;
  }
  gsap.fromTo(
    path,
    { drawSVG: '0%' },
    {
      drawSVG: '100%',
      ease: 'none',
      scrollTrigger: {
        trigger: steps,
        start: 'top 75%',
        end: 'bottom 60%',
        scrub: 0.6,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          progress = self.progress;
          place();
        },
      },
    },
  );
}

// ---------- Includes, reviews block, contact cards ----------
export function initReveals() {
  revealBatch('.incl__grid li', { y: 50, rotate: 3 });
  revealBatch('.about__abroad, .day__head', { y: 40 });
  // Key content (reviews link, FAQ, contacts) only slides in: it never depends on a
  // scroll trigger firing to become visible.
  revealBatch('.rv-empty, .qa', { y: 40, opacity: 1 });
  revealBatch('.cc', { y: 60, opacity: 1 });
  if (reduced) return;
  gsap.from('.ftr__word span', {
    yPercent: 60,
    ease: 'none',
    scrollTrigger: { trigger: '.ftr', start: 'top bottom', end: 'bottom bottom', scrub: true },
  });
  const about = { trigger: '.about__top', start: 'top bottom', end: 'bottom top', scrub: 0.8 };
  gsap.to('.about__ring', { rotate: 220, ease: 'none', scrollTrigger: about });
  gsap.to('.about__disc', { rotate: -50, ease: 'none', scrollTrigger: about });
  gsap.from('.about__art', { scale: 0.7, opacity: 0, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.about__top', start: 'top 75%', once: true } });
  gsap.from('.rv-empty__ring', { rotate: -120, scale: 0.6, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.rv-empty', start: 'top 80%', once: true } });
}

// ---------- FAQ accordion with smooth height ----------
export function initFaq() {
  document.querySelectorAll<HTMLDetailsElement>('.qa').forEach((d) => {
    const sum = d.querySelector('summary')!;
    const body = d.querySelector<HTMLElement>('.qa__a')!;
    sum.addEventListener('click', (ev) => {
      if (reduced) return;
      ev.preventDefault();
      if (d.open) {
        gsap.to(body, { height: 0, duration: 0.5, ease: 'expo.inOut', onComplete: () => { d.open = false; gsap.set(body, { clearProps: 'height' }); ScrollTrigger.refresh(); } });
      } else {
        d.open = true;
        gsap.fromTo(body, { height: 0 }, { height: 'auto', duration: 0.6, ease: 'expo.out', onComplete: () => ScrollTrigger.refresh() });
      }
    });
  });
}
