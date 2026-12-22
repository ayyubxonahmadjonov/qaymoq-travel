import type { Lang } from './types';

/**
 * Uzbek is the source language and lives directly in index.html (good for SEO and no-JS).
 * Russian versions of the static texts are keyed by the element's data-i18n attribute.
 */
const RU_STATIC: Record<string, string> = {
  skip: 'Перейти к турам',
  'nav.tours': 'Туры',
  'nav.about': 'О нас',
  'nav.places': 'Направления',
  'nav.how': 'Как это работает',
  'nav.faq': 'Вопросы',
  'nav.contact': 'Контакты',
  'cta.book': 'Забронировать',
  'cta.tours': 'Ближайшие туры',
  menu: 'Меню',
  'hero.city': 'Ташкент',
  'hero.next': 'Следующий тур',
  'hero.title': '<span class="l">Из Ташкента</span> <span class="l l--accent">в горы</span> <span class="l">с нами</span>',
  'hero.slogan': 'Превращаем отдых в приключение!',
  'hero.sub': 'Однодневные поездки в горы и туры за рубеж. В однодневный тур входят транспорт, 2 опытных гида, игры, фруктовый чай и кофе.',
  'hero.badge': 'ЗАБРОНИРОВАТЬ • ГОРЫ ЖДУТ • ЗАБРОНИРОВАТЬ • ',
  'hero.f1': 'Выезд — гостиница «Узбекистан»',
  'hero.f2': 'Возвращение в Ташкент',
  'hero.f3': 'опытных гида',
  'hero.f4b': 'За рубеж',
  'hero.f4': 'Германия · Швейцария',
  'hero.scroll': 'Вниз',
  'tours.kicker': 'На этой неделе',
  'tours.title': 'Ближайшие туры',
  'tours.lead': 'Каждую неделю — новые направления. Выберите тур — место бронируем через Telegram.',
  'tours.channel': 'Все анонсы — в Telegram-канале',
  'tours.archive': 'Прошедшие туры',
  'about.kicker': 'О нас',
  'about.statement': 'QAYMOQ travel — организуем поездки из Ташкента в горы. Вдали от городского шума: свежий воздух, новые друзья и красивые виды — такой день мы организуем для вас.',
  'about.ring': 'ТАШКЕНТ → ГОРЫ · 41°18′N 69°16′E · ОТДЫХ · ПРИКЛЮЧЕНИЯ · ',
  'about.abroad': 'Помимо местных гор, организуем поездки в Германию и Швейцарию.',
  'day.title': 'Один день в горах',
  'day.note': 'Так обычно проходит однодневный тур',
  'day.s1': 'Отправление',
  'day.s1t': 'Выезжаем от гостиницы «Узбекистан»',
  'day.s2b': 'Дорога',
  'day.s2': 'В сторону гор',
  'day.s2t': 'Все вместе едем к месту на транспорте',
  'day.s3b': 'Прогулка',
  'day.s3': 'Горные тропы',
  'day.s3t': 'Пешая прогулка с 2 опытными гидами',
  'day.s4b': 'Отдых',
  'day.s4': 'Игры и чай',
  'day.s4t': 'Игры, фруктовый чай и кофе',
  'day.s5': 'Возвращение',
  'day.s5t': 'Вечером возвращаемся в Ташкент',
  'incl.title': 'Включено в стоимость',
  'incl.note': 'для однодневного тура',
  'incl.1': 'Транспорт',
  'incl.2': '2 опытных гида',
  'incl.3': 'Игры',
  'incl.4': 'Фруктовый чай',
  'incl.5': 'Кофе',
  'places.kicker': 'Направления',
  'places.title': 'Куда мы ездим',
  'places.lead': 'Горы, водопады, пещеры и долины вокруг Ташкента — а также поездки за рубеж.',
  'places.hint': 'Листайте →',
  'how.kicker': 'Как это работает',
  'how.title': 'Четыре шага — и вы в горах',
  'how.1': 'Выберите тур',
  'how.1t': 'Выберите направление в разделе «Ближайшие туры» на сайте или в нашем Telegram-канале.',
  'how.2': 'Забронируйте место',
  'how.2t': 'Напишите администратору в Telegram или позвоните по номеру +998 88 455 33 44.',
  'how.3': 'Отправляемся',
  'how.3t': 'В однодневных турах обычно собираемся в 06:30 у гостиницы «Узбекистан».',
  'how.4': 'Наслаждайтесь горами',
  'how.4t': 'Прогулка с гидами, игры, фруктовый чай и кофе. Вечером, около 20:00, возвращаемся в Ташкент.',
  'reviews.kicker': 'Отзывы клиентов',
  'reviews.title': 'Что говорят путешественники',
  'reviews.emptyTitle': 'Впечатления — в Instagram',
  'reviews.emptyText': 'Отзывы и впечатления наших путешественников — в разделе «Mijozlar» в нашем Instagram.',
  'reviews.emptyBtn': 'Открыть раздел «Mijozlar»',
  'faq.kicker': 'Вопросы',
  'faq.title': 'Частые вопросы',
  'faq.q1': 'Как забронировать место?',
  'faq.a1': 'Напишите администратору в Telegram (@qaymoq_travel_admin) или позвоните по номеру +998 88 455 33 44. Кнопка «Забронировать» в карточке тура ведёт прямо к администратору.',
  'faq.q2': 'Откуда и во сколько выезжаем?',
  'faq.a2': 'В однодневных турах обычно выезжаем в 06:30 от гостиницы «Узбекистан» в Ташкенте. Место и время сбора указаны в карточке каждого тура.',
  'faq.q3': 'Когда возвращаемся?',
  'faq.a3': 'Из однодневных туров обычно возвращаемся в Ташкент около 20:00. Время может немного меняться в зависимости от дороги и погоды.',
  'faq.q4': 'Что входит в стоимость?',
  'faq.a4': 'В однодневный тур входят транспорт, 2 опытных гида, игры, фруктовый чай и кофе. Что входит в конкретный тур, указано в его описании.',
  'faq.q5': 'Насколько сложный тур?',
  'faq.a5': 'Для каждого тура указан уровень сложности: лёгкий, средний или сложный. Если не уверены, какой вам подходит, напишите администратору.',
  'faq.q6': 'Что взять с собой?',
  'faq.a6': 'Удобную спортивную обувь и одежду по погоде. Точный список можно уточнить у администратора при бронировании.',
  'faq.q7': 'Есть ли поездки за рубеж?',
  'faq.a7': 'Да, организуем поездки в Германию и Швейцарию. По датам и ценам пишите администратору.',
  'faq.q8': 'Где узнать о новых турах?',
  'faq.a8': 'Мы публикуем их в разделе «Ближайшие туры» на этой странице и в нашем Telegram-канале (@qaymoq_travel).',
  'contact.kicker': 'Контакты',
  'contact.title': 'Горы <em>ждут</em> вас',
  'contact.lead': 'Есть вопрос или хотите забронировать место? Напишите или позвоните.',
  'contact.admin': 'Забронировать',
  'contact.phone': 'Позвонить',
  'contact.channel': 'Telegram-канал',
  'contact.links': 'Все ссылки',
  'footer.city': 'Ташкент, Узбекистан',
  'footer.note': 'Даты и цены могут меняться — уточняйте у администратора.',
  'footer.top': 'Наверх',
};

/** Strings used by dynamically rendered parts (tours, destinations, modal). */
const DYN = {
  uz: {
    som: "so'm",
    from: '',
    more: 'Batafsil',
    book: 'Joy band qilish',
    call: "Qo'ng'iroq qilish",
    thisWeek: 'Bu hafta',
    today: 'Bugun',
    tomorrow: 'Ertaga',
    inDays: (n: number) => `${n} kundan keyin`,
    seats: (n: number) => (n > 0 ? `Qolgan joylar: ${n}` : 'Joylar qolmadi'),
    soldOut: 'Joylar qolmadi',
    diff: { oson: 'Oson', orta: "O'rta", qiyin: 'Qiyin' },
    diffLabel: 'Qiyinlik',
    meeting: "Yig'ilish",
    departure: "Jo'nash",
    returns: 'Qaytish',
    includes: 'Narxga kiradi',
    countdown: "Jo'nashgacha",
    d: 'kun', h: 'soat', m: 'daq', s: 'son',
    next: 'Eng yaqin tur',
    empty: "Yangi turlar tez orada e'lon qilinadi",
    emptyText: "Sana va yo'nalishlarni birinchilardan bo'lib bilish uchun Telegram kanalimizga qo'shiling.",
    emptyBtn: 'Telegram kanal',
    error: "Turlar ro'yxatini yuklab bo'lmadi",
    errorText: "Internetni tekshirib, sahifani yangilang yoki e'lonlarni Telegram kanalimizda ko'ring.",
    gallery: 'Suratlar',
    close: 'Yopish',
    bookMsg: (title: string, date: string) => `Assalomu alaykum! «${title}» (${date}) turiga joy band qilmoqchiman.`,
    askMsg: (place: string) => `Assalomu alaykum! ${place} yo'nalishi bo'yicha keyingi tur qachon bo'ladi?`,
    ask: "Tur haqida so'rash",
    nextTrip: 'Yaqin tur',
    archived: "O'tgan",
    reviewFrom: 'Sayohat',
  },
  ru: {
    som: 'сум',
    from: '',
    more: 'Подробнее',
    book: 'Забронировать',
    call: 'Позвонить',
    thisWeek: 'На этой неделе',
    today: 'Сегодня',
    tomorrow: 'Завтра',
    inDays: (n: number) => `через ${n} ${plural(n, 'день', 'дня', 'дней')}`,
    seats: (n: number) => (n > 0 ? `Осталось мест: ${n}` : 'Мест нет'),
    soldOut: 'Мест нет',
    diff: { oson: 'Лёгкий', orta: 'Средний', qiyin: 'Сложный' },
    diffLabel: 'Сложность',
    meeting: 'Сбор',
    departure: 'Выезд',
    returns: 'Возвращение',
    includes: 'Включено в стоимость',
    countdown: 'До выезда',
    d: 'дн', h: 'ч', m: 'мин', s: 'сек',
    next: 'Ближайший тур',
    empty: 'Новые туры скоро будут объявлены',
    emptyText: 'Подпишитесь на наш Telegram-канал, чтобы первыми узнавать даты и направления.',
    emptyBtn: 'Telegram-канал',
    error: 'Не удалось загрузить список туров',
    errorText: 'Проверьте интернет и обновите страницу или смотрите анонсы в нашем Telegram-канале.',
    gallery: 'Фото',
    close: 'Закрыть',
    bookMsg: (title: string, date: string) => `Здравствуйте! Хочу забронировать место в туре «${title}» (${date}).`,
    askMsg: (place: string) => `Здравствуйте! Когда будет следующий тур по направлению ${place}?`,
    ask: 'Спросить о туре',
    nextTrip: 'Ближайший тур',
    archived: 'Прошёл',
    reviewFrom: 'Поездка',
  },
};

function plural(n: number, one: string, few: string, many: string) {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}

export type Dyn = (typeof DYN)['uz'];

let current: Lang = 'uz';
const uzCache = new WeakMap<Element, string>();
const listeners = new Set<(l: Lang) => void>();

export function getLang(): Lang {
  return current;
}

export function t(): Dyn {
  return DYN[current] as Dyn;
}

export function tFor(lang: Lang): Dyn {
  return DYN[lang] as Dyn;
}

export function onLangChange(fn: (l: Lang) => void) {
  listeners.add(fn);
}

export function initialLang(): Lang {
  try {
    const q = new URLSearchParams(location.search).get('lang');
    if (q === 'ru' || q === 'uz') return q;
    const s = localStorage.getItem('qt-lang');
    if (s === 'ru' || s === 'uz') return s;
  } catch {
    /* private mode */
  }
  return 'uz';
}

export function applyLang(lang: Lang, root: ParentNode = document) {
  current = lang;
  document.documentElement.lang = lang;
  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n!;
    if (!uzCache.has(el)) uzCache.set(el, el.innerHTML);
    const html = lang === 'ru' ? RU_STATIC[key] : uzCache.get(el);
    if (html !== undefined && el.innerHTML !== html) el.innerHTML = html;
  });
  document.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  try {
    localStorage.setItem('qt-lang', lang);
  } catch {
    /* ignore */
  }
  listeners.forEach((fn) => fn(lang));
}
