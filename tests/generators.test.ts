/* 30일 × 5단계 × 여러 시드: 모든 문제의 정답 예시가 자기 채점기를 통과하고, 오답은 거부되는지 */
import { describe, it, expect } from 'vitest';
import { generate, DAYS } from '../src/content/curriculum';
import type { Level, Problem } from '../src/core/types';

const SEEDS = Number(process.env.SEEDS ?? 40);
const levels: Level[] = [1, 2, 3, 4, 5];

function wrongAnswers(p: Problem): unknown[] {
  const i = p.input;
  const out: unknown[] = [];
  switch (i.kind) {
    case 'choice': {
      const correct = p.answer as string[];
      out.push([]);
      const wrong = i.options.map((o) => o.id).filter((id) => !correct.includes(id));
      if (wrong.length) out.push([wrong[0]]);
      if (wrong.length && i.multi) out.push([...correct, wrong[0]]);
      break;
    }
    case 'number': out.push((p.answer as number) + 1, (p.answer as number) - 1, ''); break;
    case 'path': out.push([], (p.answer as string[]).slice(0, -1)); break;
    case 'order': { const a = (p.answer as string[]).slice(); out.push(a.reverse()); break; }
    case 'assign': out.push({}); break;
    case 'toggles': out.push({}); break;
    case 'place': out.push([]); break;
    case 'truth': out.push((p.answer as boolean[]).map((x) => !x)); break;
    case 'bits': out.push((p.answer as boolean[]).map((x) => !x)); break;
    case 'color': out.push({}); break;
    case 'edges': out.push([]); break;
  }
  return out;
}

describe('모든 차시 문제 생성기', () => {
  for (const d of DAYS) {
    it(`${d.day}일차 "${d.title}" — 정답 통과·오답 거부`, () => {
      for (const level of levels) {
        for (let s = 1; s <= SEEDS; s++) {
          const seed = s * 7919 + level * 104729 + d.day;
          const p = generate(d.day, level, seed);
          const ctx = `day ${d.day} L${level} seed ${seed}: ${p.prompt}`;
          expect(p.prompt.length, ctx).toBeGreaterThan(5);
          expect(p.hints, ctx).toHaveLength(3);
          expect(p.check(p.answer).ok, ctx + ' 정답이 거부됨').toBe(true);
          // 같은 시드 → 같은 문제 (재현성)
          expect(generate(d.day, level, seed).prompt).toBe(p.prompt);
          for (const w of wrongAnswers(p)) {
            // 순서를 뒤집어도 맞는 경우(대칭) 등은 제외: 진짜 오답만 검사
            if (p.input.kind === 'order' && JSON.stringify(w) === JSON.stringify(p.answer)) continue;
            const r = p.check(w);
            if (p.input.kind === 'order' && r.ok) continue; // 여러 정답이 가능한 순서 문제
            expect(r.ok, `${ctx} 오답 ${JSON.stringify(w)} 이 통과됨`).toBe(false);
          }
        }
      }
    });
  }
});

describe('선택형 문제의 품질', () => {
  it('선택지가 중복 없이 2개 이상이고 정답이 선택지 안에 있다', () => {
    for (const d of DAYS) for (const level of levels) for (let s = 1; s <= 15; s++) {
      const p = generate(d.day, level, s * 31 + level);
      if (p.input.kind !== 'choice') continue;
      const labels = p.input.options.map((o) => o.label);
      expect(new Set(labels).size, `${d.day} L${level}`).toBe(labels.length);
      expect(labels.length).toBeGreaterThanOrEqual(2);
      for (const id of p.answer as string[]) expect(p.input.options.some((o) => o.id === id)).toBe(true);
    }
  });
});
