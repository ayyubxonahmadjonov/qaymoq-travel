import { assetUrl, CONTACTS } from '../lib/config';
import { loadTours, splitTours } from '../lib/data';
import { escapeHtml as e, fmtDateLong, fmtMonthShort, fmtDay, tashkentTime } from '../lib/format';
import { getLang, t } from '../lib/i18n';
import { icon } from '../lib/icons';
import { featuredHtml, localized, modalHtml, tourCardHtml } from '../lib/tour-render';
import type { Tour } from '../lib/types';
import { lockScroll, revealBatch, ScrollTrigger } from './motion';

let tours: Tour[] = [];
let failed = false;
let countdownTimer = 0;
const listeners = new Set<(upcoming: Tour[]) => void>();

export function onToursReady(fn: (upcoming: Tour[]) => void) {
  listeners.add(fn);
}

export function getUpcoming() {
  return splitTours(tours).upcoming;
}

export async function initTours() {
  try {
    tours = await loadTours();
  } catch (err) {
    console.warn(err);
    failed = true;
  }
  renderTours();
  initModal();
  const m = /^#tur-(.+)$/.exec(location.hash);
  if (m) openTour(decodeURIComponent(m[1]));
}

export function renderTours() {
  const list = document.getElementById('tours')!;
  const L = t();
  if (failed) {
    list.innerHTML = stateHtml('compass', L.error, L.errorText, L.emptyBtn);
    listeners.forEach((fn) => fn([]));
    return;
  }
  const { upcoming, past } = splitTours(tours);
  list.innerHTML = upcoming.length
    ? featuredHtml(upcoming[0]) + upcoming.slice(1).map((x) => tourCardHtml(x)).join('')
    : stateHtml('mountain', L.empty, L.emptyText, L.emptyBtn);

  // Archive of past tours
  const arch = document.getElementById('archive')!;
  arch.hidden = past.length === 0;
  if (past.length) {
    arch.querySelector('.archive__count')!.textContent = String(past.length);
    const ul = arch.querySelector<HTMLUListElement>('.archive__list')!;
    ul.innerHTML = past
      .slice(0, 24)
      .map((x) => `<li><span>${e(fmtDay(x.date))} ${e(fmtMonthShort(x.date, getLang()))} ${e(x.date.slice(0, 4))}</span><b>${e(localized(x).title)}</b><span>${e(x.destination)}</span></li>`)
      .join('');
    const btn = arch.querySelector<HTMLButtonElement>('.archive__btn')!;
    btn.onclick = () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      ul.hidden = !open;
      ScrollTrigger.refresh();
    };
  }

  heroChip(upcoming[0]);
  startCountdown();
  revealBatch([...list.querySelectorAll<HTMLElement>('.reveal')]);
  requestAnimationFrame(() => ScrollTrigger.refresh());
  listeners.forEach((fn) => fn(upcoming));
}

function stateHtml(ico: string, title: string, text: string, btn: string) {
  return `<div class="tours-empty"><span class="tours-empty__ico">${icon(ico, 'ico', 40)}</span><div><h3>${e(title)}</h3><p>${e(text)}</p><a class="btn btn--ink" href="${CONTACTS.telegramChannel}" target="_blank" rel="noopener">${icon('telegram', 'ico', 18)}<span>${e(btn)}</span></a></div></div>`;
}

function heroChip(next?: Tour) {
  const chip = document.querySelector<HTMLAnchorElement>('.next-chip');
  if (!chip) return;
  if (!next) {
    chip.hidden = true;
    return;
  }
  chip.hidden = false;
  chip.href = `#tur-${encodeURIComponent(next.id)}`;
  chip.querySelector('.next-chip__title')!.textContent = localized(next).title;
  chip.querySelector('.next-chip__date')!.textContent = fmtDateLong(next, getLang());
}

function startCountdown() {
  clearInterval(countdownTimer);
  const el = document.querySelector<HTMLElement>('.countdown');
  if (!el) return;
  const [d, time] = el.dataset.departs!.split('T');
  const target = tashkentTime(d, time);
  const units = {
    d: el.querySelector<HTMLElement>('[data-u="d"]')!,
    h: el.querySelector<HTMLElement>('[data-u="h"]')!,
    m: el.querySelector<HTMLElement>('[data-u="m"]')!,
    s: el.querySelector<HTMLElement>('[data-u="s"]')!,
  };
  const pad = (n: number) => String(n).padStart(2, '0');
  const tick = () => {
    const ms = target - Date.now();
    if (!Number.isFinite(ms) || ms <= 0) {
      el.hidden = true;
      clearInterval(countdownTimer);
      return;
    }
    const s = Math.floor(ms / 1000);
    units.d.textContent = String(Math.floor(s / 86400));
    units.h.textContent = pad(Math.floor((s % 86400) / 3600));
    units.m.textContent = pad(Math.floor((s % 3600) / 60));
    units.s.textContent = pad(s % 60);
  };
  tick();
  countdownTimer = window.setInterval(tick, 1000);
}

// ---------- modal ----------
let modalReady = false;
let currentGallery: string[] = [];
let lbIndex = 0;

function initModal() {
  if (modalReady) return;
  modalReady = true;
  const dlg = document.getElementById('tour-modal') as HTMLDialogElement;
  const lb = document.getElementById('lightbox') as HTMLDialogElement;

  document.addEventListener('click', (ev) => {
    const target = ev.target as HTMLElement;
    const opener = target.closest<HTMLElement>('[data-open]');
    if (opener) {
      ev.preventDefault();
      openTour(opener.dataset.open!);
      return;
    }
    const link = target.closest<HTMLAnchorElement>('a[href^="#tur-"]');
    if (link) {
      ev.preventDefault();
      openTour(decodeURIComponent(link.getAttribute('href')!.slice(5)));
    }
  });

  dlg.addEventListener('click', (ev) => {
    const target = ev.target as HTMLElement;
    if (target === dlg || target.closest('[data-close]')) dlg.close();
    const g = target.closest<HTMLElement>('[data-lightbox]');
    if (g) openLightbox(+g.dataset.lightbox!);
  });
  dlg.addEventListener('close', () => {
    lockScroll(false);
    if (location.hash.startsWith('#tur-')) history.replaceState(null, '', location.pathname + location.search);
  });

  lb.addEventListener('click', (ev) => {
    const target = ev.target as HTMLElement;
    if (target === lb || target.closest('[data-close]')) lb.close();
    if (target.closest('.lightbox__nav--prev')) showLb(lbIndex - 1);
    if (target.closest('.lightbox__nav--next')) showLb(lbIndex + 1);
  });
  lb.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowLeft') showLb(lbIndex - 1);
    if (ev.key === 'ArrowRight') showLb(lbIndex + 1);
  });
}

export function openTour(id: string) {
  const tour = tours.find((x) => x.id === id);
  if (!tour) return;
  const dlg = document.getElementById('tour-modal') as HTMLDialogElement;
  document.getElementById('modal-body')!.innerHTML = modalHtml(tour);
  dlg.querySelector('.modal__x')!.setAttribute('aria-label', t().close);
  currentGallery = (tour.gallery || []).map(assetUrl);
  if (!dlg.open) dlg.showModal();
  dlg.querySelector<HTMLElement>('.modal__box')!.scrollTop = 0;
  lockScroll(true);
  history.replaceState(null, '', `#tur-${encodeURIComponent(id)}`);
}

function openLightbox(i: number) {
  const lb = document.getElementById('lightbox') as HTMLDialogElement;
  if (!currentGallery.length) return;
  lb.showModal();
  showLb(i);
}

function showLb(i: number) {
  const lb = document.getElementById('lightbox') as HTMLDialogElement;
  const n = currentGallery.length;
  lbIndex = ((i % n) + n) % n;
  lb.querySelector('img')!.src = currentGallery[lbIndex];
  lb.querySelectorAll<HTMLElement>('.lightbox__nav').forEach((b) => (b.hidden = n < 2));
}
