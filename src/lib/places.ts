export type PlaceType = 'walk' | 'waterfall' | 'cave' | 'valley' | 'peak' | 'abroad';

export interface Place {
  key: string;
  uz: string;
  ru: string;
  type: PlaceType;
  icon: string;
  /** words used to match tours to this destination */
  match: string[];
}

export const PLACE_TYPES: Record<PlaceType, { uz: string; ru: string }> = {
  walk: { uz: "Tog' sayri", ru: 'Горная прогулка' },
  waterfall: { uz: 'Sharshara', ru: 'Водопад' },
  cave: { uz: "G'or", ru: 'Грот' },
  valley: { uz: 'Vodiy', ru: 'Долина' },
  peak: { uz: "Cho'qqi", ru: 'Вершина' },
  abroad: { uz: 'Xorijiy sayohat', ru: 'Зарубежный тур' },
};

export const PLACES: Place[] = [
  { key: 'lashkarak', uz: 'Lashkarak', ru: 'Лашкарак', type: 'walk', icon: 'trees', match: ['lashkarak'] },
  { key: 'ispay', uz: 'Ispay sharsharasi', ru: 'Водопад Испай', type: 'waterfall', icon: 'waterfall', match: ['ispay'] },
  { key: 'kamalak', uz: "Kamalak g'ori", ru: 'Радужный грот', type: 'cave', icon: 'rainbow', match: ['kamalak', 'радужн'] },
  { key: 'arashan', uz: 'Arashan', ru: 'Арашан', type: 'valley', icon: 'waves', match: ['arashan'] },
  { key: 'paltau', uz: "Paltau cho'qqisi", ru: 'Пик Палтау', type: 'peak', icon: 'peakFlag', match: ['paltau'] },
  { key: 'katta-chimyon', uz: 'Katta Chimyon', ru: 'Большой Чимган', type: 'peak', icon: 'mountainSnow', match: ['katta chimyon', 'большой чимган'] },
  { key: 'kichik-chimyon', uz: 'Kichik Chimyon', ru: 'Малый Чимган', type: 'peak', icon: 'footprints', match: ['kichik chimyon', 'малый чимган'] },
  { key: 'soqoq', uz: "So'qoq", ru: 'Сукок', type: 'walk', icon: 'tent', match: ["so'qoq", 'soqoq', 'so‘qoq', 'soʻqoq'] },
  { key: 'revash', uz: 'Revash', ru: 'Реваш', type: 'walk', icon: 'mountain', match: ['revash'] },
  { key: 'qoraqush', uz: 'Qoraqush', ru: 'Коракуш', type: 'walk', icon: 'bird', match: ['qoraqush'] },
  { key: 'begiztosh', uz: 'Begiztosh', ru: 'Бегизтош', type: 'walk', icon: 'flag', match: ['begiztosh'] },
  { key: 'ertosh', uz: "Ertosh cho'qqisi", ru: 'Пик Эртош', type: 'peak', icon: 'rocks', match: ['ertosh'] },
  { key: 'germaniya', uz: 'Germaniya', ru: 'Германия', type: 'abroad', icon: 'castle', match: ['germaniya', 'германи'] },
  { key: 'shveytsariya', uz: 'Shveytsariya', ru: 'Швейцария', type: 'abroad', icon: 'cableCar', match: ['shveytsariya', 'швейцари'] },
];

export function matchPlace(text: string): Place | undefined {
  const s = text.toLowerCase();
  return PLACES.find((p) => p.match.some((m) => s.includes(m)));
}
