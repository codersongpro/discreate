/* 상태 기계(유한 오토마타) */
import type { Machine } from './types';

export function run(m: Machine, input: string[]): string[] {
  const trace = [m.start];
  let s = m.start;
  for (const x of input) {
    s = m.trans[s]?.[x] ?? s;
    trace.push(s);
  }
  return trace;
}

export const finalState = (m: Machine, input: string[]) => run(m, input).at(-1)!;
export const accepts = (m: Machine, input: string[]) => m.accept.includes(finalState(m, input));

export function allStrings(alphabet: string[], maxLen: number): string[][] {
  const out: string[][] = [[]];
  let layer: string[][] = [[]];
  for (let l = 1; l <= maxLen; l++) {
    layer = layer.flatMap((s) => alphabet.map((a) => [...s, a]));
    out.push(...layer);
  }
  return out;
}

/** 길이 maxLen 이하 모든 입력에서 기계가 language 와 같은 판정을 하는지 */
export function matchesLanguage(m: Machine, lang: (s: string[]) => boolean, maxLen = 6): boolean {
  return allStrings(m.alphabet, maxLen).every((s) => accepts(m, s) === lang(s));
}
