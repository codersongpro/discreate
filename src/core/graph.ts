/* 그래프 알고리즘 모음 — 모든 그래프 문제의 채점 근거 */
import type { Graph, GNode, GEdge } from './types';
import type { Rng } from './rng';

export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export function neighbors(g: Graph, id: string): { to: string; w: number; idx: number }[] {
  const out: { to: string; w: number; idx: number }[] = [];
  g.edges.forEach((e, idx) => {
    if (e.a === id) out.push({ to: e.b, w: e.w ?? 1, idx });
    else if (!g.directed && e.b === id) out.push({ to: e.a, w: e.w ?? 1, idx });
  });
  return out;
}

export const degree = (g: Graph, id: string) =>
  g.edges.reduce((d, e) => d + (e.a === id ? 1 : 0) + (e.b === id ? 1 : 0), 0);

export function edgeIndex(g: Graph, a: string, b: string): number {
  return g.edges.findIndex((e) => (e.a === a && e.b === b) || (!g.directed && e.a === b && e.b === a));
}

export const adjacent = (g: Graph, a: string, b: string) => edgeIndex(g, a, b) >= 0;

/** seq 가 그래프 위의 걷기(연속한 점이 모두 이웃)인지 */
export function isWalk(g: Graph, seq: string[]): boolean {
  if (seq.length === 0) return false;
  if (!seq.every((s) => g.nodes.some((n) => n.id === s))) return false;
  for (let i = 1; i < seq.length; i++) if (!adjacent(g, seq[i - 1], seq[i])) return false;
  return true;
}

export const isSimple = (seq: string[]) => new Set(seq).size === seq.length;

export function walkWeight(g: Graph, seq: string[]): number {
  let w = 0;
  for (let i = 1; i < seq.length; i++) w += g.edges[edgeIndex(g, seq[i - 1], seq[i])].w ?? 1;
  return w;
}

/** BFS 경로 (blocked 점은 지나갈 수 없음) */
export function bfsPath(g: Graph, s: string, t: string, blocked: Set<string> = new Set()): string[] | null {
  if (blocked.has(s) || blocked.has(t)) return null;
  const prev = new Map<string, string | null>([[s, null]]);
  const q = [s];
  while (q.length) {
    const u = q.shift()!;
    if (u === t) break;
    for (const { to } of neighbors(g, u)) {
      if (!prev.has(to) && !blocked.has(to)) {
        prev.set(to, u);
        q.push(to);
      }
    }
  }
  if (!prev.has(t)) return null;
  const path: string[] = [];
  for (let c: string | null = t; c !== null; c = prev.get(c) ?? null) path.unshift(c);
  return path;
}

export const connected = (g: Graph, s: string, t: string, blocked?: Set<string>) => bfsPath(g, s, t, blocked) !== null;

export function isConnectedGraph(g: Graph, edgeIdx?: number[]): boolean {
  const sub: Graph = edgeIdx ? { ...g, edges: edgeIdx.map((i) => g.edges[i]) } : g;
  if (g.nodes.length === 0) return true;
  const s = g.nodes[0].id;
  return g.nodes.every((n) => connected(sub, s, n.id));
}

/** s와 t를 끊는 점들 (그 점 하나만 막으면 s→t 길이 사라짐) */
export function separatingVertices(g: Graph, s: string, t: string): string[] {
  return g.nodes
    .map((n) => n.id)
    .filter((v) => v !== s && v !== t && !connected(g, s, t, new Set([v])));
}

/** 다익스트라 최단 거리 */
export function dijkstra(g: Graph, s: string): Map<string, number> {
  const dist = new Map<string, number>(g.nodes.map((n) => [n.id, Infinity]));
  dist.set(s, 0);
  const done = new Set<string>();
  while (done.size < g.nodes.length) {
    let u: string | null = null;
    for (const [id, d] of dist) if (!done.has(id) && d < Infinity && (u === null || d < dist.get(u)!)) u = id;
    if (u === null) break;
    done.add(u);
    for (const { to, w } of neighbors(g, u)) {
      const nd = dist.get(u)! + w;
      if (nd < dist.get(to)!) dist.set(to, nd);
    }
  }
  return dist;
}

export function shortestPath(g: Graph, s: string, t: string): string[] | null {
  const dist = dijkstra(g, s);
  if (dist.get(t) === Infinity) return null;
  const path = [t];
  let cur = t;
  while (cur !== s) {
    const prev = neighbors(g, cur).find(({ to, w }) => dist.get(to)! + w === dist.get(cur));
    if (!prev) return null;
    cur = prev.to;
    path.unshift(cur);
  }
  return path;
}

/** 최단 경로의 개수 (가중치 포함) */
export function countShortestPaths(g: Graph, s: string, t: string): number {
  const dist = dijkstra(g, s);
  const order = g.nodes.map((n) => n.id).sort((a, b) => dist.get(a)! - dist.get(b)!);
  const cnt = new Map<string, number>(order.map((id) => [id, 0]));
  cnt.set(s, 1);
  for (const u of order) {
    if (dist.get(u) === Infinity) continue;
    for (const { to, w } of neighbors(g, u)) if (dist.get(u)! + w === dist.get(to)) cnt.set(to, cnt.get(to)! + cnt.get(u)!);
  }
  return cnt.get(t)!;
}

/* ---------- 한붓그리기(오일러) ---------- */
export const oddVertices = (g: Graph) => g.nodes.filter((n) => degree(g, n.id) % 2 === 1).map((n) => n.id);

export function edgesConnected(g: Graph): boolean {
  const used = g.nodes.filter((n) => degree(g, n.id) > 0).map((n) => n.id);
  return used.every((v) => connected(g, used[0], v));
}

export const canDrawOneStroke = (g: Graph) => g.edges.length > 0 && edgesConnected(g) && oddVertices(g).length <= 2;

/** 점 순서 seq 가 모든 선을 정확히 한 번씩 지나는지 */
export function isEulerTrail(g: Graph, seq: string[]): boolean {
  if (seq.length !== g.edges.length + 1 || !isWalk(g, seq)) return false;
  const used = new Set<number>();
  for (let i = 1; i < seq.length; i++) {
    const idx = g.edges.findIndex(
      (e, k) => !used.has(k) && ((e.a === seq[i - 1] && e.b === seq[i]) || (e.b === seq[i - 1] && e.a === seq[i])),
    );
    if (idx < 0) return false;
    used.add(idx);
  }
  return used.size === g.edges.length;
}

/** 히어홀저 알고리즘으로 한붓그리기 순서 찾기 */
export function findEulerTrail(g: Graph): string[] | null {
  if (!canDrawOneStroke(g)) return null;
  const odd = oddVertices(g);
  const start = odd[0] ?? g.edges[0].a;
  const used = new Set<number>();
  const stack = [start];
  const trail: string[] = [];
  while (stack.length) {
    const u = stack[stack.length - 1];
    const nx = neighbors(g, u).find(({ idx }) => !used.has(idx));
    if (nx) {
      used.add(nx.idx);
      stack.push(nx.to);
    } else trail.push(stack.pop()!);
  }
  return trail.reverse();
}

/* ---------- 색칠 ---------- */
export function isProperColoring(g: Graph, col: Record<string, number>, k: number): boolean {
  if (!g.nodes.every((n) => Number.isInteger(col[n.id]) && col[n.id] >= 0 && col[n.id] < k)) return false;
  return g.edges.every((e) => col[e.a] !== col[e.b]);
}

export function findColoring(g: Graph, k: number): Record<string, number> | null {
  const ids = g.nodes.map((n) => n.id).sort((a, b) => degree(g, b) - degree(g, a));
  const col: Record<string, number> = {};
  const go = (i: number): boolean => {
    if (i === ids.length) return true;
    const v = ids[i];
    for (let c = 0; c < k; c++) {
      if (neighbors(g, v).every(({ to }) => col[to] !== c)) {
        col[v] = c;
        if (go(i + 1)) return true;
        delete col[v];
      }
    }
    return false;
  };
  return go(0) ? { ...col } : null;
}

export function chromaticNumber(g: Graph): number {
  if (g.nodes.length === 0) return 0;
  for (let k = 1; k <= g.nodes.length; k++) if (findColoring(g, k)) return k;
  return g.nodes.length;
}

/* ---------- 트리와 최소 신장 트리 ---------- */
export const isTree = (g: Graph) => g.edges.length === g.nodes.length - 1 && isConnectedGraph(g);

export function hasCycle(g: Graph): boolean {
  // 숲이면 간선 수 = 점 수 - 연결요소 수
  const parent = new Map(g.nodes.map((n) => [n.id, n.id]));
  const find = (x: string): string => (parent.get(x) === x ? x : find(parent.get(x)!));
  for (const e of g.edges) {
    const a = find(e.a), b = find(e.b);
    if (a === b) return true;
    parent.set(a, b);
  }
  return false;
}

export function mst(g: Graph): { edges: number[]; weight: number } {
  const parent = new Map(g.nodes.map((n) => [n.id, n.id]));
  const find = (x: string): string => (parent.get(x) === x ? x : find(parent.get(x)!));
  const order = g.edges.map((_, i) => i).sort((i, j) => (g.edges[i].w ?? 1) - (g.edges[j].w ?? 1));
  const chosen: number[] = [];
  let weight = 0;
  for (const i of order) {
    const a = find(g.edges[i].a), b = find(g.edges[i].b);
    if (a !== b) {
      parent.set(a, b);
      chosen.push(i);
      weight += g.edges[i].w ?? 1;
    }
  }
  return { edges: chosen, weight };
}

export function isSpanningTree(g: Graph, idx: number[]): boolean {
  const uniq = [...new Set(idx)];
  if (uniq.some((i) => i < 0 || i >= g.edges.length)) return false;
  return uniq.length === g.nodes.length - 1 && isConnectedGraph(g, uniq);
}

/* ---------- 무작위 평면 그래프 만들기 ---------- */
function segCross(p: GNode, q: GNode, r: GNode, s: GNode): boolean {
  if ([r, s].includes(p) || [r, s].includes(q)) return false;
  const o = (a: GNode, b: GNode, c: GNode) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
  return o(p, q, r) !== o(p, q, s) && o(r, s, p) !== o(r, s, q);
}

/** 점이 선 위를 지나가 보이지 않도록 점-선 거리 확인 */
function passesNear(a: GNode, b: GNode, nodes: GNode[]): boolean {
  return nodes.some((c) => {
    if (c === a || c === b) return false;
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = ((c.x - a.x) * dx + (c.y - a.y) * dy) / (dx * dx + dy * dy);
    if (t <= 0 || t >= 1) return false;
    const px = a.x + t * dx, py = a.y + t * dy;
    return Math.hypot(c.x - px, c.y - py) < 7;
  });
}

export interface RandomGraphOpts { n: number; extra: number; cols?: number; rows?: number; weights?: [number, number]; labels?: string[] }

/** 선이 서로 겹치지 않는 연결 그래프. 좌표는 0~100 × 0~70 */
export function randomGraph(rng: Rng, o: RandomGraphOpts): Graph {
  const cols = o.cols ?? Math.ceil(Math.sqrt(o.n * 1.6));
  const rows = o.rows ?? Math.ceil((o.n + 1) / cols);
  const cells = rng.sample(Array.from({ length: cols * rows }, (_, i) => i), o.n);
  const labels = o.labels ?? LETTERS;
  const nodes: GNode[] = cells.map((c, i) => ({
    id: labels[i],
    x: 8 + ((c % cols) + 0.5) * (84 / cols) + rng.int(-4, 4),
    y: 6 + (Math.floor(c / cols) + 0.5) * (58 / rows) + rng.int(-3, 3),
  }));
  const edges: GEdge[] = [];
  const ok = (a: GNode, b: GNode) =>
    !edges.some((e) => (e.a === a.id && e.b === b.id) || (e.a === b.id && e.b === a.id)) &&
    !edges.some((e) => segCross(a, b, nodes.find((n) => n.id === e.a)!, nodes.find((n) => n.id === e.b)!)) &&
    !passesNear(a, b, nodes);
  const dist = (a: GNode, b: GNode) => Math.hypot(a.x - b.x, a.y - b.y);
  // 1) 신장 트리: 이미 연결된 점들 중 가장 가까운 점과 잇기
  const inTree = [nodes[0]];
  const rest = nodes.slice(1);
  while (rest.length) {
    let best: [GNode, GNode, number] | null = null;
    for (const r of rest) for (const t of inTree) {
      const d = dist(r, t);
      if (ok(r, t) && (!best || d < best[2])) best = [r, t, d];
    }
    if (!best) {
      // 겹치지 않는 선이 없으면 가장 가까운 점과 잇기 (드묾)
      const r = rest[0];
      const t = inTree.reduce((m, x) => (dist(r, x) < dist(r, m) ? x : m));
      best = [r, t, 0];
    }
    edges.push({ a: best[1].id, b: best[0].id });
    inTree.push(best[0]);
    rest.splice(rest.indexOf(best[0]), 1);
  }
  // 2) 여분 선: 가까운 쌍부터
  const pairs: [GNode, GNode][] = [];
  for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) pairs.push([nodes[i], nodes[j]]);
  const cand = rng.shuffle(pairs).sort((p, q) => dist(p[0], p[1]) - dist(q[0], q[1]) + rng.int(-12, 12));
  let added = 0;
  for (const [a, b] of cand) {
    if (added >= o.extra) break;
    if (dist(a, b) < 45 && ok(a, b)) {
      edges.push({ a: a.id, b: b.id });
      added++;
    }
  }
  if (o.weights) for (const e of edges) e.w = rng.int(o.weights[0], o.weights[1]);
  return { nodes, edges };
}

export const nodeIds = (g: Graph) => g.nodes.map((n) => n.id);

/** s→t 단순 경로 모두 (limit 개까지) */
export function allSimplePaths(g: Graph, s: string, t: string, limit = 200): string[][] {
  const out: string[][] = [];
  const path = [s];
  const seen = new Set([s]);
  const dfs = (u: string) => {
    if (out.length >= limit) return;
    if (u === t) { out.push(path.slice()); return; }
    for (const { to } of neighbors(g, u)) {
      if (seen.has(to)) continue;
      seen.add(to); path.push(to);
      dfs(to);
      path.pop(); seen.delete(to);
    }
  };
  dfs(s);
  return out;
}
