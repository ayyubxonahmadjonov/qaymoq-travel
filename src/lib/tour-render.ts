import { ridgeArt } from './art';
import { assetUrl, bookingLink, CONTACTS } from './config';
import { daysBetween, escapeHtml as e, fmtDateLong, fmtDay, fmtMonthShort, fmtPrice, fmtWeekday, parseDate, textToHtml, todayTashkent } from './format';
import { getLang, t } from './i18n';
import { icon } from './icons';
import type { Tour } from './types';

export type ImgResolver = (path: string) => string;
const defaultResolver: ImgResolver = assetUrl;

export function localized(tour: Tour) {
  const ru = getLang() === 'ru' ? tour.ru || {} : {};
  return {
    title: ru.title || tour.title,
    short: ru.short || tour.short,
    description: ru.description || tour.description,
    includes: ru.includes && ru.includes.length ? ru.includes : tour.includes,
    meetingPoint: ru.meetingPoint || tour.meetingPoint,
  };
}

function isWinter(date: string) {
  const p = parseDate(date);
  return !!p && (p.m === 12 || p.m <= 2);
}

export function coverHtml(tour: Tour, resolve: ImgResolver = defaultResolver, eager = false) {
  if (tour.cover) {
    return `<img src="${e(resolve(tour.cover))}" alt="${e(localized(tour).title)}" loading="${eager ? 'eager' : 'lazy'}" decoding="async" />`;
  }
  return ridgeArt(tour.destination || tour.title, { snow: isWinter(tour.date) });
}

export function relativeLabel(tour: Tour, today = todayTashkent()): string {
  const d = daysBetween(today, tour.date);
  const L = t();
  if (d <= 0) return L.today;
  if (d === 1) return L.tomorrow;
  if (d < 7) return L.thisWeek;
  return L.inDays(d);
}

function diffHtml(tour: Tour) {
  const L = t();
  const lvl = { oson: 1, orta: 2, qiyin: 3 }[tour.difficulty] || 1;
  return `<span class="diff diff--${tour.difficulty}" title="${e(L.diffLabel)}"><i class="diff__bars">${[1, 2, 3].map((n) => `<b class="${n <= lvl ? 'on' : ''}"></b>`).join('')}</i>${e(L.diff[tour.difficulty])}</span>`;
}

function seatsHtml(tour: Tour) {
  if (tour.seatsLeft === null || tour.seatsLeft === undefined || Number.isNaN(tour.seatsLeft)) return '';
  const n = tour.seatsLeft;
  return `<span class="chip ${n <= 3 ? 'chip--hot' : ''}">${icon('seats', 'ico', 16)}${e(t().seats(n))}</span>`;
}

export function bookHref(tour: Tour) {
  const L = t();
  return bookingLink(L.bookMsg(localized(tour).title, fmtDateLong(tour, getLang())));
}

function dateStamp(tour: Tour) {
  const lang = getLang();
  const end = parseDate(tour.endDate);
  const range = end && tour.endDate !== tour.date ? `<em>–${end.d}</em>` : '';
  return `<span class="stamp"><b>${fmtDay(tour.date)}${range}</b><span>${e(fmtMonthShort(tour.date, lang))}</span></span>`;
}

export function tourCardHtml(tour: Tour, resolve: ImgResolver = defaultResolver) {
  const L = t();
  const lang = getLang();
  const x = localized(tour);
  const soon = daysBetween(todayTashkent(), tour.date) < 7;
  return `<article class="tour reveal" data-id="${e(tour.id)}">
  <button type="button" class="tour__media" data-open="${e(tour.id)}" aria-label="${e(L.more)}: ${e(x.title)}">
    ${coverHtml(tour, resolve)}
    ${dateStamp(tour)}
    <span class="tour__rel ${soon ? 'is-soon' : ''}">${e(relativeLabel(tour))}</span>
  </button>
  <div class="tour__body">
    <p class="tour__meta"><span>${e(fmtWeekday(tour.date, lang))}</span>${tour.destination ? `<span>${icon('pin', 'ico', 14)}${e(tour.destination)}</span>` : ''}</p>
    <h3 class="tour__title"><button type="button" data-open="${e(tour.id)}">${e(x.title)}</button></h3>
    ${x.short ? `<p class="tour__short">${e(x.short)}</p>` : ''}
    <div class="tour__tags">${diffHtml(tour)}${tour.meetingTime ? `<span class="chip">${icon('clock', 'ico', 16)}${e(tour.meetingTime)}</span>` : ''}${seatsHtml(tour)}</div>
    <div class="tour__foot">
      <p class="price"><b>${fmtPrice(tour.price)}</b><span>${e(L.som)}</span></p>
      <a class="btn btn--ink btn--sm" href="${e(bookHref(tour))}" target="_blank" rel="noopener"><span>${e(L.book)}</span></a>
    </div>
  </div>
</article>`;
}

export function featuredHtml(tour: Tour, resolve: ImgResolver = defaultResolver) {
  const L = t();
  const lang = getLang();
  const x = localized(tour);
  const inc = x.includes.slice(0, 6);
  return `<article class="feat reveal" data-id="${e(tour.id)}">
  <button type="button" class="feat__media" data-open="${e(tour.id)}" aria-label="${e(L.more)}: ${e(x.title)}">
    ${coverHtml(tour, resolve, true)}
    <span class="feat__label">${icon('sun', 'ico', 16)}${e(L.next)}</span>
  </button>
  <div class="feat__body">
    <div class="feat__date">${dateStamp(tour)}<div><p class="feat__rel">${e(relativeLabel(tour))}</p><p class="feat__long">${e(fmtDateLong(tour, lang))}</p></div></div>
    <h3 class="feat__title"><button type="button" data-open="${e(tour.id)}">${e(x.title)}</button></h3>
    ${tour.destination ? `<p class="feat__dest">${icon('pin', 'ico', 16)}${e(tour.destination)}</p>` : ''}
    ${x.short ? `<p class="feat__short">${e(x.short)}</p>` : ''}
    <div class="tour__tags">${diffHtml(tour)}${tour.meetingTime ? `<span class="chip">${icon('clock', 'ico', 16)}${e(L.departure)} ${e(tour.meetingTime)}</span>` : ''}${tour.returnTime ? `<span class="chip">${e(L.returns)} ${e(tour.returnTime)}</span>` : ''}${seatsHtml(tour)}</div>
    ${inc.length ? `<ul class="feat__inc">${inc.map((i) => `<li>${icon('plus', 'ico', 14)}${e(i)}</li>`).join('')}</ul>` : ''}
    <div class="countdown" data-departs="${e(tour.date)}T${e(tour.meetingTime || '06:30')}" aria-label="${e(L.countdown)}">
      <span class="countdown__k">${e(L.countdown)}</span>
      <span class="countdown__v"><b data-u="d">0</b><i>${e(L.d)}</i><b data-u="h">00</b><i>${e(L.h)}</i><b data-u="m">00</b><i>${e(L.m)}</i><b data-u="s">00</b><i>${e(L.s)}</i></span>
    </div>
    <div class="feat__foot">
      <p class="price price--lg"><b>${fmtPrice(tour.price)}</b><span>${e(L.som)}</span></p>
      <div class="feat__btns">
        <button type="button" class="btn btn--ghost" data-open="${e(tour.id)}"><span>${e(L.more)}</span></button>
        <a class="btn btn--ink magnetic" href="${e(bookHref(tour))}" target="_blank" rel="noopener"><span>${e(L.book)}</span>${icon('arrowRight', 'ico', 18)}</a>
      </div>
    </div>
  </div>
</article>`;
}

export function modalHtml(tour: Tour, resolve: ImgResolver = defaultResolver) {
  const L = t();
  const lang = getLang();
  const x = localized(tour);
  const gallery = (tour.gallery || []).filter(Boolean);
  return `<div class="md">
  <div class="md__media">${coverHtml(tour, resolve, true)}${dateStamp(tour)}</div>
  <div class="md__content">
    <p class="md__rel">${e(relativeLabel(tour))} · ${e(fmtDateLong(tour, lang))}</p>
    <h2 class="md__title" id="modal-title">${e(x.title)}</h2>
    ${tour.destination ? `<p class="feat__dest">${icon('pin', 'ico', 16)}${e(tour.destination)}</p>` : ''}
    <div class="tour__tags">${diffHtml(tour)}${seatsHtml(tour)}</div>
    <dl class="md__facts">
      ${tour.meetingTime || x.meetingPoint ? `<div><dt>${icon('clock', 'ico', 18)}${e(L.meeting)}</dt><dd>${e([tour.meetingTime, x.meetingPoint].filter(Boolean).join(' — '))}</dd></div>` : ''}
      ${tour.returnTime ? `<div><dt>${icon('route', 'ico', 18)}${e(L.returns)}</dt><dd>${e(tour.returnTime)}</dd></div>` : ''}
      <div><dt>${icon('calendar', 'ico', 18)}${e(lang === 'ru' ? 'Дата' : 'Sana')}</dt><dd>${e(fmtDateLong(tour, lang))}</dd></div>
    </dl>
    ${x.description ? `<div class="md__desc">${textToHtml(x.description)}</div>` : x.short ? `<div class="md__desc"><p>${e(x.short)}</p></div>` : ''}
    ${x.includes.length ? `<h3 class="md__h">${e(L.includes)}</h3><ul class="md__inc">${x.includes.map((i) => `<li>${icon('plus', 'ico', 16)}${e(i)}</li>`).join('')}</ul>` : ''}
    ${gallery.length ? `<h3 class="md__h">${e(L.gallery)}</h3><div class="md__gallery">${gallery.map((g, i) => `<button type="button" data-lightbox="${i}"><img src="${e(resolve(g))}" alt="${e(x.title)} — ${i + 1}" loading="lazy" decoding="async" /></button>`).join('')}</div>` : ''}
    <div class="md__foot">
      <p class="price price--lg"><b>${fmtPrice(tour.price)}</b><span>${e(L.som)}</span></p>
      <div class="feat__btns">
        <a class="btn btn--ghost" href="tel:${CONTACTS.phone}">${icon('phone', 'ico', 18)}<span>${e(L.call)}</span></a>
        <a class="btn btn--ink" href="${e(bookHref(tour))}" target="_blank" rel="noopener">${icon('telegram', 'ico', 18)}<span>${e(L.book)}</span></a>
      </div>
    </div>
  </div>
</div>`;
}
