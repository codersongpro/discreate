import { describe, it, expect } from 'vitest';
import { makeRng } from '../src/core/rng';
import { evalExpr, truthRows } from '../src/core/logic';
import { findColoring, shortestPath, findEulerTrail } from '../src/core/graph';
import { accepts } from '../src/core/automata';
import {
  GAMES, dailyGame, dailySeed, stageLevel, roundRng, scoreFor,
  sortRound, lampRound, nimWinningMove, nimRobotMove, nimStart, NIM_MAX,
  hanoiStart, hanoiMove, hanoiDone, hanoiSolve, hanoiMin, hanoiStars,
  bitsTarget, bitsValue, BIT_VALUES, strokeGraph, strokeOk, routeRound, routeCheck, colorRound, colorOk, machineRound,
  type GameId,
} from '../src/games/logic';

const SEEDS = Number(process.env.SEEDS ?? 25);
const each = (fn: (seed: number, level: number) => void) => {
  for (let s = 1; s <= SEEDS; s++) for (let l = 1; l <= 5; l++) fn(s * 7919 + l, l);
};

describe('게임 메타·오늘의 게임', () => {
  it('게임 id가 겹치지 않고, 여는 날이 1~30일 안에 있다', () => {
    expect(new Set(GAMES.map((g) => g.id)).size).toBe(GAMES.length);
    GAMES.forEach((g) => expect(g.unlockDay).toBeGreaterThanOrEqual(1));
    GAMES.forEach((g) => expect(g.unlockDay).toBeLessThanOrEqual(30));
  });
  it('오늘의 게임은 열린 게임 중 하나이고 같은 날에는 같다', () => {
    const open: GameId[] = ['sort', 'lamp', 'nim'];
    expect(dailyGame([], '2026-01-01')).toBeNull();
    const a = dailyGame(open, '2026-01-05');
    expect(open).toContain(a);
    expect(dailyGame(open, '2026-01-05')).toBe(a);
    expect(dailySeed('sort', '2026-01-05')).toBe(dailySeed('sort', '2026-01-05'));
  });
  it('난이도는 1~5단계이고 점수에 콤보 보너스가 붙는다', () => {
    expect(stageLevel(0)).toBe(1);
    expect(stageLevel(100)).toBe(5);
    expect(scoreFor(1)).toBe(10);
    expect(scoreFor(3)).toBe(15);
    expect(roundRng(1, 2).next()).toBe(roundRng(1, 2).next());
  });
});

describe('분류 러시·논리 램프', () => {
  it('분류 문제의 정답이 규칙과 맞는다', () => each((s, l) => {
    const q = sortRound(makeRng(s), l);
    expect(q.rule.test(q.token)).toBe(q.answer);
  }));
  it('램프 식은 켤 수 있고, 처음에는 꺼져 있다', () => each((s, l) => {
    const q = lampRound(makeRng(s), l);
    expect(evalExpr(q.expr, q.start)).toBe(false);
    expect(truthRows(q.vars).some((r) => evalExpr(q.expr, r))).toBe(true);
  }));
});

describe('돌 가져가기', () => {
  it('필승 수는 남은 돌을 4의 배수로 만든다', () => {
    for (let n = 1; n <= 30; n++) {
      const w = nimWinningMove(n);
      if (n % (NIM_MAX + 1) === 0) expect(w).toBeNull();
      else { expect(w).toBeGreaterThanOrEqual(1); expect(w).toBeLessThanOrEqual(NIM_MAX); expect((n - w!) % (NIM_MAX + 1)).toBe(0); }
    }
  });
  it('시작 돌 수는 사람이 이길 수 있는 수이고, 로봇 수는 규칙 안에 있다', () => {
    for (let s = 1; s <= 50; s++) {
      const rng = makeRng(s);
      expect(nimStart(rng) % (NIM_MAX + 1)).not.toBe(0);
      for (let left = 1; left <= 12; left++) {
        const k = nimRobotMove(left, rng, 0.5);
        expect(k).toBeGreaterThanOrEqual(1);
        expect(k).toBeLessThanOrEqual(Math.min(NIM_MAX, left));
      }
    }
  });
  it('필승 전략을 쓰면 가장 강한 로봇도 이긴다', () => {
    for (let s = 1; s <= 30; s++) {
      const rng = makeRng(s);
      let left = nimStart(rng), me = true;
      while (left > 0) { left -= me ? nimWinningMove(left)! : nimRobotMove(left, rng, 1); me = !me; }
      expect(me).toBe(false); // 마지막으로 가져간 쪽이 나
    }
  });
});

describe('하노이 탑', () => {
  it('최소 해는 2ⁿ−1번이고 규칙을 지킨다', () => {
    for (let n = 1; n <= 6; n++) {
      const sol = hanoiSolve(n);
      expect(sol.length).toBe(hanoiMin(n));
      let p = hanoiStart(n);
      for (const [a, b] of sol) { const q = hanoiMove(p, a, b); expect(q).not.toBeNull(); p = q!; }
      expect(hanoiDone(p, n)).toBe(true);
      expect(hanoiStars(sol.length, n)).toBe(3);
    }
  });
  it('작은 원판 위에 큰 원판은 못 올린다', () => {
    const p = hanoiMove(hanoiStart(3), 0, 1)!; // 1번 원판을 가운데로
    expect(hanoiMove(p, 0, 1)).toBeNull(); // 2번 원판을 1번 위로
    expect(hanoiMove(p, 2, 0)).toBeNull(); // 빈 기둥에서는 못 옮김
  });
});

describe('이진 블리츠·한붓 퍼즐·최단 경로·색칠·기계', () => {
  it('목표 수는 카드로 만들 수 있다', () => each((s, l) => {
    const t = bitsTarget(makeRng(s), l);
    const on = BIT_VALUES.map((v) => (t & v) !== 0);
    expect(bitsValue(on)).toBe(t);
  }));
  it('한붓 퍼즐은 늘 풀 수 있다', () => each((s, l) => {
    const g = strokeGraph(makeRng(s), l);
    const trail = findEulerTrail(g);
    expect(trail).not.toBeNull();
    expect(strokeOk(g, trail!)).toBe(true);
  }));
  it('최단 경로는 best, 끝나지 않은 길은 incomplete', () => each((s, l) => {
    const r = routeRound(makeRng(s), l);
    expect(r.graph.nodes.map((n) => n.id)).toContain('S');
    const p = shortestPath(r.graph, r.s, r.t)!;
    expect(routeCheck(r, p)).toBe('best');
    expect(routeCheck(r, [r.s])).toBe('incomplete');
  }));
  it('색칠 문제는 주어진 색 수로 칠할 수 있다', () => each((s, l) => {
    const r = colorRound(makeRng(s), l);
    const col = findColoring(r.graph, r.k)!;
    expect(colorOk(r, col)).toBe(true);
    expect(colorOk(r, {})).toBe(false);
  }));
  it('기계 판정 정답이 실제 동작과 맞는다', () => each((s, l) => {
    const q = machineRound(makeRng(s), l, s % 6);
    expect(accepts(q.machine, q.input)).toBe(q.answer);
  }));
});
