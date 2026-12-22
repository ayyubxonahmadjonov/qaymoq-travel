import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin);

export { gsap, ScrollTrigger, SplitText };

export const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
export const isMobile = window.matchMedia('(max-width: 720px)').matches || navigator.maxTouchPoints > 1 && !finePointer;

export let lenis: Lenis | null = null;

export function initSmoothScroll() {
  if (reduced) {
    document.documentElement.classList.add('no-motion');
    return;
  }
  lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis?.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

export function scrollToTarget(target: string | HTMLElement | number) {
  const el = typeof target === 'string' ? (target === '#top' ? 0 : document.querySelector<HTMLElement>(target)) : target;
  if (el === null || el === undefined) return;
  if (lenis) {
    lenis.scrollTo(el as HTMLElement | number, { offset: 0, duration: 1.4 });
  } else {
    const y = typeof el === 'number' ? el : el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
  }
}

export function lockScroll(lock: boolean) {
  if (lenis) lock ? lenis.stop() : lenis.start();
  document.documentElement.style.overflow = lock ? 'hidden' : '';
}

/** Split-line reveal for big titles; returns the SplitText so callers can revert it. */
const splits: SplitText[] = [];
export function splitReveal(el: HTMLElement, opts: { delay?: number; scroll?: boolean } = {}) {
  if (reduced) return null;
  const st = SplitText.create(el, {
    type: 'lines',
    mask: 'lines',
    linesClass: 'split-line-inner',
    autoSplit: true,
    onSplit(self) {
      return gsap.from(self.lines, {
        yPercent: 110,
        duration: 1.2,
        ease: 'expo.out',
        stagger: 0.09,
        delay: opts.delay ?? 0,
        scrollTrigger: opts.scroll === false ? undefined : { trigger: el, start: 'top 86%', once: true },
      });
    },
  });
  splits.push(st);
  return st;
}

export function revertSplits() {
  while (splits.length) splits.pop()!.revert();
}

/** Fade/rise reveal for groups of elements as they enter the viewport. */
export function revealBatch(selector: string | Element[], from: gsap.TweenVars = {}) {
  // Elements already scrolled past stay visible (e.g. after a language re-render).
  const els = (typeof selector === 'string' ? gsap.utils.toArray<HTMLElement>(selector) : (selector as HTMLElement[])).filter(
    (el) => el.getBoundingClientRect().bottom > 0,
  );
  if (!els.length) return;
  if (reduced) {
    gsap.set(els, { clearProps: 'all' });
    return;
  }
  gsap.set(els, { y: 60, opacity: 0, ...from });
  ScrollTrigger.batch(els, {
    start: 'top 90%',
    once: true,
    onEnter: (batch) => gsap.to(batch, { y: 0, x: 0, opacity: 1, rotate: 0, scale: 1, duration: 1.1, ease: 'expo.out', stagger: 0.09, overwrite: true, clearProps: 'transform' }),
  });
}

export function initMagnetic() {
  if (!finePointer || reduced) return;
  let active: HTMLElement | null = null;
  document.addEventListener(
    'pointermove',
    (ev) => {
      const el = (ev.target as HTMLElement).closest<HTMLElement>('.magnetic');
      if (active && active !== el) {
        gsap.to(active, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.4)' });
        active = null;
      }
      if (!el) return;
      active = el;
      const r = el.getBoundingClientRect();
      const dx = ev.clientX - (r.left + r.width / 2);
      const dy = ev.clientY - (r.top + r.height / 2);
      gsap.to(el, { x: dx * 0.28, y: dy * 0.32, duration: 0.6, ease: 'power3.out' });
    },
    { passive: true },
  );
}
