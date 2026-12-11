/* 탐구 실험: 그래프(18~24일) */
import { useMemo, useState } from 'react';
import type { Graph } from '../core/types';
import { GraphView } from '../components/visuals';
import { degree, bfsPath, oddVertices, canDrawOneStroke, edgeIndex, neighbors, isConnectedGraph, hasCycle, mst, chromaticNumber } from '../core/graph';

const SIX = [{ id: 'A', x: 20, y: 15 }, { id: 'B', x: 50, y: 10 }, { id: 'C', x: 80, y: 15 }, { id: 'D', x: 20, y: 55 }, { id: 'E', x: 50, y: 60 }, { id: 'F', x: 80, y: 55 }];

/** 점 두 개를 차례로 눌러 선을 그리거나 지우는 그래프 편집기 */
function useEdgeEditor(initial: Graph) {
  const [g, setG] = useState<Graph>(initial);
  const [sel, setSel] = useState<string | null>(null);
  const click = (id: string) => {
    if (!sel) return setSel(id);
    if (sel === id) return setSel(null);
    const i = edgeIndex(g, sel, id);
    setG({ ...g, edges: i >= 0 ? g.edges.filter((_, k) => k !== i) : [...g.edges, { a: sel, b: id }] });
    setSel(null);
  };
  return { g, setG, sel, click };
}

export function DegreeExplorer() {
  const { g, sel, click, setG } = useEdgeEditor({ nodes: SIX, edges: [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'B', b: 'E' }] });
  const degs = g.nodes.map((n) => degree(g, n.id));
  const sum = degs.reduce((s, x) => s + x, 0);
  return (
    <div className="grid2">
      <div className="stack">
        <GraphView graph={g} onNode={click} highlight={sel ? [sel] : []} labels={Object.fromEntries(g.nodes.map((n, i) => [n.id, `${n.id}${degs[i]}`]))} />
        <p className="small muted">점 두 개를 차례로 누르면 선이 생기고, 다시 누르면 지워져요. 점 옆의 숫자는 차수예요.</p>
      </div>
      <div className="stack">
        <table className="data"><thead><tr>{g.nodes.map((n) => <th key={n.id}>{n.id}</th>)}</tr></thead><tbody><tr>{degs.map((d, i) => <td key={i} style={{ background: d % 2 ? '#fdebe6' : undefined }}>{d}</td>)}</tr></tbody></table>
        <div className="callout idea mono">차수의 합 = <b>{sum}</b><br />선의 수 × 2 = {g.edges.length} × 2 = <b>{g.edges.length * 2}</b><br />차수가 홀수인 점: {degs.filter((d) => d % 2).length}개</div>
        <button className="btn sm ghost" onClick={() => setG({ ...g, edges: [] })}>선 모두 지우기</button>
      </div>
    </div>
  );
}

const BASE: Graph = {
  nodes: [{ id: 'A', x: 6, y: 35 }, { id: 'B', x: 28, y: 12 }, { id: 'C', x: 28, y: 35 }, { id: 'D', x: 28, y: 58 }, { id: 'E', x: 52, y: 22 }, { id: 'F', x: 52, y: 50 }, { id: 'G', x: 74, y: 12 }, { id: 'H', x: 74, y: 40 }, { id: 'Z', x: 94, y: 30 }],
  edges: [['A', 'B'], ['A', 'C'], ['A', 'D'], ['B', 'E'], ['C', 'E'], ['C', 'F'], ['D', 'F'], ['E', 'G'], ['E', 'H'], ['F', 'H'], ['G', 'Z'], ['H', 'Z']].map(([a, b]) => ({ a, b })),
};

export function BlockExplorer() {
  const [blocked, setBlocked] = useState<string[]>([]);
  const path = bfsPath(BASE, 'A', 'Z', new Set(blocked));
  return (
    <div className="stack">
      <GraphView graph={BASE} blocked={blocked} path={path ?? []} onNode={(id) => id !== 'A' && id !== 'Z' && setBlocked(blocked.includes(id) ? blocked.filter((x) => x !== id) : [...blocked, id])} />
      <div className={`callout ${path ? 'ok' : 'bad'}`}>{path ? `A에서 Z로 갈 수 있어요: ${path.join(' → ')}` : 'A와 Z 사이가 끊겼어요! 막은 방 중 어느 방이 꼭 필요했을까요?'}</div>
      <div className="row"><span className="small muted">방을 눌러 막거나 열어 보세요. 막힌 방: {blocked.join(', ') || '없음'}</span><button className="btn sm ghost" onClick={() => setBlocked([])}>모두 열기</button></div>
    </div>
  );
}

const FIGS: { name: string; g: Graph }[] = [
  { name: '집 모양', g: { nodes: [{ id: 'A', x: 50, y: 6 }, { id: 'B', x: 28, y: 28 }, { id: 'C', x: 72, y: 28 }, { id: 'D', x: 28, y: 64 }, { id: 'E', x: 72, y: 64 }], edges: [['A', 'B'], ['A', 'C'], ['B', 'C'], ['B', 'D'], ['C', 'E'], ['D', 'E'], ['B', 'E'], ['C', 'D']].map(([a, b]) => ({ a, b })) } },
  { name: '나비넥타이', g: { nodes: [{ id: 'A', x: 15, y: 12 }, { id: 'B', x: 15, y: 58 }, { id: 'C', x: 50, y: 35 }, { id: 'D', x: 85, y: 12 }, { id: 'E', x: 85, y: 58 }], edges: [['A', 'B'], ['A', 'C'], ['B', 'C'], ['C', 'D'], ['C', 'E'], ['D', 'E']].map(([a, b]) => ({ a, b })) } },
  { name: '대각선 네모', g: { nodes: [{ id: 'A', x: 25, y: 10 }, { id: 'B', x: 75, y: 10 }, { id: 'C', x: 75, y: 60 }, { id: 'D', x: 25, y: 60 }], edges: [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'A'], ['A', 'C'], ['B', 'D']].map(([a, b]) => ({ a, b })) } },
];

export function EulerExplorer() {
  const [k, setK] = useState(0);
  const [seq, setSeq] = useState<string[]>([]);
  const [showOdd, setShowOdd] = useState(false);
  const g = FIGS[k].g;
  const used: number[] = [];
  for (let i = 1; i < seq.length; i++) used.push(g.edges.findIndex((e, j) => !used.includes(j) && ((e.a === seq[i - 1] && e.b === seq[i]) || (e.b === seq[i - 1] && e.a === seq[i]))));
  const click = (id: string) => {
    if (!seq.length) return setSeq([id]);
    const last = seq.at(-1)!;
    const free = g.edges.some((e, j) => !used.includes(j) && ((e.a === last && e.b === id) || (e.b === last && e.a === id)));
    if (free) setSeq([...seq, id]);
  };
  const odd = oddVertices(g);
  return (
    <div className="stack">
      <div className="row">{FIGS.map((f, i) => <button key={i} className={`btn sm ${i === k ? 'primary' : ''}`} onClick={() => { setK(i); setSeq([]); }}>{f.name}</button>)}</div>
      <GraphView graph={g} selectedEdges={used} highlight={showOdd ? odd : seq.length ? [seq.at(-1)!] : []} onNode={click} height={300} />
      <div className="row"><span className="mono">{seq.join('→') || '시작점을 누르세요'} · {used.length}/{g.edges.length}</span>
        <button className="btn sm" onClick={() => setSeq(seq.slice(0, -1))}>한 칸 취소</button><button className="btn sm ghost" onClick={() => setSeq([])}>처음부터</button>
        <label className="row small"><input type="checkbox" checked={showOdd} onChange={(e) => setShowOdd(e.target.checked)} /> 차수가 홀수인 점 보기</label></div>
      {used.length === g.edges.length && <div className="callout ok">성공! 모든 선을 한 번씩 지났어요.</div>}
      {showOdd && <div className="callout idea">차수가 홀수인 점 {odd.length}개 ({odd.join(', ') || '없음'}) · {canDrawOneStroke(g) ? '한붓에 그릴 수 있어요' : '한붓에 그릴 수 없어요'}</div>}
    </div>
  );
}

const WG: Graph = {
  nodes: [{ id: 'A', x: 8, y: 35 }, { id: 'B', x: 30, y: 12 }, { id: 'C', x: 30, y: 58 }, { id: 'D', x: 55, y: 30 }, { id: 'E', x: 62, y: 62 }, { id: 'F', x: 78, y: 12 }, { id: 'Z', x: 93, y: 42 }],
  edges: [['A', 'B', 4], ['A', 'C', 2], ['B', 'C', 1], ['B', 'D', 5], ['C', 'D', 8], ['C', 'E', 10], ['D', 'E', 2], ['D', 'F', 6], ['E', 'Z', 3], ['F', 'Z', 2], ['D', 'Z', 9]].map(([a, b, w]) => ({ a: a as string, b: b as string, w: w as number })),
};

export function DijkstraExplorer() {
  const init = () => ({ dist: Object.fromEntries(WG.nodes.map((n) => [n.id, n.id === 'A' ? 0 : Infinity])) as Record<string, number>, done: [] as string[], log: ['A까지는 0분으로 시작해요.'] });
  const [st, setSt] = useState(init);
  const step = () => {
    const cand = WG.nodes.filter((n) => !st.done.includes(n.id) && st.dist[n.id] < Infinity).sort((a, b) => st.dist[a.id] - st.dist[b.id]);
    if (!cand.length) return;
    const u = cand[0].id;
    const dist = { ...st.dist };
    const ups: string[] = [];
    for (const { to, w } of neighbors(WG, u)) if (!st.done.includes(to) && dist[u] + w < dist[to]) { dist[to] = dist[u] + w; ups.push(`${to}=${dist[to]}`); }
    setSt({ dist, done: [...st.done, u], log: [...st.log, `${u}까지 가장 빠른 시간은 ${st.dist[u]}분이에요.${ups.length ? ` 이웃 값을 고쳤어요: ${ups.join(', ')}` : ''}`] });
  };
  const labels = Object.fromEntries(WG.nodes.map((n) => [n.id, `${n.id}`]));
  return (
    <div className="grid2">
      <div className="stack">
        <GraphView graph={WG} weights highlight={st.done} nodeColors={Object.fromEntries(st.done.map((d) => [d, 1]))} labels={labels} />
        <div className="row"><button className="btn primary" onClick={step} disabled={st.done.length === WG.nodes.length}>한 단계</button><button className="btn ghost" onClick={() => setSt(init())}>처음부터</button></div>
      </div>
      <div className="stack">
        <table className="data"><thead><tr>{WG.nodes.map((n) => <th key={n.id}>{n.id}</th>)}</tr></thead><tbody><tr>{WG.nodes.map((n) => <td key={n.id} style={{ background: st.done.includes(n.id) ? '#e3f4f1' : undefined, fontWeight: st.done.includes(n.id) ? 800 : 400 }}>{st.dist[n.id] === Infinity ? '∞' : st.dist[n.id]}</td>)}</tr></tbody></table>
        <ol className="small" style={{ paddingLeft: 18, margin: 0 }}>{st.log.map((l, i) => <li key={i}>{l}</li>)}</ol>
      </div>
    </div>
  );
}

const CG: Graph = {
  nodes: [{ id: 'A', x: 15, y: 15 }, { id: 'B', x: 45, y: 8 }, { id: 'C', x: 80, y: 15 }, { id: 'D', x: 30, y: 38 }, { id: 'E', x: 62, y: 35 }, { id: 'F', x: 15, y: 62 }, { id: 'G', x: 50, y: 62 }, { id: 'H', x: 85, y: 58 }],
  edges: [['A', 'B'], ['A', 'D'], ['B', 'D'], ['B', 'E'], ['B', 'C'], ['C', 'E'], ['C', 'H'], ['D', 'E'], ['D', 'F'], ['D', 'G'], ['E', 'G'], ['E', 'H'], ['F', 'G'], ['G', 'H']].map(([a, b]) => ({ a, b })),
};

export function ColoringExplorer() {
  const [col, setCol] = useState<Record<string, number>>({});
  const chi = useMemo(() => chromaticNumber(CG), []);
  const bad = CG.edges.map((e, i) => (col[e.a] !== undefined && col[e.a] === col[e.b] ? i : -1)).filter((i) => i >= 0);
  const used = new Set(Object.values(col)).size;
  const all = CG.nodes.every((n) => col[n.id] !== undefined);
  return (
    <div className="stack">
      <GraphView graph={CG} nodeColors={col} badEdges={bad} onNode={(id) => { const c = col[id]; const n = { ...col }; if (c === undefined) n[id] = 0; else if (c >= 3) delete n[id]; else n[id] = c + 1; setCol(n); }} />
      <div className="row"><span className="chip">사용한 색 {used}가지</span><span className={`chip ${bad.length ? 'coral' : 'teal'}`}>충돌 {bad.length}개</span><button className="btn sm ghost" onClick={() => setCol({})}>지우기</button></div>
      {all && !bad.length && <div className="callout ok">완성! {used}가지 색을 썼어요. {used > chi ? `더 줄일 수 있을까요? (${chi}가지면 충분해요)` : '이보다 적은 색으로는 칠할 수 없어요. 삼각형을 찾아보면 이유를 알 수 있어요.'}</div>}
    </div>
  );
}

export function TreeExplorer() {
  const { g, sel, click, setG } = useEdgeEditor({ nodes: SIX, edges: [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }] });
  const conn = isConnectedGraph(g), cyc = hasCycle(g);
  return (
    <div className="grid2">
      <div className="stack"><GraphView graph={g} onNode={click} highlight={sel ? [sel] : []} /><p className="small muted">점 두 개를 차례로 눌러 선을 그리거나 지우세요.</p></div>
      <div className="stack">
        <div className="row"><span className={`chip ${conn ? 'teal' : 'coral'}`}>{conn ? '모두 이어짐' : '끊긴 곳 있음'}</span><span className={`chip ${cyc ? 'coral' : 'teal'}`}>{cyc ? '고리 있음' : '고리 없음'}</span></div>
        <div className="callout mono">점 {g.nodes.length}개 · 선 {g.edges.length}개</div>
        {conn && !cyc && <div className="callout ok"><b>나무(트리)예요!</b> 선의 수는 점의 수보다 1 작은 {g.nodes.length - 1}개예요.</div>}
        <button className="btn sm ghost" onClick={() => setG({ ...g, edges: [] })}>선 모두 지우기</button>
      </div>
    </div>
  );
}

const MG: Graph = {
  nodes: [{ id: '가', x: 12, y: 15 }, { id: '나', x: 45, y: 8 }, { id: '다', x: 85, y: 14 }, { id: '라', x: 25, y: 50 }, { id: '마', x: 58, y: 40 }, { id: '바', x: 88, y: 58 }, { id: '사', x: 50, y: 64 }],
  edges: [['가', '나', 4], ['가', '라', 3], ['나', '라', 5], ['나', '마', 2], ['나', '다', 7], ['다', '마', 6], ['다', '바', 3], ['라', '마', 4], ['라', '사', 6], ['마', '사', 5], ['마', '바', 8], ['사', '바', 2]].map(([a, b, w]) => ({ a: a as string, b: b as string, w: w as number })),
};

export function MstExplorer() {
  const [sel, setSel] = useState<number[]>([]);
  const [log, setLog] = useState<string[]>([]);
  const best = useMemo(() => mst(MG), []);
  const cost = sel.reduce((s, i) => s + (MG.edges[i].w ?? 0), 0);
  const conn = isConnectedGraph(MG, sel);
  const kruskal = () => {
    const order = MG.edges.map((_, i) => i).filter((i) => !sel.includes(i)).sort((a, b) => (MG.edges[a].w ?? 0) - (MG.edges[b].w ?? 0));
    for (const i of order) {
      const e = MG.edges[i];
      const sub: Graph = { ...MG, edges: sel.map((k) => MG.edges[k]) };
      if (bfsPath(sub, e.a, e.b)) { setLog((l) => [...l, `${e.a}-${e.b}(${e.w}) 건너뛰기: 이미 이어져 있어서 고리가 생겨요`]); continue; }
      setSel([...sel, i]); setLog((l) => [...l, `${e.a}-${e.b}(${e.w}) 선택`]);
      return;
    }
  };
  return (
    <div className="grid2">
      <div className="stack">
        <GraphView graph={MG} weights selectedEdges={sel} onEdge={(i) => setSel(sel.includes(i) ? sel.filter((x) => x !== i) : [...sel, i])} />
        <div className="row"><span className="chip amber">비용 {cost}</span><span className={`chip ${conn ? 'teal' : 'coral'}`}>{conn ? '모두 이어짐' : '끊김'}</span><span className="chip">길 {sel.length}개</span></div>
      </div>
      <div className="stack">
        <div className="row"><button className="btn primary sm" onClick={kruskal} disabled={sel.length >= MG.nodes.length - 1 && conn}>크러스컬 한 단계</button><button className="btn sm ghost" onClick={() => { setSel([]); setLog([]); }}>처음부터</button></div>
        <ol className="small" style={{ paddingLeft: 18, margin: 0 }}>{log.map((l, i) => <li key={i}>{l}</li>)}</ol>
        {conn && <div className={`callout ${cost === best.weight ? 'ok' : 'hint'}`}>{cost === best.weight ? `가장 적은 비용 ${best.weight}으로 이었어요!` : `모두 이었어요. 지금 비용은 ${cost}이고, ${best.weight}까지 줄일 수 있어요.`}</div>}
      </div>
    </div>
  );
}
