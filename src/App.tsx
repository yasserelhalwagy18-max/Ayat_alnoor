import React, { useState, useEffect } from 'react';
import { useQuran } from './hooks/useQuran';
import { Card } from './components/Card';
import { DhikrTracker } from './components/DhikrTracker';
import { useStreak } from './hooks/useStreak';
import { Language, AppSettings, BookmarkData } from './types';
import { RefreshCw, BookOpen, MoonStar, Settings, Calendar, X, Flame, Bookmark } from 'lucide-react';
import { translations } from './translations';
import { AnimatePresence, motion } from 'motion/react';

function Onboarding({ onComplete }: { onComplete: (lang: Language) => void }) {
  const [selectedLang, setSelectedLang] = useState<Language>('en');
  const t = translations[selectedLang];

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 p-6 selection:bg-gray-200 dark:selection:bg-gray-800 transition-colors duration-500 relative overflow-hidden">
      {/* Background blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0 flex items-center justify-center opacity-30 dark:opacity-20">
         <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-slate-300 dark:bg-slate-700 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-blob"></div>
         <div className="absolute bottom-1/4 right-1/4 w-72 h-72 bg-blue-200 dark:bg-blue-900 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-blob animation-delay-2000"></div>
      </div>
      
      <div className="z-10 w-full max-w-sm glass rounded-3xl p-8 flex flex-col items-center shadow-xl">
        <div className="flex items-center justify-center space-x-3 mb-8 text-accent-700 dark:text-accent-400">
           <MoonStar className="w-10 h-10" />
           <BookOpen className="w-10 h-10" />
        </div>
        <h1 className="text-2xl font-serif mb-2 text-center" dir={selectedLang === 'ar' || selectedLang === 'fa' ? 'rtl' : 'ltr'}>{t.appTitle}</h1>
        <p className="text-sm opacity-70 mb-8 font-sans text-center" dir={selectedLang === 'ar' || selectedLang === 'fa' ? 'rtl' : 'ltr'}>{t.selectLanguage}</p>

        <div className="flex flex-col w-full space-y-3 mb-8">
          {(['en', 'ar', 'fa'] as Language[]).map((lang) => {
            const labels = {
              en: 'English',
              ar: 'العربية (Arabic)',
              fa: 'فارسی (Persian)'
            };
            return (
              <button
                key={lang}
                onClick={() => setSelectedLang(lang)}
                className={`p-4 rounded-xl border text-center transition-all ${
                  selectedLang === lang 
                    ? 'border-accent-500 bg-accent-500/10 text-accent-700 dark:text-accent-400 font-medium' 
                    : 'border-gray-200 dark:border-gray-800 hover:border-accent-500/50 hover:bg-accent-500/5'
                }`}
                dir={lang === 'ar' || lang === 'fa' ? 'rtl' : 'ltr'}
              >
                {labels[lang]}
              </button>
            )
          })}
        </div>

        <button
          onClick={() => onComplete(selectedLang)}
          className="w-full py-4 rounded-xl bg-gray-900 dark:bg-gray-100 text-gray-50 dark:text-gray-900 font-medium tracking-wide hover:opacity-90 transition-opacity flex justify-center"
          dir={selectedLang === 'ar' || selectedLang === 'fa' ? 'rtl' : 'ltr'}
        >
          {t.continue}
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [date, setDate] = useState<Date>(new Date());
  const [settings, setSettings] = useState<Omit<AppSettings, 'language'> & { language: Language | null }>(() => {
    const savedLang = localStorage.getItem('app_language');
    return {
      language: savedLang ? (savedLang as Language) : null,
      reciter: localStorage.getItem('app_reciter') || 'ar.alafasy',
      tafsir: localStorage.getItem('app_tafsir') || 'ar.muyassar',
      fontSize: parseInt(localStorage.getItem('app_fontSize') || '18', 10),
      translationFont: (localStorage.getItem('app_translationFont') || 'sans') as 'sans' | 'serif',
      theme: localStorage.getItem('app_theme') || 'default'
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
  }, [settings.theme]);

  const streak = useStreak();

  const { data, loading, error } = useQuran(date, settings.reciter, settings.tafsir, settings.language || 'en');

  const [showSettings, setShowSettings] = useState(false);
  const [showArchive, setShowArchive] = useState(false);
  const [archiveTab, setArchiveTab] = useState<'calendar'|'bookmarks'>('calendar');

  const [bookmarks, setBookmarks] = useState<BookmarkData[]>(() => {
    const b = localStorage.getItem('app_bookmarks');
    return b ? JSON.parse(b) : [];
  });

  useEffect(() => {
    localStorage.setItem('app_bookmarks', JSON.stringify(bookmarks));
  }, [bookmarks]);

  const handleLanguageChange = (lang: Language) => {
    setSettings(s => ({ ...s, language: lang }));
    localStorage.setItem('app_language', lang);
  };

  const handleSettingsChange = (key: keyof AppSettings, value: string) => {
    setSettings(s => ({ ...s, [key]: value }));
    localStorage.setItem(`app_${key}`, value);
  };

  const handleExportBackup = () => {
    const exportedData: Record<string, string> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.startsWith('app_') || key.startsWith('journal_') || key.startsWith('dhikr_') || key.startsWith('amal_'))) {
        exportedData[key] = localStorage.getItem(key) || '';
      }
    }
    const blob = new Blob([JSON.stringify(exportedData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `daily-quran-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const data = JSON.parse(event.target?.result as string);
          Object.keys(data).forEach(key => {
            localStorage.setItem(key, data[key]);
          });
          alert('Backup imported successfully! The app will reload to apply changes.');
          window.location.reload();
        } catch (err) {
          alert('Invalid backup file.');
        }
      };
      reader.readAsText(file);
    }
  };

  if (!settings.language) {
    return <Onboarding onComplete={handleLanguageChange} />;
  }

  const isRtl = settings.language === 'ar' || settings.language === 'fa';
  const t = translations[settings.language];

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100">
        <RefreshCw className="w-8 h-8 animate-spin opacity-50 mb-4" />
        <p className="font-sans text-sm tracking-widest uppercase opacity-70" dir={isRtl ? 'rtl' : 'ltr'}>{t.loading}</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 p-6 text-center">
        <p className="text-red-500 mb-2" dir={isRtl ? 'rtl' : 'ltr'}>{t.error}</p>
        <p className="text-sm opacity-70">{error}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 selection:bg-gray-200 dark:selection:bg-gray-800 transition-colors duration-500">
      
      {/* Abstract Background Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0 flex items-center justify-center opacity-30 dark:opacity-20">
         <div className="absolute top-10 left-10 w-64 h-64 bg-slate-300 dark:bg-slate-700 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-blob"></div>
         <div className="absolute top-0 right-10 w-72 h-72 bg-blue-200 dark:bg-blue-900 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-blob animation-delay-2000"></div>
         <div className="absolute -bottom-8 left-20 w-80 h-80 bg-neutral-300 dark:bg-neutral-800 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-blob animation-delay-4000"></div>
      </div>

      <main className="flex-1 relative z-10 container mx-auto px-4 py-8 flex flex-col items-center w-full max-w-4xl min-h-screen">
        
        {/* Header & Controls */}
        <header className={`w-full flex ${isRtl ? 'flex-row-reverse' : 'flex-row'} justify-between items-center mb-12 px-2`}>
          <div className={`flex items-center space-x-3 ${isRtl ? 'space-x-reverse' : ''}`}>
             <span className="flex items-center justify-center bg-black/5 dark:bg-white/10 p-2 rounded-xl text-accent-600 dark:text-accent-400">
               <Flame className="w-5 h-5" />
             </span>
             <h1 className={`font-sans font-semibold tracking-wide text-lg ${isRtl ? 'font-arabic text-xl' : ''}`}>
               {streak} {t.streak}
             </h1>
          </div>

          <div className="flex items-center space-x-2">
            <button onClick={() => setShowArchive(true)} className="p-2 glass rounded-full hover:bg-black/5 dark:hover:bg-white/5 transition">
               <Calendar size={20} />
            </button>
            <button onClick={() => setShowSettings(true)} className="p-2 glass rounded-full hover:bg-black/5 dark:hover:bg-white/5 transition">
               <Settings size={20} />
            </button>
          </div>
        </header>

        {/* Card View Canvas */}
        <div className="flex-1 w-full flex flex-col items-center justify-center pb-8 space-y-8">
          <Card 
            data={data} 
            settings={settings as AppSettings} 
            bookmarks={bookmarks}
            onToggleBookmark={(bookmarkData) => {
              const exists = bookmarks.find(b => b.ayahNumber === bookmarkData.ayahNumber);
              if (exists) {
                setBookmarks(bookmarks.filter(b => b.ayahNumber !== bookmarkData.ayahNumber));
              } else {
                setBookmarks([...bookmarks, bookmarkData]);
              }
            }}
          />
          <DhikrTracker language={settings.language} dateKey={date.toISOString().split('T')[0]} />
        </div>
        
        {/* Footer info */}
        <footer className="mt-auto opacity-50 text-xs text-center font-sans tracking-wide pb-4" dir={isRtl ? 'rtl' : 'ltr'}>
          {t.dataSource}
        </footer>

      </main>

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettings && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
               initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
               className="absolute inset-0 bg-black/40 backdrop-blur-sm"
               onClick={() => setShowSettings(false)}
            />
            <motion.div
               initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
               className="glass w-full max-w-md rounded-3xl p-6 relative z-10 shadow-2xl bg-white/80 dark:bg-black/80"
            >
               <div className={`flex justify-between items-center mb-6`}>
                 <button onClick={() => setShowSettings(false)} className="p-2 hover:bg-black/5 dark:hover:bg-white/5 rounded-full"><X size={20} /></button>
                 <h2 className={`font-semibold tracking-wide text-lg ${isRtl ? 'font-arabic' : 'font-sans'}`}>{t.settings}</h2>
                 <div className="w-9" />
               </div>

               <div className="space-y-6">
                 <div>
                   <label className={`block text-sm opacity-70 mb-2 ${isRtl ? 'font-arabic text-right' : 'font-sans'}`}>{t.selectLanguage}</label>
                   <div className="flex w-full bg-black/5 dark:bg-white/5 rounded-xl p-1" dir="ltr">
                      {(['en', 'ar', 'fa'] as Language[]).map((lang) => (
                        <button
                          key={lang}
                          onClick={() => handleLanguageChange(lang)}
                          className={`flex-1 py-2 text-xs font-medium uppercase tracking-wider rounded-lg transition-all ${
                            settings.language === lang 
                              ? 'bg-white dark:bg-gray-800 shadow text-gray-900 dark:text-white' 
                              : 'text-gray-500 hover:text-gray-900 dark:hover:text-gray-100'
                          }`}
                        >
                          {lang}
                        </button>
                      ))}
                    </div>
                 </div>

                 <div>
                   <label className={`block text-sm opacity-70 mb-2 ${isRtl ? 'font-arabic text-right' : 'font-sans'}`}>{t.reciter}</label>
                   <select 
                     value={settings.reciter}
                     onChange={(e) => handleSettingsChange('reciter', e.target.value)}
                     className="w-full bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-xl px-4 py-3 appearance-none focus:outline-none focus:ring-1 focus:ring-accent-500"
                     dir={isRtl ? 'rtl' : 'ltr'}
                   >
                     <option value="ar.alafasy">Mishary Rashid Alafasy</option>
                     <option value="ar.husary">Mahmoud Khalil Al-Husary</option>
                     <option value="ar.minshawi">Mohamed Siddiq Al-Minshawi</option>
                     <option value="ar.abdulbasitmurattal">Abdul Basit (Murattal)</option>
                   </select>
                 </div>

                 <div>
                   <label className={`block text-sm opacity-70 mb-2 ${isRtl ? 'font-arabic text-right' : 'font-sans'}`}>{t.tafsirBook}</label>
                   <select 
                     value={settings.tafsir}
                     onChange={(e) => handleSettingsChange('tafsir', e.target.value)}
                     className="w-full bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-xl px-4 py-3 appearance-none focus:outline-none focus:ring-1 focus:ring-accent-500"
                     dir={isRtl ? 'rtl' : 'ltr'}
                   >
                     <option value="ar.muyassar">Tafsir Al-Muyassar (الميسر)</option>
                     <option value="ar.almizan">Tafsir Al-Mizan (الميزان)</option>
                     <option value="ar.jalalayn">Tafsir Al-Jalalayn (الجلالين)</option>
                     <option value="ar.qurtubi">Tafsir Al-Qurtubi (القرطبي)</option>
                     <option value="ar.tabari">Tafsir Al-Tabari (الطبري)</option>
                   </select>
                 </div>

                 <div>
                   <label className={`block text-sm opacity-70 mb-2 ${isRtl ? 'font-arabic text-right' : 'font-sans'}`}>{t.fontSize}</label>
                   <input 
                     type="range" min="14" max="24" step="2"
                     value={settings.fontSize}
                     onChange={(e) => handleSettingsChange('fontSize', e.target.value)}
                     className="w-full h-2 bg-black/10 dark:bg-white/10 rounded-lg appearance-none cursor-pointer accent-accent-500"
                   />
                 </div>

                 <div>
                   <label className={`block text-sm opacity-70 mb-2 ${isRtl ? 'font-arabic text-right' : 'font-sans'}`}>{t.translationFont}</label>
                   <div className="flex w-full bg-black/5 dark:bg-white/5 rounded-xl p-1" dir="ltr">
                      <button
                        onClick={() => handleSettingsChange('translationFont', 'sans')}
                        className={`flex-1 py-2 text-sm font-sans tracking-wider rounded-lg transition-all ${
                          settings.translationFont === 'sans' 
                            ? 'bg-white dark:bg-gray-800 shadow text-gray-900 dark:text-white' 
                            : 'text-gray-500 hover:text-gray-900 dark:hover:text-gray-100'
                        }`}
                      >
                        Sans-Serif
                      </button>
                      <button
                        onClick={() => handleSettingsChange('translationFont', 'serif')}
                        className={`flex-1 py-2 text-sm font-serif tracking-wider rounded-lg transition-all ${
                          settings.translationFont === 'serif' 
                            ? 'bg-white dark:bg-gray-800 shadow text-gray-900 dark:text-white' 
                            : 'text-gray-500 hover:text-gray-900 dark:hover:text-gray-100'
                        }`}
                      >
                        Serif
                      </button>
                    </div>
                 </div>
               </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Archive Modal */}
      <AnimatePresence>
        {showArchive && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
               initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
               className="absolute inset-0 bg-black/40 backdrop-blur-sm"
               onClick={() => setShowArchive(false)}
            />
            <motion.div
               initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
               className="glass w-full max-w-md h-[400px] flex flex-col rounded-3xl p-6 relative z-10 shadow-2xl bg-white/80 dark:bg-black/80"
            >
               <div className={`flex justify-between items-center mb-6`}>
                 <button onClick={() => setShowArchive(false)} className="p-2 hover:bg-black/5 dark:hover:bg-white/5 rounded-full"><X size={20} /></button>
                 <h2 className={`font-semibold tracking-wide text-lg ${isRtl ? 'font-arabic' : 'font-sans'}`}>{t.archive}</h2>
                 <div className="w-9" />
               </div>

               <div className="flex w-full bg-black/5 dark:bg-white/5 rounded-xl p-1 mb-6">
                  <button 
                    onClick={() => setArchiveTab('calendar')}
                    className={`flex-1 py-2 text-sm uppercase tracking-wider font-medium rounded-lg transition-all ${archiveTab === 'calendar' ? 'bg-white dark:bg-gray-800 shadow' : 'opacity-70'}`}
                  >
                    <Calendar className="w-4 h-4 inline-block mr-2" /> 
                    Calendar
                  </button>
                  <button 
                    onClick={() => setArchiveTab('bookmarks')}
                    className={`flex-1 py-2 text-sm uppercase tracking-wider font-medium rounded-lg transition-all ${archiveTab === 'bookmarks' ? 'bg-white dark:bg-gray-800 shadow' : 'opacity-70'}`}
                  >
                    <Bookmark className="w-4 h-4 inline-block mr-2" /> 
                    {t.bookmarks}
                  </button>
               </div>

               <div className="flex-1 overflow-y-auto w-full flex flex-col custom-scrollbar">
                 {archiveTab === 'calendar' ? (
                   <div className="flex-1 flex flex-col items-center justify-center text-center opacity-70 px-4">
                     <Calendar className="w-12 h-12 mb-4 opacity-50" />
                     <p className="font-sans">Pick a historical date to view the Verse of the Day from the past.</p>
                     <input 
                       type="date"
                       max={new Date().toISOString().split('T')[0]}
                       value={date.toISOString().split('T')[0]}
                       onChange={(e) => {
                         setDate(new Date(e.target.value));
                         setShowArchive(false);
                       }}
                       className="mt-6 bg-black/5 dark:bg-white/5 rounded-xl border border-black/10 dark:border-white/10 px-4 py-3"
                     />
                   </div>
                 ) : (
                   <div className="flex flex-col space-y-4 pb-4 px-1">
                     {bookmarks.length === 0 ? (
                       <div className="py-12 text-center opacity-50">No bookmarks saved.</div>
                     ) : (
                       bookmarks.map((b) => (
                         <div key={b.ayahNumber} className="bg-black/5 dark:bg-white/5 p-4 rounded-2xl flex flex-col space-y-2">
                           <div className="flex justify-between items-center opacity-70 mb-2">
                             <span className="text-xs font-mono">{b.dateSaved}</span>
                             <span className="text-xs font-medium uppercase">{isRtl ? b.surahNameAr : b.surahNameEn} • {b.ayahInSurah}</span>
                           </div>
                           <p className="font-quran text-lg text-right" dir="rtl">{b.textAr}</p>
                           <p className={`text-sm mt-2 pt-2 border-t border-black/10 dark:border-white/10 ${isRtl ? 'font-arabic text-right' : 'font-sans'}`} dir={isRtl ? 'rtl' : 'ltr'}>
                             {b.textTranslated}
                           </p>
                         </div>
                       ))
                     )}
                   </div>
                 )}
               </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
