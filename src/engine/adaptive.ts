/* 5단계 적응형 난이도 + 하루 잠금 규칙 (순수 함수 — 테스트 대상) */
import type { Level, Strand } from '../core/types';

export interface Outcome { correct: boolean; tries: number; hints: number; revealed: boolean }
export interface StrandState { level: Level; streak: number }

/** 첫 시도에 힌트 없이 맞히면 연속 기록 +1, 2번 연속이면 한 단계 올림.
 *  답을 보거나 힌트를 2개 이상 쓰고도 틀리면 한 단계 내림. */
export function nextStrandState(s: StrandState, o: Outcome): StrandState {
  const clamp = (n: number) => Math.min(5, Math.max(1, n)) as Level;
  if (o.correct && o.tries === 1 && o.hints === 0) {
    const streak = s.streak + 1;
    return streak >= 2 ? { level: clamp(s.level + 1), streak: 0 } : { level: s.level, streak };
  }
  if (!o.correct || o.revealed || (o.hints >= 2 && o.tries > 1)) return { level: clamp(s.level - 1), streak: 0 };
  return { level: s.level, streak: 0 };
}

/** 별점: 첫 시도 정답 3, 힌트/재시도 후 정답 2, 여러 번 시도 1, 답 보기 0 */
export function starsFor(o: Outcome): 0 | 1 | 2 | 3 {
  if (!o.correct || o.revealed) return 0;
  if (o.tries === 1 && o.hints === 0) return 3;
  if (o.tries <= 2 && o.hints <= 1) return 2;
  return 1;
}

/** 진단평가: 3단계로 시작해 맞으면 4단계, 틀리면 2단계 문제를 한 번 더 */
export function diagnosticNext(first: boolean): Level { return first ? 4 : 2; }
export function diagnosticResult(first: boolean, second: boolean): Level {
  if (first) return second ? 4 : 3;
  return second ? 2 : 1;
}

export const todayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** 하루 잠금: 'daily' 모드에서는 하루에 새 차시를 하나씩 연다 */
export function isUnlocked(day: number, completed: Record<number, string | undefined>, mode: 'daily' | 'free', today = todayKey()): boolean {
  if (day === 1) return true;
  const prev = completed[day - 1];
  if (!prev) return false;
  if (mode === 'free') return true;
  // 앞 차시를 오늘 끝냈다면, 오늘 이미 새 차시를 시작한 것 → 내일 열림
  // 단, 이 차시를 이미 시작한(완료한) 경우는 열려 있음
  if (completed[day]) return true;
  return prev.slice(0, 10) < today;
}

export const DIAG_DAYS: Record<Strand, number> = { sets: 3, logic: 7, counting: 12, reasoning: 16, graphs: 19, algorithms: 29 };
