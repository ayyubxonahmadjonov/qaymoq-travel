// Hand-drawn line icons (24px grid, round caps) in the style of the brand's highlight covers.
const P: Record<string, string> = {
  trees: '<path d="M7 21v-6"/><path d="M7 15c-2.5 0-4-1.6-4-3.6 0-1.5.9-2.6 2-3.1C5.2 6.4 6 5 7.7 5c1.8 0 2.9 1.4 2.9 3 1 .6 1.6 1.7 1.6 2.9 0 2.3-1.8 4.1-4.2 4.1z"/><path d="M15.5 21v-3.2"/><path d="M14 4l-1.2 1.4M14 4l3.6 4.2-1.4.6 3.1 3.6-1.5.6L21 16.7h-7"/>',
  waterfall: '<path d="M3 4h4.5M16.5 4H21"/><path d="M7.5 4v9M10.5 4v11M13.5 4v10M16.5 4v8"/><path d="M3 18c1.5 0 1.5-1 3-1s1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1"/><path d="M5 21.5c1.4 0 1.4-.8 2.8-.8s1.4.8 2.8.8 1.4-.8 2.8-.8 1.4.8 2.8.8 1.4-.8 2.8-.8"/>',
  rainbow: '<path d="M2.5 18a9.5 9.5 0 0 1 19 0"/><path d="M6.5 18a5.5 5.5 0 0 1 11 0"/><path d="M10.2 18a1.8 1.8 0 0 1 3.6 0"/>',
  waves: '<path d="M2.5 7c1.6 0 1.6-1.3 3.2-1.3S7.3 7 8.9 7s1.6-1.3 3.1-1.3S13.6 7 15.2 7s1.6-1.3 3.1-1.3S19.9 7 21.5 7"/><path d="M2.5 12c1.6 0 1.6-1.3 3.2-1.3s1.6 1.3 3.2 1.3 1.6-1.3 3.1-1.3 1.6 1.3 3.2 1.3 1.6-1.3 3.1-1.3 1.6 1.3 3.2 1.3"/><path d="M2.5 17c1.6 0 1.6-1.3 3.2-1.3s1.6 1.3 3.2 1.3 1.6-1.3 3.1-1.3 1.6 1.3 3.2 1.3 1.6-1.3 3.1-1.3 1.6 1.3 3.2 1.3"/>',
  tent: '<circle cx="5" cy="4.5" r="1.6"/><path d="M2.5 20.5h19"/><path d="M4.5 20.5 10 12.5l5.5 8"/><path d="M10 12.5l-1.6 8M10 12.5l2.4 8"/><path d="M15 9.5l2.5-5.5 2.5 5.5M17.5 4v9.5M15.8 7.2l1.7 1.6 1.7-1.6"/>',
  mountain: '<path d="M3 19.5 8.5 6l4.2 8.2 2.6-4.4 5.7 9.7z"/>',
  bird: '<path d="M4 20 15 9"/><path d="M15.2 4.3c1.9-.6 3.8.6 4.2 2.5l1.6.7-1.7.8c-.4 3.8-2.8 7-6.8 8H8.5"/><path d="M15.2 4.3C12 5.4 10 8.5 10 12.3"/><path d="M11 16.4v3.6M14 16.6V20"/><circle cx="17.2" cy="7" r=".5" fill="currentColor"/>',
  mountainSnow: '<path d="M2.5 20 9.5 5.5 13.6 14l2.3-3.8L21.5 20z"/><path d="M5.6 13.8c1.6-1 2.6.6 4.2-.2 1.6-.8 2.4.8 3.8.4"/>',
  footprints: '<path d="M6.3 3.5c1.8 0 2.6 2 2.4 4.2-.2 1.9-.6 3.2-.6 4.3H4.6c0-1.2-.6-2.4-.7-4.4C3.8 5.4 4.6 3.5 6.3 3.5z"/><path d="M4.8 14.5h3.2v1.6a1.6 1.6 0 0 1-3.2 0z"/><path d="M17.7 8.5c1.7 0 2.5 1.9 2.4 4.1-.2 1.9-.7 3.2-.7 4.4h-3.5c0-1.2-.6-2.4-.7-4.4-.1-2.2.8-4.1 2.5-4.1z"/><path d="M16.2 19.5h3.2v1a1.6 1.6 0 0 1-3.2 0z"/>',
  flag: '<path d="M6 21.5V3.5"/><path d="M6 4.5c2.2-1.4 4.4-1.4 6.6 0s4.4 1.4 6.4 0v9c-2 1.4-4.2 1.4-6.4 0s-4.4-1.4-6.6 0"/>',
  peakFlag: '<path d="M2.5 20.5 10 8l3.3 5.4 2.2-3 6 10.1z"/><path d="M10 8V2.8l3.6 1.3L10 5.5"/>',
  rocks: '<path d="M2.5 20.5 6.8 11l3 3.4 3.4-8.4 3.4 6.4 1.6-1.6 3.3 9.7z"/><path d="M9.8 14.4 8.6 20.5M16.6 12.4l-1.8 8.1"/>',
  castle: '<path d="M4 21V9h3v2h3V9h4v2h3V9h3v12z"/><path d="M10 21v-4a2 2 0 0 1 4 0v4"/><path d="M7 4.5V9M17 4.5V9M7 4.5h.01M10.5 4.5h.01M13.5 4.5h.01M17 4.5h.01"/>',
  cableCar: '<path d="M2.5 8.5 21.5 5"/><path d="M12 6.8v4.2"/><rect x="6" y="11" width="12" height="9" rx="2.5"/><path d="M6 15h12M12 11v4"/><path d="M10 3.2h.01M13.5 2.8h.01"/>',
  heartHands: '<path d="M12 20.5 4.6 13.2a4.6 4.6 0 0 1 6.5-6.5l.9.9.9-.9a4.6 4.6 0 0 1 6.5 6.5z"/><path d="M8.2 11.3 11 8.6c.7-.7 1.8-.7 2.5 0l2.4 2.4M12.5 13.6l1.6 1.6M10.6 15.4l1.6 1.6"/>',
  bus: '<rect x="3.5" y="3.5" width="17" height="14" rx="3"/><path d="M3.5 11h17M7.5 20.5v-3M16.5 20.5v-3"/><circle cx="7.6" cy="14.4" r=".6" fill="currentColor"/><circle cx="16.4" cy="14.4" r=".6" fill="currentColor"/><path d="M8.5 7h7"/>',
  guides: '<circle cx="8.5" cy="7" r="3"/><path d="M2.8 20.5c.5-3.6 2.7-5.6 5.7-5.6s5.2 2 5.7 5.6"/><circle cx="16.8" cy="8.2" r="2.4"/><path d="M15.8 13.6c2.9-.4 5 1.4 5.5 4.9"/>',
  games: '<rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><circle cx="8.3" cy="8.3" r=".9" fill="currentColor"/><circle cx="15.7" cy="8.3" r=".9" fill="currentColor"/><circle cx="12" cy="12" r=".9" fill="currentColor"/><circle cx="8.3" cy="15.7" r=".9" fill="currentColor"/><circle cx="15.7" cy="15.7" r=".9" fill="currentColor"/>',
  tea: '<path d="M4 9.5h12.5v4.5a6 6 0 0 1-6 6h-.5a6 6 0 0 1-6-6z"/><path d="M16.5 11h1.2a2.3 2.3 0 0 1 0 4.6h-1.5"/><path d="M9 6.5c0-1.6 2-1.6 2-3.2"/><path d="M13.3 2.8c2.6.2 3.9 1.9 3.6 4.3-2.6-.1-3.9-1.8-3.6-4.3z"/>',
  coffee: '<path d="M5 9h11v6.5a4.5 4.5 0 0 1-4.5 4.5h-2A4.5 4.5 0 0 1 5 15.5z"/><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 3.5c-.8 1 .8 2 0 3M11 3.5c-.8 1 .8 2 0 3M14 3.5c-.8 1 .8 2 0 3"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  seats: '<path d="M7 11V6.5A2.5 2.5 0 0 1 9.5 4h5A2.5 2.5 0 0 1 17 6.5V11"/><path d="M4.5 11.5a1.5 1.5 0 0 1 3 0V14h9v-2.5a1.5 1.5 0 0 1 3 0V17a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4.5 17z"/><path d="M7 18.5v2M17 18.5v2"/>',
  arrowRight: '<path d="M4 12h15.5M13.5 6l6 6-6 6"/>',
  arrowUpRight: '<path d="M7 17 17 7M8.5 7H17v8.5"/>',
  arrowDown: '<path d="M12 4v15.5M6 13.5l6 6 6-6"/>',
  telegram: '<path d="M21 4.2 2.9 11.1c-.9.4-.9 1.6.1 1.9l4.4 1.4 1.7 5.3c.2.7 1.1.9 1.6.4l2.5-2.4 4.6 3.4c.6.5 1.5.1 1.7-.7L22.3 5.5c.2-.9-.6-1.6-1.3-1.3z"/><path d="m7.4 14.4 9.6-6.3-6.6 7.4"/>',
  phone: '<path d="M8.6 3.6 6 3.5c-1.4 0-2.6 1.2-2.5 2.6.6 7.5 6.9 13.8 14.4 14.4 1.4.1 2.6-1.1 2.6-2.5v-2.6c0-.6-.4-1.1-1-1.3l-3.1-.9c-.5-.1-1 0-1.3.4l-1.4 1.5a12 12 0 0 1-5.8-5.8l1.5-1.4c.4-.3.5-.8.4-1.3l-.9-3.1c-.2-.6-.7-1-1.3-1z"/>',
  instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".7" fill="currentColor"/>',
  link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  compass: '<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  route: '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H16a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h7.5"/>',
  hiker: '<circle cx="13" cy="4" r="1.8"/><path d="m9.5 21 2.2-6.5 2.8 2.5V21"/><path d="M11.7 14.5 12.5 9l3 3 2.5.8"/><path d="M12.5 9 9.2 10.5 8 14"/><path d="M17.5 10.5 19 21"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 3.6 5.4 3.6 8.5s-1.1 5.9-3.6 8.5c-2.5-2.6-3.6-5.4-3.6-8.5S9.5 6.1 12 3.5z"/>',
};

export type IconName = keyof typeof P | string;

export function icon(name: IconName, cls = 'ico', size = 24): string {
  const body = P[name] ?? P.mountain;
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}
