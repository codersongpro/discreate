/* 수학 엔진 교차 검증: 공식·빠른 알고리즘 vs 완전 탐색 */
import { describe, it, expect } from 'vitest';
import { makeRng } from '../src/core/rng';
import * as G from '../src/core/graph';
import { nCr, combinations, permutations, factorial, stairWays, stairWaysBrute, gridPaths, pigeonGuarantee, unionSize3 } from '../src/core/combinatorics';
import { subsets, ALL_TOKENS } from '../src/core/sets';
import { truthRows, evalExpr, equivalent, V, NOT, AND, OR, IMP, solveKnights, claimTrue } from '../src/core/logic';
import { placementSolutions, placementSolutionsBrute, allClues, stackCanProduce, simulate, linearExtensions, isLinearExtension } from '../src/core/puzzles';
import { accepts, matchesLanguage } from '../src/core/automata';
import type { Graph } from '../src/core/types';

describe('세기', () => {
  it('부분집합 수 = 2^n, 조합 = 완전 탐색', () => {
    for (let n = 0; n <= 7; n++) {
      const arr = Array.from({ length: n }, (_, i) => i);
      expect(subsets(arr).length).toBe(2 ** n);
      for (let k = 0; k <= n; k++) {
        expect(combinations(arr, k).length).toBe(nCr(n, k));
        expect(subsets(arr).filter((s) => s.length === k).length).toBe(nCr(n, k));
      }
      expect(permutations(arr).length).toBe(factorial(n));
    }
  });
  it('계단 점화식 = 완전 탐색', () => {
    for (let n = 0; n <= 15; n++) {
      expect(stairWays(n)).toBe(stairWaysBrute(n));
      expect(stairWays(n, [1, 2, 3])).toBe(stairWaysBrute(n, [1, 2, 3]));
    }
  });
  it('격자 길 = C(r+c, r), 막힌 점은 경로 직접 열거와 일치', () => {
    for (let r = 1; r <= 5; r++) for (let c = 1; c <= 5; c++) expect(gridPaths(r, c)).toBe(nCr(r + c, r));
    const brute = (r: number, c: number, bl: string) => {
      let cnt = 0;
      const walk = (y: number, x: number) => {
        if (`${y},${x}` === bl) return;
        if (y === r && x === c) { cnt++; return; }
        if (y < r) walk(y + 1, x);
        if (x < c) walk(y, x + 1);
      };
      walk(0, 0);
      return cnt;
    };
    for (let r = 2; r <= 4; r++) for (let c = 2; c <= 4; c++) for (let y = 1; y < r; y++) for (let x = 1; x < c; x++)
      expect(gridPaths(r, c, [[y, x]])).toBe(brute(r, c, `${y},${x}`));
  });
  it('비둘기집: c(k-1)+1 개면 반드시 같은 색 k개, 하나 적으면 반례 존재', () => {
    for (let c = 2; c <= 4; c++) for (let k = 2; k <= 4; k++) {
      const n = pigeonGuarantee(c, k);
      // n-1개: 모든 색이 k-1개인 반례
      expect(c * (k - 1)).toBe(n - 1);
      // n개를 c색에 나누는 모든 방법에서 최대값 ≥ k
      const parts = (left: number, colors: number): number[][] => (colors === 1 ? [[left]] : Array.from({ length: left + 1 }, (_, i) => parts(left - i, colors - 1).map((p) => [i, ...p])).flat());
      expect(parts(n, c).every((p) => Math.max(...p) >= k)).toBe(true);
    }
  });
  it('세 집합 포함·배제 = 실제 합집합 크기', () => {
    const rng = makeRng(5);
    for (let t = 0; t < 200; t++) {
      const U = Array.from({ length: 30 }, (_, i) => i);
      const [A, B, C] = [0, 1, 2].map(() => new Set(U.filter(() => rng.chance(0.4))));
      const inter = (...s: Set<number>[]) => U.filter((x) => s.every((y) => y.has(x))).length;
      const union = U.filter((x) => A.has(x) || B.has(x) || C.has(x)).length;
      expect(unionSize3(A.size, B.size, C.size, inter(A, B), inter(A, C), inter(B, C), inter(A, B, C))).toBe(union);
    }
  });
});

describe('논리', () => {
  it('드모르간·대우·분배 법칙', () => {
    const vs = ['A', 'B', 'C'];
    expect(equivalent(NOT(AND(V('A'), V('B'))), OR(NOT(V('A')), NOT(V('B'))), vs)).toBe(true);
    expect(equivalent(NOT(OR(V('A'), V('B'))), AND(NOT(V('A')), NOT(V('B'))), vs)).toBe(true);
    expect(equivalent(IMP(V('A'), V('B')), IMP(NOT(V('B')), NOT(V('A'))), vs)).toBe(true);
    expect(equivalent(IMP(V('A'), V('B')), IMP(V('B'), V('A')), vs)).toBe(false);
    expect(equivalent(AND(V('A'), OR(V('B'), V('C'))), OR(AND(V('A'), V('B')), AND(V('A'), V('C'))), vs)).toBe(true);
    expect(truthRows(vs)).toHaveLength(8);
    expect(truthRows(['A', 'B']).map((e) => evalExpr(IMP(V('A'), V('B')), e))).toEqual([true, false, true, true]);
  });
  it('기사와 거짓말쟁이 풀이기: 해는 모든 발언을 만족', () => {
    const claims = [{ t: 'is', who: 1, knight: false }, { t: 'same', a: 0, b: 1 }] as const;
    const sols = solveKnights(2, [...claims]);
    for (const s of sols) claims.forEach((c, i) => expect(claimTrue(c, s)).toBe(s[i]));
    // "나는 거짓말쟁이다"는 해가 없다
    expect(solveKnights(1, [{ t: 'is', who: 0, knight: false }])).toHaveLength(0);
  });
});

describe('그래프', () => {
  const rng = makeRng(42);
  const graphs: Graph[] = Array.from({ length: 60 }, (_, i) => G.randomGraph(rng, { n: 5 + (i % 4), extra: i % 5, weights: [1, 9] }));
  it('무작위 그래프는 연결되어 있고, 악수 정리를 만족', () => {
    for (const g of graphs) {
      expect(G.isConnectedGraph(g)).toBe(true);
      expect(g.nodes.reduce((s, n) => s + G.degree(g, n.id), 0)).toBe(2 * g.edges.length);
      expect(G.oddVertices(g).length % 2).toBe(0);
    }
  });
  it('다익스트라 = 모든 단순 경로 중 최소', () => {
    for (const g of graphs) {
      const [s, t] = [g.nodes[0].id, g.nodes.at(-1)!.id];
      const paths = G.allSimplePaths(g, s, t, 100000);
      const best = Math.min(...paths.map((p) => G.walkWeight(g, p)));
      expect(G.dijkstra(g, s).get(t)).toBe(best);
      expect(G.walkWeight(g, G.shortestPath(g, s, t)!)).toBe(best);
      expect(G.countShortestPaths(g, s, t)).toBe(paths.filter((p) => G.walkWeight(g, p) === best).length);
    }
  });
  it('한붓그리기 판정 = 히어홀저로 실제로 그려짐', () => {
    for (const g of graphs) {
      const ok = G.canDrawOneStroke(g);
      const trail = G.findEulerTrail(g);
      expect(trail !== null).toBe(ok);
      if (trail) expect(G.isEulerTrail(g, trail)).toBe(true);
    }
  });
  it('채색수: k색 칠하기는 올바르고, k-1색은 불가능', () => {
    for (const g of graphs) {
      const k = G.chromaticNumber(g);
      expect(G.isProperColoring(g, G.findColoring(g, k)!, k)).toBe(true);
      if (k > 1) expect(G.findColoring(g, k - 1)).toBeNull();
      // 완전 탐색 확인 (점 ≤ 8, 색 ≤ 3)
      if (k - 1 <= 3) {
        const ids = g.nodes.map((n) => n.id);
        let any = false;
        for (let m = 0; m < (k - 1) ** ids.length && !any; m++) {
          const col: Record<string, number> = {};
          ids.forEach((id, i) => (col[id] = Math.floor(m / (k - 1) ** i) % (k - 1)));
          if (G.isProperColoring(g, col, k - 1)) any = true;
        }
        expect(any).toBe(false);
      }
    }
  });
  it('최소 신장 트리 = 모든 신장 트리 중 최소 (완전 탐색)', () => {
    for (const g of graphs.slice(0, 30)) {
      const m = G.mst(g);
      expect(G.isSpanningTree(g, m.edges)).toBe(true);
      const idx = g.edges.map((_, i) => i);
      let best = Infinity;
      for (const c of combinations(idx, g.nodes.length - 1)) if (G.isSpanningTree(g, c)) best = Math.min(best, c.reduce((s, i) => s + (g.edges[i].w ?? 1), 0));
      expect(m.weight).toBe(best);
    }
  });
  it('절단점: 그 점을 막으면 실제로 끊김', () => {
    for (const g of graphs) {
      const [s, t] = [g.nodes[0].id, g.nodes.at(-1)!.id];
      const cut = G.separatingVertices(g, s, t);
      for (const v of g.nodes.map((n) => n.id)) if (v !== s && v !== t)
        expect(cut.includes(v)).toBe(G.allSimplePaths(g, s, t, 100000).every((p) => p.includes(v)));
    }
  });
  it('트리 판정: 선 = 점 − 1 이고 연결', () => {
    for (const g of graphs) expect(G.isTree(g)).toBe(!G.hasCycle(g) && G.isConnectedGraph(g));
  });
});

describe('알고리즘', () => {
  it('배치 퍼즐: 백트래킹 = 순열 전수 탐색', () => {
    const rng = makeRng(9);
    for (let t = 0; t < 40; t++) {
      const [r, c] = rng.pick([[1, 4], [2, 2], [2, 3]] as [number, number][]);
      const sym = 'ABCDEF'.slice(0, r * c).split('');
      const grid = rng.shuffle(sym);
      const clues = rng.sample(allClues(grid, r, c), rng.int(1, 4));
      expect(placementSolutions(sym, r, c, clues, 1000).length).toBe(placementSolutionsBrute(sym, r, c, clues).length);
    }
  });
  it('스택 가능 판정 = 모든 넣기/꺼내기 순서 시뮬레이션', () => {
    const input = ['1', '2', '3', '4'];
    const reachable = new Set<string>();
    const rec = (ops: ('push' | 'pop')[], pushed: number, inBox: number) => {
      if (pushed === 4 && inBox === 0) {
        let i = 0;
        const res = simulate(ops.map((o) => (o === 'push' ? { t: 'push' as const, x: input[i++] } : { t: 'pop' as const })), 'stack');
        reachable.add(res!.out.join(''));
        return;
      }
      if (pushed < 4) rec([...ops, 'push'], pushed + 1, inBox + 1);
      if (inBox > 0) rec([...ops, 'pop'], pushed, inBox - 1);
    };
    rec([], 0, 0);
    expect(reachable.size).toBe(14); // 카탈랑 수 C4
    for (const p of permutations(input)) expect(stackCanProduce(input, p)).toBe(reachable.has(p.join('')));
  });
  it('위상 정렬: 모든 결과가 관계를 지킨다', () => {
    const items = ['a', 'b', 'c', 'd'];
    const rels: [string, string][] = [['a', 'b'], ['a', 'c']];
    const ext = linearExtensions(items, rels);
    expect(ext.length).toBe(8); // 24 × (1/3)
    ext.forEach((e) => expect(isLinearExtension(e, items, rels)).toBe(true));
  });
  it('상태 기계: 짝수 개 a 판정기', () => {
    const m = { states: ['e', 'o'], start: 'e', accept: ['e'], alphabet: ['a', 'b'], trans: { e: { a: 'o', b: 'e' }, o: { a: 'e', b: 'o' } } };
    expect(accepts(m, ['a', 'b', 'a'])).toBe(true);
    expect(accepts(m, ['a'])).toBe(false);
    expect(matchesLanguage(m, (s) => s.filter((x) => x === 'a').length % 2 === 0, 8)).toBe(true);
  });
  it('토큰 18개가 모두 다르다', () => {
    expect(new Set(ALL_TOKENS.map((t) => `${t.shape}${t.color}${t.size}`)).size).toBe(18);
  });
});
