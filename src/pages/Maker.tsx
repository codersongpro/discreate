/* 문제 만들기: 그래프 문제 / 기사와 거짓말쟁이 / 직접 쓰기 — 앱이 정답과 '좋은 문제인지'를 자동 검사 */
import { useMemo, useState } from 'react';
import { useStore, type MadeProblem } from '../store/useStore';
import type { Graph } from '../core/types';
import { GraphView, Statements } from '../components/visuals';
import { ProblemCard } from '../components/ProblemCard';
import { edgeIndex, LETTERS } from '../core/graph';
import { solveKnights, showClaim, KNIGHT_NAMES, type Claim } from '../core/logic';
import { analyzeGraph, buildMade, type GraphMade } from '../content/made';

type Tab = 'graph' | 'knights' | 'text' | 'list';

export function Maker() {
  const [tab, setTab] = useState<Tab>('graph');
  const made = useStore((s) => s.made);
  return (
    <div className="stack" style={{ gap: 16 }}>
      <div><div className="eyebrow">출제자가 되어 보기</div><h1>문제 만들기</h1><p className="muted">좋은 문제는 답이 딱 하나로 정해져요. 앱이 정답을 계산하고, 문제가 성립하는지 검사해 줘요.</p></div>
      <div className="row" role="tablist">
        {([['graph', '그래프 문제'], ['knights', '기사와 거짓말쟁이'], ['text', '직접 쓰기'], ['list', `내 문제집 (${made.length})`]] as [Tab, string][]).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`btn sm ${tab === k ? 'primary' : ''}`} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>
      {tab === 'graph' && <GraphMaker onSaved={() => setTab('list')} />}
      {tab === 'knights' && <KnightsMaker onSaved={() => setTab('list')} />}
      {tab === 'text' && <TextMaker onSaved={() => setTab('list')} />}
      {tab === 'list' && <MadeList />}
    </div>
  );
}

function SaveBar({ disabled, onSave, defaultTitle }: { disabled: boolean; onSave: (title: string) => void; defaultTitle: string }) {
  const [title, setTitle] = useState('');
  return (
    <div className="row">
      <input className="input" style={{ maxWidth: 320 }} placeholder={defaultTitle} value={title} maxLength={40} onChange={(e) => setTitle(e.target.value)} aria-label="문제 제목" />
      <button className="btn accent" disabled={disabled} onClick={() => onSave(title.trim() || defaultTitle)} data-testid="save-made">문제집에 저장</button>
    </div>
  );
}

function GraphMaker({ onSaved }: { onSaved: () => void }) {
  const save = useStore((s) => s.saveMade);
  const [g, setG] = useState<Graph>({ nodes: [], edges: [] });
  const [sel, setSel] = useState<string | null>(null);
  const [mode, setMode] = useState<'draw' | 'weight'>('draw');
  const [q, setQ] = useState<GraphMade['question']>('shortest');
  const m: GraphMade = { graph: g, question: q, start: g.nodes[0]?.id ?? '', end: g.nodes.at(-1)?.id ?? '' };
  const res = analyzeGraph(m);
  const addNode = (x: number, y: number) => {
    if (mode !== 'draw' || g.nodes.length >= 12) return;
    const id = LETTERS.find((l) => !g.nodes.some((n) => n.id === l))!;
    setG({ ...g, nodes: [...g.nodes, { id, x: Math.max(5, Math.min(95, x)), y: Math.max(5, Math.min(65, y)) }] });
  };
  const clickNode = (id: string) => {
    if (mode !== 'draw') return;
    if (!sel) return setSel(id);
    if (sel !== id) {
      const i = edgeIndex(g, sel, id);
      setG({ ...g, edges: i >= 0 ? g.edges.filter((_, k) => k !== i) : [...g.edges, { a: sel, b: id, w: 1 }] });
    }
    setSel(null);
  };
  const clickEdge = (i: number) => { if (mode === 'weight') setG({ ...g, edges: g.edges.map((e, k) => (k === i ? { ...e, w: ((e.w ?? 1) % 9) + 1 } : e)) }); };
  return (
    <div className="grid2">
      <div className="card stack">
        <div className="row"><button className={`btn sm ${mode === 'draw' ? 'primary' : ''}`} onClick={() => setMode('draw')}>✏️ 점·선 그리기</button><button className={`btn sm ${mode === 'weight' ? 'primary' : ''}`} onClick={() => setMode('weight')}>🔢 선 길이 바꾸기</button><button className="btn sm ghost" onClick={() => { setG({ nodes: [], edges: [] }); setSel(null); }}>모두 지우기</button></div>
        <GraphView graph={g} weights onBackground={addNode} onNode={clickNode} onEdge={clickEdge} highlight={sel ? [sel] : []} />
        <p className="small muted">{mode === 'draw' ? '빈 곳을 누르면 점이 생기고, 점 두 개를 차례로 누르면 선이 생겨요(다시 누르면 지워져요).' : '선을 누를 때마다 길이가 1→9로 바뀌어요.'}</p>
      </div>
      <div className="card stack">
        <label className="field"><span>질문 종류</span><select className="input" value={q} onChange={(e) => setQ(e.target.value as GraphMade['question'])}><option value="shortest">최단 경로 (첫 점 → 마지막 점)</option><option value="euler">한붓그리기 가능할까?</option><option value="color">최소 몇 가지 색?</option></select></label>
        <div className={`callout ${res.ok ? 'ok' : 'bad'}`}><b>{res.msg}</b>{res.answerText && <div className="small">앱이 계산한 정답: {res.answerText}</div>}</div>
        <SaveBar disabled={!res.ok} defaultTitle="나의 그래프 문제" onSave={(title) => { save({ id: String(Date.now()), kind: 'graph', title, data: m, ts: Date.now() }); onSaved(); }} />
      </div>
    </div>
  );
}

type ClaimKind = 'is-k' | 'is-n' | 'same' | 'diff' | 'count';
function KnightsMaker({ onSaved }: { onSaved: () => void }) {
  const save = useStore((s) => s.saveMade);
  const [n, setN] = useState(3);
  const [spec, setSpec] = useState<{ kind: ClaimKind; x: number; y: number }[]>(Array.from({ length: 4 }, (_, i) => ({ kind: 'is-n', x: (i + 1) % 4, y: 0 })));
  const names = KNIGHT_NAMES.slice(0, n);
  const claims: Claim[] = spec.slice(0, n).map((s, i) => {
    const x = Math.min(s.x, n - 1);
    if (s.kind === 'is-k' || s.kind === 'is-n') return { t: 'is', who: x, knight: s.kind === 'is-k' };
    if (s.kind === 'same' || s.kind === 'diff') return { t: s.kind, a: i, b: x === i ? (i + 1) % n : x };
    return { t: 'count', k: Math.min(s.y, n) };
  });
  const sols = useMemo(() => solveKnights(n, claims), [n, JSON.stringify(claims)]);
  const upd = (i: number, p: Partial<(typeof spec)[number]>) => setSpec(spec.map((s, k) => (k === i ? { ...s, ...p } : s)));
  return (
    <div className="grid2">
      <div className="card stack">
        <div className="row"><span>주민 수</span>{[2, 3, 4].map((k) => <button key={k} className={`btn sm ${k === n ? 'primary' : ''}`} onClick={() => setN(k)}>{k}명</button>)}</div>
        {names.map((nm, i) => (
          <div key={nm} className="assign-item">
            <span className="label">{nm}의 말</span>
            <select className="input" style={{ maxWidth: 200 }} value={spec[i].kind} onChange={(e) => upd(i, { kind: e.target.value as ClaimKind })} aria-label={`${nm} 발언 종류`}>
              <option value="is-k">○○는 기사야</option><option value="is-n">○○는 거짓말쟁이야</option><option value="same">○○와 나는 같은 종류</option><option value="diff">○○와 나는 다른 종류</option><option value="count">기사는 정확히 □명</option>
            </select>
            {spec[i].kind !== 'count' ? (
              <select className="input" style={{ maxWidth: 110 }} value={Math.min(spec[i].x, n - 1)} onChange={(e) => upd(i, { x: +e.target.value })} aria-label={`${nm} 발언 대상`}>{names.map((m2, k) => <option key={k} value={k} disabled={(spec[i].kind === 'same' || spec[i].kind === 'diff') && k === i}>{k === i ? '나' : m2}</option>)}</select>
            ) : (
              <select className="input" style={{ maxWidth: 90 }} value={Math.min(spec[i].y, n)} onChange={(e) => upd(i, { y: +e.target.value })} aria-label={`${nm} 기사 수`}>{Array.from({ length: n + 1 }, (_, k) => <option key={k} value={k}>{k}명</option>)}</select>
            )}
          </div>
        ))}
      </div>
      <div className="card stack">
        <Statements lines={claims.map((c, i) => ({ who: names[i], text: showClaim(c, names, i) }))} />
        <div className={`callout ${sols.length === 1 ? 'ok' : 'bad'}`} data-testid="knight-check">
          {sols.length === 1 ? <><b>좋은 문제예요! 답이 딱 하나예요.</b><div className="small">정답: {names.map((nm, i) => `${nm}=${sols[0][i] ? '기사' : '거짓말쟁이'}`).join(', ')}</div></>
            : sols.length === 0 ? <b>모순이에요: 가능한 답이 하나도 없어요. 발언을 바꿔 보세요.</b>
              : <b>답이 {sols.length}가지나 돼요. 발언을 바꿔서 답을 하나로 좁혀 보세요.</b>}
        </div>
        <SaveBar disabled={sols.length !== 1} defaultTitle="나의 기사와 거짓말쟁이" onSave={(title) => { save({ id: String(Date.now()), kind: 'knights', title, data: { n, claims }, ts: Date.now() }); onSaved(); }} />
      </div>
    </div>
  );
}

function TextMaker({ onSaved }: { onSaved: () => void }) {
  const save = useStore((s) => s.saveMade);
  const [qText, setQText] = useState('');
  const [ans, setAns] = useState('');
  const [hint, setHint] = useState('');
  const valid = qText.trim().length >= 5 && ans.trim() !== '' && Number.isFinite(Number(ans));
  return (
    <div className="card stack">
      <label className="field"><span>문제 (답이 수 하나인 문제)</span><textarea className="input" value={qText} maxLength={500} onChange={(e) => setQText(e.target.value)} placeholder="예: 친구 6명이 서로 한 번씩 악수하면 악수는 모두 몇 번일까요?" /></label>
      <div className="grid2">
        <label className="field"><span>정답 (수)</span><input className="input" inputMode="numeric" value={ans} onChange={(e) => setAns(e.target.value.replace(/[^0-9-]/g, ''))} /></label>
        <label className="field"><span>힌트 (선택)</span><input className="input" value={hint} maxLength={120} onChange={(e) => setHint(e.target.value)} /></label>
      </div>
      <SaveBar disabled={!valid} defaultTitle="나의 문제" onSave={(title) => { save({ id: String(Date.now()), kind: 'text', title, data: { question: qText.trim(), answer: Number(ans), hint: hint.trim() }, ts: Date.now() }); onSaved(); }} />
    </div>
  );
}

function MadeList() {
  const made = useStore((s) => s.made);
  const del = useStore((s) => s.deleteMade);
  const [play, setPlay] = useState<MadeProblem | null>(null);
  if (play) {
    const body = buildMade(play);
    return (
      <div className="stack">
        <button className="btn sm ghost" onClick={() => setPlay(null)}>← 문제집으로</button>
        <ProblemCard problem={{ ...body, id: play.id, dayId: 0, level: 3, seed: 0 }} badge="내가 만든 문제" onDone={() => undefined} onNext={() => setPlay(null)} nextLabel="문제집으로" />
      </div>
    );
  }
  if (!made.length) return <div className="card muted">아직 만든 문제가 없어요. 첫 문제를 만들어 보세요!</div>;
  const kindLabel = { graph: '그래프', knights: '기사와 거짓말쟁이', text: '직접 쓰기' };
  return (
    <div className="grid3">
      {made.map((p) => (
        <div key={p.id} className="card tight stack">
          <span className="chip violet">{kindLabel[p.kind]}</span><b>{p.title}</b><span className="small muted">{new Date(p.ts).toLocaleDateString('ko-KR')}</span>
          <div className="row"><button className="btn sm primary" onClick={() => setPlay(p)} data-testid="play-made">풀어 보기</button><button className="btn sm danger" onClick={() => confirm('이 문제를 지울까요?') && del(p.id)}>삭제</button></div>
        </div>
      ))}
    </div>
  );
}
