/* 문제·시각화·입력 형식 정의. 모든 문제는 (차시, 난이도, 시드)로 다시 만들 수 있다. */

export type Strand = 'sets' | 'logic' | 'counting' | 'reasoning' | 'graphs' | 'algorithms';
export type Level = 1 | 2 | 3 | 4 | 5;

export interface GNode { id: string; x: number; y: number; label?: string; tag?: string }
export interface GEdge { a: string; b: string; w?: number; gate?: boolean }
export interface Graph { nodes: GNode[]; edges: GEdge[]; directed?: boolean }

export type Shape = 'circle' | 'square' | 'triangle';
export type Color = 'red' | 'blue' | 'yellow';
export type Size = 'big' | 'small';
export interface Token { shape: Shape; color: Color; size: Size }

export interface Machine {
  states: string[];
  start: string;
  accept: string[];
  alphabet: string[];
  /** trans[state][symbol] = 다음 상태 */
  trans: Record<string, Record<string, string>>;
  names?: Record<string, string>;
}

export interface DecisionNode {
  q?: string; // 질문 (잎이면 없음)
  yes?: DecisionNode;
  no?: DecisionNode;
  leaf?: string; // 잎 이름
}

export interface TableSpec { title: string; columns: string[]; rows: (string | number)[][] }

export type Visual =
  | { kind: 'graph'; graph: Graph; highlight?: string[]; weights?: boolean; caption?: string }
  | { kind: 'tables'; tables: TableSpec[] }
  | { kind: 'machine'; machine: Machine }
  | { kind: 'tree'; tree: DecisionNode }
  | { kind: 'tokens'; tokens: { id: string; token: Token; label?: string }[] }
  | { kind: 'statements'; lines: { who: string; text: string }[] }
  | { kind: 'bits'; values: number[]; on: boolean[] }
  | { kind: 'clues'; clues: { a: string; b: string; dir: 'h' | 'v' }[] }
  | { kind: 'cards'; cards: string[] }
  | { kind: 'grid'; rows: number; cols: number; blocked: [number, number][] }
  | { kind: 'gates'; graph: Graph; starts: string[]; top: string }
  | { kind: 'venn'; sets: string[]; counts?: Record<string, number | string>; shade?: string[] }
  | { kind: 'ops'; ops: string[] };

export interface ChoiceOption { id: string; label: string; visual?: Visual }

export type InputSpec =
  | { kind: 'choice'; options: ChoiceOption[]; multi?: boolean }
  | { kind: 'number'; unit?: string }
  | { kind: 'order'; items: { id: string; label: string }[] }
  | { kind: 'path'; graph: Graph; start?: string; end?: string; mode: 'nodes' | 'edges'; weights?: boolean; blocked?: string[] }
  | { kind: 'color'; graph: Graph; colors: number }
  | { kind: 'edges'; graph: Graph; weights?: boolean }
  | { kind: 'assign'; items: { id: string; label: string; token?: Token }[]; bins: { id: string; label: string }[] }
  | { kind: 'truth'; vars: string[]; exprLabel: string }
  | { kind: 'toggles'; switches: { id: string; label: string; options: { id: string; label: string }[] }[] }
  | { kind: 'place'; rows: number; cols: number; symbols: string[] }
  | { kind: 'bits'; values: number[] };

export interface Check { ok: boolean; msg?: string }

/** 생성기가 만드는 문제 본체 */
export interface ProblemBody {
  title: string;
  story?: string;
  prompt: string;
  visual?: Visual;
  input: InputSpec;
  /** 학생 답 검증 (수학적으로 판정) */
  check: (answer: unknown) => Check;
  /** 정답 예시 하나 (검증 통과가 보장되어야 함 — 테스트로 확인) */
  answer: unknown;
  /** 정답 설명 */
  explain: string;
  /** 3단계 힌트: 방향 → 부분 풀이 → 거의 답 */
  hints: [string, string, string];
}

export interface Problem extends ProblemBody {
  id: string;
  dayId: number;
  level: Level;
  seed: number;
}

export type Generator = (level: Level, rng: import('./rng').Rng) => ProblemBody;
