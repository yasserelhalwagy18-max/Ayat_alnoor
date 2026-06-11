import React, { useState, useEffect } from 'react';
import { Language } from '../types';
import { translations } from '../translations';
import confetti from 'canvas-confetti';

interface DhikrTrackerProps {
  language: Language;
  dateKey: string;
}

const dhikrs = [
  { ar: 'سُبْحَانَ اللَّهِ', en: 'SubhanAllah', fa: 'سبحان الله', target: 33 },
  { ar: 'الْحَمْدُ لِلَّهِ', en: 'Alhamdulillah', fa: 'الحمد لله', target: 33 },
  { ar: 'اللَّهُ أَكْبَرُ', en: 'Allahu Akbar', fa: 'الله اکبر', target: 34 },
  { ar: 'لَا إِلَهَ إِلَّا اللَّهُ', en: 'La ilaha illallah', fa: 'لا اله الا الله', target: 100 },
  { ar: 'أَسْتَغْفِرُ اللَّهَ', en: 'Astaghfirullah', fa: 'استغفر الله', target: 100 },
  { ar: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', en: 'La hawla wa la quwwata illa billah', fa: 'لا حول ولا قوه الا بالله', target: 33 },
];

const vibrate = (pattern: number | number[]) => {
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    navigator.vibrate(pattern);
  }
};

export function DhikrTracker({ language, dateKey }: DhikrTrackerProps) {
  const t = translations[language];
  const isRtl = language === 'ar' || language === 'fa';
  
  // Choose Dhikr based on the date
  const hash = dateKey.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const dhikrIndex = hash % dhikrs.length;
  const currentDhikr = dhikrs[dhikrIndex];

  // Local state for counter
  const [count, setCount] = useState(() => {
    const saved = localStorage.getItem(`dhikr_${dateKey}_${dhikrIndex}`);
    return saved ? parseInt(saved, 10) : 0;
  });

  useEffect(() => {
    localStorage.setItem(`dhikr_${dateKey}_${dhikrIndex}`, count.toString());
  }, [count, dateKey, dhikrIndex]);

  const handleTap = () => {
    if (count < currentDhikr.target) {
      vibrate(30);
      const newCount = count + 1;
      setCount(newCount);
      
      if (newCount === currentDhikr.target) {
        vibrate([100, 50, 100]);
        confetti({
          particleCount: 80,
          spread: 60,
          origin: { y: 0.8 },
          colors: [
            getComputedStyle(document.documentElement).getPropertyValue('--accent-500').trim() || '#10b981',
            getComputedStyle(document.documentElement).getPropertyValue('--accent-400').trim() || '#34d399'
          ]
        });
      }
    }
  };

  const progressLine = (count / currentDhikr.target) * 100;

  return (
    <div className="w-full max-w-sm mx-auto glass rounded-3xl p-6 shadow-lg mb-8 relative overflow-hidden flex flex-col justify-between"
         style={{ minHeight: '160px' }}>
      <div 
        className="absolute bottom-0 left-0 h-1 bg-accent-500 transition-all duration-300 ease-out"
        style={{ width: `${progressLine}%` }}
      />
      
      <div className={`flex justify-between items-start mb-4 ${isRtl ? 'flex-row-reverse' : ''}`}>
        <h3 className={`font-semibold tracking-wider uppercase text-xs opacity-70 ${isRtl ? 'font-arabic text-sm' : 'font-sans'}`}>
          {t.dhikr}
        </h3>
        <span className="text-xs font-mono bg-black/5 dark:bg-white/10 px-2 py-1 rounded-md opacity-80">
          {count} / {currentDhikr.target}
        </span>
      </div>

      <button
        onClick={handleTap}
        className="flex-1 w-full flex flex-col items-center justify-center space-y-2 group active:scale-95 transition-transform"
        disabled={count >= currentDhikr.target}
      >
        <p className="font-quran text-3xl text-accent-700 dark:text-accent-400" dir="rtl">
          {currentDhikr.ar}
        </p>
        {language !== 'ar' && (
          <p className={`text-sm opacity-70 ${language === 'fa' ? 'font-arabic' : 'font-sans'}`}>
            {currentDhikr[language]}
          </p>
        )}
      </button>
      
      {count >= currentDhikr.target && (
        <div className="absolute inset-0 bg-accent-500/10 backdrop-blur-sm flex flex-col items-center justify-center rounded-3xl pointer-events-none z-10 transition-opacity">
            <span className="text-3xl mb-2">🎉</span>
            <p className={`font-bold text-accent-800 dark:text-accent-200 ${isRtl ? 'font-arabic' : 'font-sans'}`}>
              {t.completed}
            </p>
         </div>
      )}
    </div>
  );
}
