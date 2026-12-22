import { bookingLink } from '../lib/config';
import { escapeHtml as e, fmtDay, fmtMonthShort, hashString } from '../lib/format';
import { getLang, t } from '../lib/i18n';
import { icon } from '../lib/icons';
import { matchPlace, PLACE_TYPES, PLACES } from '../lib/places';
import type { Tour } from '../lib/types';
import { gsap, reduced, ScrollTrigger } from './motion';

export function renderPlaces(upcoming: Tour[] = []) {
  const track = document.getElementById('rail-track')!;
  const lang = getLang();
  const L = t();
  const nextByPlace = new Map<string, Tour>();
  for (const tour of upcoming) {
    const p = matchPlace(`${tour.destination} ${tour.title}`);
    if (p && !nextByPlace.has(p.key)) nextByPlace.set(p.key, tour);
  }
  track.innerHTML = PLACES.map((p, i) => {
    const h = hashString(p.key);
    const rot = (h % 360) - 180, sc = 1 + ((h >> 8) % 40) / 100;
    const name = lang === 'ru' ? p.ru : p.uz;
    const next = nextByPlace.get(p.key);
    const href = next ? `#tur-${encodeURIComponent(next.id)}` : bookingLink(L.askMsg(name));
    const ext = next ? '' : ' target="_blank" rel="noopener"';
    return `<a class="place${p.type === 'abroad' ? ' place--abroad' : ''}" href="${e(href)}"${ext} style="--rot:${rot}deg;--sc:${sc.toFixed(2)}">
  <span class="place__bg" aria-hidden="true"></span>
  <span class="place__top"><span>${String(i + 1).padStart(2, '0')}</span><span class="place__type">${e(PLACE_TYPES[p.type][lang])}</span></span>
  ${next ? `<span class="place__next">${icon('calendar', 'ico', 14)}${e(L.nextTrip)}: ${e(fmtDay(next.date))} ${e(fmtMonthShort(next.date, lang))}</span>` : ''}
  <span class="place__ring" aria-hidden="true">${icon(p.icon, 'ico', 64)}</span>
  <span class="place__name">${e(name)}</span>
  <span class="place__foot"><span>${e(next ? L.more : L.ask)}</span>${icon('arrowUpRight', 'ico', 20)}</span>
</a>`;
  }).join('');
  requestAnimationFrame(() => ScrollTrigger.refresh());
}

export function initRail() {
  const section = document.getElementById('yonalishlar')!;
  const pin = section.querySelector<HTMLElement>('.places__pin')!;
  const rail = document.getElementById('rail')!;
  const track = document.getElementById('rail-track')!;
  const bar = document.getElementById('rail-progress')!;

  // Touch / small screens: native swipe with a progress bar.
  rail.addEventListener(
    'scroll',
    () => {
      const max = rail.scrollWidth - rail.clientWidth;
      bar.style.transform = `scaleX(${max > 0 ? rail.scrollLeft / max : 0})`;
    },
    { passive: true },
  );

  if (reduced) return;
  const mm = gsap.matchMedia();
  mm.add('(min-width: 1024px) and (hover: hover)', () => {
    section.classList.add('is-pinned');
    const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
    const tween = gsap.to(track, {
      x: () => -dist(),
      ease: 'none',
      scrollTrigger: {
        trigger: pin,
        start: () => (pin.offsetHeight > window.innerHeight ? 'top top' : 'center center'),
        end: () => '+=' + dist(),
        pin: true,
        scrub: 0.7,
        invalidateOnRefresh: true,
        onUpdate: (self) => (bar.style.transform = `scaleX(${self.progress})`),
      },
    });
    // Cards lean slightly while the rail moves.
    const cards = () => track.querySelectorAll<HTMLElement>('.place');
    let skewTo = gsap.quickTo(cards(), 'skewX', { duration: 0.5, ease: 'power3' });
    const st = tween.scrollTrigger!;
    const onRefresh = () => (skewTo = gsap.quickTo(cards(), 'skewX', { duration: 0.5, ease: 'power3' }));
    ScrollTrigger.addEventListener('refresh', onRefresh);
    const tick = () => {
      const v = st.isActive ? st.getVelocity() : 0;
      skewTo(gsap.utils.clamp(-6, 6, -v / 400));
    };
    gsap.ticker.add(tick);
    return () => {
      section.classList.remove('is-pinned');
      gsap.ticker.remove(tick);
      ScrollTrigger.removeEventListener('refresh', onRefresh);
      gsap.set(cards(), { skewX: 0 });
    };
  });
}

/** Infinite destinations marquee whose speed and direction follow the scroll. */
export function initMarquee() {
  const track = document.getElementById('marquee')!;
  const names = PLACES.map((p) => p.uz);
  const group = `<div class="marquee__group">${names
    .map((n) => `<span class="marquee__item"><span>${e(n)}</span>${icon('mountain', 'ico', 32)}</span>`)
    .join('')}</div>`;
  track.innerHTML = group + group;
  if (reduced) return;
  let x = 0, dir = -1, boost = 0, half = 0;
  const measure = () => (half = (track.firstElementChild as HTMLElement).offsetWidth);
  measure();
  window.addEventListener('resize', measure);
  let visible = true;
  new IntersectionObserver(([en]) => (visible = en.isIntersecting)).observe(track);
  ScrollTrigger.create({
    trigger: track,
    start: 'top bottom',
    end: 'bottom top',
    onUpdate: (self) => {
      dir = self.direction === 1 ? -1 : 1;
      boost = Math.min(Math.abs(self.getVelocity()) / 120, 14);
    },
  });
  gsap.ticker.add((_, dt) => {
    if (!visible || !half) return;
    boost *= 0.94;
    x += dir * (0.045 + boost * 0.05) * dt;
    if (x <= -half) x += half;
    if (x > 0) x -= half;
    track.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
  });
}
