import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Volume2, VolumeX, Share, RefreshCw, PenTool, Hand, Check, X, Library, Bookmark, Share2 } from 'lucide-react';
import { AyahData, AppSettings, BookmarkData } from '../types';
import { translations } from '../translations';
import html2canvas from 'html2canvas';
import confetti from 'canvas-confetti';

interface CardProps {
  data: AyahData;
  settings: AppSettings;
  bookmarks: BookmarkData[];
  onToggleBookmark: (b: BookmarkData) => void;
}

export function Card({ data, settings, bookmarks, onToggleBookmark }: CardProps) {
  const language = settings.language;
  const [isFlipped, setIsFlipped] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [amalCompleted, setAmalCompleted] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const t = translations[language];
  const isBookmarked = bookmarks.some(b => b.ayahNumber === data.number);

  const vibrate = (pattern: number | number[]) => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(pattern);
    }
  };

  const handleAmalComplete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (amalCompleted) return;
    setAmalCompleted(true);
    vibrate([50, 50, 50]);
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#10b981', '#34d399', '#059669'],
      zIndex: 1000
    });
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    const progress = scrollHeight > clientHeight ? (scrollTop / (scrollHeight - clientHeight)) * 100 : 0;
    setScrollProgress(progress);
  };

  const handleWordClick = (word: string, e: React.MouseEvent) => {
    e.stopPropagation(); // prevent card flip
    vibrate(20);
    // clean the word from punctuation if necessary
    const cleanWord = word.replace(/[.,ۖۗۘۙۚۛ]/g, '');
    setSelectedWord(cleanWord);
  };

  const toggleAudio = (e: React.MouseEvent) => {
    e.stopPropagation(); // prevent card flip
    vibrate(30);
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleAudioEnded = () => {
    setIsPlaying(false);
  };

  const shareText = async (e: React.MouseEvent) => {
    e.stopPropagation();
    vibrate(30);
    const surahInfo = language === 'en' ? `${data.surahNameEn} ${data.ayahInSurah}` : `${data.surahNameAr} ${data.ayahInSurah}`;
    const textToShare = `${data.textAr}\n\n${translationText}\n\n[ ${surahInfo} ]`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Daily Quran Verse',
          text: textToShare,
        });
      } else {
        await navigator.clipboard.writeText(textToShare);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch (err) {
      console.error('Error sharing:', err);
    }
  };

  const handleBookmarkToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    vibrate(30);
    onToggleBookmark({
      ayahNumber: data.number,
      surahNameAr: data.surahNameAr,
      surahNameEn: data.surahNameEn,
      ayahInSurah: data.ayahInSurah,
      textAr: data.textAr,
      textTranslated: translationText,
      dateSaved: new Date().toISOString().split('T')[0]
    });
  };

  const downloadImage = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!cardRef.current || isDownloading) return;
    
    setIsDownloading(true);
    try {
      // Small delay to ensure any UI states update
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const canvas = await html2canvas(cardRef.current, {
        scale: 2,
        backgroundColor: null, // Transparent to keep the current background context roughly
      });
      
      const image = canvas.toDataURL("image/png", 1.0);
      const link = document.createElement("a");
      link.download = `Quran-Daily-Verse-${data.number}.png`;
      link.href = image;
      link.click();
    } catch (err) {
      console.error("Error creating image:", err);
    } finally {
      setIsDownloading(false);
    }
  };

  const rtlLanguages = ['ar', 'fa'];
  const isRtl = rtlLanguages.includes(language);
  
  const surahNameDisplay = language === 'en' ? data.surahNameEn : data.surahNameAr;

  const translationText = language === 'fa' ? data.textFa : (language === 'en' ? data.textEn : '');

  return (
    <>
    <div className="relative w-full max-w-sm mx-auto h-[70vh] min-h-[480px] max-h-[680px] perspective-1000 group">
      <audio
        ref={audioRef}
        src={data.audioUrl}
        onEnded={handleAudioEnded}
      />

      <motion.div
        ref={cardRef}
        className="w-full h-full relative preserve-3d shadow-xl rounded-3xl"
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 20 }}
        onClick={() => { vibrate(40); setIsFlipped(!isFlipped); }}
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.4}
        onDragEnd={(e, { offset, velocity }) => {
          if (Math.abs(offset.x) > 50 || Math.abs(velocity.x) > 300) {
            vibrate(40);
            setIsFlipped(!isFlipped);
          }
        }}
        whileTap={{ cursor: 'grabbing' }}
        style={{ cursor: 'grab' }}
      >
        {/* Front of Card */}
        <div className="absolute w-full h-full backface-hidden glass rounded-3xl p-8 flex flex-col justify-between overflow-hidden">
          {/* Top Info */}
          <div className={`flex ${isRtl ? 'flex-row-reverse' : 'flex-row'} justify-between items-start w-full opacity-70 border-b border-gray-400/20 pb-4`}>
             <div className="flex flex-col items-start" dir={isRtl ? 'rtl' : 'ltr'}>
               <span className={`text-xs tracking-wider uppercase ${isRtl ? 'font-arabic text-sm' : 'font-sans'}`}>{surahNameDisplay}</span>
               <span className={`text-sm ${isRtl ? 'font-arabic' : 'font-serif'}`}>{t.verse} {data.ayahInSurah}</span>
             </div>
             <button
               onClick={handleBookmarkToggle}
               className="p-2 -mt-2 -mr-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
               aria-label="Bookmark"
             >
               <Bookmark size={20} className={isBookmarked ? 'fill-accent-500 text-accent-500' : ''} />
             </button>
          </div>

          {/* Center Content */}
          <div className="flex-1 flex flex-col items-center justify-center space-y-6 my-4 relative overflow-y-auto px-2 custom-scrollbar">
            <p className="font-quran text-3xl md:text-4xl text-center leading-[2] md:leading-[2.2] tracking-normal pb-2" dir="rtl" style={{ wordSpacing: '0.1em' }}>
              {data.textAr.split(' ').map((word, index) => (
                <span
                  key={index}
                  onClick={(e) => handleWordClick(word, e)}
                  className="inline-block hover:text-accent-500 transition-colors cursor-pointer active:scale-95 px-1 rounded-md"
                  title="Tap for meaning"
                >
                  {word}
                </span>
              ))}
            </p>
            
            {translationText && (
              <div className="w-12 h-[1px] bg-gray-400/30 mx-auto" />
            )}

            {translationText && (
               <p 
                className={`opacity-90 leading-relaxed text-center ${settings.translationFont === 'serif' ? 'font-serif' : 'font-sans'} ${language === 'fa' || language === 'ar' ? 'font-arabic' : ''}`}
                dir={isRtl ? 'rtl' : 'ltr'}
                style={{ fontSize: `${settings.fontSize}px` }}
              >
                 {translationText}
               </p>
            )}
          </div>

          {/* Bottom Actions */}
          <div className={`flex ${isRtl ? 'flex-row-reverse' : 'flex-row'} justify-between items-center pt-4 border-t border-gray-400/20 z-10 relative`}>
             <button
               onClick={toggleAudio}
               className="p-3 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors opacity-70 hover:opacity-100"
               aria-label="Play Recitation"
             >
               {isPlaying ? <VolumeX size={20} /> : <Volume2 size={20} />}
             </button>
             
             <div className="flex items-center space-x-2 space-x-reverse justify-center">
               <button
                 onClick={shareText}
                 className="p-3 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors opacity-70 hover:opacity-100 relative"
                 aria-label="Share text"
                 title="Share text"
               >
                 <Share2 size={20} />
                 {copied && <span className="absolute -top-8 left-1/2 -translate-x-1/2 bg-black dark:bg-white text-white dark:text-black text-[10px] px-2 py-1 rounded-md whitespace-nowrap">{t.copySuccess}</span>}
               </button>
               
               <button
                 onClick={downloadImage}
                 className="p-3 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors opacity-70 hover:opacity-100"
                 aria-label="Share Image"
                 title="Save as image"
               >
                 {isDownloading ? <RefreshCw size={20} className="animate-spin" /> : <Share size={20} />}
               </button>
             </div>
          </div>
          
          <div className="absolute inset-0 pointer-events-none rounded-3xl border border-white/40 dark:border-white/10 mix-blend-overlay shadow-[inset_0_0_20px_rgba(255,255,255,0.1)]"></div>
        </div>

        {/* Back of Card (Tafsir & Context) */}
        <div 
          className="absolute w-full h-full backface-hidden rotate-y-180 glass rounded-3xl p-8 flex flex-col justify-between overflow-y-auto custom-scrollbar relative"
          onScroll={handleScroll}
        >
           <div className="sticky -top-8 -mx-8 mb-4 h-1 bg-black/5 dark:bg-white/5 z-20">
             <div 
               className="h-full bg-accent-500 transition-all duration-150 ease-out"
               style={{ width: `${scrollProgress}%` }}
             />
           </div>
           
           <div className="space-y-6">
             <div className={`border-b border-gray-400/20 pb-4 text-${isRtl ? 'right' : 'left'}`}>
                 <h3 className={`font-semibold tracking-wider uppercase text-xs opacity-70 mb-3 ${isRtl ? 'font-arabic text-sm' : 'font-sans'}`} dir={isRtl ? 'rtl' : 'ltr'}>
                   {t.tafsir} - {data.tafsirSource}
                 </h3>
                 <p className={`leading-relaxed opacity-90 ${isRtl ? 'font-arabic' : 'font-sans'}`} dir={isRtl ? 'rtl' : 'ltr'} style={{ fontSize: `${settings.fontSize}px` }}>
                   {data.tafsir}
                 </p>
                 {data.tafsirSource !== 'الميسر (Muyassar)' && language !== 'ar' && (
                    <p className={`text-xs opacity-60 mt-4 italic ${isRtl ? 'font-arabic' : 'font-sans'}`} dir={isRtl ? 'rtl' : 'ltr'}>
                      Simulated Translation of {data.tafsirSource} into {language}.
                    </p>
                 )}
             </div>

             <div className={`space-y-3 {isRtl ? 'text-right' : 'text-left'}`}>
                 <h3 className={`flex items-center ${isRtl ? 'flex-row-reverse space-x-reverse' : ''} space-x-2 font-semibold tracking-wider uppercase text-xs opacity-70 ${isRtl ? 'font-arabic text-sm' : 'font-sans'}`} dir={isRtl ? 'rtl' : 'ltr'}>
                   <PenTool size={14} className={isRtl ? 'ml-2' : 'mr-2'} />
                   <span>{t.dailyAmal}</span>
                 </h3>
                 <p className={`text-sm opacity-90 ${isRtl ? 'font-arabic text-base' : 'font-sans'}`} dir={isRtl ? 'rtl' : 'ltr'}>
                   {t.reflectionPrompt}
                 </p>
                 <textarea 
                   className={`w-full h-24 bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-xl p-3 text-sm focus:outline-none focus:ring-1 focus:ring-accent-500/50 resize-none ${isRtl ? 'font-arabic' : 'font-sans'}`}
                   placeholder={t.reflectionPlaceholder}
                   dir={isRtl ? 'rtl' : 'ltr'}
                   onClick={(e) => e.stopPropagation()} // Prevent card flip when typing
                   onPointerDown={(e) => e.stopPropagation()} // Prevent drag when focusing
                 />
                 <button
                   onClick={handleAmalComplete}
                   className={`mt-3 w-full py-3 rounded-xl font-medium tracking-wide transition-all flex items-center justify-center space-x-2 ${isRtl ? 'flex-row-reverse space-x-reverse font-arabic' : 'font-sans'} ${
                     amalCompleted 
                       ? 'bg-accent-500/20 text-accent-700 dark:text-accent-400 border border-accent-500/30' 
                       : 'bg-black/5 dark:bg-white/10 hover:bg-accent-500/10 hover:text-accent-600 dark:hover:text-accent-400'
                   }`}
                   dir={isRtl ? 'rtl' : 'ltr'}
                   disabled={amalCompleted}
                 >
                   {amalCompleted && <Check size={18} />}
                   <span>{amalCompleted ? t.completed : t.markAsCompleted}</span>
                 </button>
             </div>
           </div>

           <div className={`pt-4 text-center opacity-40 text-xs mt-4 ${isRtl ? 'font-arabic' : 'font-sans'}`} dir={isRtl ? 'rtl' : 'ltr'}>
              {t.tapToFlip} ⟲
           </div>

           <div className="absolute inset-0 pointer-events-none rounded-3xl border border-white/40 dark:border-white/10 mix-blend-overlay"></div>
        </div>
      </motion.div>
    </div>

    {/* Root Word Dictionary Drawer */}
    <AnimatePresence>
      {selectedWord && (
        <div className="fixed inset-0 z-50 flex items-end justify-center pointer-events-none" style={{ perspective: 'none' }}>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/20 dark:bg-black/60 backdrop-blur-sm pointer-events-auto"
            onClick={(e) => { e.stopPropagation(); setSelectedWord(null); }}
          />
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 rounded-t-[2.5rem] p-6 pb-12 shadow-[0_-10px_40px_rgba(0,0,0,0.1)] dark:shadow-[0_-10px_40px_rgba(0,0,0,0.5)] relative z-10 pointer-events-auto"
            onClick={e => e.stopPropagation()}
          >
             <div className="w-12 h-1.5 bg-gray-300 dark:bg-gray-700 rounded-full mx-auto mb-6" />
             
             <div className="flex justify-between items-start mb-6">
                <button onClick={() => setSelectedWord(null)} className="p-2 bg-black/5 dark:bg-white/5 rounded-full hover:bg-black/10 transition">
                  <X size={20} />
                </button>
                <div className={`text-right flex items-center space-x-2 space-x-reverse opacity-80`} dir="rtl">
                   <Library size={20} className="text-accent-500" />
                   <h3 className="font-sans font-bold text-sm tracking-wider uppercase">
                     {t.dictionary}
                   </h3>
                </div>
             </div>

             <div className="text-center mb-10">
                <p className="font-quran text-5xl md:text-6xl text-accent-600 dark:text-accent-400 mb-2 leading-tight">{selectedWord}</p>
             </div>

             <div className="space-y-4 mb-4">
                <div className="bg-black/5 dark:bg-white/5 rounded-2xl p-4 flex justify-between items-center">
                   <p className={`text-sm opacity-70 ${isRtl ? 'font-arabic' : 'font-sans'}`}>{t.rootWord}</p>
                   <p className="font-arabic text-2xl font-bold tracking-widest text-gray-700 dark:text-gray-300" dir="rtl">
                      ف ـ ع ـ ل
                   </p>
                </div>
                <div className="bg-black/5 dark:bg-white/5 rounded-2xl p-4">
                   <p className={`text-sm opacity-70 mb-2 ${isRtl ? 'font-arabic text-right' : 'font-sans text-left'}`} dir={isRtl ? 'rtl' : 'ltr'}>{t.contextMeaning}</p>
                   <p className={`text-base font-medium ${isRtl ? 'font-arabic text-right' : 'font-serif text-left'}`} dir={isRtl ? 'rtl' : 'ltr'}>
                      {language === 'fa' 
                        ? "تحلیل مورفولوژیکی در این نسخه آزمایشی شبیه سازی شده است. برنامه اصلی، ریشه دقیق هر کلمه را دریافت می کند." 
                        : language === 'ar' 
                        ? "التحليل المورفولوجي محاكى في هذه النسخة التجريبية. التطبيق المتكامل سيجلب الجذر الدقيق للكلمة." 
                        : "Morphological analysis is simulated in this preview demo. A real backend would fetch exact roots."}
                   </p>
                </div>
             </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
    </>
  );
}
