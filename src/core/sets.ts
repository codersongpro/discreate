import { pp } from './korean';
/* 집합과 분류: 도형 토큰과 규칙 */
import type { Token, Shape, Color, Size } from './types';
import type { Rng } from './rng';

export const SHAPES: Shape[] = ['circle', 'square', 'triangle'];
export const COLORS: Color[] = ['red', 'blue', 'yellow'];
export const SIZES: Size[] = ['big', 'small'];
export const KO = {
  circle: '원', square: '사각형', triangle: '삼각형',
  red: '빨간', blue: '파란', yellow: '노란',
  big: '큰', small: '작은',
} as const;

export interface Rule { label: string; test: (t: Token) => boolean }

export const atom = (v: Shape | Color | Size): Rule => {
  if ((SHAPES as string[]).includes(v)) return { label: `${KO[v]}`, test: (t) => t.shape === v };
  if ((COLORS as string[]).includes(v)) return { label: `${KO[v]} 것`, test: (t) => t.color === v };
  return { label: `${KO[v]} 것`, test: (t) => t.size === v };
};
export const and = (a: Rule, b: Rule): Rule => ({ label: `${a.label} 그리고 ${b.label}`, test: (t) => a.test(t) && b.test(t) });
export const or = (a: Rule, b: Rule): Rule => ({ label: `${a.label} 또는 ${b.label}`, test: (t) => a.test(t) || b.test(t) });
export const not = (a: Rule): Rule => ({ label: `${a.label}${pp(String(a.label), '이')} 아닌 것`, test: (t) => !a.test(t) });

export const tokenName = (t: Token) => `${KO[t.size]} ${KO[t.color]} ${KO[t.shape]}`;
export const tokenKey = (t: Token) => `${t.size}-${t.color}-${t.shape}`;

export const ALL_TOKENS: Token[] = SIZES.flatMap((size) => COLORS.flatMap((color) => SHAPES.map((shape) => ({ shape, color, size }))));

export function randomTokens(rng: Rng, n: number): Token[] {
  return rng.sample(ALL_TOKENS, n);
}

export function randomAtom(rng: Rng): Rule {
  const kind = rng.int(0, 2);
  return atom(kind === 0 ? rng.pick(SHAPES) : kind === 1 ? rng.pick(COLORS) : rng.pick(SIZES));
}

/** 벤 다이어그램 영역 이름: 집합 이름 순서대로 안/밖 */
export function regionOf(memberships: boolean[]): string {
  return memberships.map((m) => (m ? '1' : '0')).join('');
}

export const setUnion = <T,>(a: Set<T>, b: Set<T>) => new Set([...a, ...b]);
export const setInter = <T,>(a: Set<T>, b: Set<T>) => new Set([...a].filter((x) => b.has(x)));
export const setDiff = <T,>(a: Set<T>, b: Set<T>) => new Set([...a].filter((x) => !b.has(x)));

export function subsets<T>(arr: T[]): T[][] {
  return Array.from({ length: 2 ** arr.length }, (_, m) => arr.filter((_, i) => (m >> i) & 1));
}
