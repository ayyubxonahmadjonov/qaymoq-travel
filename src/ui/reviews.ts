import { assetUrl, CONTACTS } from '../lib/config';
import { loadReviews } from '../lib/data';
import { escapeHtml as e, fmtDay, fmtMonthShort } from '../lib/format';
import { getLang, t } from '../lib/i18n';
import { icon } from '../lib/icons';
import type { Review } from '../lib/types';
import { revealBatch } from './motion';

let reviews: Review[] = [];

export async function initReviews() {
  try {
    reviews = await loadReviews();
  } catch {
    reviews = [];
  }
  renderReviews();
}

export function renderReviews() {
  // Empty file -> keep the static Instagram block that is already in the HTML.
  if (!reviews.length) return;
  const host = document.getElementById('reviews')!;
  const lang = getLang();
  const more = lang === 'ru' ? 'Больше впечатлений — в Instagram' : "Ko'proq taassurotlar — Instagram'da";
  host.innerHTML = `<div class="rv-list">${reviews
    .map((r) => {
      const ava = r.photo
        ? `<img src="${e(assetUrl(r.photo))}" alt="" loading="lazy" decoding="async" />`
        : `<span class="rv__ava">${e(r.name.trim().charAt(0).toUpperCase())}</span>`;
      const meta = [r.tour ? `${t().reviewFrom}: ${r.tour}` : '', r.date ? `${fmtDay(r.date)} ${fmtMonthShort(r.date, lang)} ${r.date.slice(0, 4)}` : '']
        .filter(Boolean)
        .join(' · ');
      return `<figure class="rv reveal"><span class="rv__q" aria-hidden="true">“</span><blockquote class="rv__text">${e(r.text)}</blockquote><figcaption class="rv__who">${ava}<span><b>${e(r.name)}</b>${meta ? `<span>${e(meta)}</span>` : ''}</span></figcaption></figure>`;
    })
    .join('')}</div>
  <a class="link-arrow rv-more" href="${CONTACTS.instagramReviews}" target="_blank" rel="noopener">${e(more)}${icon('arrowUpRight', 'ico', 18)}</a>`;
  revealBatch([...host.querySelectorAll<HTMLElement>('.reveal')], { y: 50, opacity: 1 });
}
