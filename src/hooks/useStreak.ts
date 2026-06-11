import { useState, useEffect } from 'react';

export function useStreak() {
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    const lastOpened = localStorage.getItem('app_last_opened') || '';
    const currentStreak = parseInt(localStorage.getItem('app_streak') || '0', 10);

    if (lastOpened === today) {
      setStreak(currentStreak);
    } else {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];

      if (lastOpened === yesterdayStr) {
        // Increment streak
        const newStreak = currentStreak + 1;
        setStreak(newStreak);
        localStorage.setItem('app_streak', newStreak.toString());
      } else {
        // Reset streak
        setStreak(1);
        localStorage.setItem('app_streak', '1');
      }
      localStorage.setItem('app_last_opened', today);
    }
  }, []);

  return streak;
}
