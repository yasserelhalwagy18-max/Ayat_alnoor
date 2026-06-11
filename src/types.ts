export type Language = 'en' | 'ar' | 'fa';

export interface AyahData {
  number: number;
  surahNameAr: string;
  surahNameEn: string;
  ayahInSurah: number;
  textAr: string;
  textEn: string;
  textFa: string;
  tafsir: string;
  tafsirSource: string;
  audioUrl: string;
}

export interface AppSettings {
  language: Language;
  reciter: string;
  tafsir: string;
  fontSize: number;
  translationFont: 'sans' | 'serif';
  theme: string;
}

export interface BookmarkData {
  ayahNumber: number;
  surahNameAr: string;
  surahNameEn: string;
  ayahInSurah: number;
  textAr: string;
  textTranslated: string;
  dateSaved: string;
}

