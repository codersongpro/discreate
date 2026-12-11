import { pp } from './util';
/* 3주차: 조합, 비둘기집, 불변량, 점화식, 이진수, 그래프 입문 (13~18일) */
import type { Generator, Graph } from '../../core/types';
import { combinations, gridPaths, pigeonGuarantee, stairWays } from '../../core/combinatorics';
import { randomGraph, degree, LETTERS } from '../../core/graph';
import { choiceCheck, makeChoices, fixedChoices, numberCheck, ok, no } from './util';

/* ---------- 13일: 조합과 파스칼 삼각형 ---------- */
export const day13: Generator = (level, rng) => {
  if (level <= 2) {
    const n = level === 1 ? rng.int(3, 5) : rng.int(5, 7);
    const k = level === 1 ? 2 : rng.int(2, 3);
    const c = combinations(Array.from({ length: n }, (_, i) => i), k).length;
    const story = k === 2 ? `탐구 모둠 ${n}팀이 서로 한 번씩 퀴즈 대결을 해요. 대결은 모두 몇 번?` : `연구원 ${n}명 중 ${k}명을 뽑아 탐사팀을 만들어요 (뽑는 순서는 상관없어요). 방법은 몇 가지?`;
    return {
      title: '순서 없이 고르기',
      prompt: story,
      input: { kind: 'number', unit: k === 2 ? '번' : '가지' },
      check: numberCheck(c, (x) => (x === c * (k === 2 ? 2 : 6) ? '순서까지 세었어요. 같은 사람들이면 순서가 달라도 같은 팀이에요.' : undefined)),
      answer: c,
      explain: `줄 세우는 방법 ${Array.from({ length: k }, (_, i) => n - i).join('×')}에서 같은 모둠이 ${k === 2 ? 2 : 6}번씩 겹쳐 세어지니 나눠요 → ${c}.`,
      hints: ['순서가 있는 경우를 먼저 세어 보세요.', '(가, 나)와 (나, 가)는 같은 경우예요.', `순서 있는 경우를 ${k === 2 ? 2 : 6}로 나눠요.`],
    };
  }
  const rows = level === 3 ? 2 : level === 4 ? rng.int(3, 4) : 4;
  const cols = level === 3 ? rng.int(2, 3) : level === 4 ? 4 : 4;
  const blocked: [number, number][] = level === 5 ? [[rng.int(1, rows - 1), rng.int(1, cols - 1)]] : [];
  const n = gridPaths(rows, cols, blocked);
  return {
    title: '격자 길 세기',
    story: '로봇은 격자의 선을 따라 오른쪽(→)이나 아래(↓)로만 움직일 수 있어요.',
    prompt: `왼쪽 위 출발점에서 오른쪽 아래 도착점까지 가는 길은 몇 가지일까요?${blocked.length ? ' (✕ 표시된 교차점은 공사 중이라 지나갈 수 없어요.)' : ''}`,
    visual: { kind: 'grid', rows, cols, blocked },
    input: { kind: 'number', unit: '가지' },
    check: numberCheck(n),
    answer: n,
    explain: blocked.length ? `교차점마다 "위에서 오는 길 + 왼쪽에서 오는 길"을 더해 가며 적고, 막힌 점은 0으로 두면 도착점에 ${n}이 돼요.` : `교차점마다 위 + 왼쪽 수를 더하면 파스칼 삼각형이 생겨요. 도착점의 수는 ${n} = C(${rows + cols}, ${rows}).`,
    hints: ['맨 윗줄과 맨 왼쪽 줄의 교차점으로 가는 길은 각각 1가지예요.', '어떤 교차점에 오는 길 = 위에서 오는 길 수 + 왼쪽에서 오는 길 수.', blocked.length ? '막힌 교차점에는 0을 적고 계속 더해요.' : `총 ${rows + cols}번 움직이고 그중 ${rows}번이 ↓예요. ↓을 어디서 할지 고르는 방법 수와 같아요.`],
  };
};

/* ---------- 14일: 비둘기집 원리 ---------- */
export const day14: Generator = (level, rng) => {
  if (level === 1) {
    const c = rng.int(2, 5);
    const n = pigeonGuarantee(c, 2);
    return {
      title: '깜깜한 서랍의 양말',
      prompt: `깜깜한 서랍에 ${c}가지 색 양말이 아주 많이 섞여 있어요. 같은 색 한 켤레(2짝)를 반드시 얻으려면 최소 몇 짝을 꺼내야 할까요?`,
      input: { kind: 'number', unit: '짝' },
      check: numberCheck(n, (x) => (x === c ? '운이 가장 나쁘면 그만큼 꺼내도 모두 다른 색일 수 있어요.' : undefined)),
      answer: n,
      explain: `가장 운이 나쁜 경우 ${c}짝이 모두 다른 색이에요. 한 짝을 더 꺼내면 반드시 어떤 색과 겹쳐요 → ${n}짝.`,
      hints: ['"반드시"는 가장 운이 나쁜 경우에도 된다는 뜻이에요.', `${c}짝을 꺼냈는데 모두 다른 색일 수 있을까요?`, '색의 수보다 하나 더 꺼내면 돼요.'],
    };
  }
  if (level === 2) {
    const m = rng.int(3, 6), q = rng.int(2, 4), r = rng.int(1, m - 1);
    const n = m * q + r;
    const ans = q + 1;
    return {
      title: '모둠 나누기',
      prompt: `학생 ${n}명을 ${m}개 모둠으로 나눠요(어떻게 나누든 상관없어요). 그러면 반드시 적어도 몇 명이 있는 모둠이 생길까요? (가장 큰 수를 답하세요)`,
      input: { kind: 'number', unit: '명' },
      check: numberCheck(ans),
      answer: ans,
      explain: `모든 모둠이 ${q}명 이하라면 최대 ${m}×${q} = ${m * q}명뿐이에요. ${n}명이니 어떤 모둠은 ${ans}명 이상이에요. 고르게 나누면 ${ans}명보다 많아지지 않게 할 수 있어요.`,
      hints: ['최대한 고르게 나눠 보세요.', `모든 모둠이 ${q}명이면 몇 명일까요?`, `${n} ÷ ${m}의 몫과 나머지를 생각해요.`],
    };
  }
  if (level <= 4) {
    const [thing, m] = level === 3 ? rng.pick([['색', rng.int(3, 5)], ['모양', rng.int(3, 4)]] as [string, number][]) : rng.pick([['태어난 달', 12], ['태어난 요일', 7]] as [string, number][]);
    const k = level === 3 ? 3 : rng.int(2, 4);
    const n = pigeonGuarantee(m, k);
    return {
      title: '반드시 겹치는 수',
      prompt: level === 3 ? `상자에 ${m}가지 ${thing}의 구슬이 아주 많이 있어요. 눈을 감고 꺼낼 때 같은 ${thing} 구슬 ${k}개를 반드시 얻으려면 최소 몇 개를 꺼내야 할까요?` : `몇 명이 모여야 ${thing}${pp(String(thing), '이')} 같은 사람이 반드시 ${k}명 이상 있을까요? (최소 인원)`,
      input: { kind: 'number', unit: level === 3 ? '개' : '명' },
      check: numberCheck(n),
      answer: n,
      explain: `가장 나쁜 경우: ${m}가지가 모두 ${k - 1}개(명)씩 → ${m}×${k - 1} = ${m * (k - 1)}. 하나만 더하면 반드시 ${k}개가 돼요 → ${n}.`,
      hints: ['가장 운이 나쁜 경우를 만들어 보세요.', `모든 종류가 ${k - 1}개씩일 때까지는 아직 아니에요.`, `${m} × ${k - 1} + 1`],
    };
  }
  const counts = { 빨강: rng.int(3, 7), 파랑: rng.int(3, 7), 초록: rng.int(3, 7) };
  const colors = Object.keys(counts) as (keyof typeof counts)[];
  if (rng.chance(0.5)) {
    const want = rng.pick(colors);
    const k = 2;
    const n = colors.filter((c) => c !== want).reduce((s, c) => s + counts[c], 0) + k;
    return {
      title: '원하는 색 두 개',
      prompt: `주머니에 ${colors.map((c) => `${c} ${counts[c]}개`).join(', ')}의 구슬이 있어요. 보지 않고 꺼낼 때, ${want} 구슬 2개를 반드시 얻으려면 최소 몇 개를 꺼내야 할까요?`,
      input: { kind: 'number', unit: '개' },
      check: numberCheck(n),
      answer: n,
      explain: `가장 나쁜 경우 ${want}이 아닌 구슬 ${n - 2}개를 먼저 모두 꺼내요. 그다음 2개는 반드시 ${want}이에요 → ${n}개.`,
      hints: ['원하지 않는 구슬이 먼저 다 나오는 경우를 생각해요.', `${want}이 아닌 구슬은 모두 몇 개인가요?`, '그 수에 2를 더해요.'],
    };
  }
  const n = colors.reduce((s, c) => s + counts[c], 0) - Math.min(...colors.map((c) => counts[c])) + 1;
  return {
    title: '세 가지 색 모두',
    prompt: `주머니에 ${colors.map((c) => `${c} ${counts[c]}개`).join(', ')}의 구슬이 있어요. 세 가지 색을 모두 반드시 얻으려면 최소 몇 개를 꺼내야 할까요?`,
    input: { kind: 'number', unit: '개' },
    check: numberCheck(n),
    answer: n,
    explain: `가장 나쁜 경우 가장 많은 두 색을 모두 꺼낼 때까지 한 색이 안 나와요: ${n - 1}개. 하나 더 꺼내면 반드시 세 번째 색 → ${n}개.`,
    hints: ['어떤 색이 가장 늦게 나오면 가장 곤란할까요?', '가장 적은 색이 끝까지 안 나온다고 생각해 봐요.', '많은 두 색의 개수를 더하고 1을 더해요.'],
  };
};

/* ---------- 15일: 홀짝과 불변량 ---------- */
export const day15: Generator = (level, rng) => {
  if (level === 1) {
    const n = rng.int(5, 15);
    const start = rng.pick(['앞면', '뒷면']);
    const other = start === '앞면' ? '뒷면' : '앞면';
    const res = n % 2 === 0 ? start : other;
    const { options, ids } = fixedChoices(['앞면', '뒷면'], [res]);
    return {
      title: '동전 뒤집기',
      prompt: `동전이 ${start}이 보이게 놓여 있어요. ${n}번 뒤집으면 어느 면이 보일까요?`,
      input: { kind: 'choice', options },
      check: choiceCheck(ids),
      answer: ids,
      explain: `두 번 뒤집으면 제자리예요. ${n}은 ${n % 2 === 0 ? '짝수' : '홀수'}이니 ${res}.`,
      hints: ['1번, 2번, 3번 뒤집었을 때를 차례로 써 보세요.', '두 번 뒤집으면 어떻게 되나요?', `${n}이 짝수인지 홀수인지만 보면 돼요.`],
    };
  }
  if (level === 5) {
    if (rng.chance(0.5)) {
      const r = rng.int(2, 5), c = rng.int(3, 6);
      const n = r * c - 1;
      return {
        title: '초콜릿 자르기',
        prompt: `${r}×${c} 칸짜리 초콜릿 판을 한 칸짜리 조각으로 모두 나누려고 해요. 한 번에 조각 하나를 직선으로 잘라 두 조각으로 만들 수 있어요. 최소 몇 번 잘라야 할까요?`,
        input: { kind: 'number', unit: '번' },
        check: numberCheck(n),
        answer: n,
        explain: `한 번 자를 때마다 조각 수는 정확히 1개 늘어요(불변량!). 1개에서 ${r * c}개가 되려면 어떻게 자르든 ${n}번.`,
        hints: ['한 번 자르면 조각 수는 몇 개 늘어나나요?', '처음 조각 수와 마지막 조각 수를 생각해요.', '자르는 순서와 상관없이 늘어나는 양이 같아요.'],
      };
    }
    const n = rng.int(5, 12);
    const sum = (n * (n + 1)) / 2;
    const res = sum % 2 === 0 ? '짝수' : '홀수';
    const { options, ids } = fixedChoices(['짝수', '홀수', '그때그때 다르다'], [res]);
    return {
      title: '칠판의 마지막 수',
      prompt: `칠판에 1부터 ${n}까지 수가 적혀 있어요. 두 수를 지우고 그 둘의 차(큰 수 − 작은 수)를 적는 일을 수가 하나 남을 때까지 반복해요. 마지막 수는?`,
      input: { kind: 'choice', options },
      check: choiceCheck(ids, () => '여러 번 직접 해 보고, 매번 변하지 않는 것이 무엇인지 찾아보세요.'),
      answer: ids,
      explain: `a와 b를 지우고 a−b를 쓰면 전체 합은 2b만큼 줄어요 → 합의 홀짝은 절대 변하지 않아요. 처음 합 ${sum}이 ${res}이므로 마지막 수도 ${res}.`,
      hints: ['작은 수(1~4)로 직접 여러 번 해 보세요.', '모든 수의 합이 어떻게 변하는지 보세요.', `처음 합은 ${sum}이에요.`],
    };
  }
  // 2~4: 문을 지날 때마다 순서가 바뀌는 등산로 (트리 그래프)
  const starts = level === 2 ? 3 : level === 3 ? 4 : 6;
  const g: Graph = { nodes: [{ id: '★', x: 50, y: 33 }], edges: [] };
  const mids = level === 4 ? 3 : 2;
  const midIds: string[] = [];
  for (let m = 0; m < mids; m++) {
    const ang = (m / mids) * Math.PI * 2 + 0.4;
    const id = `m${m}`;
    g.nodes.push({ id, x: 50 + Math.cos(ang) * 20, y: 33 + Math.sin(ang) * 14, label: '' });
    g.edges.push({ a: '★', b: id, gate: rng.chance(0.5) });
    midIds.push(id);
  }
  const startIds = LETTERS.slice(0, starts);
  startIds.forEach((s, i) => {
    const ang = (i / starts) * Math.PI * 2 + 0.2;
    g.nodes.push({ id: s, x: 50 + Math.cos(ang) * 44, y: 34 + Math.sin(ang) * 30 });
    const near = midIds.reduce((best, m) => {
      const n = g.nodes.find((x) => x.id === m)!, b = g.nodes.find((x) => x.id === best)!;
      const p = g.nodes.at(-1)!;
      return Math.hypot(n.x - p.x, n.y - p.y) < Math.hypot(b.x - p.x, b.y - p.y) ? m : best;
    });
    // 문 개수 1~3개를 한 선에 표시 (gate 수는 w 로 저장)
    g.edges.push({ a: s, b: near, gate: true, w: rng.int(0, 3) });
  });
  g.edges.forEach((e) => { if (e.w === undefined) e.w = e.gate ? rng.int(1, 2) : 0; e.gate = (e.w ?? 0) > 0; });
  const gatesTo = (s: string) => {
    const e1 = g.edges.find((e) => e.a === s)!;
    const e2 = g.edges.find((e) => e.a === '★' && e.b === e1.b)!;
    return (e1.w ?? 0) + (e2.w ?? 0);
  };
  const correct = startIds.filter((s) => gatesTo(s) % 2 === 1);
  if (correct.length === 0 || correct.length === startIds.length) return day15(level, rng);
  const { options, ids } = fixedChoices(startIds, correct);
  return {
    title: '문을 지나는 등산',
    story: '두 친구 미루(앞)와 소이(뒤)가 한 줄로 산꼭대기 ★까지 올라가요. 길 위의 ■ 하나가 울타리 문 하나예요. 문에 도착하면 앞사람이 문을 열고 기다리고, 뒷사람이 먼저 지나가요. 그래서 문을 하나 지날 때마다 두 사람의 순서가 바뀌어요.',
    prompt: '출발할 때 미루가 앞에 섰어요. 소이가 먼저 꼭대기에 도착하게 되는 출발지를 모두 고르세요.',
    visual: { kind: 'gates', graph: g, starts: startIds, top: '★' },
    input: { kind: 'choice', options, multi: true },
    check: choiceCheck(ids, () => '출발지마다 꼭대기까지 지나는 문의 개수를 모두 더해 보세요.'),
    answer: ids,
    explain: `문을 짝수 번 지나면 원래 순서, 홀수 번 지나면 바뀐 순서예요. 문 개수가 홀수인 출발지: ${correct.join(', ')}. (${startIds.map((s) => `${s}:${gatesTo(s)}개`).join(', ')})`,
    hints: ['문을 1번, 2번 지나면 순서가 각각 어떻게 되나요?', '출발지마다 지나는 문의 개수만 세면 돼요.', '문 개수가 홀수인 곳을 찾아요.'],
  };
};

/* ---------- 16일: 규칙과 점화식 ---------- */
export const day16: Generator = (level, rng) => {
  if (level <= 2) {
    const n = level === 1 ? rng.int(3, 4) : rng.int(5, 7);
    const w = stairWays(n);
    return {
      title: '계단 오르기',
      prompt: `계단이 ${n}칸 있어요. 한 번에 1칸 또는 2칸씩 오를 수 있어요. 꼭대기까지 오르는 방법은 몇 가지일까요?`,
      input: { kind: 'number', unit: '가지' },
      check: numberCheck(w),
      answer: w,
      explain: `마지막 걸음이 1칸이면 앞에서 ${n - 1}칸을 오른 방법, 2칸이면 ${n - 2}칸을 오른 방법 → f(${n}) = f(${n - 1}) + f(${n - 2}) = ${w}.`,
      hints: ['1칸, 2칸, 3칸짜리 계단부터 직접 세어 보세요.', '마지막 한 걸음이 1칸인지 2칸인지로 나눠 보세요.', `f(1)=1, f(2)=2, f(3)=3, f(4)=5 … 앞의 두 수를 더해요.`],
    };
  }
  if (level === 3) {
    const n = rng.int(4, 7);
    const w = stairWays(n);
    return {
      title: '도미노 타일 깔기',
      prompt: `가로 ${n}칸, 세로 2칸인 복도를 1×2 도미노 타일로 빈틈없이 덮으려고 해요. 타일은 세워도 눕혀도 돼요. 방법은 몇 가지일까요?`,
      input: { kind: 'number', unit: '가지' },
      check: numberCheck(w),
      answer: w,
      explain: `왼쪽 끝에 세운 타일 1개(남은 길이 ${n - 1}) 또는 눕힌 타일 2개(남은 길이 ${n - 2}) → 계단 문제와 같은 규칙: ${w}가지.`,
      hints: ['가로 1, 2, 3칸일 때를 그려 보세요.', '맨 왼쪽을 어떻게 덮는지로 경우를 나눠요.', '계단 오르기와 같은 수가 나와요!'],
    };
  }
  if (level === 4) {
    const a = rng.int(1, 4), b = rng.int(a, 6);
    const seq = [a, b];
    while (seq.length < 7) seq.push(seq.at(-1)! + seq.at(-2)!);
    const ans = seq[6];
    return {
      title: '다음 수 찾기',
      prompt: `규칙에 따라 수가 이어져요: ${seq.slice(0, 6).join(', ')}, ? — ?에 알맞은 수는?`,
      input: { kind: 'number' },
      check: numberCheck(ans),
      answer: ans,
      explain: `각 수는 바로 앞 두 수의 합이에요: ${seq[4]} + ${seq[5]} = ${ans}.`,
      hints: ['이웃한 수의 차이를 적어 보세요.', '차이들이 앞의 수와 같지 않나요?', '바로 앞 두 수를 더해 보세요.'],
    };
  }
  const n = rng.int(4, 7);
  const w = stairWays(n, [1, 2, 3]);
  return {
    title: '세 칸 점프 계단',
    prompt: `계단 ${n}칸을 한 번에 1칸, 2칸, 또는 3칸씩 오를 수 있어요. 방법은 몇 가지일까요?`,
    input: { kind: 'number', unit: '가지' },
    check: numberCheck(w),
    answer: w,
    explain: `f(n) = f(n−1) + f(n−2) + f(n−3). f(0)=1, f(1)=1, f(2)=2, f(3)=4 … → f(${n}) = ${w}.`,
    hints: ['마지막 걸음이 1, 2, 3칸인 경우로 나눠요.', 'f(0)=1, f(1)=1, f(2)=2부터 표를 만들어요.', '바로 앞 세 수를 더해요.'],
  };
};

/* ---------- 17일: 이진수와 부호 ---------- */
export const day17: Generator = (level, rng) => {
  const vals4 = [8, 4, 2, 1], vals5 = [16, 8, 4, 2, 1];
  if (level === 1) {
    const on = vals4.map(() => rng.chance(0.5));
    if (!on.some(Boolean)) on[rng.int(0, 3)] = true;
    const n = vals4.reduce((s, v, i) => s + (on[i] ? v : 0), 0);
    return {
      title: '점 카드 읽기',
      story: '카드에는 점이 8, 4, 2, 1개 있어요. 앞면(점이 보임)인 카드의 점만 셉니다.',
      prompt: '보이는 점은 모두 몇 개일까요?',
      visual: { kind: 'bits', values: vals4, on },
      input: { kind: 'number', unit: '개' },
      check: numberCheck(n),
      answer: n,
      explain: `켜진 카드: ${vals4.filter((_, i) => on[i]).join(' + ')} = ${n}. 이진수로는 ${on.map((b) => (b ? 1 : 0)).join('')}.`,
      hints: ['앞면인 카드만 골라요.', '그 카드들의 점 수를 더해요.', `켜진 카드는 ${on.filter(Boolean).length}장이에요.`],
    };
  }
  if (level <= 3) {
    const vals = level === 2 ? vals4 : vals5;
    const n = level === 2 ? rng.int(1, 15) : rng.int(17, 31);
    const bits = vals.map((v) => ((n & v) ? true : false));
    return {
      title: '점 카드로 수 만들기',
      prompt: `카드를 뒤집어 점이 정확히 ${n}개 보이게 만드세요.`,
      input: { kind: 'bits', values: vals },
      check: (a) => {
        const on = a as boolean[];
        if (!Array.isArray(on)) return no('카드를 눌러 뒤집어 보세요.');
        const s = vals.reduce((t, v, i) => t + (on[i] ? v : 0), 0);
        return s === n ? ok() : no(`지금은 ${s}개예요. ${s > n ? '너무 많아요.' : '조금 더 필요해요.'}`);
      },
      answer: bits,
      explain: `${n} = ${vals.filter((v) => n & v).join(' + ')} → 이진수 ${bits.map((b) => (b ? 1 : 0)).join('')}.`,
      hints: ['가장 큰 카드부터: 이 카드를 켜도 넘치지 않나요?', '켤 수 있으면 켜고, 남은 수로 다음 카드를 봐요.', `가장 큰 카드 ${vals[0]}는 ${n >= vals[0] ? '켜요' : '꺼요'}.`],
    };
  }
  if (level === 4) {
    const k = rng.int(3, 7);
    const ask = rng.chance(0.5);
    const n = ask ? 2 ** k : 2 ** k - 1;
    return {
      title: '카드 몇 장이면',
      prompt: ask ? `점 카드 ${k}장(1, 2, 4, …)을 켜고 끄는 방법으로 서로 다른 신호를 몇 가지 만들 수 있을까요? (모두 끈 것도 하나의 신호)` : `점 카드 ${k}장(1, 2, 4, …, ${2 ** (k - 1)})으로 만들 수 있는 가장 큰 수는?`,
      input: { kind: 'number' },
      check: numberCheck(n),
      answer: n,
      explain: ask ? `카드마다 켬/끔 2가지 → 2를 ${k}번 곱해 ${n}가지 (부분집합의 수와 같아요!).` : `모두 켜면 1+2+…+${2 ** (k - 1)} = ${n} = 2^${k} − 1.`,
      hints: ['카드 1장, 2장, 3장일 때부터 살펴봐요.', '카드가 한 장 늘면 가짓수는 몇 배?', ask ? `2^${k}` : `모든 카드를 더해 보세요.`],
    };
  }
  // 5: 짝수 패리티 오류 찾기
  const rows = Array.from({ length: 4 }, () => {
    const d = Array.from({ length: 4 }, () => rng.int(0, 1));
    return [...d, d.reduce((s, x) => s + x, 0) % 2];
  });
  const bad = rng.int(0, 3);
  const pos = rng.int(0, 4);
  rows[bad][pos] ^= 1;
  const labels = rows.map((_, i) => `${i + 1}번 줄`);
  const { options, ids } = fixedChoices(labels, [labels[bad]]);
  return {
    title: '잘못 전달된 신호',
    story: '우주 기지는 4칸짜리 신호 뒤에 "검사 칸"을 하나 붙여 보내요. 검사 칸은 한 줄의 1의 개수가 항상 짝수가 되도록 정해요. 전송 중에 딱 한 줄에서 한 칸이 바뀌었어요.',
    prompt: '오류가 생긴 줄은 어느 것일까요?',
    visual: { kind: 'tables', tables: [{ title: '받은 신호', columns: ['', '1', '2', '3', '4', '검사'], rows: rows.map((r, i) => [`${i + 1}번`, ...r]) }] },
    input: { kind: 'choice', options },
    check: choiceCheck(ids, () => '각 줄의 1의 개수를 세어 보세요.'),
    answer: ids,
    explain: `${bad + 1}번 줄만 1의 개수가 홀수(${rows[bad].reduce((s, x) => s + x, 0)}개)예요. 한 칸이 바뀌면 홀짝이 뒤집히니까 들켜요.`,
    hints: ['검사 칸의 규칙: 한 줄의 1의 개수는 짝수.', '줄마다 1의 개수를 세어 보세요.', '1이 홀수 개인 줄을 찾아요.'],
  };
};

/* ---------- 18일: 그래프 — 점, 선, 차수 ---------- */
export const day18: Generator = (level, rng) => {
  const g = randomGraph(rng, { n: level <= 2 ? 5 : 6, extra: level <= 2 ? 2 : 4 });
  if (level === 1) {
    const v = rng.pick(g.nodes).id;
    const d = degree(g, v);
    return {
      title: '점의 차수',
      story: '점과 점을 잇는 선으로 이루어진 그림을 그래프라고 해요. 한 점에 연결된 선의 수를 그 점의 "차수"라고 해요.',
      prompt: `점 ${v}의 차수는 얼마일까요?`,
      visual: { kind: 'graph', graph: g, highlight: [v] },
      input: { kind: 'number' },
      check: numberCheck(d),
      answer: d,
      explain: `${v}에 연결된 선은 ${d}개예요.`,
      hints: [`${v}에서 나가는 선을 손가락으로 따라가 보세요.`, '선 하나를 셀 때마다 표시해요.', `${v}의 이웃 점을 모두 적어 보세요.`],
    };
  }
  if (level === 2) {
    const total = g.nodes.reduce((s, n) => s + degree(g, n.id), 0);
    return {
      title: '차수의 합',
      prompt: '모든 점의 차수를 더하면 얼마일까요?',
      visual: { kind: 'graph', graph: g },
      input: { kind: 'number' },
      check: numberCheck(total, (x) => (x === g.edges.length ? '그건 선의 개수예요. 선 하나는 양 끝 점 두 개의 차수에 모두 들어가요.' : undefined)),
      answer: total,
      explain: `차수의 합 = ${total} = 2 × 선의 개수(${g.edges.length}). 선 하나가 양 끝에서 두 번 세어지기 때문이에요 (악수 정리).`,
      hints: ['점마다 차수를 적고 더해요.', '선의 개수와 비교해 보세요.', `선은 ${g.edges.length}개예요.`],
    };
  }
  if (level === 3) {
    const degs = g.nodes.map((n) => degree(g, n.id)).sort((a, b) => b - a);
    const e = g.edges.length;
    return {
      title: '그림 없이 선 세기',
      prompt: `어떤 그래프의 점 ${degs.length}개의 차수가 ${degs.join(', ')}이에요. 선은 몇 개일까요?`,
      input: { kind: 'number', unit: '개' },
      check: numberCheck(e),
      answer: e,
      explain: `차수의 합 ${degs.reduce((s, x) => s + x, 0)} ÷ 2 = ${e}. 선 하나가 차수 2를 만들어요.`,
      hints: ['선 하나를 그리면 차수의 합은 얼마나 늘까요?', '차수를 모두 더해요.', '합을 2로 나눠요.'],
    };
  }
  if (level === 4) {
    const lists: string[] = [];
    for (let i = 0; i < 30 && lists.length < 3; i++) {
      const h = randomGraph(rng, { n: 5, extra: rng.int(1, 4) });
      const s = h.nodes.map((n) => degree(h, n.id)).sort((a, b) => b - a).join(', ');
      if (!lists.includes(s)) lists.push(s);
    }
    let bad: number[];
    do { bad = Array.from({ length: 5 }, () => rng.int(1, 4)).sort((a, b) => b - a); } while (bad.reduce((s, x) => s + x, 0) % 2 === 0);
    const badS = bad.join(', ');
    const { options, ids } = makeChoices(rng, [badS], lists);
    return {
      title: '그릴 수 없는 그래프',
      prompt: '점 5개짜리 그래프의 차수 목록이에요. 절대로 그릴 수 없는 것은?',
      input: { kind: 'choice', options },
      check: choiceCheck(ids, () => '차수를 모두 더해 보세요. 어떤 성질이 꼭 있어야 할까요?'),
      answer: ids,
      explain: `차수의 합은 항상 짝수(선 수의 2배)여야 해요. ${badS}의 합은 ${bad.reduce((s, x) => s + x, 0)}로 홀수라 불가능해요.`,
      hints: ['어제까지 배운 "차수의 합" 규칙을 떠올려요.', '각 목록의 합을 구해 보세요.', '합이 홀수인 목록을 찾아요.'],
    };
  }
  let n: number, k: number;
  do { n = rng.int(5, 12); k = rng.int(2, Math.min(5, n - 1)); } while ((n * k) % 2 === 1);
  const ans = (n * k) / 2;
  return {
    title: '악수의 수',
    prompt: `연구원 ${n}명이 모였어요. 모두가 정확히 ${k}명씩과 악수했어요. 악수는 모두 몇 번 일어났을까요?`,
    input: { kind: 'number', unit: '번' },
    check: numberCheck(ans, (x) => (x === n * k ? '악수 한 번에 두 사람이 참여해요. 두 번 센 건 아닌가요?' : undefined)),
    answer: ans,
    explain: `사람 = 점, 악수 = 선. 차수의 합 ${n}×${k} = ${n * k}, 선의 수는 그 절반 ${ans}.`,
    hints: ['사람을 점, 악수를 선으로 그려 보세요.', '모든 사람의 악수 횟수를 더하면?', '악수 한 번은 두 사람에게 세어져요.'],
  };
};

