import { BASE } from './config';
import { todayTashkent } from './format';
import type { Difficulty, Review, ReviewsFile, Tour, ToursFile } from './types';

async function getJson<T>(path: string): Promise<T> {
  // Cache-busted so a fresh admin save shows up as soon as Pages redeploys.
  const res = await fetch(`${BASE}${path}?v=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json() as Promise<T>;
}

const DIFFS: Difficulty[] = ['oson', 'orta', 'qiyin'];

export function normalizeTour(raw: Partial<Tour> & Record<string, unknown>): Tour {
  const diff = String(raw.difficulty || 'oson').replace(/['’ʻ‘`]/g, '') as Difficulty;
  return {
    id: String(raw.id || ''),
    status: raw.status === 'archived' ? 'archived' : 'active',
    title: String(raw.title || ''),
    destination: String(raw.destination || ''),
    date: String(raw.date || ''),
    endDate: raw.endDate ? String(raw.endDate) : '',
    price: Number(raw.price) || 0,
    short: String(raw.short || ''),
    description: String(raw.description || ''),
    includes: Array.isArray(raw.includes) ? raw.includes.map(String).filter(Boolean) : [],
    meetingPoint: String(raw.meetingPoint || ''),
    meetingTime: String(raw.meetingTime || ''),
    returnTime: raw.returnTime ? String(raw.returnTime) : '',
    difficulty: DIFFS.includes(diff) ? diff : 'oson',
    seatsLeft: raw.seatsLeft === null || raw.seatsLeft === undefined || (raw.seatsLeft as unknown) === '' ? null : Number(raw.seatsLeft),
    cover: raw.cover ? String(raw.cover) : '',
    gallery: Array.isArray(raw.gallery) ? raw.gallery.map(String).filter(Boolean) : [],
    ru: raw.ru && typeof raw.ru === 'object' ? raw.ru : undefined,
  };
}

export function normalizeTours(json: unknown): Tour[] {
  const list = Array.isArray(json) ? json : (json as ToursFile)?.tours;
  return Array.isArray(list) ? list.map((t) => normalizeTour(t as never)).filter((t) => t.id && t.title && t.date) : [];
}

export function normalizeReviews(json: unknown): Review[] {
  const list = Array.isArray(json) ? json : (json as ReviewsFile)?.reviews;
  if (!Array.isArray(list)) return [];
  return list
    .map((r) => ({
      id: String(r.id || ''),
      name: String(r.name || ''),
      text: String(r.text || ''),
      photo: r.photo ? String(r.photo) : '',
      date: r.date ? String(r.date) : '',
      tour: r.tour ? String(r.tour) : '',
    }))
    .filter((r) => r.name && r.text);
}

export function splitTours(tours: Tour[], today = todayTashkent()) {
  const isPast = (t: Tour) => (t.endDate || t.date) < today;
  const upcoming = tours
    .filter((t) => t.status === 'active' && !isPast(t))
    .sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
  const past = tours
    .filter((t) => t.status === 'archived' || isPast(t))
    .sort((a, b) => b.date.localeCompare(a.date));
  return { upcoming, past };
}

export async function loadTours(): Promise<Tour[]> {
  return normalizeTours(await getJson('data/tours.json'));
}

export async function loadReviews(): Promise<Review[]> {
  return normalizeReviews(await getJson('data/reviews.json'));
}
