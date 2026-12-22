import { applyLang, getLang } from '../lib/i18n';
import type { Lang } from '../lib/types';
import { gsap, lenis, lockScroll, reduced, scrollToTarget } from './motion';

export function initHeader() {
  const hdr = document.getElementById('hdr')!;
  let lastY = window.scrollY;
  const onScroll = (y: number) => {
    hdr.classList.toggle('is-solid', y > 40);
    const down = y > lastY + 4, up = y < lastY - 4;
    if (down && y > window.innerHeight * 0.6 && !document.body.classList.contains('menu-open')) hdr.classList.add('is-hidden');
    if (up) hdr.classList.remove('is-hidden');
    lastY = y;
  };
  if (lenis) lenis.on('scroll', (l: { scroll: number }) => onScroll(l.scroll));
  else window.addEventListener('scroll', () => onScroll(window.scrollY), { passive: true });
  onScroll(window.scrollY);

  // Active nav link
  const links = [...document.querySelectorAll<HTMLAnchorElement>('.nav a')];
  const io = new IntersectionObserver(
    (entries) => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        links.forEach((a) => a.classList.toggle('is-active', a.hash === '#' + en.target.id));
      }
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  links.forEach((a) => {
    const s = document.querySelector(a.hash);
    if (s) io.observe(s);
  });

  // In-page anchors with smooth scroll
  document.addEventListener('click', (ev) => {
    const a = (ev.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!a) return;
    const hash = a.getAttribute('href')!;
    if (hash === '#' || hash.startsWith('#tur-')) return;
    const target = hash === '#top' ? 0 : document.querySelector<HTMLElement>(hash);
    if (target === null) return;
    ev.preventDefault();
    if (document.body.classList.contains('menu-open')) closeMenu();
    scrollToTarget(target);
  });

  // Language switch
  document.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach((b) =>
    b.addEventListener('click', () => {
      const l = b.dataset.lang as Lang;
      if (l !== getLang()) applyLang(l);
    }),
  );

  // Mobile menu
  const burger = document.querySelector<HTMLButtonElement>('.burger')!;
  const menu = document.getElementById('menu')!;
  function openMenu() {
    menu.hidden = false;
    burger.setAttribute('aria-expanded', 'true');
    document.body.classList.add('menu-open');
    hdr.classList.remove('is-hidden');
    lockScroll(true);
    if (!reduced) {
      gsap.fromTo(menu, { clipPath: 'circle(0% at 92% 4%)' }, { clipPath: 'circle(150% at 92% 4%)', duration: 0.8, ease: 'expo.inOut' });
      gsap.from(menu.querySelectorAll('.menu__nav a, .menu__foot > *'), { y: 40, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.05, delay: 0.25 });
    }
  }
  function closeMenu() {
    burger.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('menu-open');
    lockScroll(false);
    if (reduced) {
      menu.hidden = true;
      return;
    }
    gsap.to(menu, { clipPath: 'circle(0% at 92% 4%)', duration: 0.6, ease: 'expo.inOut', onComplete: () => void (menu.hidden = true) });
  }
  burger.addEventListener('click', () => (menu.hidden ? openMenu() : closeMenu()));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) closeMenu();
  });
  window.matchMedia('(min-width: 1181px)').addEventListener('change', (m) => m.matches && !menu.hidden && closeMenu());
}
