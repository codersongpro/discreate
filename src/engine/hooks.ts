import { useEffect, useRef } from 'react';
import { useStore } from '../store/useStore';
import { isUnlocked, todayKey } from './adaptive';
import { DAYS } from '../content/curriculum';

/** 화면이 보이는 동안 학습 시간을 15초 단위로 기록 */
export function useStudyTimer(day: number) {
  const addTime = useStore((s) => s.addTime);
  const last = useRef(Date.now());
  useEffect(() => {
    last.current = Date.now();
    const flush = () => {
      const now = Date.now();
      const ms = Math.min(now - last.current, 60_000);
      last.current = now;
      if (document.visibilityState === 'visible' && ms > 500) addTime(day, ms);
    };
    const id = window.setInterval(flush, 15_000);
    const onVis = () => { if (document.visibilityState === 'visible') last.current = Date.now(); else flush(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { flush(); window.clearInterval(id); document.removeEventListener('visibilitychange', onVis); };
  }, [day, addTime]);
}

export function useCourse() {
  const days = useStore((s) => s.days);
  const mode = useStore((s) => s.settings.unlockMode);
  const completed = Object.fromEntries(Object.entries(days).map(([k, v]) => [Number(k), v.completedAt]));
  const unlocked = (d: number) => isUnlocked(d, completed, mode);
  const doneCount = Object.values(days).filter((d) => d.completedAt).length;
  const nextDay = DAYS.find((d) => !days[d.day]?.completedAt)?.day ?? null;
  return { days, completed, unlocked, doneCount, nextDay, mode };
}

export function streakOf(activity: Record<string, number>): number {
  let n = 0;
  const d = new Date();
  if (!activity[todayKey(d)]) d.setDate(d.getDate() - 1);
  while (activity[todayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

export const fmtMin = (ms: number) => (ms < 60_000 ? `${Math.round(ms / 1000)}초` : `${Math.round(ms / 60_000)}분`);
