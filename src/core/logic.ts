/* 명제 논리: 식 계산, 진리표, 기사와 거짓말쟁이 풀이기 */
import type { Rng } from './rng';

export type Expr =
  | { t: 'var'; v: string }
  | { t: 'not'; e: Expr }
  | { t: 'and' | 'or' | 'imp'; a: Expr; b: Expr };

export type Env = Record<string, boolean>;

export const V = (v: string): Expr => ({ t: 'var', v });
export const NOT = (e: Expr): Expr => ({ t: 'not', e });
export const AND = (a: Expr, b: Expr): Expr => ({ t: 'and', a, b });
export const OR = (a: Expr, b: Expr): Expr => ({ t: 'or', a, b });
export const IMP = (a: Expr, b: Expr): Expr => ({ t: 'imp', a, b });

export function evalExpr(e: Expr, env: Env): boolean {
  switch (e.t) {
    case 'var': return !!env[e.v];
    case 'not': return !evalExpr(e.e, env);
    case 'and': return evalExpr(e.a, env) && evalExpr(e.b, env);
    case 'or': return evalExpr(e.a, env) || evalExpr(e.b, env);
    case 'imp': return !evalExpr(e.a, env) || evalExpr(e.b, env);
  }
}

/** 사람이 읽는 식 (아님 / 그리고 / 또는 / 이면) */
export function showExpr(e: Expr, top = true): string {
  switch (e.t) {
    case 'var': return e.v;
    case 'not': return `아님 ${showExpr(e.e, false)}`;
    default: {
      const op = { and: '그리고', or: '또는', imp: '이면' }[e.t];
      const s = `${showExpr(e.a, false)} ${op} ${showExpr(e.b, false)}`;
      return top ? s : `(${s})`;
    }
  }
}

export function varsOf(e: Expr): string[] {
  const s = new Set<string>();
  const walk = (x: Expr) => {
    if (x.t === 'var') s.add(x.v);
    else if (x.t === 'not') walk(x.e);
    else { walk(x.a); walk(x.b); }
  };
  walk(e);
  return [...s].sort();
}

/** 진리표 행: 첫 변수가 가장 크게 바뀜, 참부터 */
export function truthRows(vars: string[]): Env[] {
  const n = vars.length;
  return Array.from({ length: 2 ** n }, (_, r) =>
    Object.fromEntries(vars.map((v, i) => [v, ((r >> (n - 1 - i)) & 1) === 0])),
  );
}

export const truthColumn = (e: Expr, vars: string[]) => truthRows(vars).map((env) => evalExpr(e, env));

export function equivalent(a: Expr, b: Expr, vars: string[]): boolean {
  return truthRows(vars).every((env) => evalExpr(a, env) === evalExpr(b, env));
}

export function randomExpr(rng: Rng, vars: string[], depth: number): Expr {
  if (depth <= 0 || rng.chance(0.2)) {
    const v = V(rng.pick(vars));
    return depth > 0 && rng.chance(0.3) ? NOT(v) : v;
  }
  const r = rng.next();
  if (r < 0.15) return NOT(randomExpr(rng, vars, depth - 1));
  const op = r < 0.57 ? AND : OR;
  return op(randomExpr(rng, vars, depth - 1), randomExpr(rng, vars, depth - 1));
}

/* ---------- 기사(항상 참)와 거짓말쟁이(항상 거짓) ---------- */
export type Claim =
  | { t: 'is'; who: number; knight: boolean } // "X는 기사다/거짓말쟁이다"
  | { t: 'same'; a: number; b: number } // "a와 b는 같은 종류다"
  | { t: 'diff'; a: number; b: number }
  | { t: 'count'; k: number } // "우리 중 기사는 정확히 k명이다"
  | { t: 'or'; a: Claim; b: Claim };

export function claimTrue(c: Claim, kn: boolean[]): boolean {
  switch (c.t) {
    case 'is': return kn[c.who] === c.knight;
    case 'same': return kn[c.a] === kn[c.b];
    case 'diff': return kn[c.a] !== kn[c.b];
    case 'count': return kn.filter(Boolean).length === c.k;
    case 'or': return claimTrue(c.a, kn) || claimTrue(c.b, kn);
  }
}

export function showClaim(c: Claim, names: string[], speaker: number): string {
  const nm = (i: number) => (i === speaker ? '나' : names[i]);
  switch (c.t) {
    case 'is': return `${nm(c.who)}는 ${c.knight ? '기사' : '거짓말쟁이'}야.`;
    case 'same': return `${nm(c.a)}와 ${nm(c.b)}는 같은 종류야.`;
    case 'diff': return `${nm(c.a)}와 ${nm(c.b)}는 서로 다른 종류야.`;
    case 'count': return `우리 중 기사는 정확히 ${c.k}명이야.`;
    case 'or': return `${showClaim(c.a, names, speaker).replace(/\.$/, '')}, 또는 ${showClaim(c.b, names, speaker)}`;
  }
}

/** 이름은 모음으로 끝나야 조사(는/와)가 자연스럽다. */
export const KNIGHT_NAMES = ['루나', '도도', '미오', '하루', '소라'];

/** 각 사람의 발언이 주어졌을 때 가능한 모든 배정 */
export function solveKnights(n: number, claims: Claim[]): boolean[][] {
  const sols: boolean[][] = [];
  for (let m = 0; m < 2 ** n; m++) {
    const kn = Array.from({ length: n }, (_, i) => ((m >> i) & 1) === 1);
    if (claims.every((c, i) => claimTrue(c, kn) === kn[i])) sols.push(kn);
  }
  return sols;
}
