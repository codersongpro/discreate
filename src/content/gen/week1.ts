import { pp } from './util';
/* 1주차: 집합과 논리의 시작 (1~6일) */
import type { Generator, Token } from '../../core/types';
import type { Rng } from '../../core/rng';
import { ALL_TOKENS, atom, and, or, not, randomAtom, tokenName, subsets, COLORS, SHAPES, SIZES, type Rule } from '../../core/sets';
import { V, NOT, AND, OR, IMP, evalExpr, showExpr, truthColumn, truthRows, randomExpr, equivalent, varsOf, type Expr } from '../../core/logic';
import { nCr } from '../../core/combinatorics';
import { choiceCheck, makeChoices, fixedChoices, numberCheck, recordCheck, ID, ok, no } from './util';

/** 규칙에 속하는 것과 아닌 것이 모두 있는 토큰 묶음 */
function tokensFor(rng: Rng, rule: Rule, n: number): Token[] {
  for (let t = 0; t < 200; t++) {
    const ts = rng.sample(ALL_TOKENS, n);
    const k = ts.filter(rule.test).length;
    if (k >= 2 && n - k >= 2) return ts;
  }
  return rng.sample(ALL_TOKENS, n);
}

function twoAttrRule(rng: Rng): Rule {
  const kinds = rng.sample([0, 1, 2], 2);
  const pickAtom = (k: number) => atom(k === 0 ? rng.pick(SHAPES) : k === 1 ? rng.pick(COLORS) : rng.pick(SIZES));
  return and(pickAtom(kinds[0]), pickAtom(kinds[1]));
}

/* ---------- 1일: 집합 — 같은 성질끼리 묶기 ---------- */
export const day1: Generator = (level, rng) => {
  if (level === 4) {
    // 규칙 찾기: 안/밖이 표시된 도형을 보고 규칙 고르기
    const truth = rng.chance(0.5) ? twoAttrRule(rng) : randomAtom(rng);
    const ts = tokensFor(rng, truth, 8);
    const sig = (r: Rule) => ts.map((t) => (r.test(t) ? 1 : 0)).join('');
    const pool: Rule[] = [];
    for (let i = 0; i < 60 && pool.length < 3; i++) {
      const r = rng.chance(0.5) ? twoAttrRule(rng) : rng.chance(0.5) ? randomAtom(rng) : or(randomAtom(rng), randomAtom(rng));
      if (sig(r) !== sig(truth) && !pool.some((p) => p.label === r.label) && r.label !== truth.label) pool.push(r);
    }
    const { options, ids } = makeChoices(rng, [truth.label], pool.map((p) => p.label));
    const inside = ts.filter(truth.test), outside = ts.filter((t) => !truth.test(t));
    return {
      title: '비밀 규칙 찾기',
      story: '연구원이 어떤 규칙으로 도형을 상자 안에 넣었어요. 위쪽 줄은 상자 안, 아래쪽 줄은 상자 밖 도형이에요.',
      prompt: '상자 안에 들어갈 도형의 규칙은 무엇일까요?',
      visual: { kind: 'tokens', tokens: [...inside.map((t, i) => ({ id: `in${i}`, token: t, label: '안' })), ...outside.map((t, i) => ({ id: `out${i}`, token: t, label: '밖' }))] },
      input: { kind: 'choice', options },
      check: choiceCheck(ids, () => '그 규칙이면 자리가 바뀌는 도형이 있어요. 하나씩 확인해 보세요.'),
      answer: ids,
      explain: `규칙은 "${truth.label}"이에요. 상자 안 도형은 모두 이 규칙에 맞고, 밖에 있는 도형은 하나도 맞지 않아요.`,
      hints: ['상자 안 도형에 모두 있는 공통점을 찾아보세요.', '선택지의 규칙마다 상자 밖 도형에도 맞는 것이 있는지 확인해 보세요.', `상자 안 도형: ${inside.map(tokenName).join(', ')}`],
    };
  }
  const rule = level <= 2 ? randomAtom(rng) : level === 3 ? twoAttrRule(rng) : rng.chance(0.5) ? or(randomAtom(rng), randomAtom(rng)) : not(randomAtom(rng));
  const n = level === 1 ? 6 : level === 2 ? 8 : 9;
  const ts = tokensFor(rng, rule, n);
  const items = ts.map((t, i) => ({ id: ID(i), label: tokenName(t), token: t }));
  const expected = Object.fromEntries(items.map((it) => [it.id, rule.test(it.token) ? 'in' : 'out']));
  const members = items.filter((it) => expected[it.id] === 'in').map((it) => it.label);
  return {
    title: '집합으로 묶기',
    story: '실험실 상자에는 규칙에 맞는 도형만 들어갈 수 있어요. 규칙에 맞는 것들의 모임을 "집합"이라고 해요.',
    prompt: `규칙: "${rule.label}"\n도형마다 집합 안인지 밖인지 고르세요.`,
    input: { kind: 'assign', items, bins: [{ id: 'in', label: '집합 안' }, { id: 'out', label: '집합 밖' }] },
    check: recordCheck(expected, '도형'),
    answer: expected,
    explain: `"${rule.label}" 집합의 원소는 ${members.join(', ')}이에요.`,
    hints: ['도형마다 "이건 규칙에 맞나?" 하고 소리 내어 물어보세요.', level >= 3 ? '"그리고"는 두 조건에 모두 맞아야 해요. "또는"은 하나만 맞아도 돼요. "아닌 것"은 그 조건에 맞지 않아야 해요.' : '색·모양·크기 중 규칙이 말하는 것 하나만 보면 돼요.', `집합 안에 들어갈 도형은 ${members.length}개예요.`],
  };
};

/* ---------- 2일: 벤 다이어그램 ---------- */
type SetFn = (m: boolean[]) => boolean;
const REGION_NAME_2: Record<string, string> = { '10': 'A만', '01': 'B만', '11': 'A와 B 모두', '00': '둘 다 아님' };

export const day2: Generator = (level, rng) => {
  let A = randomAtom(rng), B = randomAtom(rng);
  for (let i = 0; i < 20 && (A.label === B.label); i++) B = randomAtom(rng);
  if (level <= 2) {
    // 네 영역 중 하나로 넣기 (모든 영역이 고르게 나오도록 시도)
    const n = level === 1 ? 6 : 8;
    let ts: Token[] = [];
    for (let t = 0; t < 300; t++) {
      ts = rng.sample(ALL_TOKENS, n);
      const regs = new Set(ts.map((x) => `${+A.test(x)}${+B.test(x)}`));
      if (regs.size >= (level === 1 ? 3 : 4)) break;
    }
    const items = ts.map((t, i) => ({ id: ID(i), label: tokenName(t), token: t }));
    const expected = Object.fromEntries(items.map((it) => [it.id, `${+A.test(it.token)}${+B.test(it.token)}`]));
    return {
      title: '벤 다이어그램에 넣기',
      story: `두 원이 겹친 그림을 벤 다이어그램이라고 해요. 원 A는 ${A.label}의 모임, 원 B는 ${B.label}의 모임이에요.`,
      prompt: '도형마다 들어갈 칸을 고르세요.',
      visual: { kind: 'venn', sets: [`A: ${A.label}`, `B: ${B.label}`] },
      input: { kind: 'assign', items, bins: Object.entries(REGION_NAME_2).map(([id, label]) => ({ id, label })) },
      check: recordCheck(expected, '도형'),
      answer: expected,
      explain: 'A에도 B에도 맞는 도형은 겹치는 부분(교집합)에, 둘 다 아니면 원 밖에 놓여요.',
      hints: ['도형마다 두 번 물어보세요. A에 맞나? B에 맞나?', '"예, 예"면 가운데, "예, 아니오"면 A만, "아니오, 예"면 B만, "아니오, 아니오"면 밖이에요.', `겹치는 부분에 들어갈 도형은 ${Object.values(expected).filter((v) => v === '11').length}개예요.`],
    };
  }
  if (level <= 4) {
    const ts = rng.sample(ALL_TOKENS, level === 3 ? 8 : 10);
    const qs: [string, (x: Token) => boolean][] = [
      ['A ∩ B (A와 B 모두에 속하는 것)', (x) => A.test(x) && B.test(x)],
      ['A ∪ B (A 또는 B에 속하는 것)', (x) => A.test(x) || B.test(x)],
      ['A − B (A에는 있고 B에는 없는 것)', (x) => A.test(x) && !B.test(x)],
      ...(level === 4 ? ([['A ∪ B의 바깥 (둘 다 아닌 것)', (x: Token) => !A.test(x) && !B.test(x)], ['A와 B 중 한쪽에만 속하는 것', (x: Token) => A.test(x) !== B.test(x)]] as [string, (x: Token) => boolean][]) : []),
    ];
    const [qLabel, fn] = rng.pick(qs);
    const n = ts.filter(fn).length;
    return {
      title: '집합 연산 세기',
      story: `A = ${A.label}, B = ${B.label}.`,
      prompt: `아래 도형 중 ${qLabel}은 몇 개일까요?`,
      visual: { kind: 'tokens', tokens: ts.map((t, i) => ({ id: ID(i), token: t })) },
      input: { kind: 'number', unit: '개' },
      check: numberCheck(n),
      answer: n,
      explain: `조건에 맞는 도형: ${ts.filter(fn).map(tokenName).join(', ') || '없음'} → ${n}개.`,
      hints: ['도형마다 A인지, B인지 표시해 보세요.', '∩는 "그리고", ∪는 "또는", −는 "빼기"예요.', `A에 속하는 것 ${ts.filter(A.test).length}개, B에 속하는 것 ${ts.filter(B.test).length}개예요.`],
    };
  }
  // 5: 색칠된 영역을 보고 식 고르기 (세 집합)
  const exprs: [string, SetFn][] = [
    ['A ∩ B ∩ C', (m) => m[0] && m[1] && m[2]],
    ['(A ∩ B) − C', (m) => m[0] && m[1] && !m[2]],
    ['A − (B ∪ C)', (m) => m[0] && !m[1] && !m[2]],
    ['A ∪ (B ∩ C)', (m) => m[0] || (m[1] && m[2])],
    ['(A ∪ B) ∩ C', (m) => (m[0] || m[1]) && m[2]],
    ['A ∩ (B ∪ C)', (m) => m[0] && (m[1] || m[2])],
    ['C − A', (m) => m[2] && !m[0]],
    ['(A ∩ C) ∪ (B ∩ C)', (m) => (m[0] && m[2]) || (m[1] && m[2])],
  ];
  const regions = Array.from({ length: 8 }, (_, r) => [!!(r & 4), !!(r & 2), !!(r & 1)]);
  const sig = (f: SetFn) => regions.map((m) => (f(m) ? 1 : 0)).join('');
  const pick = rng.pick(exprs);
  const wrong = rng.shuffle(exprs.filter((e) => sig(e[1]) !== sig(pick[1]))).slice(0, 3);
  const shade = regions.filter((m) => pick[1](m)).map((m) => m.map((b) => (b ? '1' : '0')).join(''));
  const { options, ids } = makeChoices(rng, [pick[0]], wrong.map((w) => w[0]));
  return {
    title: '색칠된 영역의 이름',
    story: '세 집합 A, B, C의 벤 다이어그램에서 일부가 색칠되어 있어요.',
    prompt: '색칠된 부분을 정확히 나타내는 식은 무엇일까요?',
    visual: { kind: 'venn', sets: ['A', 'B', 'C'], shade },
    input: { kind: 'choice', options },
    check: choiceCheck(ids, () => '그 식이 가리키는 부분을 직접 색칠해 보고 그림과 비교해 보세요.'),
    answer: ids,
    explain: `정답 식 ${pick[0]}로 칠한 칸이 그림과 똑같아요. 괄호 위치만 바뀌어도 칠해지는 칸이 달라져요. A∪(B∩C)와 (A∪B)∩C를 비교해 보세요.`,
    hints: ['식의 괄호 안부터 영역을 칠해 보세요.', '색칠된 부분이 C 안에 있는지, 밖에도 있는지 먼저 보세요.', `정답 식에는 "${pick[0].includes('C') ? 'C' : 'A'}"가 들어 있어요.`],
  };
};

/* ---------- 3일: 부분집합 ---------- */
const FRUITS = ['사과', '배', '귤', '포도', '딸기', '키위', '망고'];
export const day3: Generator = (level, rng) => {
  const n = level === 1 ? rng.int(2, 3) : level === 2 ? 4 : level === 3 ? rng.int(4, 5) : level === 4 ? rng.int(5, 6) : rng.int(5, 7);
  const items = rng.sample(FRUITS, n);
  const all = subsets(items);
  let prompt: string, count: number, explain: string;
  const [x, y] = items;
  if (level <= 2) {
    count = all.length;
    prompt = `과일 ${n}가지(${items.join(', ')})가 있어요. 도시락에 넣을 과일을 고르는 방법은 모두 몇 가지일까요? (아무것도 넣지 않는 것도 한 가지 방법이에요.)`;
    explain = `과일마다 넣거나 안 넣거나 두 가지예요. 2를 ${n}번 곱하면 ${count}가지예요.`;
  } else if (level === 3) {
    if (rng.chance(0.5)) {
      count = all.filter((s) => s.includes(x)).length;
      prompt = `과일 ${n}가지(${items.join(', ')}) 중에서 고를 때, ${x}${pp(x, '을')} 꼭 넣는 방법은 몇 가지일까요?`;
      explain = `${x}${pp(x, '은')} 넣기로 이미 정했어요. 나머지 ${n - 1}가지만 넣을지 말지 정하면 돼요. 2^${n - 1} = ${count}가지예요.`;
    } else {
      count = all.filter((s) => s.length === 2).length;
      prompt = `과일 ${n}가지(${items.join(', ')}) 중에서 정확히 2가지를 고르는 방법은 몇 가지일까요?`;
      explain = `두 개씩 짝을 모두 적으면 ${count}가지예요. (${n}×${n - 1}÷2)`;
    }
  } else if (level === 4) {
    count = all.filter((s) => s.includes(x) && !s.includes(y)).length;
    prompt = `과일 ${n}가지(${items.join(', ')}) 중에서 고를 때, ${x}${pp(x, '은')} 꼭 넣고 ${y}${pp(y, '은')} 절대 넣지 않는다면 방법은 몇 가지일까요?`;
    explain = `${x}${pp(x, '과')} ${y}${pp(y, '은')} 이미 정해졌어요. 나머지 ${n - 2}가지만 넣을지 말지 정하면 돼요. 2^${n - 2} = ${count}가지예요.`;
  } else {
    const k = rng.int(2, 3);
    if (rng.chance(0.5)) {
      count = all.filter((s) => s.length >= 1).length;
      prompt = `스위치가 ${n}개 달린 실험 장치가 있어요. 스위치마다 켜거나 끌 수 있어요. 적어도 한 개는 켜져 있는 상태는 모두 몇 가지일까요?`;
      explain = `켜고 끄는 상태는 모두 2^${n} = ${2 ** n}가지예요. 모두 꺼진 1가지를 빼면 ${count}가지예요.`;
    } else {
      count = all.filter((s) => s.length === k).length;
      prompt = `${n}명 중에서 ${k}명을 뽑아 탐사대를 만들려고 해요. 서로 다른 탐사대는 몇 가지일까요?`;
      explain = `${n}명 중 ${k}명을 고르는 방법은 ${nCr(n, k)}가지예요. ${n}개짜리 집합에서 원소가 ${k}개인 부분집합의 수와 같아요.`;
    }
  }
  return {
    title: '부분집합 세기',
    prompt,
    input: { kind: 'number', unit: '가지' },
    check: numberCheck(count, (v) => (v === count - 1 ? '거의 다 왔어요! 빠뜨린 경우가 하나 있어요. 아무것도 고르지 않는 경우도 세었나요?' : undefined)),
    answer: count,
    explain,
    hints: ['하나씩 넣을지 말지 정한다고 생각해 보세요.', '원소가 1개면 2가지, 2개면 4가지, 3개면 8가지… 하나 늘 때마다 어떻게 변하나요?', '원소가 하나 늘 때마다 방법의 수는 2배가 돼요.'],
  };
};

/* ---------- 4일: 포함·배제 ---------- */
const CLUBS = [['축구', '줄넘기'], ['피아노', '수영'], ['고양이', '강아지'], ['수학 퍼즐', '레고'], ['딸기우유', '초코우유']];
export const day4: Generator = (level, rng) => {
  const [p, q] = rng.pick(CLUBS);
  const onlyA = rng.int(2, 9), onlyB = rng.int(2, 9), both = rng.int(1, 6), neither = rng.int(1, 6);
  const A = onlyA + both, B = onlyB + both;
  if (level === 5) {
    const r = Array.from({ length: 7 }, () => rng.int(1, 6)); // a, b, c, ab, ac, bc, abc 영역(정확히)
    const [a, b, c, ab, ac, bc, abc] = r;
    const total = r.reduce((s, x) => s + x, 0);
    const SA = a + ab + ac + abc, SB = b + ab + bc + abc, SC = c + ac + bc + abc;
    const AB = ab + abc, AC = ac + abc, BC = bc + abc;
    return {
      title: '세 모둠 포함·배제',
      story: `탐구 캠프 참가자 모두가 미술·과학·음악 중 적어도 하나를 신청했어요. 미술 ${SA}명, 과학 ${SB}명, 음악 ${SC}명. 미술과 과학 둘 다 ${AB}명, 미술과 음악 둘 다 ${AC}명, 과학과 음악 둘 다 ${BC}명, 세 가지 모두 ${abc}명이에요.`,
      prompt: '캠프 참가자는 모두 몇 명일까요?',
      visual: { kind: 'venn', sets: ['미술', '과학', '음악'] },
      input: { kind: 'number', unit: '명' },
      check: numberCheck(total),
      answer: total,
      explain: `${SA}+${SB}+${SC} − ${AB} − ${AC} − ${BC} + ${abc} = ${total}. 둘씩 겹친 사람은 두 번 세었으니 빼요. 세 가지 모두 한 사람은 세 번 더하고 세 번 빼서 한 번도 안 센 셈이 됐어요. 그래서 한 번 다시 더해요.`,
      hints: ['세 수를 그냥 더하면 겹친 사람이 여러 번 세어져요.', '둘씩 겹친 수를 빼면, 세 가지 모두 한 사람은 몇 번 세어졌을까요?', '3번 더하고 3번 빼면 "세 가지 모두" 부분은 한 번도 안 센 셈이에요. 한 번 더해 주세요.'],
    };
  }
  let prompt: string, ansN: number, explain: string;
  let counts: Record<string, number | string> | undefined;
  if (level === 1) {
    counts = { '10': onlyA, '01': onlyB, '11': both };
    prompt = `그림에서 ${p}${pp(String(p), '을')} 좋아하는 친구는 모두 몇 명일까요?`;
    ansN = A;
    explain = `${p}만 좋아하는 ${onlyA}명 + 둘 다 좋아하는 ${both}명 = ${A}명.`;
  } else if (level === 2) {
    prompt = `${p}${pp(String(p), '을')} 좋아하는 친구 ${A}명, ${q}${pp(String(q), '을')} 좋아하는 친구 ${B}명, 둘 다 좋아하는 친구 ${both}명이에요. 둘 중 하나라도 좋아하는 친구는 몇 명일까요?`;
    ansN = A + B - both;
    explain = `${A} + ${B} − ${both} = ${ansN}. 둘 다 좋아하는 친구는 두 번 세었으니 한 번 빼요.`;
  } else if (level === 3) {
    const N = A + B - both + neither;
    prompt = `우리 반은 ${N}명이에요. ${p}${pp(String(p), '을')} 좋아하는 친구는 ${A}명, ${q}${pp(String(q), '을')} 좋아하는 친구는 ${B}명, 둘 다 좋아하는 친구는 ${both}명이에요. 둘 다 좋아하지 않는 친구는 몇 명일까요?`;
    ansN = neither;
    explain = `하나라도 좋아하는 친구 = ${A}+${B}−${both} = ${A + B - both}명. ${N} − ${A + B - both} = ${neither}명.`;
  } else {
    const N = A + B - both;
    prompt = `우리 반 ${N}명은 모두 ${p}${pp(String(p), '과')} ${q} 중 적어도 하나를 좋아해요. ${p}${pp(String(p), '을')} 좋아하는 친구는 ${A}명, ${q}${pp(String(q), '을')} 좋아하는 친구는 ${B}명이에요. 둘 다 좋아하는 친구는 몇 명일까요?`;
    ansN = both;
    explain = `${A} + ${B} = ${A + B}명은 반 친구 수 ${N}보다 ${both}명 많아요. 이만큼은 두 번 센 친구예요. 바로 둘 다 좋아하는 친구예요.`;
  }
  return {
    title: '겹친 것 세기',
    prompt,
    visual: { kind: 'venn', sets: [p, q], counts },
    input: { kind: 'number', unit: '명' },
    check: numberCheck(ansN),
    answer: ansN,
    explain,
    hints: ['벤 다이어그램을 그리고 겹치는 부분부터 채워 보세요.', '두 모임의 수를 더하면 겹친 친구는 몇 번 세어질까요?', '|A ∪ B| = |A| + |B| − |A ∩ B|'],
  };
};

/* ---------- 5일: 명제와 논리 연산 ---------- */
const envText = (env: Record<string, boolean>) => Object.entries(env).map(([k, v]) => `${k}=${v ? '참' : '거짓'}`).join(', ');

function nontrivial(rng: Rng, vars: string[], depth: number): Expr {
  for (let i = 0; i < 100; i++) {
    const e = randomExpr(rng, vars, depth);
    const col = truthColumn(e, vars);
    if (col.some(Boolean) && col.some((x) => !x) && varsOf(e).length === vars.length) return e;
  }
  return vars.length === 2 ? AND(V(vars[0]), NOT(V(vars[1]))) : AND(OR(V('A'), V('B')), NOT(V('C')));
}

export const day5: Generator = (level, rng) => {
  const vars = level >= 3 && level !== 4 ? ['A', 'B', 'C'] : ['A', 'B'];
  const e = level === 1 ? rng.pick([AND(V('A'), V('B')), OR(V('A'), V('B')), NOT(V('A'))]) : nontrivial(rng, vars, level === 2 ? 1 : 2);
  const story = '스위치 A, B, C가 켜지면 "참", 꺼지면 "거짓"이에요. 전구는 식이 참일 때 켜져요.';
  if (level <= 3) {
    const env = Object.fromEntries(vars.map((v) => [v, rng.chance(0.5)]));
    const val = evalExpr(e, env);
    const { options, ids } = fixedChoices(['참 (전구 켜짐)', '거짓 (전구 꺼짐)'], [val ? '참 (전구 켜짐)' : '거짓 (전구 꺼짐)']);
    return {
      title: '논리 회로 읽기',
      story,
      prompt: `식: ${showExpr(e)}\n스위치 상태: ${envText(env)}\n전구는 켜질까요?`,
      input: { kind: 'choice', options },
      check: choiceCheck(ids),
      answer: ids,
      explain: `스위치 값(${envText(env)})을 넣고 괄호 안부터 계산하면 ${val ? '참' : '거짓'}이에요.`,
      hints: ['"그리고"는 둘 다 참일 때만 참이에요. "또는"은 하나만 참이어도 참이에요. "아님"은 참과 거짓을 뒤집어요.', '괄호 안부터 하나씩 참/거짓으로 바꿔 써 보세요.', `가장 마지막에 계산하는 것은 "${e.t === 'and' ? '그리고' : e.t === 'or' ? '또는' : e.t === 'not' ? '아님' : '변수'}"예요.`],
    };
  }
  if (level === 4) {
    const rows = truthRows(vars);
    const label = (env: Record<string, boolean>) => vars.map((v) => `${v} ${env[v] ? '켬' : '끔'}`).join(', ');
    const correct = rows.filter((r) => evalExpr(e, r)).map(label);
    const { options, ids } = fixedChoices(rows.map(label), correct);
    return {
      title: '전구를 켜는 방법',
      story,
      prompt: `식: ${showExpr(e)}\n전구가 켜지는 스위치 상태를 모두 고르세요.`,
      input: { kind: 'choice', options, multi: true },
      check: choiceCheck(ids),
      answer: ids,
      explain: `전구가 켜지는 경우: ${correct.join(' / ')}.`,
      hints: ['네 가지 상태를 하나씩 식에 넣어 보세요.', '"그리고"를 가장 마지막에 계산한다면 두 부분이 모두 참이어야 해요.', `전구가 켜지는 상태는 ${correct.length}가지예요.`],
    };
  }
  const n = truthColumn(e, vars).filter(Boolean).length;
  return {
    title: '켜지는 경우의 수',
    story,
    prompt: `식: ${showExpr(e)}\n스위치 3개를 켜고 끄는 8가지 상태 중 전구가 켜지는 것은 몇 가지일까요?`,
    input: { kind: 'number', unit: '가지' },
    check: numberCheck(n),
    answer: n,
    explain: `8가지 상태를 모두 확인하면 ${n}가지에서 참이에요.`,
    hints: ['8가지 상태를 표로 적어 보세요. 이 표가 진리표예요.', '식을 두 부분으로 나눠서, 부분마다 참인 경우를 먼저 찾아보세요.', 'A가 켜진 4가지와 꺼진 4가지를 나눠서 세어 보세요.'],
  };
};

/* ---------- 6일: 진리표와 같은 식 ---------- */
const EQUIVS: { base: (x: Expr, y: Expr, z: Expr) => Expr; same: (x: Expr, y: Expr, z: Expr) => Expr; traps: ((x: Expr, y: Expr, z: Expr) => Expr)[] }[] = [
  { base: (x, y) => NOT(AND(x, y)), same: (x, y) => OR(NOT(x), NOT(y)), traps: [(x, y) => AND(NOT(x), NOT(y)), (x, y) => OR(NOT(x), y), (x, y) => AND(x, NOT(y))] },
  { base: (x, y) => NOT(OR(x, y)), same: (x, y) => AND(NOT(x), NOT(y)), traps: [(x, y) => OR(NOT(x), NOT(y)), (x, y) => AND(NOT(x), y), (x, y) => OR(x, NOT(y))] },
  { base: (x, y) => IMP(x, y), same: (x, y) => OR(NOT(x), y), traps: [(x, y) => IMP(y, x), (x, y) => AND(x, y), (x, y) => OR(x, NOT(y))] },
  { base: (x, y, z) => AND(x, OR(y, z)), same: (x, y, z) => OR(AND(x, y), AND(x, z)), traps: [(x, y, z) => OR(AND(x, y), z), (x, y, z) => AND(OR(x, y), z), (x, y, z) => OR(x, AND(y, z))] },
  { base: (x, y, z) => OR(x, AND(y, z)), same: (x, y, z) => AND(OR(x, y), OR(x, z)), traps: [(x, y, z) => AND(OR(x, y), z), (x, y, z) => OR(AND(x, y), z), (x, y, z) => AND(x, OR(y, z))] },
];

export const day6: Generator = (level, rng) => {
  if (level <= 3) {
    const vars = level === 3 ? ['A', 'B', 'C'] : ['A', 'B'];
    const e = level === 1 ? rng.pick([AND(V('A'), V('B')), OR(V('A'), V('B'))]) : nontrivial(rng, vars, 2);
    const col = truthColumn(e, vars);
    return {
      title: '진리표 완성하기',
      story: '진리표는 나올 수 있는 경우를 빠짐없이 적은 표예요. 변수가 하나 늘면 줄 수가 두 배가 돼요.',
      prompt: `식 "${showExpr(e)}"의 결과 칸을 채우세요.`,
      input: { kind: 'truth', vars, exprLabel: showExpr(e) },
      check: (a) => {
        const arr = a as (boolean | null)[];
        if (!Array.isArray(arr) || arr.length !== col.length || arr.some((x) => x === null || x === undefined)) return no('모든 칸을 채워 주세요.');
        const wrong = arr.filter((x, i) => x !== col[i]).length;
        return wrong === 0 ? ok() : no(`${wrong}칸이 틀렸어요.`);
      },
      answer: col,
      explain: `결과 열: ${col.map((b) => (b ? '참' : '거짓')).join(', ')}.`,
      hints: ['한 줄씩 변수 값을 식에 넣어 계산해요.', '"그리고"는 둘 다 참인 줄에만 참이에요.', `참이 되는 줄은 ${col.filter(Boolean).length}개예요.`],
    };
  }
  if (level === 4) {
    const vars = ['A', 'B'];
    const e = nontrivial(rng, vars, 2);
    const col = truthColumn(e, vars);
    const wrong: Expr[] = [];
    for (let i = 0; i < 200 && wrong.length < 3; i++) {
      const w = nontrivial(rng, vars, 2);
      if (!equivalent(w, e, vars) && !wrong.some((x) => showExpr(x) === showExpr(w))) wrong.push(w);
    }
    const { options, ids } = makeChoices(rng, [showExpr(e)], wrong.map((w) => showExpr(w)));
    return {
      title: '표를 보고 식 찾기',
      prompt: '아래 진리표와 결과가 똑같이 나오는 식은 무엇일까요?',
      visual: { kind: 'tables', tables: [{ title: '진리표', columns: ['A', 'B', '결과'], rows: truthRows(vars).map((env, i) => [env.A ? '참' : '거짓', env.B ? '참' : '거짓', col[i] ? '참' : '거짓']) }] },
      input: { kind: 'choice', options },
      check: choiceCheck(ids, () => '그 식으로 표를 직접 계산해 보세요. 결과가 다른 줄이 있어요.'),
      answer: ids,
      explain: `"${showExpr(e)}"로 계산해야 네 줄의 결과가 모두 같아요.`,
      hints: ['결과가 "참"인 줄을 먼저 보세요.', '선택지 식마다 4줄을 계산해 표와 비교해요.', `참인 줄: ${truthRows(vars).filter((_, i) => col[i]).map((r) => `A=${r.A ? '참' : '거짓'}, B=${r.B ? '참' : '거짓'}`).join(' / ')}`],
    };
  }
  const eq = rng.pick(EQUIVS);
  const [x, y, z] = rng.shuffle([V('A'), V('B'), V('C')]);
  const base = eq.base(x, y, z);
  const vars = varsOf(base);
  const same = eq.same(x, y, z);
  const traps = eq.traps.map((t) => t(x, y, z)).filter((t) => !equivalent(t, base, vars));
  const { options, ids } = makeChoices(rng, [showExpr(same)], traps.map((t) => showExpr(t)));
  return {
    title: '항상 같은 식',
    story: '두 식이 어떤 경우에도 결과가 같으면 "논리적으로 같다"고 해요.',
    prompt: `"${showExpr(base)}"${pp(showExpr(base), '과')} 결과가 언제나 같은 식은 무엇일까요?`,
    input: { kind: 'choice', options },
    check: choiceCheck(ids, () => '진리표를 만들어 비교해 보세요. 결과가 다른 줄이 있어요.'),
    answer: ids,
    explain: `진리표를 그려 보면 "${showExpr(base)}"와 "${showExpr(same)}"는 모든 줄이 같아요.${eq === EQUIVS[0] || eq === EQUIVS[1] ? ' 드모르간 법칙이에요. "아님"을 괄호 안으로 넣으면 "그리고"와 "또는"이 서로 바뀌어요.' : ''}`,
    hints: ['두 식의 진리표를 나란히 그려 보세요.', '"아님"을 괄호 안으로 넣으면 "그리고"와 "또는"이 서로 바뀌어요.', '변수가 모두 참인 줄과 모두 거짓인 줄부터 비교해 보세요.'],
  };
};

