/* 세기: 순열·조합·점화식 — 공식과 완전 탐색 둘 다 제공해 서로 검증 */
export const factorial = (n: number): number => (n <= 1 ? 1 : n * factorial(n - 1));

export function nCr(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  let x = 1;
  for (let i = 1; i <= r; i++) x = (x * (n - r + i)) / i;
  return Math.round(x);
}

export function permutations<T>(arr: T[]): T[][] {
  if (arr.length <= 1) return [arr.slice()];
  const out: T[][] = [];
  arr.forEach((x, i) => {
    for (const p of permutations([...arr.slice(0, i), ...arr.slice(i + 1)])) out.push([x, ...p]);
  });
  return out;
}

export function combinations<T>(arr: T[], k: number): T[][] {
  if (k === 0) return [[]];
  if (arr.length < k) return [];
  const [h, ...t] = arr;
  return [...combinations(t, k - 1).map((c) => [h, ...c]), ...combinations(t, k)];
}

/** n칸 계단을 steps 중 하나씩 오르는 방법 수 (점화식) */
export function stairWays(n: number, steps: number[] = [1, 2]): number {
  const f = [1];
  for (let i = 1; i <= n; i++) f[i] = steps.reduce((s, k) => s + (i - k >= 0 ? f[i - k] : 0), 0);
  return f[n];
}

/** 완전 탐색으로 계단 방법 수 (점화식 검증용) */
export function stairWaysBrute(n: number, steps: number[] = [1, 2]): number {
  if (n === 0) return 1;
  return steps.reduce((s, k) => s + (n - k >= 0 ? stairWaysBrute(n - k, steps) : 0), 0);
}

/** rows×cols 칸 격자(점 (rows+1)×(cols+1))에서 오른쪽·아래로만 가는 길 수, blocked 교차점 제외 */
export function gridPaths(rows: number, cols: number, blocked: [number, number][] = []): number {
  const bl = new Set(blocked.map(([r, c]) => `${r},${c}`));
  const f: number[][] = Array.from({ length: rows + 1 }, () => Array(cols + 1).fill(0));
  for (let r = 0; r <= rows; r++)
    for (let c = 0; c <= cols; c++) {
      if (bl.has(`${r},${c}`)) { f[r][c] = 0; continue; }
      f[r][c] = r === 0 && c === 0 ? 1 : (r > 0 ? f[r - 1][c] : 0) + (c > 0 ? f[r][c - 1] : 0);
    }
  return f[rows][cols];
}

/** 비둘기집: c가지 색에서 같은 색 k개를 반드시 얻으려면 꺼낼 최소 개수 */
export const pigeonGuarantee = (colors: number, k: number) => colors * (k - 1) + 1;

/** 집합 크기의 포함-배제 (2개) */
export const unionSize2 = (a: number, b: number, ab: number) => a + b - ab;
export const unionSize3 = (a: number, b: number, c: number, ab: number, ac: number, bc: number, abc: number) =>
  a + b + c - ab - ac - bc + abc;
