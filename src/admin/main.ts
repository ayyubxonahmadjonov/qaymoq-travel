import '@fontsource/montserrat/700.css';
import '@fontsource/montserrat/800.css';
import '@fontsource/montserrat/900.css';
import '@fontsource-variable/inter-tight/wght.css';
import '../styles/main.css';
import './admin.css';

import { ridgeArt } from '../lib/art';
import { BASE, REPO } from '../lib/config';
import { normalizeReviews, normalizeTour, normalizeTours, splitTours } from '../lib/data';
import { escapeHtml as e, fmtDateLong, fmtPrice, todayTashkent } from '../lib/format';
import { PLACES } from '../lib/places';
import { featuredHtml, modalHtml, tourCardHtml } from '../lib/tour-render';
import type { Difficulty, Review, ReviewsFile, Tour, ToursFile } from '../lib/types';
import { explain, GitHub, GhError } from './github';
import { processImage } from './image';

const TOKEN_KEY = 'qt-admin-token';
const TOURS_PATH = 'public/data/tours.json';
const REVIEWS_PATH = 'public/data/reviews.json';
const GUIDE_URL = `https://github.com/${REPO.owner}/${REPO.name}/blob/${REPO.branch}/ADMIN_QOLLANMA.md`;
const DEFAULT_INCLUDES = ['Transport', '2 ta tajribali gid', "O'yinlar", 'Mevali choy', 'Qahva'];

const app = document.getElementById('app')!;

const S = {
  gh: null as GitHub | null,
  tours: [] as Tour[],
  reviews: [] as Review[],
  tab: 'tours' as 'tours' | 'reviews',
  filter: 'upcoming' as 'upcoming' | 'past' | 'all',
  pending: new Map<string, { blob: Blob; url: string }>(),
  dirty: false,
};

// ---------------- helpers ----------------
const $ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel)!;

function slugify(s: string) {
  return (
    s
      .toLowerCase()
      .replace(/[ʻʼ'‘’`]/g, '')
      .normalize('NFKD')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'tur'
  );
}
const rand = (n = 6) => Math.random().toString(36).slice(2, 2 + n);

function resolveImg(path: string) {
  if (!path) return '';
  const p = S.pending.get(path);
  if (p) return p.url;
  if (/^(https?:|data:|blob:)/.test(path)) return path;
  // Freshly committed photos are not on the Pages site yet; raw GitHub serves them at once.
  return `https://raw.githubusercontent.com/${REPO.owner}/${REPO.name}/${REPO.branch}/public/${path.replace(/^\/+/, '')}`;
}

let toastTimer = 0;
function toast(msg: string, kind: '' | 'ok' | 'err' = '', ms = 4200) {
  const el = $('#toast');
  el.textContent = msg;
  el.className = `adm-toast is-on ${kind ? 'is-' + kind : ''}`;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.remove('is-on'), ms);
}

function busy(text: string | false) {
  const el = $('#busy');
  if (text === false) {
    el.hidden = true;
    return;
  }
  $('#busy-text').textContent = text;
  el.hidden = false;
}

function confirmDlg(text: string, yes = "Ha, o'chirish"): Promise<boolean> {
  const dlg = $<HTMLDialogElement>('#confirm');
  $('#confirm-text').textContent = text;
  $('#confirm-yes').textContent = yes;
  dlg.returnValue = '';
  dlg.showModal();
  return new Promise((res) => dlg.addEventListener('close', () => res(dlg.returnValue === 'yes'), { once: true }));
}

window.addEventListener('beforeunload', (ev) => {
  if (S.dirty) {
    ev.preventDefault();
    ev.returnValue = '';
  }
});

/** After a save, watch the live site until the new JSON is deployed. */
function watchLive(file: 'tours' | 'reviews', updatedAt: string) {
  const started = Date.now();
  const check = async () => {
    try {
      const r = await fetch(`${BASE}data/${file}.json?v=${Date.now()}`, { cache: 'no-store' });
      const j = await r.json();
      if (j?.updatedAt === updatedAt) {
        toast('Saytda yangilandi ✓', 'ok', 6000);
        return;
      }
    } catch {
      /* keep waiting */
    }
    if (Date.now() - started < 6 * 60_000) setTimeout(check, 12_000);
  };
  setTimeout(check, 30_000);
}

// ---------------- login ----------------
function renderLogin(error = '') {
  app.innerHTML = `<div class="adm-login"><div class="adm-login__card">
    <div class="adm-logo">QAYMOQ<small>ADMIN</small></div>
    <h1>Kirish</h1>
    <p>Saytdagi turlar va mijozlar fikrlarini shu yerdan boshqarasiz.</p>
    <form id="login">
      ${error ? `<div class="adm-err">${e(error)}</div>` : ''}
      <label class="fld"><span>GitHub token</span>
        <input class="inp" id="token" type="password" autocomplete="off" spellcheck="false" placeholder="github_pat_…" required />
      </label>
      <button class="abtn abtn--sun" type="submit">Kirish</button>
      <p class="adm-note">Token faqat shu brauzerda saqlanadi. Begona qurilmada kirgan bo'lsangiz, ishni tugatgach «Chiqish»ni bosing.<br /><a href="${GUIDE_URL}" target="_blank" rel="noopener">Token qanday olinadi? — qo'llanma</a></p>
    </form>
  </div></div>`;
  $('#login').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const token = $<HTMLInputElement>('#token').value.trim();
    if (!token) return;
    await login(token, true);
  });
}

async function login(token: string, fresh: boolean) {
  const gh = new GitHub(token, REPO.owner, REPO.name, REPO.branch);
  busy('Tekshirilmoqda…');
  try {
    await gh.getRepo();
    await loadData(gh);
    S.gh = gh;
    if (fresh) localStorage.setItem(TOKEN_KEY, token);
    busy(false);
    renderShell();
    if (fresh) toast('Xush kelibsiz!', 'ok');
  } catch (err) {
    busy(false);
    if (!fresh && err instanceof GhError && (err.status === 401 || err.status === 404)) localStorage.removeItem(TOKEN_KEY);
    renderLogin(explain(err));
  }
}

async function loadData(gh = S.gh!) {
  const [t, r] = await Promise.all([gh.readJson<ToursFile>(TOURS_PATH), gh.readJson<ReviewsFile>(REVIEWS_PATH)]);
  S.tours = t ? normalizeTours(t.data) : [];
  S.reviews = r ? normalizeReviews(r.data) : [];
}

function logout() {
  localStorage.removeItem(TOKEN_KEY);
  S.gh = null;
  renderLogin();
}

// ---------------- shell ----------------
function renderShell() {
  app.innerHTML = `<header class="adm-top">
    <div class="adm-top__in">
      <div class="adm-logo">QAYMOQ<small>ADMIN</small></div>
      <span class="adm-top__sp"></span>
      <a class="abtn abtn--ghost abtn--sm adm-top__site" href="${BASE}" target="_blank" rel="noopener">↗ <span>Saytni ochish</span></a>
      <button class="abtn abtn--ghost abtn--sm" id="logout" type="button">Chiqish</button>
    </div>
    <nav class="adm-tabs" role="tablist">
      <button role="tab" data-tab="tours" aria-selected="${S.tab === 'tours'}">Turlar</button>
      <button role="tab" data-tab="reviews" aria-selected="${S.tab === 'reviews'}">Fikrlar</button>
    </nav>
  </header>
  <main class="adm-main" id="view"></main>`;
  $('#logout').addEventListener('click', async () => {
    if (S.dirty && !(await confirmDlg("Saqlanmagan o'zgarishlar bor. Baribir chiqasizmi?", 'Ha, chiqish'))) return;
    S.dirty = false;
    logout();
  });
  app.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((b) =>
    b.addEventListener('click', async () => {
      if (S.dirty && !(await confirmDlg("Saqlanmagan o'zgarishlar bor. Ularni tashlab ketasizmi?", 'Ha, tashlash'))) return;
      S.dirty = false;
      S.tab = b.dataset.tab as 'tours' | 'reviews';
      renderShell();
    }),
  );
  S.tab === 'tours' ? renderTourList() : renderReviewList();
}

// ---------------- tours list ----------------
function thumb(t: Tour) {
  return t.cover ? `<img src="${e(resolveImg(t.cover))}" alt="" loading="lazy" />` : ridgeArt(t.destination || t.title, { w: 240, h: 180 });
}

function renderTourList() {
  const view = $('#view');
  const today = todayTashkent();
  const { upcoming, past } = splitTours(S.tours, today);
  const list = S.filter === 'upcoming' ? upcoming : S.filter === 'past' ? past : [...S.tours].sort((a, b) => b.date.localeCompare(a.date));
  view.innerHTML = `<div class="adm-head"><h2>Turlar</h2><button class="abtn abtn--sun" id="new-tour" type="button">+ Yangi tur</button></div>
  <p class="adm-help"><b>Maslahat:</b> har hafta yangi tur qo'shishning eng tez yo'li — o'tgan turni <b>«Nusxa»</b> qilib, sanasi va narxini o'zgartirib saqlash. Saqlangach, o'zgarish 1–2 daqiqada saytda chiqadi.</p>
  <div class="adm-filter">
    <button data-f="upcoming" aria-pressed="${S.filter === 'upcoming'}">Yaqin turlar (${upcoming.length})</button>
    <button data-f="past" aria-pressed="${S.filter === 'past'}">O'tgan / arxiv (${past.length})</button>
    <button data-f="all" aria-pressed="${S.filter === 'all'}">Hammasi (${S.tours.length})</button>
  </div>
  <div class="adm-list">${
    list.length
      ? list
          .map((t) => {
            const isPast = (t.endDate || t.date) < today;
            const pill = t.status === 'archived' ? '<span class="pill pill--off">Arxiv</span>' : isPast ? '<span class="pill pill--past">O\'tgan</span>' : '<span class="pill pill--on">Saytda</span>';
            return `<div class="row" data-id="${e(t.id)}">
        <div class="row__img">${thumb(t)}</div>
        <div><div class="row__t">${e(t.title)}</div>
          <div class="row__m">${pill}<span>${e(fmtDateLong(t, 'uz'))}</span><b>${fmtPrice(t.price)} so'm</b>${t.destination ? `<span>${e(t.destination)}</span>` : ''}</div></div>
        <div class="row__acts">
          <button class="abtn abtn--sm" data-act="edit">Tahrirlash</button>
          <button class="abtn abtn--ghost abtn--sm" data-act="dup">Nusxa</button>
          <button class="abtn abtn--ghost abtn--sm" data-act="arch">${t.status === 'archived' ? 'Faollashtirish' : 'Arxivga'}</button>
          <button class="abtn abtn--ghost abtn--sm" data-act="del" aria-label="O'chirish">O'chirish</button>
        </div></div>`;
          })
          .join('')
      : `<div class="adm-empty"><b>${S.filter === 'upcoming' ? "Hozircha yaqin tur yo'q" : "Bu yerda hech narsa yo'q"}</b>«+ Yangi tur» tugmasini bosib birinchisini qo'shing.</div>`
  }</div>`;

  $('#new-tour').addEventListener('click', () => renderTourEditor(null));
  view.querySelectorAll<HTMLButtonElement>('[data-f]').forEach((b) =>
    b.addEventListener('click', () => {
      S.filter = b.dataset.f as typeof S.filter;
      renderTourList();
    }),
  );
  view.querySelectorAll<HTMLElement>('.row').forEach((row) => {
    const tour = S.tours.find((x) => x.id === row.dataset.id)!;
    row.querySelector('[data-act="edit"]')!.addEventListener('click', () => renderTourEditor(tour));
    row.querySelector('[data-act="dup"]')!.addEventListener('click', () => {
      const copy: Tour = { ...structuredClone(tour), id: '', date: '', endDate: '', status: 'active', title: tour.title };
      renderTourEditor(copy, true);
      toast("Nusxa ochildi — sanani tanlang va saqlang.");
    });
    row.querySelector('[data-act="arch"]')!.addEventListener('click', async () => {
      const next: Tour = { ...tour, status: tour.status === 'archived' ? 'active' : 'archived' };
      await saveTour(next, tour, next.status === 'archived' ? `Tur arxivlandi: ${tour.title}` : `Tur faollashtirildi: ${tour.title}`);
      renderTourList();
    });
    row.querySelector('[data-act="del"]')!.addEventListener('click', async () => {
      if (!(await confirmDlg(`«${tour.title}» (${fmtDateLong(tour, 'uz')}) turini o'chirasizmi? Buni qaytarib bo'lmaydi.`))) return;
      await deleteTour(tour);
      renderTourList();
    });
  });
}

// ---------------- tour editor ----------------
function blankTour(): Tour {
  return {
    id: '',
    status: 'active',
    title: '',
    destination: '',
    date: '',
    endDate: '',
    price: 0,
    short: '',
    description: '',
    includes: [...DEFAULT_INCLUDES],
    meetingPoint: "«O'zbekiston» mehmonxonasi",
    meetingTime: '06:30',
    returnTime: '~20:00',
    difficulty: 'oson',
    seatsLeft: null,
    cover: '',
    gallery: [],
    ru: {},
  };
}

function renderTourEditor(src: Tour | null, isCopy = false) {
  const original = src && !isCopy ? src : null;
  const d: Tour = src ? structuredClone(src) : blankTour();
  d.ru = d.ru || {};
  d.gallery = d.gallery || [];
  S.dirty = isCopy;
  const view = $('#view');
  const title = original ? 'Turni tahrirlash' : isCopy ? 'Nusxadan yangi tur' : 'Yangi tur';
  const places = PLACES.map((p) => `<option value="${e(p.uz.replace(/ (sharsharasi|cho'qqisi)$/, ''))}">`).join('');
  view.innerHTML = `<form class="ed" id="ed" novalidate>
    <div><button type="button" class="ed__back" id="back">← Turlar ro'yxati</button><div class="adm-head"><h2>${title}</h2></div></div>
    <section class="card"><h3>Asosiy</h3>
      <label class="fld"><span>Tur nomi *</span><input class="inp" name="title" value="${e(d.title)}" placeholder="Masalan: Qishki Lashkarak" maxlength="80" required /></label>
      <div class="grid2">
        <label class="fld"><span>Yo'nalish</span><input class="inp" name="destination" list="places" value="${e(d.destination)}" placeholder="Masalan: Lashkarak" /><datalist id="places">${places}</datalist></label>
        <label class="fld"><span>Narx (so'm) *</span><input class="inp" name="price" inputmode="numeric" value="${d.price ? e(d.price) : ''}" placeholder="169000" required /><small class="price-hint" id="price-hint">${d.price ? fmtPrice(d.price) + " so'm" : ''}</small></label>
      </div>
      <div class="grid2">
        <label class="fld"><span>Sana *</span><input class="inp" name="date" type="date" value="${e(d.date)}" required /></label>
        <label class="fld"><span>Tugash sanasi <i>(ko'p kunlik bo'lsa)</i></span><input class="inp" name="endDate" type="date" value="${e(d.endDate || '')}" /></label>
      </div>
      <div class="grid2">
        <div class="fld"><span>Qiyinlik</span><div class="seg">${(['oson', 'orta', 'qiyin'] as Difficulty[])
          .map((v) => `<label><input type="radio" name="difficulty" value="${v}" ${d.difficulty === v ? 'checked' : ''} /><span>${{ oson: 'Oson', orta: "O'rta", qiyin: 'Qiyin' }[v]}</span></label>`)
          .join('')}</div></div>
        <label class="fld"><span>Qolgan joylar <i>(ixtiyoriy)</i></span><input class="inp" name="seatsLeft" inputmode="numeric" value="${d.seatsLeft ?? ''}" placeholder="Bo'sh qoldirsangiz ko'rsatilmaydi" /></label>
      </div>
      <div class="fld"><span>Holat</span><div class="seg">
        <label><input type="radio" name="status" value="active" ${d.status !== 'archived' ? 'checked' : ''} /><span>Saytda ko'rinadi</span></label>
        <label><input type="radio" name="status" value="archived" ${d.status === 'archived' ? 'checked' : ''} /><span>Arxiv (yashirin)</span></label>
      </div></div>
    </section>

    <section class="card"><h3>Tavsif</h3>
      <label class="fld"><span>Qisqa tavsif <i>(kartada ko'rinadi)</i></span><textarea class="inp" name="short" maxlength="220" rows="2" placeholder="1–2 jumla">${e(d.short)}</textarea><small id="short-count"></small></label>
      <label class="fld"><span>To'liq tavsif</span><textarea class="inp" name="description" rows="7" placeholder="Dastur, nimalarni ko'ramiz, nima olib kelish kerak…">${e(d.description)}</textarea><small>Yangi xatboshi uchun bo'sh qator qoldiring.</small></label>
      <label class="fld"><span>Narxga kiradi <i>(har biri yangi qatorda)</i></span><textarea class="inp" name="includes" rows="5">${e(d.includes.join('\n'))}</textarea></label>
      <div class="grid3">
        <label class="fld"><span>Yig'ilish joyi</span><input class="inp" name="meetingPoint" value="${e(d.meetingPoint)}" /></label>
        <label class="fld"><span>Yig'ilish vaqti</span><input class="inp" name="meetingTime" type="time" value="${e(d.meetingTime)}" /></label>
        <label class="fld"><span>Qaytish vaqti</span><input class="inp" name="returnTime" value="${e(d.returnTime || '')}" placeholder="~20:00" /></label>
      </div>
    </section>

    <section class="card"><h3>Rasmlar</h3>
      <div class="fld"><span>Muqova rasmi <i>(bo'lmasa, chiroyli tog' rasmi avtomatik chiziladi)</i></span><div id="cover-box"></div></div>
      <div class="fld"><span>Galereya <i>(ixtiyoriy, bir nechta tanlash mumkin)</i></span><div id="gal-box"></div><small>Rasmlar avtomatik kichraytiriladi (1600px) va WebP formatiga o'tkaziladi.</small></div>
    </section>

    <details class="card" ${d.ru?.title ? 'open' : ''}><summary>Ruscha tarjima (ixtiyoriy)</summary>
      <p class="adm-note">Saytda RU tili tanlanganda ko'rsatiladi. Bo'sh qolsa, o'zbekcha matn chiqadi.</p>
      <label class="fld"><span>Название тура</span><input class="inp" name="ru_title" value="${e(d.ru?.title || '')}" /></label>
      <label class="fld"><span>Краткое описание</span><textarea class="inp" name="ru_short" rows="2" maxlength="220">${e(d.ru?.short || '')}</textarea></label>
      <label class="fld"><span>Полное описание</span><textarea class="inp" name="ru_description" rows="6">${e(d.ru?.description || '')}</textarea></label>
      <label class="fld"><span>Включено (каждый пункт с новой строки)</span><textarea class="inp" name="ru_includes" rows="4">${e((d.ru?.includes || []).join('\n'))}</textarea></label>
      <label class="fld"><span>Место сбора</span><input class="inp" name="ru_meetingPoint" value="${e(d.ru?.meetingPoint || '')}" /></label>
    </details>

    <div class="ed__bar"><div class="ed__bar-in">
      <span class="sp">Saqlangach, 1–2 daqiqada saytda chiqadi.</span>
      <button type="button" class="abtn abtn--ghost" id="preview-btn">Ko'rib chiqish</button>
      <button type="submit" class="abtn abtn--sun">Saqlash</button>
    </div></div>
  </form>`;

  const form = $<HTMLFormElement>('#ed');
  const val = (n: string) => (form.elements.namedItem(n) as HTMLInputElement | null)?.value ?? '';

  function collect(): Tour {
    const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);
    const seats = val('seatsLeft').replace(/\D/g, '');
    const ru = {
      title: val('ru_title').trim(),
      short: val('ru_short').trim(),
      description: val('ru_description').trim(),
      includes: lines(val('ru_includes')),
      meetingPoint: val('ru_meetingPoint').trim(),
    };
    return {
      ...d,
      title: val('title').trim(),
      destination: val('destination').trim(),
      price: parseInt(val('price').replace(/\D/g, ''), 10) || 0,
      date: val('date'),
      endDate: val('endDate') && val('endDate') > val('date') ? val('endDate') : '',
      difficulty: (form.querySelector<HTMLInputElement>('[name="difficulty"]:checked')?.value || 'oson') as Difficulty,
      status: form.querySelector<HTMLInputElement>('[name="status"]:checked')?.value === 'archived' ? 'archived' : 'active',
      seatsLeft: seats === '' ? null : parseInt(seats, 10),
      short: val('short').trim(),
      description: val('description').trim(),
      includes: lines(val('includes')),
      meetingPoint: val('meetingPoint').trim(),
      meetingTime: val('meetingTime'),
      returnTime: val('returnTime').trim(),
      ru: Object.values(ru).some((v) => (Array.isArray(v) ? v.length : v)) ? ru : {},
    };
  }

  const shortCount = () => ($('#short-count').textContent = `${val('short').length}/220`);
  shortCount();
  form.addEventListener('input', (ev) => {
    S.dirty = true;
    const t = ev.target as HTMLInputElement;
    t.classList.remove('is-bad');
    if (t.name === 'price') {
      const n = parseInt(t.value.replace(/\D/g, ''), 10);
      $('#price-hint').textContent = n ? `${fmtPrice(n)} so'm` : '';
    }
    if (t.name === 'short') shortCount();
  });

  // ----- images -----
  async function addFiles(files: FileList | File[], target: 'cover' | 'gallery') {
    const arr = [...files].filter((f) => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name));
    if (!arr.length) return;
    const now = new Date();
    const dir = `uploads/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}`;
    const base = slugify(val('title') || val('destination') || 'tur');
    try {
      for (let i = 0; i < arr.length; i++) {
        busy(`Rasm tayyorlanmoqda (${i + 1}/${arr.length})…`);
        const out = await processImage(arr[i], { max: 1600 });
        const path = `${dir}/${base}-${rand()}.${out.ext}`;
        S.pending.set(path, { blob: out.blob, url: URL.createObjectURL(out.blob) });
        if (target === 'cover' && i === 0) d.cover = path;
        else d.gallery!.push(path);
      }
      S.dirty = true;
    } catch (err) {
      toast(explain(err), 'err', 6000);
    } finally {
      busy(false);
      drawImages();
    }
  }

  function dropZone(id: string, label: string, multiple: boolean) {
    return `<label class="drop" id="${id}"><input type="file" accept="image/*" ${multiple ? 'multiple' : ''} /><span><b>${label}</b>yoki shu yerga tashlang</span></label>`;
  }

  function bindDrop(el: HTMLElement, target: 'cover' | 'gallery') {
    const input = el.querySelector('input')!;
    input.addEventListener('change', () => input.files && addFiles(input.files, target));
    el.addEventListener('dragover', (ev) => {
      ev.preventDefault();
      el.classList.add('is-over');
    });
    el.addEventListener('dragleave', () => el.classList.remove('is-over'));
    el.addEventListener('drop', (ev) => {
      ev.preventDefault();
      el.classList.remove('is-over');
      if (ev.dataTransfer?.files) addFiles(ev.dataTransfer.files, target);
    });
  }

  function drawImages() {
    const cb = $('#cover-box');
    cb.innerHTML = d.cover
      ? `<div class="cover"><img src="${e(resolveImg(d.cover))}" alt="" /><div class="cover__acts"><label class="abtn abtn--sm" style="position:relative">Almashtirish<input type="file" accept="image/*" style="position:absolute;inset:0;opacity:0" /></label><button type="button" class="abtn abtn--sm" id="cover-del">O'chirish</button></div></div>`
      : dropZone('cover-drop', 'Muqova rasmini tanlash', false);
    if (d.cover) {
      const inp = cb.querySelector<HTMLInputElement>('input[type=file]')!;
      inp.addEventListener('change', () => inp.files && addFiles(inp.files, 'cover'));
      $('#cover-del').addEventListener('click', () => {
        d.cover = '';
        S.dirty = true;
        drawImages();
      });
    } else bindDrop($('#cover-drop'), 'cover');

    const gb = $('#gal-box');
    gb.innerHTML = `<div class="gal">${d
      .gallery!.map(
        (g, i) => `<div class="gal__it" data-i="${i}"><img src="${e(resolveImg(g))}" alt="" loading="lazy" />
      <div class="gal__acts"><button type="button" data-g="left" title="Chapga">←</button><button type="button" data-g="cover" title="Muqova qilish">★</button><button type="button" data-g="del" title="O'chirish">✕</button><button type="button" data-g="right" title="O'ngga">→</button></div></div>`,
      )
      .join('')}${dropZone('gal-drop', '+ Rasm qo\'shish', true)}</div>`;
    bindDrop($('#gal-drop'), 'gallery');
    gb.querySelectorAll<HTMLElement>('.gal__it').forEach((it) => {
      const i = +it.dataset.i!;
      it.querySelectorAll<HTMLButtonElement>('[data-g]').forEach((b) =>
        b.addEventListener('click', () => {
          const g = d.gallery!;
          const act = b.dataset.g;
          if (act === 'del') g.splice(i, 1);
          if (act === 'left' && i > 0) [g[i - 1], g[i]] = [g[i], g[i - 1]];
          if (act === 'right' && i < g.length - 1) [g[i + 1], g[i]] = [g[i], g[i + 1]];
          if (act === 'cover') {
            const old = d.cover;
            d.cover = g[i];
            g.splice(i, 1);
            if (old) g.unshift(old);
          }
          S.dirty = true;
          drawImages();
        }),
      );
    });
  }
  drawImages();

  function validate(t: Tour) {
    const bad: [string, string][] = [];
    if (!t.title) bad.push(['title', 'Tur nomini yozing']);
    if (!t.date) bad.push(['date', 'Sanani tanlang']);
    if (!t.price) bad.push(['price', "Narxni yozing (faqat raqam, masalan 169000)"]);
    form.querySelectorAll('.fld__err').forEach((x) => x.remove());
    for (const [n, msg] of bad) {
      const el = form.elements.namedItem(n) as HTMLElement;
      el.classList.add('is-bad');
      el.insertAdjacentHTML('afterend', `<small class="fld__err">${e(msg)}</small>`);
    }
    if (bad.length) {
      (form.elements.namedItem(bad[0][0]) as HTMLElement).focus();
      toast("Majburiy maydonlarni to'ldiring", 'err');
    }
    return !bad.length;
  }

  $('#back').addEventListener('click', async () => {
    if (S.dirty && !(await confirmDlg("Saqlanmagan o'zgarishlar bor. Ularni tashlab ketasizmi?", 'Ha, tashlash'))) return;
    S.dirty = false;
    renderTourList();
    window.scrollTo(0, 0);
  });

  $('#preview-btn').addEventListener('click', () => openPreview(collect()));

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const t = collect();
    if (!validate(t)) return;
    if (!t.id) t.id = `${slugify(t.title)}-${t.date}-${rand(4)}`;
    const msg = original ? `Tur yangilandi: ${t.title} (${t.date})` : `Tur qo'shildi: ${t.title} (${t.date})`;
    const ok = await saveTour(t, original, msg);
    if (ok) {
      S.dirty = false;
      S.filter = (t.endDate || t.date) >= todayTashkent() && t.status === 'active' ? 'upcoming' : 'past';
      renderTourList();
      window.scrollTo(0, 0);
    }
  });
  window.scrollTo(0, 0);
}

function openPreview(t: Tour) {
  const dlg = $<HTMLDialogElement>('#preview');
  const tour = normalizeTour({ ...t, id: t.id || 'preview', date: t.date || todayTashkent() } as never);
  $('#preview-body').innerHTML = `
    <h4>Eng yaqin tur bo'lsa — katta karta</h4><div class="pv-feat">${featuredHtml(tour, resolveImg)}</div>
    <h4>Oddiy karta</h4><div class="pv-card">${tourCardHtml(tour, resolveImg)}</div>
    <h4>«Batafsil» oynasi</h4><div class="pv-modal">${modalHtml(tour, resolveImg)}</div>`;
  dlg.showModal();
  dlg.querySelector('[data-close]')!.addEventListener('click', () => dlg.close(), { once: true });
  // Links inside the preview should not navigate away from the editor.
  $('#preview-body').addEventListener('click', (ev) => {
    if ((ev.target as HTMLElement).closest('a, button')) ev.preventDefault();
  });
}

// ---------------- save / delete ----------------
function imagesOf(t: { cover?: string; gallery?: string[]; photo?: string }) {
  return [t.cover, t.photo, ...(t.gallery || [])].filter((x): x is string => !!x && !/^(https?:|data:|blob:)/.test(x));
}

function refsIn(tours: unknown, reviews: unknown) {
  const refs = new Set<string>();
  normalizeTours(tours).forEach((t) => imagesOf(t).forEach((p) => refs.add(p)));
  normalizeReviews(reviews).forEach((r) => imagesOf(r).forEach((p) => refs.add(p)));
  return refs;
}

function cleanTour(t: Tour): Tour {
  const out: Tour = { ...t, gallery: [...(t.gallery || [])], includes: [...t.includes] };
  if (!out.ru || !Object.values(out.ru).some((v) => (Array.isArray(v) ? v.length : v))) delete out.ru;
  return out;
}

function rawList<T>(file: unknown, key: 'tours' | 'reviews'): T[] {
  if (Array.isArray(file)) return file as T[];
  const v = (file as Record<string, unknown> | null)?.[key];
  return Array.isArray(v) ? (v as T[]) : [];
}

async function commitJson(
  kind: 'tours' | 'reviews',
  message: string,
  mutate: (list: Record<string, unknown>[]) => Record<string, unknown>[],
  newImages: string[],
  oldImages: string[],
) {
  const gh = S.gh!;
  const path = kind === 'tours' ? TOURS_PATH : REVIEWS_PATH;
  const updatedAt = new Date().toISOString();
  let finalList: Record<string, unknown>[] = [];
  let otherList: unknown = null;
  busy('Saqlanmoqda…');
  try {
    const res = await gh.commit(
      message,
      async (ctx) => {
        const cur = await ctx.readJson(path);
        finalList = mutate(rawList<Record<string, unknown>>(cur, kind).map((x) => structuredClone(x)));
        if (kind === 'tours') finalList.sort((a, b) => String(a.date).localeCompare(String(b.date)));
        const doc = { updatedAt, [kind]: finalList };
        otherList = await ctx.readJson(kind === 'tours' ? REVIEWS_PATH : TOURS_PATH);
        const refs = kind === 'tours' ? refsIn(doc, otherList) : refsIn(otherList, doc);
        const uploads = newImages.filter((p) => S.pending.has(p) && refs.has(p)).map((p) => ({ path: `public/${p}`, content: S.pending.get(p)!.blob }));
        const deletes = oldImages.filter((p) => !refs.has(p) && !S.pending.has(p)).map((p) => `public/${p}`);
        return { files: [...uploads, { path, content: JSON.stringify(doc, null, 2) + '\n' }], deletes };
      },
      (step) => busy(step),
    );
    if (kind === 'tours') {
      S.tours = normalizeTours({ tours: finalList });
      if (otherList) S.reviews = normalizeReviews(otherList);
    } else {
      S.reviews = normalizeReviews({ reviews: finalList });
      if (otherList) S.tours = normalizeTours(otherList);
    }
    newImages.forEach((p) => {
      const pend = S.pending.get(p);
      if (pend) {
        S.pending.delete(p);
        setTimeout(() => URL.revokeObjectURL(pend.url), 60_000);
      }
    });
    busy(false);
    toast(res.retried ? "Saqlandi (boshqa o'zgarishlar bilan birlashtirildi). 1–2 daqiqada saytda chiqadi." : 'Saqlandi! 1–2 daqiqada saytda chiqadi.', 'ok', 6000);
    watchLive(kind, updatedAt);
    return true;
  } catch (err) {
    busy(false);
    toast(explain(err), 'err', 8000);
    if (err instanceof GhError && err.status === 401) logout();
    return false;
  }
}

async function saveTour(t: Tour, original: Tour | null, message: string) {
  const tour = cleanTour(t);
  return commitJson(
    'tours',
    message,
    (list) => {
      const i = list.findIndex((x) => x.id === tour.id);
      if (i >= 0) list[i] = tour as unknown as Record<string, unknown>;
      else list.push(tour as unknown as Record<string, unknown>);
      return list;
    },
    imagesOf(tour),
    original ? imagesOf(original).filter((p) => !imagesOf(tour).includes(p)) : [],
  );
}

async function deleteTour(t: Tour) {
  return commitJson('tours', `Tur o'chirildi: ${t.title} (${t.date})`, (list) => list.filter((x) => x.id !== t.id), [], imagesOf(t));
}

// ---------------- reviews ----------------
function renderReviewList() {
  const view = $('#view');
  const list = [...S.reviews].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  view.innerHTML = `<div class="adm-head"><h2>Mijozlar fikri</h2><button class="abtn abtn--sun" id="new-rv" type="button">+ Yangi fikr</button></div>
  <p class="adm-help">Faqat <b>haqiqiy</b> mijozlarning fikrini, ularning roziligi bilan qo'shing. Ro'yxat bo'sh bo'lsa, saytda Instagram'dagi «Mijozlar» bo'limiga havola ko'rsatiladi.</p>
  <div class="adm-list">${
    list.length
      ? list
          .map(
            (r) => `<div class="row" data-id="${e(r.id)}">
      <div class="row__img">${r.photo ? `<img src="${e(resolveImg(r.photo))}" alt="" />` : `<span style="display:grid;place-items:center;height:100%;font-family:var(--display);font-weight:900;font-size:28px">${e(r.name.charAt(0).toUpperCase())}</span>`}</div>
      <div><div class="row__t">${e(r.name)}</div><div class="row__m"><span>${e(r.text.slice(0, 120))}${r.text.length > 120 ? '…' : ''}</span>${r.date ? `<span>${e(r.date)}</span>` : ''}</div></div>
      <div class="row__acts"><button class="abtn abtn--sm" data-act="edit">Tahrirlash</button><button class="abtn abtn--ghost abtn--sm" data-act="del">O'chirish</button></div></div>`,
          )
          .join('')
      : `<div class="adm-empty"><b>Hozircha fikrlar yo'q</b>Saytda Instagram «Mijozlar» bo'limiga havola ko'rinib turibdi.</div>`
  }</div>`;
  $('#new-rv').addEventListener('click', () => renderReviewEditor(null));
  view.querySelectorAll<HTMLElement>('.row').forEach((row) => {
    const r = S.reviews.find((x) => x.id === row.dataset.id)!;
    row.querySelector('[data-act="edit"]')!.addEventListener('click', () => renderReviewEditor(r));
    row.querySelector('[data-act="del"]')!.addEventListener('click', async () => {
      if (!(await confirmDlg(`${r.name} fikrini o'chirasizmi?`))) return;
      await commitJson('reviews', `Fikr o'chirildi: ${r.name}`, (l) => l.filter((x) => x.id !== r.id), [], imagesOf(r));
      renderReviewList();
    });
  });
}

function renderReviewEditor(src: Review | null) {
  const d: Review = src ? { ...src } : { id: '', name: '', text: '', photo: '', date: todayTashkent(), tour: '' };
  S.dirty = false;
  const view = $('#view');
  view.innerHTML = `<form class="ed" id="rv" novalidate>
    <div><button type="button" class="ed__back" id="back">← Fikrlar ro'yxati</button><div class="adm-head"><h2>${src ? 'Fikrni tahrirlash' : 'Yangi fikr'}</h2></div></div>
    <section class="card">
      <div class="grid2">
        <label class="fld"><span>Ism *</span><input class="inp" name="name" value="${e(d.name)}" maxlength="60" required /></label>
        <label class="fld"><span>Sana</span><input class="inp" name="date" type="date" value="${e(d.date || '')}" /></label>
      </div>
      <label class="fld"><span>Fikr matni *</span><textarea class="inp" name="text" rows="5" maxlength="900">${e(d.text)}</textarea></label>
      <label class="fld"><span>Qaysi sayohat <i>(ixtiyoriy)</i></span><input class="inp" name="tour" value="${e(d.tour || '')}" placeholder="Masalan: Lashkarak" /></label>
      <div class="fld"><span>Rasm <i>(ixtiyoriy)</i></span><div id="rv-photo"></div></div>
    </section>
    <div class="ed__bar"><div class="ed__bar-in"><span class="sp">Saqlangach, 1–2 daqiqada saytda chiqadi.</span><button type="submit" class="abtn abtn--sun">Saqlash</button></div></div>
  </form>`;
  const form = $<HTMLFormElement>('#rv');
  const val = (n: string) => (form.elements.namedItem(n) as HTMLInputElement).value.trim();
  form.addEventListener('input', () => (S.dirty = true));
  const draw = () => {
    const box = $('#rv-photo');
    box.innerHTML = d.photo
      ? `<div class="cover" style="max-width:220px;aspect-ratio:1"><img src="${e(resolveImg(d.photo))}" alt="" /><div class="cover__acts"><button type="button" class="abtn abtn--sm" id="ph-del">O'chirish</button></div></div>`
      : `<label class="drop" id="ph-drop"><input type="file" accept="image/*" /><span><b>Rasm tanlash</b>kvadrat qilib qirqiladi</span></label>`;
    if (d.photo) $('#ph-del').addEventListener('click', () => ((d.photo = ''), (S.dirty = true), draw()));
    else {
      const inp = box.querySelector<HTMLInputElement>('input')!;
      inp.addEventListener('change', async () => {
        const f = inp.files?.[0];
        if (!f) return;
        busy('Rasm tayyorlanmoqda…');
        try {
          const out = await processImage(f, { max: 600, square: true });
          const now = new Date();
          const path = `uploads/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/fikr-${slugify(val('name') || 'mijoz')}-${rand()}.${out.ext}`;
          S.pending.set(path, { blob: out.blob, url: URL.createObjectURL(out.blob) });
          d.photo = path;
          S.dirty = true;
        } catch (err) {
          toast(explain(err), 'err');
        } finally {
          busy(false);
          draw();
        }
      });
    }
  };
  draw();
  $('#back').addEventListener('click', async () => {
    if (S.dirty && !(await confirmDlg("Saqlanmagan o'zgarishlar bor. Ularni tashlab ketasizmi?", 'Ha, tashlash'))) return;
    S.dirty = false;
    renderReviewList();
  });
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const r: Review = { ...d, name: val('name'), text: val('text'), date: val('date'), tour: val('tour') };
    if (!r.name || !r.text) {
      toast('Ism va fikr matnini yozing', 'err');
      return;
    }
    if (!r.id) r.id = `${slugify(r.name)}-${rand(5)}`;
    const old = src ? imagesOf(src).filter((p) => p !== r.photo) : [];
    const ok = await commitJson(
      'reviews',
      src ? `Fikr yangilandi: ${r.name}` : `Fikr qo'shildi: ${r.name}`,
      (list) => {
        const i = list.findIndex((x) => x.id === r.id);
        const clean = { id: r.id, name: r.name, text: r.text, photo: r.photo || '', date: r.date || '', tour: r.tour || '' };
        if (i >= 0) list[i] = clean;
        else list.push(clean);
        return list;
      },
      imagesOf(r),
      old,
    );
    if (ok) {
      S.dirty = false;
      renderReviewList();
    }
  });
}

// ---------------- boot ----------------
const saved = localStorage.getItem(TOKEN_KEY);
if (saved) login(saved, false);
else renderLogin();
