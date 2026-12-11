/* 생성기 공통 도우미: 선택지 만들기·채점 함수 */
import type { Check, ChoiceOption } from '../../core/types';
import type { Rng } from '../../core/rng';

export const ok = (msg?: string): Check => ({ ok: true, msg });
export const no = (msg?: string): Check => ({ ok: false, msg });

const sameSet = (a: string[], b: string[]) => a.length === b.length && new Set(a).size === a.length && a.every((x) => b.includes(x));

/** 선택형 답: 고른 id 배열 */
export function choiceCheck(correct: string[], wrongMsg?: (picked: string[]) => string | undefined) {
  return (ans: unknown): Check => {
    const picked = Array.isArray(ans) ? (ans as string[]) : [];
    if (picked.length === 0) return no('답을 골라 주세요.');
    if (sameSet(picked, correct)) return ok();
    if (correct.length > 1 && picked.every((p) => correct.includes(p))) return no('맞는 것을 골랐지만, 아직 빠진 것이 있어요.');
    return no(wrongMsg?.(picked));
  };
}

/** 정답 라벨 + 오답 라벨들 → 섞인 선택지와 정답 id */
export function makeChoices(rng: Rng, correct: string[], wrong: string[], extra?: (label: string) => Partial<ChoiceOption>) {
  const labels = [...new Set([...correct, ...wrong])];
  const options: ChoiceOption[] = rng.shuffle(labels).map((label, i) => ({ id: `o${i}`, label, ...(extra?.(label) ?? {}) }));
  const ids = options.filter((o) => correct.includes(o.label)).map((o) => o.id);
  return { options, ids };
}

/** 고정 순서 선택지 (참/거짓 등) */
export function fixedChoices(labels: string[], correct: string[]) {
  const options = labels.map((label, i) => ({ id: `o${i}`, label }));
  return { options, ids: options.filter((o) => correct.includes(o.label)).map((o) => o.id) };
}

export function numberCheck(n: number, near?: (x: number) => string | undefined) {
  return (ans: unknown): Check => {
    const x = typeof ans === 'number' ? ans : Number(ans);
    if (ans === '' || ans === null || ans === undefined || Number.isNaN(x)) return no('수를 입력해 주세요.');
    if (x === n) return ok();
    return no(near?.(x) ?? (x > n ? '답보다 큰 수예요. 다시 세어 볼까요?' : '답보다 작은 수예요. 빠뜨린 경우가 없는지 살펴봐요.'));
  };
}

export function recordCheck(expected: Record<string, string | number>, what = '항목') {
  return (ans: unknown): Check => {
    const a = (ans ?? {}) as Record<string, string | number>;
    const keys = Object.keys(expected);
    const missing = keys.filter((k) => a[k] === undefined).length;
    if (missing) return no(`아직 정하지 않은 ${what}${pp(String(what), '이')} ${missing}개 있어요.`);
    const wrong = keys.filter((k) => a[k] !== expected[k]).length;
    return wrong === 0 ? ok() : no(`${wrong}개의 ${what}${pp(String(what), '이')} 잘못 놓였어요.`);
  };
}

export const ID = (i: number) => `i${i}`;
export { hasBatchim, pp } from '../../core/korean';
import { hasBatchim, pp } from '../../core/korean';
export const josa = (word: string, withBatchim: string, without: string) => word + (hasBatchim(word) ? withBatchim : without);
