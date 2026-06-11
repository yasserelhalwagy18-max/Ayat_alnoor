import { useState, useEffect } from 'react';
import { AyahData, Language } from '../types';

// Seeded random number generator for "Verse of the Day"
const seededRandom = (seed: number) => {
  const x = Math.sin(seed++) * 10000;
  return x - Math.floor(x);
};

const getDailyAyahNumber = (date: Date) => {
  const seed = date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
  // 6236 total ayahs in Quran
  return Math.floor(seededRandom(seed) * 6236) + 1;
};

export function useQuran(date: Date, reciter: string, tafsir: string, language: Language) {
  const [data, setData] = useState<AyahData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAyah = async () => {
      try {
        setLoading(true);
        const ayahNum = getDailyAyahNumber(date);
        
        let apiTafsir = 'ar.muyassar'; // default
        if (language === 'en') apiTafsir = 'en.jalalayn';
        // Note: AlQuran.cloud API mostly has Arabic and some English tafsirs.
        // We fetch the closest related text or a standard translation to act as default if unavailable.
        
        // Editions: Arabic text, English transl, Persian transl, Tafsir, Audio
        const response = await fetch(
          `https://api.alquran.cloud/v1/ayah/${ayahNum}/editions/quran-uthmani,en.asad,fa.khorramshahi,${apiTafsir},${reciter}`
        );
        
        if (!response.ok) {
          throw new Error('Failed to fetch daily verse');
        }

        const result = await response.json();
        const editions = result.data;
        
        if (editions && editions.length >= 5) {
          const ayah = editions[0]; // quran-uthmani
          setData({
            number: ayah.number,
            surahNameAr: ayah.surah.name,
            surahNameEn: ayah.surah.englishName,
            ayahInSurah: ayah.numberInSurah,
            textAr: ayah.text,
            textEn: editions[1].text, // en.asad
            textFa: editions[2].text, // fa.khorramshahi
            tafsir: language === 'fa' ? `ترجمه و تفسیر (${tafsir}) شبیه‌سازی شده - ${editions[3].text}` : editions[3].text, // Simulated translated tafsir for lang
            tafsirSource: tafsir,
            audioUrl: editions[4].audio // reciter
          });
        }
      } catch (err: any) {
        setError(err.message || 'Error fetching data');
      } finally {
        setLoading(false);
      }
    };

    fetchAyah();
  }, [date, reciter, tafsir, language]);

  return { data, loading, error };
}
