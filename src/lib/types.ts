export type Difficulty = 'oson' | 'orta' | 'qiyin';
export type Lang = 'uz' | 'ru';

export interface TourTranslation {
  title?: string;
  short?: string;
  description?: string;
  includes?: string[];
  meetingPoint?: string;
}

export interface Tour {
  id: string;
  status: 'active' | 'archived';
  title: string;
  destination: string;
  /** YYYY-MM-DD (Tashkent time) */
  date: string;
  /** optional YYYY-MM-DD for multi-day trips */
  endDate?: string;
  /** so'm */
  price: number;
  short: string;
  description: string;
  includes: string[];
  meetingPoint: string;
  /** HH:MM */
  meetingTime: string;
  returnTime?: string;
  difficulty: Difficulty;
  seatsLeft?: number | null;
  cover?: string;
  gallery?: string[];
  ru?: TourTranslation;
}

export interface Review {
  id: string;
  name: string;
  text: string;
  photo?: string;
  /** YYYY-MM-DD */
  date?: string;
  tour?: string;
}

export interface ToursFile {
  updatedAt?: string;
  tours: Tour[];
}

export interface ReviewsFile {
  updatedAt?: string;
  reviews: Review[];
}
