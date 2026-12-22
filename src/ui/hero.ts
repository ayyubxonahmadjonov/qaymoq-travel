import type { TerrainHandle } from '../hero/terrain';
import { gsap, isMobile, reduced, ScrollTrigger, SplitText } from './motion';

let heroSplit: SplitText | null = null;

export function heroIntro() {
  const hero = document.getElementById('hero')!;
  const title = hero.querySelector<HTMLElement>('.hero__title')!;
  const intro = hero.querySelectorAll<HTMLElement>('[data-intro]');
  gsap.set(intro, { visibility: 'visible' });
  if (reduced) return;

  heroSplit = SplitText.create(title.querySelectorAll('.l'), { type: 'chars', charsClass: 'ch' });
  // Each line is a mask so characters rise from "below the horizon".
  title.querySelectorAll<HTMLElement>('.l').forEach((l) => (l.style.overflow = 'hidden'));
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' }, delay: 0.1 });
  tl.from(heroSplit.chars, { yPercent: 115, rotate: 6, duration: 1.3, stagger: 0.022 })
    .from('.hud, .next-chip', { y: -16, opacity: 0, duration: 1 }, 0.2)
    .from('.hero__slogan, .hero__sub, .hero__ctas', { y: 30, opacity: 0, duration: 1.1, stagger: 0.08 }, 0.55)
    .from('.badge', { scale: 0.4, rotate: -90, opacity: 0, duration: 1.4 }, 0.7)
    .from('.hero__facts li', { y: 24, opacity: 0, duration: 1, stagger: 0.07 }, 0.8)
    .add(() => title.querySelectorAll<HTMLElement>('.l').forEach((l) => (l.style.overflow = '')));

  // Parallax out on scroll
  gsap.to('.hero__in', {
    yPercent: -12,
    opacity: 0.2,
    ease: 'none',
    scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
  });
}

/** Called before a language swap: the split chars must not survive the innerHTML change. */
export function revertHeroSplit() {
  heroSplit?.revert();
  heroSplit = null;
}

export function initTerrain() {
  const canvas = document.getElementById('terrain') as HTMLCanvasElement | null;
  if (!canvas) return;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (conn?.saveData) return;

  const start = async () => {
    const { mountTerrain } = await import('../hero/terrain');
    let handle: TerrainHandle | null = null;
    try {
      handle = mountTerrain(canvas, { reduced, mobile: isMobile, onReady: () => document.documentElement.classList.add('is-gl') });
    } catch (err) {
      console.warn('terrain', err);
    }
    if (!handle) return;
    ScrollTrigger.create({
      trigger: '#hero',
      start: 'top top',
      end: 'bottom top',
      onUpdate: (self) => handle!.setScroll(self.progress),
    });
  };
  const idle = (cb: () => void) =>
    'requestIdleCallback' in window ? (window as Window & { requestIdleCallback: (cb: () => void, o?: object) => void }).requestIdleCallback(cb, { timeout: 1200 }) : setTimeout(cb, 400);
  if (document.readyState === 'complete') idle(start);
  else window.addEventListener('load', () => idle(start), { once: true });
}
