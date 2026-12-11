import { pp } from './util';
/* 5주차: 알고리즘 사고 — 순서 관계, 제약 배치, 상태 기계, 스택·큐 (25~29일) */
import type { Generator, Machine } from '../../core/types';
import type { Rng } from '../../core/rng';
import { isLinearExtension, linearExtensions, maximal, placementSolutions, allClues, satisfiesClues, simulate, stackCanProduce, type Rel, type Op, type AdjClue } from '../../core/puzzles';
import { run, finalState, accepts, allStrings, matchesLanguage } from '../../core/automata';
import { choiceCheck, makeChoices, fixedChoices, numberCheck, ok, no } from './util';

const STONES = ['루비', '사파이어', '오팔', '토파즈', '에메랄드', '자수정'];

/* ---------- 25일: 순서 관계와 정렬 ---------- */
export const day25: Generator = (level, rng) => {
  if (level === 5) {
    const tasks = ['재료 모으기', '설계도 그리기', '몸체 조립', '바퀴 달기', '전선 연결', '시험 운전'];
    const rels: Rel[] = [['설계도 그리기', '몸체 조립'], ['재료 모으기', '몸체 조립'], ['몸체 조립', '바퀴 달기'], ['몸체 조립', '전선 연결'], ['바퀴 달기', '시험 운전'], ['전선 연결', '시험 운전']];
    const items = rng.shuffle(tasks);
    const sol = linearExtensions(tasks, rels)[0];
    return {
      title: '로봇 조립 순서',
      story: `규칙: ${rng.shuffle(rels).map(([a, b]) => `"${a}" 다음에 "${b}"`).join(', ')}.`,
      prompt: '규칙을 모두 지키도록 작업 순서를 정하세요. 먼저 할 일부터 놓으면 돼요.',
      input: { kind: 'order', items: items.map((x) => ({ id: x, label: x })) },
      check: (a) => {
        const o = Array.isArray(a) ? (a as string[]) : [];
        if (o.length !== tasks.length) return no('모든 작업을 순서대로 놓아 주세요.');
        const broken = rels.filter(([x, y]) => o.indexOf(x) > o.indexOf(y));
        return broken.length === 0 ? ok() : no(`"${broken[0][0]}"${pp(String(broken[0][0]), '을')} "${broken[0][1]}"보다 먼저 해야 해요.`);
      },
      answer: sol,
      explain: `기다릴 일이 없는 작업부터 하나씩 꺼내면 올바른 순서가 나와요(위상 정렬). 정답은 여러 가지일 수 있어요.\n예: ${sol.join(' → ')}`,
      hints: ['먼저 끝내야 할 일이 없는 작업을 찾아보세요.', '그 작업을 놓은 뒤, 그 작업을 기다리던 일 중 이제 할 수 있는 것을 찾아요.', `"${sol[0]}"처럼 기다릴 일이 없는 작업으로 시작하면 돼요.`],
    };
  }
  const n = level === 1 ? 3 : level === 2 ? 4 : level === 3 ? 5 : 4;
  const stones = rng.sample(STONES, n);
  const truth = rng.shuffle(stones); // 무거운 순서
  let rels: Rel[];
  if (level <= 3) {
    rels = truth.slice(0, -1).map((x, i) => [x, truth[i + 1]] as Rel);
    if (level === 3) rels.push([truth[0], truth[2]], [truth[1], truth[4]]);
  } else {
    // 일부 정보만: 순서가 여러 가지 가능
    for (;;) {
      const all: Rel[] = [];
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) all.push([truth[i], truth[j]]);
      rels = rng.sample(all, rng.int(2, 3));
      const c = linearExtensions(stones, rels).length;
      if (c >= 2 && c <= 8) break;
    }
  }
  const shown = rng.shuffle(rels).map(([a, b]) => `${a} > ${b}`);
  const story = '양팔 저울로 광석의 무게를 비교했어요. "X > Y"는 X가 Y보다 무겁다는 뜻이에요.';
  if (level === 1) {
    const { options, ids } = fixedChoices(stones, [truth[0]]);
    return {
      title: '가장 무거운 광석',
      story,
      prompt: `비교 결과: ${shown.join(', ')}\n가장 무거운 광석은 무엇일까요?`,
      input: { kind: 'choice', options },
      check: choiceCheck(ids),
      answer: ids,
      explain: `${truth.join(' > ')}\nA가 B보다 무겁고 B가 C보다 무거우면 A가 C보다 무거워요. 이렇게 비교를 이어서 생각할 수 있어요(추이성).`,
      hints: ['한 번도 가볍다고 나오지 않은 광석을 찾아보세요.', '비교 결과를 한 줄로 이어 보세요.', `${truth[0]}보다 무거운 광석은 없어요.`],
    };
  }
  if (level <= 3) {
    return {
      title: '무게 순서 세우기',
      story,
      prompt: `비교 결과: ${shown.join(', ')}\n무거운 것부터 차례로 놓으세요.`,
      input: { kind: 'order', items: rng.shuffle(stones).map((s) => ({ id: s, label: s })) },
      check: (a) => (isLinearExtension(Array.isArray(a) ? (a as string[]) : [], stones, rels) ? ok() : no('비교 결과와 맞지 않는 곳이 있어요.')),
      answer: truth,
      explain: `${truth.join(' > ')}\n비교 결과를 화살표로 이어 그리면 한 줄로 늘어서요.`,
      hints: ['가장 무거운 것부터 찾아보세요. 한 번도 가볍다고 나오지 않은 광석이에요.', '그 광석을 빼고 남은 것 중에서 다시 찾아요.', `맨 앞은 ${truth[0]}예요.`],
    };
  }
  const cnt = linearExtensions(stones, rels).length;
  const tops = maximal(stones, rels);
  return {
    title: '나올 수 있는 순서 세기',
    story,
    prompt: `광석 ${n}개(${stones.join(', ')})의 비교 결과는 ${shown.join(', ')}뿐이에요. 무게 순서로 나올 수 있는 것은 모두 몇 가지일까요? 광석의 무게는 모두 달라요.`,
    input: { kind: 'number', unit: '가지' },
    check: numberCheck(cnt),
    answer: cnt,
    explain: `비교 결과를 지키는 순서를 모두 세면 ${cnt}가지예요. 알려 준 비교가 적으면 순서가 여러 가지 나올 수 있어요. 가장 무거울 수 있는 광석은 ${tops.join(', ')}예요.`,
    hints: ['모든 순서(4개면 24가지) 중 조건을 지키는 것만 세어 보세요.', '비교가 하나 있으면 나올 수 있는 순서가 절반으로 줄어요. 비교끼리 겹치지 않을 때 그래요.', '조건에 나오지 않는 광석은 어디에나 들어갈 수 있어요.'],
  };
};

/* ---------- 26일: 제약 조건 배치 ---------- */
const SYMS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
export const day26: Generator = (level, rng) => {
  const [rows, cols] = ([[1, 3], [1, 4], [2, 2], [2, 3], [2, 4]] as [number, number][])[level - 1];
  const symbols = SYMS.slice(0, rows * cols);
  const grid = rng.shuffle(symbols);
  const cand = rng.shuffle(allClues(grid, rows, cols));
  const clues: AdjClue[] = [];
  for (const c of cand) {
    clues.push(c);
    if (placementSolutions(symbols, rows, cols, clues, 2).length === 1) break;
  }
  // 필요 없는 단서 덜어내기 (더 생각하게)
  for (const c of rng.shuffle(clues.slice())) {
    const rest = clues.filter((x) => x !== c);
    if (placementSolutions(symbols, rows, cols, rest, 2).length === 1) clues.splice(clues.indexOf(c), 1);
  }
  return {
    title: '버튼 자리 되찾기',
    story: '연구실 조종판의 버튼을 청소하려고 모두 뽑았어요. 기억나는 것은 나란히 붙어 있던 버튼 두 개씩뿐이에요. 가로로 적은 것은 왼쪽에서 오른쪽, 세로로 적은 것은 위에서 아래 순서예요.',
    prompt: `버튼을 ${rows}줄 × ${cols}칸 판에 원래대로 놓으세요.`,
    visual: { kind: 'clues', clues },
    input: { kind: 'place', rows, cols, symbols },
    check: (a) => {
      const g = Array.isArray(a) ? (a as (string | null)[]) : [];
      if (g.length !== rows * cols || g.some((x) => !x)) return no('모든 칸을 채워 주세요.');
      const broken = clues.filter((c) => !satisfiesClues(g, rows, cols, [c]));
      return broken.length === 0 ? ok() : no(`지켜지지 않은 기억이 ${broken.length}개 있어요.`);
    },
    answer: grid,
    explain: `단서를 모두 지키는 배치는 하나뿐이에요.\n${Array.from({ length: rows }, (_, r) => grid.slice(r * cols, r * cols + cols).join(' ')).join('\n')}`,
    hints: ['단서를 이어 붙여 더 긴 줄을 만들어 보세요.', rows > 1 ? '세로 단서의 두 버튼은 위아래 줄의 같은 칸에 놓여요.' : '왼쪽에 붙은 버튼이 없는 버튼이 맨 왼쪽이에요.', `왼쪽 위 칸은 ${grid[0]}예요.`],
  };
};

/* ---------- 27일·28일: 상태 기계 ---------- */
const TURNSTILE: Machine = {
  states: ['잠김', '열림'], start: '잠김', accept: ['열림'], alphabet: ['코인', '밀기'],
  trans: { 잠김: { 코인: '열림', 밀기: '잠김' }, 열림: { 코인: '열림', 밀기: '잠김' } },
};
const ROBOT: Machine = {
  states: ['대기', '이동', '충전'], start: '대기', accept: ['대기'], alphabet: ['출발', '멈춤', '배터리↓'],
  trans: { 대기: { 출발: '이동', 멈춤: '대기', '배터리↓': '충전' }, 이동: { 출발: '이동', 멈춤: '대기', '배터리↓': '충전' }, 충전: { 출발: '충전', 멈춤: '대기', '배터리↓': '충전' } },
};

function randomMachine(rng: Rng, k: number): Machine {
  const states = ['q0', 'q1', 'q2', 'q3'].slice(0, k);
  for (;;) {
    const trans = Object.fromEntries(states.map((s) => [s, { a: rng.pick(states), b: rng.pick(states) }]));
    const accept = rng.sample(states, rng.int(1, k - 1));
    const m: Machine = { states, start: 'q0', accept, alphabet: ['a', 'b'], trans };
    const reach = new Set(allStrings(['a', 'b'], 3).map((s) => finalState(m, s)));
    const acc = allStrings(['a', 'b'], 3).filter((s) => accepts(m, s)).length;
    if (reach.size === k && acc > 2 && acc < 13) return m;
  }
}

const str = (s: string[]) => (s.length ? s.join('') : '(빈 입력)');

export const day27: Generator = (level, rng) => {
  if (level <= 2) {
    const m = level === 1 ? TURNSTILE : ROBOT;
    const len = level === 1 ? rng.int(3, 4) : rng.int(5, 6);
    const input = Array.from({ length: len }, () => rng.pick(m.alphabet));
    const tr = run(m, input);
    const end = tr.at(-1)!;
    const { options, ids } = fixedChoices(m.states, [end]);
    return {
      title: level === 1 ? '회전문 기계' : '로봇의 상태',
      story: '상태 기계는 지금 상태와 방금 들어온 입력만 보고 다음 상태로 옮겨 가요. 화살표를 따라가 보세요.',
      prompt: `처음 상태는 "${m.start}". 입력이 ${input.map((x) => `[${x}]`).join(' ')} 순서로 들어오면 마지막 상태는 무엇일까요?`,
      visual: { kind: 'machine', machine: m },
      input: { kind: 'choice', options },
      check: choiceCheck(ids, () => '입력을 하나씩 따라가면서 지금 상태를 적어 보세요.'),
      answer: ids,
      explain: `상태 변화: ${tr.join(' → ')}`,
      hints: ['손가락을 처음 상태에 두고, 입력이 들어올 때마다 화살표를 따라 옮겨요.', '지금 상태에서 나가는 화살표 중 입력과 이름이 같은 것을 따라가요.', `두 번째 입력이 들어오면 "${tr[2]}" 상태가 돼요.`],
    };
  }
  const m = randomMachine(rng, level === 5 ? 4 : 3);
  if (level === 4) {
    const n = allStrings(['a', 'b'], 3).filter((s) => s.length === 3 && accepts(m, s)).length;
    return {
      title: '통과하는 입력 세기',
      story: '이중 원 상태에서 끝나면 그 입력을 "받아들인다"고 해요.',
      prompt: 'a와 b로 만든 세 글자 입력은 8가지예요. 이 중 이 기계가 받아들이는 것은 몇 개일까요?',
      visual: { kind: 'machine', machine: m },
      input: { kind: 'number', unit: '개' },
      check: numberCheck(n),
      answer: n,
      explain: `aaa, aab, …, bbb의 8가지를 모두 따라가 보면 ${n}개가 이중 원에서 끝나요.`,
      hints: ['8가지 입력을 빠짐없이 적어 보세요.', '앞부분이 같은 입력은 거기까지 한 번만 따라가도 돼요. 나무 모양으로 그려 보세요.', '이중 원에서 끝나는 것만 세요.'],
    };
  }
  const pool = rng.shuffle(allStrings(['a', 'b'], 4).filter((s) => s.length >= 2));
  const k = level === 3 ? 4 : 5;
  const picks = pool.slice(0, k);
  if (!picks.some((s) => accepts(m, s)) || picks.every((s) => accepts(m, s))) return day27(level, rng);
  const labels = picks.map(str);
  const { options, ids } = fixedChoices(labels, picks.filter((s) => accepts(m, s)).map(str));
  return {
    title: '통과하는 입력 고르기',
    story: '이중 원 상태에서 끝나면 그 입력을 "받아들인다"고 해요. 시작 상태는 q0예요.',
    prompt: '이 기계가 받아들이는 입력을 모두 고르세요.',
    visual: { kind: 'machine', machine: m },
    input: { kind: 'choice', options, multi: true },
    check: choiceCheck(ids, () => '입력마다 끝 상태를 적어 보세요.'),
    answer: ids,
    explain: picks.map((s) => `${str(s)}: ${run(m, s).join('→')} ${accepts(m, s) ? '✓' : '✗'}`).join(' / '),
    hints: ['입력마다 q0에서 시작해요.', '끝난 상태가 이중 원인지 확인해 보세요.', `${labels[0]}${pp(String(labels[0]), '은')} ${finalState(m, picks[0])}에서 끝나요.`],
  };
};

/* 언어 설명과 그 언어를 받아들이는 기계 */
export const LANGS: { desc: string; f: (s: string[]) => boolean; m: Machine }[] = [
  { desc: 'a의 개수가 짝수인 입력', f: (s) => s.filter((x) => x === 'a').length % 2 === 0,
    m: { states: ['짝', '홀'], start: '짝', accept: ['짝'], alphabet: ['a', 'b'], trans: { 짝: { a: '홀', b: '짝' }, 홀: { a: '짝', b: '홀' } } } },
  { desc: 'b로 끝나는 입력', f: (s) => s.at(-1) === 'b',
    m: { states: ['p', 'q'], start: 'p', accept: ['q'], alphabet: ['a', 'b'], trans: { p: { a: 'p', b: 'q' }, q: { a: 'p', b: 'q' } } } },
  { desc: '"ab"가 어딘가에 들어 있는 입력', f: (s) => s.join('').includes('ab'),
    m: { states: ['s', 't', 'u'], start: 's', accept: ['u'], alphabet: ['a', 'b'], trans: { s: { a: 't', b: 's' }, t: { a: 't', b: 'u' }, u: { a: 'u', b: 'u' } } } },
  { desc: 'a의 개수가 3의 배수인 입력', f: (s) => s.filter((x) => x === 'a').length % 3 === 0,
    m: { states: ['0', '1', '2'], start: '0', accept: ['0'], alphabet: ['a', 'b'], trans: { 0: { a: '1', b: '0' }, 1: { a: '2', b: '1' }, 2: { a: '0', b: '2' } } } },
  { desc: 'a로 시작하는 입력', f: (s) => s[0] === 'a',
    m: { states: ['처음', '좋음', '나쁨'], start: '처음', accept: ['좋음'], alphabet: ['a', 'b'], trans: { 처음: { a: '좋음', b: '나쁨' }, 좋음: { a: '좋음', b: '좋음' }, 나쁨: { a: '나쁨', b: '나쁨' } } } },
  { desc: 'a가 두 번 연달아 나오지 않는 입력', f: (s) => !s.join('').includes('aa'),
    m: { states: ['s', 'a1', '죽음'], start: 's', accept: ['s', 'a1'], alphabet: ['a', 'b'], trans: { s: { a: 'a1', b: 's' }, a1: { a: '죽음', b: 's' }, 죽음: { a: '죽음', b: '죽음' } } } },
];

const clone = (m: Machine): Machine => ({ ...m, trans: JSON.parse(JSON.stringify(m.trans)) });

export const day28: Generator = (level, rng) => {
  if (level === 3) {
    const L = rng.pick(LANGS);
    const others = LANGS.filter((x) => x !== L).map((x) => x.desc);
    const { options, ids } = makeChoices(rng, [L.desc], rng.sample(others, 3));
    return {
      title: '이 기계가 하는 일',
      story: '이중 원 상태에서 끝나면 입력을 받아들여요.',
      prompt: '이 기계가 받아들이는 입력을 가장 잘 설명한 것은 무엇일까요?',
      visual: { kind: 'machine', machine: L.m },
      input: { kind: 'choice', options },
      check: choiceCheck(ids, () => '짧은 입력 몇 개(a, b, ab, aa…)를 직접 넣어 보세요.'),
      answer: ids,
      explain: `상태 이름은 기계가 지금까지 무엇을 기억하는지 알려 줘요. 이 기계는 ${L.desc}만 받아들여요.`,
      hints: ['빈 입력, a, b, aa, ab, ba, bb를 넣어 보고, 받아들이는지 표로 정리해 보세요.', '상태마다 무엇을 기억하는지 이름을 붙여 보세요.', '선택지마다 그 설명과 어긋나는 짧은 입력을 찾아보세요.'],
    };
  }
  const L = level <= 2 ? rng.pick(LANGS.slice(0, 2)) : rng.pick(LANGS.slice(2));
  const holes = level >= 4 ? 2 : 1;
  for (let t = 0; t < 100; t++) {
    const pairs = L.m.states.flatMap((s) => L.m.alphabet.map((a) => [s, a] as [string, string]));
    const hs = rng.sample(pairs, holes);
    const combos: string[][] = holes === 1 ? L.m.states.map((s) => [s]) : L.m.states.flatMap((x) => L.m.states.map((y) => [x, y]));
    const fill = (c: string[]) => { const m = clone(L.m); hs.forEach(([s, a], i) => (m.trans[s][a] = c[i])); return m; };
    const good = combos.filter((c) => matchesLanguage(fill(c), L.f, 6));
    if (good.length !== 1) continue;
    const shown = clone(L.m);
    hs.forEach(([s, a], i) => (shown.trans[s][a] = `?${i + 1}`));
    const lab = (c: string[]) => c.map((x, i) => `?${i + 1} → ${x}`).join(', ');
    const wrong = combos.filter((c) => c !== good[0]).map(lab);
    const { options, ids } = makeChoices(rng, [lab(good[0])], rng.sample(wrong, Math.min(3, wrong.length)));
    return {
      title: '지워진 화살표 채우기',
      story: `이 기계는 "${L.desc}"${pp(String(L.desc), '을')} 받아들이도록 만드는 중이에요. 그런데 화살표 ${holes}개가 어디로 가는지 지워졌어요.`,
      prompt: '지워진 화살표는 어느 상태로 가야 할까요?',
      visual: { kind: 'machine', machine: shown },
      input: { kind: 'choice', options },
      check: choiceCheck(ids, () => '그렇게 채우면 잘못 판정하는 짧은 입력이 있어요. 찾아보세요.'),
      answer: ids,
      explain: `${lab(good[0])}일 때만 길이 6 이하 모든 입력에서 "${L.desc}"${pp(String(L.desc), '을')} 정확히 가려내요. 상태마다 지금까지 무엇을 기억하는지 생각하면 쉬워요.`,
      hints: ['상태마다 무엇을 기억하는지 말로 설명해 보세요.', '지워진 화살표가 출발하는 상태에서 그 입력을 받으면 기억할 내용이 어떻게 바뀌나요?', '후보마다 짧은 입력을 넣어 시험해 보세요.'],
    };
  }
  return day28(level, rng);
};

/* ---------- 29일: 스택과 큐 ---------- */
const BOX = ['🟥', '🟦', '🟨', '🟩', '🟪'];
const NAMES5 = ['1', '2', '3', '4', '5'];

function opsText(ops: Op[], kind: 'stack' | 'queue') {
  return ops.map((o) => (o.t === 'push' ? `넣기 ${o.x}` : kind === 'stack' ? '꺼내기' : '빼기'));
}

export const day29: Generator = (level, rng) => {
  if (level <= 3) {
    const kind: 'stack' | 'queue' = level === 2 ? 'queue' : 'stack';
    const items = BOX.slice(0, level === 1 ? 3 : 4);
    let ops: Op[];
    if (level === 1) ops = [...items.map((x) => ({ t: 'push', x }) as Op), ...items.map(() => ({ t: 'pop' }) as Op)];
    else {
      for (;;) {
        ops = [];
        let i = 0, inBox = 0;
        while (i < items.length || inBox > 0) {
          if (i < items.length && (inBox === 0 || rng.chance(0.55))) { ops.push({ t: 'push', x: items[i++] }); inBox++; }
          else { ops.push({ t: 'pop' }); inBox--; }
        }
        if (level === 2 || ops.findIndex((o) => o.t === 'pop') < ops.length - items.length) break;
      }
    }
    const res = simulate(ops, kind)!;
    return {
      title: kind === 'stack' ? '상자 쌓기 (스택)' : '줄 서기 (큐)',
      story: kind === 'stack' ? '좁은 통에 상자를 쌓아요. 꺼낼 때는 맨 위 상자만 꺼낼 수 있어서, 나중에 넣은 것이 먼저 나와요.' : '터널에 줄을 서요. 뺄 때는 가장 먼저 들어간 것부터 나와요.',
      prompt: '아래 명령을 차례로 해 보세요. 나온 순서대로 놓으면 돼요.',
      visual: { kind: 'ops', ops: opsText(ops, kind) },
      input: { kind: 'order', items: rng.shuffle(items).map((x) => ({ id: x, label: x })) },
      check: (a) => {
        const o = Array.isArray(a) ? (a as string[]) : [];
        return o.join() === res.out.join() ? ok() : no('명령을 하나씩 하면서 통 안의 모습을 그려 보세요.');
      },
      answer: res.out,
      explain: `나오는 순서: ${res.out.join(' ')}\n${kind === 'stack' ? '스택에서는 나중에 들어간 것이 먼저 나와요(LIFO).' : '큐에서는 먼저 들어간 것이 먼저 나와요(FIFO).'}`,
      hints: ['명령마다 통 안의 모습을 적어 보세요.', kind === 'stack' ? '꺼낼 때는 가장 최근에 넣은 상자가 나와요.' : '뺄 때는 가장 오래 기다린 것이 나와요.', `맨 처음 나오는 것은 ${res.out[0]}예요.`],
    };
  }
  const n = level === 4 ? 4 : 5;
  const input = NAMES5.slice(0, n);
  const pool = rng.shuffle(Array.from(new Set(Array.from({ length: 60 }, () => rng.shuffle(input).join('')))));
  const possible = pool.filter((p) => stackCanProduce(input, p.split('')));
  const impossible = pool.filter((p) => !stackCanProduce(input, p.split('')));
  const story = `기차 칸 ${input.join(', ')}${pp(String(input.join(', ')), '이')} 이 순서로 들어와요. 칸은 막다른 대피선(스택)에 넣었다가 꺼내서 내보내요. 넣는 순서는 들어온 순서 그대로지만, 언제 꺼낼지는 마음대로 정할 수 있어요.`;
  if (level === 4) {
    if (impossible.length < 1 || possible.length < 3) return day29(level, rng);
    const bad = impossible[0];
    const { options, ids } = makeChoices(rng, [bad], possible.slice(0, 3));
    return {
      title: '만들 수 없는 순서',
      story,
      prompt: '나가는 순서로 만들 수 없는 것은 무엇일까요?',
      input: { kind: 'choice', options },
      check: choiceCheck(ids, () => '그 순서는 만들 수 있어요. 넣기와 꺼내기를 직접 해 보세요.'),
      answer: ids,
      explain: `${bad}\n어떤 칸을 꺼내려면 그 위에 쌓인 칸부터 꺼내야 해요. 그래서 이 순서는 만들 수 없어요.`,
      hints: ['선택지마다 넣기와 꺼내기를 직접 해 보세요.', '큰 번호가 먼저 나가면 그보다 작은 번호들은 대피선 안에 거꾸로 쌓여 있어요.', '"3 … 1 … 2"처럼 쌓인 순서를 거스르는 부분을 찾아보세요.'],
    };
  }
  const opts = rng.shuffle([...possible.slice(0, 3), ...impossible.slice(0, 2)]);
  if (opts.length < 5) return day29(level, rng);
  const { options, ids } = fixedChoices(opts, opts.filter((p) => possible.includes(p)));
  return {
    title: '만들 수 있는 순서 모두',
    story,
    prompt: '나가는 순서로 만들 수 있는 것을 모두 고르세요.',
    input: { kind: 'choice', options, multi: true },
    check: choiceCheck(ids),
    answer: ids,
    explain: opts.map((p) => `${p}: ${possible.includes(p) ? '만들 수 있음' : '만들 수 없음'}`).join('\n'),
    hints: ['나갈 칸이 대피선 맨 위에 있거나 아직 안 들어왔으면 내보낼 수 있어요.', '대피선 안쪽에 깔린 칸을 먼저 내보내야 하면 만들 수 없어요.', '선택지마다 한 칸씩 직접 움직여 보세요.'],
  };
};

