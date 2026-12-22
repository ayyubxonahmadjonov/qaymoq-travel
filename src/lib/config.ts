// Contacts and repository settings. Change here if anything moves.
export const CONTACTS = {
  telegramAdmin: 'https://t.me/qaymoq_travel_admin',
  telegramChannel: 'https://t.me/qaymoq_travel',
  phone: '+998884553344',
  phonePretty: '+998 88 455 33 44',
  instagram: 'https://instagram.com/qaymoq_travel',
  instagramReviews: 'https://www.instagram.com/stories/highlights/18118390931140984/',
  taplink: 'https://taplink.cc/qaymoq_travel',
};

// The admin panel commits to this repository through the GitHub API.
export const REPO = {
  owner: 'ayyubxonahmadjonov',
  name: 'qaymoq-travel',
  branch: 'main',
};

export const BASE = import.meta.env.BASE_URL; // e.g. "/qaymoq-travel/"

/** Resolve a path stored in JSON (e.g. "uploads/2026/x.webp") to a URL on the site. */
export function assetUrl(path: string): string {
  if (!path) return '';
  if (/^(https?:|data:|blob:)/.test(path)) return path;
  return BASE + path.replace(/^\/+/, '');
}

/** Telegram link to the booking admin with a prefilled message. */
export function bookingLink(text?: string): string {
  return text ? `${CONTACTS.telegramAdmin}?text=${encodeURIComponent(text)}` : CONTACTS.telegramAdmin;
}
