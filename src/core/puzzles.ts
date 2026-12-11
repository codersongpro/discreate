/* 배치 퍼즐(인접 조건), 순서 관계, 스택·큐 */
import { permutations } from './combinatorics';

export interface AdjClue { a: string; b: string; dir: 'h' | 'v' } // h: a 바로 오른쪽에 b, v: a 바로 아래에 b

export function satisfiesClues(grid: (string | null)[], rows: number, cols: number, clues: AdjClue[]): boolean {
  const pos = (s: string) => grid.indexOf(s);
  return clues.every(({ a, b, dir }) => {
    const i = pos(a), j = pos(b);
    if (i < 0 || j < 0) return false;
    if (dir === 'h') return Math.floor(i / cols) === Math.floor(j / cols) && j === i + 1;
    return j === i + cols && j < rows * cols;
  });
}

/** 백트래킹: 칸을 차례로 채우며, 두 버튼이 모두 놓인 단서만 즉시 검사 */
export function placementSolutions(symbols: string[], rows: number, cols: number, clues: AdjClue[], limit = 2): string[][] {
  const out: string[][] = [];
  const grid: (string | null)[] = Array(rows * cols).fill(null);
  const pos = new Map<string, number>();
  const okClue = (c: AdjClue) => {
    const i = pos.get(c.a), j = pos.get(c.b);
    if (i === undefined || j === undefined) return true;
    return c.dir === 'h' ? Math.floor(i / cols) === Math.floor(j / cols) && j === i + 1 : j === i + cols;
  };
  const used = new Set<string>();
  const go = (cell: number) => {
    if (out.length >= limit) return;
    if (cell === rows * cols) { out.push(grid.slice() as string[]); return; }
    for (const s of symbols) {
      if (used.has(s)) continue;
      grid[cell] = s; pos.set(s, cell); used.add(s);
      if (clues.every(okClue)) go(cell + 1);
      grid[cell] = null; pos.delete(s); used.delete(s);
    }
  };
  go(0);
  return out;
}

/** 검증용: 순열 전수 탐색 */
export function placementSolutionsBrute(symbols: string[], rows: number, cols: number, clues: AdjClue[]): string[][] {
  return permutations(symbols).filter((p) => satisfiesClues(p, rows, cols, clues));
}

/** 모든 인접 관계 (단서 후보) */
export function allClues(grid: string[], rows: number, cols: number): AdjClue[] {
  const out: AdjClue[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (c + 1 < cols) out.push({ a: grid[i], b: grid[i + 1], dir: 'h' });
      if (r + 1 < rows) out.push({ a: grid[i], b: grid[i + cols], dir: 'v' });
    }
  return out;
}

/* ---------- 순서 관계 ---------- */
export type Rel = [string, string]; // [x, y] : x가 y보다 앞(무겁다/먼저)

export function isLinearExtension(order: string[], items: string[], rels: Rel[]): boolean {
  if (order.length !== items.length || new Set(order).size !== items.length || !order.every((x) => items.includes(x))) return false;
  return rels.every(([x, y]) => order.indexOf(x) < order.indexOf(y));
}

export function linearExtensions(items: string[], rels: Rel[]): string[][] {
  return permutations(items).filter((p) => isLinearExtension(p, items, rels));
}

/** 관계에서 확실히 가장 앞(최대)인 원소들 — 아무에게도 지지 않은 것 */
export const maximal = (items: string[], rels: Rel[]) => items.filter((x) => !rels.some(([, y]) => y === x));

/* ---------- 스택 / 큐 ---------- */
export type Op = { t: 'push'; x: string } | { t: 'pop' };

export function simulate(ops: Op[], kind: 'stack' | 'queue'): { out: string[]; left: string[] } | null {
  const box: string[] = [];
  const out: string[] = [];
  for (const op of ops) {
    if (op.t === 'push') box.push(op.x);
    else {
      if (!box.length) return null;
      out.push(kind === 'stack' ? box.pop()! : box.shift()!);
    }
  }
  return { out, left: box };
}

/** 입력 순서 input 을 스택 하나로 output 순서로 꺼낼 수 있는지 */
export function stackCanProduce(input: string[], output: string[]): boolean {
  if (input.length !== output.length) return false;
  const st: string[] = [];
  let i = 0;
  for (const want of output) {
    while (st.at(-1) !== want) {
      if (i >= input.length) return false;
      st.push(input[i++]);
    }
    st.pop();
  }
  return true;
}
