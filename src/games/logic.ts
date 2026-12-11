/* 미니게임 규칙 — 화면과 분리된 순수 함수 (모두 단위 테스트 대상)
 * 각 게임은 배운 이산수학 개념 하나를 빠르게 반복 연습하도록 설계 */
import type { Graph, Machine, Token } from '../core/types';
import { makeRng, type Rng } from '../core/rng';
import { ALL_TOKENS, randomAtom, and, or, not, type Rule } from '../core/sets';
import { V, randomExpr, evalExpr, varsOf, truthRows, type Expr, type Env } from '../core/logic';
import { randomGraph, chromaticNumber, isProperColoring, dijkstra, isWalk, walkWeight, findEulerTrail, isEulerTrail } from '../core/graph';
import { accepts } from '../core/automata';
import { eulerGraph } from '../content/gen/week4';
import { LANGS } from '../content/gen/week5';
import { todayKey } from '../engine/adaptive';

export type GameId = 'sort' | 'lamp' | 'nim' | 'hanoi' | 'bits' | 'stroke' | 'route' | 'color' | 'machine';

export interface GameMeta {
  id: GameId; title: string; tagline: string; concept: string; unlockDay: number;
  color: string; mode: 'timed' | 'stages' | 'match'; how: string;
}

/** 배운 날(unlockDay)을 마치면 열리는 게임들 */
export const GAMES: GameMeta[] = [
  { id: 'sort', title: '분류 러시', tagline: '이 도형은 모임에 들어갈까?', concept: '집합과 조건', unlockDay: 1, color: '#12a594', mode: 'timed', how: '규칙을 읽고 도형이 그 모임에 들어가는지 빠르게 판단해요. 연달아 맞히면 콤보 점수가 붙어요.' },
  { id: 'lamp', title: '논리 램프', tagline: '스위치를 켜서 램프를 밝혀요', concept: '그리고·또는·아님', unlockDay: 5, color: '#5b6cff', mode: 'timed', how: '식이 참이 되도록 스위치를 켜고 꺼요. 램프에 불이 들어오면 다음 식으로 넘어가요.' },
  { id: 'nim', title: '돌 가져가기', tagline: '마지막 돌을 가져가면 이겨요', concept: '필승 전략', unlockDay: 15, color: '#f76b15', mode: 'match', how: '로봇과 번갈아 돌을 1~3개씩 가져가요. 마지막 돌을 가져가는 쪽이 이겨요. 로봇은 판마다 강해져요.' },
  { id: 'hanoi', title: '하노이 탑', tagline: '가장 적은 횟수로 탑 옮기기', concept: '점화식', unlockDay: 16, color: '#d6409f', mode: 'stages', how: '원판을 하나씩 옮겨 탑 전체를 오른쪽 기둥으로 옮겨요. 작은 원판 위에 큰 원판은 올릴 수 없어요.' },
  { id: 'bits', title: '이진 블리츠', tagline: '카드를 뒤집어 수 만들기', concept: '이진수', unlockDay: 17, color: '#e5a000', mode: 'timed', how: '16, 8, 4, 2, 1 카드를 뒤집어 목표 수를 만들어요. 앞면인 카드의 점을 모두 더한 값이 목표와 같으면 성공이에요.' },
  { id: 'stroke', title: '한붓 퍼즐', tagline: '모든 선을 딱 한 번씩', concept: '한붓그리기', unlockDay: 20, color: '#0091ff', mode: 'stages', how: '점을 차례로 눌러 모든 선을 한 번씩만 지나가요. 어느 점에서 시작하느냐가 중요해요.' },
  { id: 'route', title: '최단 경로 레이스', tagline: '가장 빠른 길을 찾아요', concept: '최단 경로', unlockDay: 21, color: '#8e4ec6', mode: 'timed', how: 'S에서 T까지 가는 길을 만들어요. 선 위 숫자를 더한 값이 가장 작은 길이어야 해요.' },
  { id: 'color', title: '지도 색칠', tagline: '이웃끼리는 다른 색으로', concept: '그래프 색칠', unlockDay: 22, color: '#30a46c', mode: 'stages', how: '선으로 이어진 두 점은 색이 달라야 해요. 주어진 색만 써서 모든 점을 칠해요.' },
  { id: 'machine', title: '기계 판정관', tagline: '통과일까, 거부일까?', concept: '상태 기계', unlockDay: 27, color: '#e54d2e', mode: 'timed', how: '입력을 하나씩 따라가 보세요. 이중 원 상태에서 끝나면 통과, 아니면 거부예요.' },
];
export const gameMeta = (id: string) => GAMES.find((g) => g.id === id);
export const TIME_LIMIT = 60; // 시간 제한 게임: 초

/** 오늘의 게임: 열린 게임 중 날짜로 정해짐 (하루 동안 같음) */
export function dailyGame(unlocked: GameId[], date = todayKey()): GameId | null {
  if (!unlocked.length) return null;
  return unlocked[hashStr(date) % unlocked.length];
}
export const dailySeed = (id: GameId, date = todayKey()) => hashStr(`${date}:${id}`);
export function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
/** 라운드 n의 난이도 단계 (1~5): 잘할수록 빨리 어려워짐 */
export const stageLevel = (round: number) => Math.min(5, 1 + Math.floor(round / 3));
export const roundRng = (seed: number, round: number): Rng => makeRng((seed ^ Math.imul(round + 1, 2654435761)) >>> 0);

/* ---------- 분류 러시 ---------- */
export interface SortRound { rule: Rule; token: Token; answer: boolean }
export function sortRule(rng: Rng, level: number): Rule {
  if (level <= 1) return randomAtom(rng);
  if (level === 2) return rng.chance(0.5) ? not(randomAtom(rng)) : randomAtom(rng);
  let a = randomAtom(rng), b = randomAtom(rng);
  for (let t = 0; t < 20 && a.label === b.label; t++) b = randomAtom(rng);
  if (level === 3) return and(a, b);
  if (level === 4) return rng.chance(0.5) ? or(a, b) : and(a, not(b));
  return rng.chance(0.5) ? not(or(a, b)) : or(and(a, b), not(a));
}
export function sortRound(rng: Rng, level: number): SortRound {
  for (;;) {
    const rule = sortRule(rng, level);
    const inside = ALL_TOKENS.filter(rule.test), outside = ALL_TOKENS.filter((t) => !rule.test(t));
    if (!inside.length || !outside.length) continue; // 항상 참/거짓인 규칙은 버림
    const answer = rng.chance(0.5);
    return { rule, token: rng.pick(answer ? inside : outside), answer };
  }
}

/* ---------- 논리 램프 ---------- */
export interface LampRound { expr: Expr; vars: string[]; start: Env }
export const LAMP_VARS = ['P', 'Q', 'R', 'S'];
export function lampRound(rng: Rng, level: number): LampRound {
  const n = level <= 1 ? 2 : level <= 3 ? 3 : 4;
  const vars = LAMP_VARS.slice(0, n);
  for (let t = 0; t < 500; t++) {
    const expr = randomExpr(rng, vars, level <= 2 ? 2 : 3);
    const used = varsOf(expr);
    if (used.length < Math.min(n, 2)) continue;
    const rows = truthRows(vars);
    const trues = rows.filter((r) => evalExpr(expr, r)).length;
    if (trues === 0 || trues === rows.length || trues > rows.length / 2) continue; // 켜기 쉬운 식은 버림
    const falses = rows.filter((r) => !evalExpr(expr, r));
    return { expr, vars, start: rng.pick(falses) };
  }
  return { expr: { t: 'and', a: V('P'), b: V('Q') }, vars: ['P', 'Q'], start: { P: false, Q: false } };
}

/* ---------- 돌 가져가기 (님) ---------- */
export const NIM_MAX = 3;
/** 필승 수: 남은 돌을 (NIM_MAX+1)의 배수로 만들기. 그런 수가 없으면 null */
export const nimWinningMove = (left: number): number | null => (left % (NIM_MAX + 1) === 0 ? null : left % (NIM_MAX + 1));
/** 로봇: 실력(0~1)만큼의 확률로 필승 수, 아니면 아무 수 */
export function nimRobotMove(left: number, rng: Rng, skill: number): number {
  const w = nimWinningMove(left);
  if (w !== null && rng.next() < skill) return w;
  return rng.int(1, Math.min(NIM_MAX, left));
}
/** 판마다 돌 수: 사람이 먼저 두고, 이길 수 있는 판만 냄 */
export const nimStart = (rng: Rng) => { let n = 0; do n = rng.int(9, 21); while (n % (NIM_MAX + 1) === 0); return n; };
export const nimSkill = (round: number) => Math.min(0.95, 0.35 + round * 0.2);

/* ---------- 하노이 탑 ---------- */
export type Pegs = number[][]; // 각 기둥: 아래→위 원판 크기
export const hanoiStart = (n: number): Pegs => [Array.from({ length: n }, (_, i) => n - i), [], []];
export const hanoiMin = (n: number) => 2 ** n - 1;
export function hanoiMove(p: Pegs, from: number, to: number): Pegs | null {
  const a = p[from].at(-1);
  if (a === undefined || from === to) return null;
  const b = p[to].at(-1);
  if (b !== undefined && b < a) return null;
  const q = p.map((x) => [...x]);
  q[to].push(q[from].pop()!);
  return q;
}
export const hanoiDone = (p: Pegs, n: number) => p[2].length === n;
/** 최소 해 (테스트용) */
export function hanoiSolve(n: number, a = 0, b = 2, c = 1, out: [number, number][] = []): [number, number][] {
  if (n === 0) return out;
  hanoiSolve(n - 1, a, c, b, out); out.push([a, b]); hanoiSolve(n - 1, c, b, a, out);
  return out;
}
export const hanoiStars = (moves: number, n: number) => (moves <= hanoiMin(n) ? 3 : moves <= hanoiMin(n) * 1.5 ? 2 : 1);

/* ---------- 이진 블리츠 ---------- */
export const BIT_VALUES = [16, 8, 4, 2, 1];
export function bitsTarget(rng: Rng, level: number): number {
  const max = level <= 1 ? 7 : level <= 2 ? 15 : 31;
  return rng.int(1, max);
}
export const bitsValue = (on: boolean[]) => on.reduce((s, b, i) => s + (b ? BIT_VALUES[i] : 0), 0);

/* ---------- 한붓 퍼즐 ---------- */
export function strokeGraph(rng: Rng, level: number): Graph {
  const n = Math.min(4 + level, 8), extra = 1 + level;
  return eulerGraph(rng, n, extra, -1) ?? eulerGraph(rng, 5, 2, -1)!;
}
export const strokeOk = (g: Graph, seq: string[]) => isEulerTrail(g, seq);
export const strokeHint = (g: Graph) => findEulerTrail(g)![0];

/* ---------- 최단 경로 레이스 ---------- */
export interface RouteRound { graph: Graph; s: string; t: string; best: number }
export function routeRound(rng: Rng, level: number): RouteRound {
  const n = Math.min(5 + level, 9);
  for (;;) {
    const labels = ['S', ...'ABCDEFG'.slice(0, n - 2).split(''), 'T'];
    const g = randomGraph(rng, { n, extra: 2 + level, weights: [1, level <= 2 ? 5 : 9], labels });
    const best = dijkstra(g, g.nodes[0].id).get(g.nodes[n - 1].id)!;
    const direct = g.edges.some((e) => (e.a === g.nodes[0].id && e.b === g.nodes[n - 1].id) || (e.b === g.nodes[0].id && e.a === g.nodes[n - 1].id));
    if (!direct) return { graph: g, s: g.nodes[0].id, t: g.nodes[n - 1].id, best };
  }
}
export function routeCheck(r: RouteRound, seq: string[]): 'best' | 'longer' | 'incomplete' {
  if (seq[0] !== r.s || seq.at(-1) !== r.t || !isWalk(r.graph, seq)) return 'incomplete';
  return walkWeight(r.graph, seq) === r.best ? 'best' : 'longer';
}

/* ---------- 지도 색칠 ---------- */
export interface ColorRound { graph: Graph; k: number }
export function colorRound(rng: Rng, level: number): ColorRound {
  const n = Math.min(4 + level, 9);
  const graph = randomGraph(rng, { n, extra: 1 + level * 2 });
  return { graph, k: chromaticNumber(graph) };
}
export const colorOk = (r: ColorRound, col: Record<string, number>) => r.graph.nodes.every((x) => col[x.id] !== undefined) && isProperColoring(r.graph, col, r.k);

/* ---------- 기계 판정관 ---------- */
export interface MachineRound { machine: Machine; desc: string; input: string[]; answer: boolean }
export function machineRound(rng: Rng, level: number, langIndex: number): MachineRound {
  const L = LANGS[langIndex % LANGS.length];
  const len = rng.int(Math.min(1 + level, 4), Math.min(3 + level, 7));
  const want = rng.chance(0.5);
  for (let t = 0; t < 200; t++) {
    const input = Array.from({ length: len }, () => rng.pick(L.m.alphabet));
    if (accepts(L.m, input) === want || t > 150) return { machine: L.m, desc: L.desc, input, answer: accepts(L.m, input) };
  }
  throw new Error('unreachable');
}

/* ---------- 점수 ---------- */
/** 시간 제한 게임 점수: 정답 10점 + 콤보 보너스(연속 정답 3개마다 +5) */
export const scoreFor = (combo: number) => 10 + (combo > 0 && combo % 3 === 0 ? 5 : 0);
