/* 적응형 난이도·별점·잠금 규칙 단위 테스트 */
import { nextStrandState, starsFor, diagnosticResult, isUnlocked } from '../src/engine/adaptive';
import { DAYS, GENERATOR_DAYS, TOTAL_DAYS } from '../src/content/curriculum';
import { hasBatchim } from '../src/core/korean';
import { josa } from '../src/content/gen/util';
import { solveKnights, type Claim } from '../src/core/logic';

const perfect = { correct: true, tries: 1, hints: 0, revealed: false };

describe('적응형 난이도', () => {
  it('첫 시도 정답 2번 연속이면 한 단계 올라간다', () => {
    let s = nextStrandState({ level: 2, streak: 0 }, perfect);
    expect(s).toEqual({ level: 2, streak: 1 });
    s = nextStrandState(s, perfect);
    expect(s).toEqual({ level: 3, streak: 0 });
  });
  it('5단계를 넘지 않고, 1단계 아래로 내려가지 않는다', () => {
    expect(nextStrandState({ level: 5, streak: 1 }, perfect).level).toBe(5);
    expect(nextStrandState({ level: 1, streak: 0 }, { correct: false, tries: 1, hints: 0, revealed: true }).level).toBe(1);
  });
  it('답을 보면 내려가고, 재시도 정답은 유지', () => {
    expect(nextStrandState({ level: 3, streak: 1 }, { correct: false, tries: 2, hints: 1, revealed: true })).toEqual({ level: 2, streak: 0 });
    expect(nextStrandState({ level: 3, streak: 1 }, { correct: true, tries: 2, hints: 1, revealed: false })).toEqual({ level: 3, streak: 0 });
  });
  it('별점 규칙', () => {
    expect(starsFor(perfect)).toBe(3);
    expect(starsFor({ correct: true, tries: 2, hints: 1, revealed: false })).toBe(2);
    expect(starsFor({ correct: true, tries: 4, hints: 3, revealed: false })).toBe(1);
    expect(starsFor({ correct: false, tries: 1, hints: 0, revealed: true })).toBe(0);
  });
  it('진단 결과 표', () => {
    expect([diagnosticResult(true, true), diagnosticResult(true, false), diagnosticResult(false, true), diagnosticResult(false, false)]).toEqual([4, 3, 2, 1]);
  });
});

describe('하루 잠금', () => {
  const today = '2026-12-11';
  it('1일차는 항상 열림, 앞 차시 미완료면 잠김', () => {
    expect(isUnlocked(1, {}, 'daily', today)).toBe(true);
    expect(isUnlocked(2, {}, 'free', today)).toBe(false);
  });
  it('daily: 어제 끝낸 다음 차시는 열리고 오늘 끝낸 다음 차시는 내일 열림', () => {
    expect(isUnlocked(2, { 1: '2026-12-10T20:00:00' }, 'daily', today)).toBe(true);
    expect(isUnlocked(2, { 1: '2026-12-11T09:00:00' }, 'daily', today)).toBe(false);
    expect(isUnlocked(2, { 1: '2026-12-11T09:00:00' }, 'free', today)).toBe(true);
  });
});

describe('교육과정 구성', () => {
  it('30일 모두 메타데이터와 발견 확인 정답이 유효하다', () => {
    expect(DAYS).toHaveLength(TOTAL_DAYS);
    expect(TOTAL_DAYS).toBe(30);
    DAYS.forEach((d, i) => {
      expect(d.day).toBe(i + 1);
      expect(d.insight.answer).toBeGreaterThanOrEqual(0);
      expect(d.insight.answer).toBeLessThan(d.insight.options.length);
    });
    expect(GENERATOR_DAYS.length).toBeGreaterThanOrEqual(29);
  });
});

describe('한국어 조사', () => {
  it('받침에 따라 은/는, 이/가를 고른다', () => {
    expect(josa('사과', '을', '를')).toBe('사과를');
    expect(josa('귤', '을', '를')).toBe('귤을');
    expect(hasBatchim('L')).toBe(true);
    expect(hasBatchim('E')).toBe(false);
    expect(hasBatchim('3')).toBe(true);
  });
});

describe('기사와 거짓말쟁이 탐구 예시', () => {
  it('문제 만들기 E2E 예시는 답이 하나', () => {
    const claims: Claim[] = [{ t: 'is', who: 1, knight: false }, { t: 'count', k: 1 }];
    const sols = solveKnights(2, claims);
    expect(sols).toEqual([[false, true]]);
  });
});
