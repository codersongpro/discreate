/* 답 입력 컴포넌트 — 모든 입력은 마우스·터치 모두 '누르기'만으로 조작 (드래그 불필요) */
import { useState } from 'react';
import { pp } from '../core/korean';
import type { InputSpec } from '../core/types';
import { GraphView, BitCards, TokenSvg } from './visuals';
import { VisualView } from './visuals';
import { adjacent, edgeIndex, isConnectedGraph } from '../core/graph';
import { truthRows } from '../core/logic';

export interface InputProps<A> { spec: InputSpec; value: A | undefined; onChange: (v: A) => void; disabled?: boolean; correctIds?: string[] }

export function ChoiceInput({ spec, value, onChange, disabled, correctIds }: InputProps<string[]>) {
  if (spec.kind !== 'choice') return null;
  const sel = value ?? [];
  const toggle = (id: string) => onChange(spec.multi ? (sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]) : [id]);
  const hasVisual = spec.options.some((o) => o.visual);
  return (
    <div>
      {spec.multi && <p className="small muted">✔ 알맞은 것을 모두 고르세요. 여러 개를 골라도 돼요.</p>}
      <div className="choices" style={hasVisual ? { gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))' } : undefined}>
        {spec.options.map((o) => (
          <button key={o.id} type="button" disabled={disabled} className={`choice ${spec.multi ? 'multi' : ''} ${sel.includes(o.id) ? 'on' : ''} ${correctIds?.includes(o.id) ? 'right' : ''} ${o.visual ? 'with-visual' : ''}`} onClick={() => toggle(o.id)} aria-pressed={sel.includes(o.id)}>
            <span className="row"><span className="mark">{sel.includes(o.id) ? '✓' : ''}</span><span className="pre">{o.label}</span></span>
            {o.visual && <VisualView v={o.visual} />}
          </button>
        ))}
      </div>
    </div>
  );
}

export function NumberInput({ spec, value, onChange, disabled }: InputProps<number | ''>) {
  const unit = spec.kind === 'number' ? spec.unit : '';
  return (
    <div className="row">
      <input className="input num-input" inputMode="numeric" pattern="[0-9]*" aria-label="답" disabled={disabled} value={value ?? ''} placeholder="?"
        onChange={(e) => { const t = e.target.value.replace(/[^0-9-]/g, '').slice(0, 7); onChange(t === '' || t === '-' ? '' : Number(t)); }} />
      {unit && <span style={{ fontSize: 20, fontWeight: 700 }}>{unit}</span>}
    </div>
  );
}

export function OrderInput({ spec, value, onChange, disabled }: InputProps<string[]>) {
  if (spec.kind !== 'order') return null;
  const seq = value ?? [];
  const label = (id: string) => spec.items.find((i) => i.id === id)?.label ?? id;
  return (
    <div className="stack">
      <div className="slots" aria-label="내가 정한 순서">
        {spec.items.map((_, i) => (
          <button type="button" key={i} className={`slot ${seq[i] ? 'filled' : ''}`} disabled={disabled || !seq[i]} onClick={() => onChange(seq.filter((_, k) => k !== i))} title="눌러서 빼기">
            {seq[i] ? label(seq[i]) : i + 1}
          </button>
        ))}
      </div>
      <div className="row pool">
        {spec.items.filter((it) => !seq.includes(it.id)).map((it) => (
          <button key={it.id} type="button" className="btn sm" disabled={disabled} onClick={() => onChange([...seq, it.id])}>{it.label}</button>
        ))}
        {seq.length > 0 && !disabled && <button type="button" className="btn sm ghost" onClick={() => onChange([])}>↺ 다시</button>}
      </div>
      <p className="small muted">아래에서 차례로 누르면 위 칸에 채워져요. 채운 칸을 누르면 빠져요.</p>
    </div>
  );
}

export function PathInput({ spec, value, onChange, disabled }: InputProps<string[]>) {
  const [msg, setMsg] = useState('');
  if (spec.kind !== 'path') return null;
  const g = spec.graph;
  const seq = value ?? (spec.start ? [spec.start] : []);
  const usedEdges = new Set<number>();
  if (spec.mode === 'edges') {
    for (let i = 1; i < seq.length; i++) {
      const idx = g.edges.findIndex((e, k) => !usedEdges.has(k) && ((e.a === seq[i - 1] && e.b === seq[i]) || (e.b === seq[i - 1] && e.a === seq[i])));
      if (idx >= 0) usedEdges.add(idx);
    }
  }
  const click = (id: string) => {
    if (disabled) return;
    setMsg('');
    if (spec.blocked?.includes(id)) return setMsg(`${id}${pp(id, '은')} 지나갈 수 없어요.`);
    if (seq.length === 0) return onChange([id]);
    const last = seq.at(-1)!;
    if (id === last && seq.length > (spec.start ? 1 : 0)) return onChange(seq.slice(0, -1));
    if (!adjacent(g, last, id)) return setMsg(`${last}${pp(last, '과')} ${id}${pp(id, '은')} 선으로 이어져 있지 않아요.`);
    if (spec.mode === 'edges') {
      const free = g.edges.some((e, k) => !usedEdges.has(k) && ((e.a === last && e.b === id) || (e.b === last && e.a === id)));
      if (!free) return setMsg('그 선은 이미 지나갔어요.');
    } else if (seq.includes(id)) return setMsg('이미 지나온 점이에요. 같은 점은 두 번 지날 수 없어요.');
    onChange([...seq, id]);
  };
  return (
    <div className="stack">
      <GraphView graph={g} weights={spec.weights} path={spec.mode === 'nodes' ? seq : undefined} selectedEdges={spec.mode === 'edges' ? [...usedEdges] : undefined} highlight={seq.length ? [seq.at(-1)!] : spec.start ? [spec.start] : []} blocked={spec.blocked} onNode={disabled ? undefined : click} />
      <div className="spread">
        <div className="mono" aria-live="polite">{seq.length ? seq.join(' → ') : '시작할 점을 누르세요'}{spec.mode === 'edges' && <span className="muted small"> · 지난 선 {usedEdges.size}/{g.edges.length}</span>}{spec.weights && seq.length > 1 && <span className="muted small"> · 합계 {seq.reduce((s, v, i) => (i ? s + (g.edges[edgeIndex(g, seq[i - 1], v)]?.w ?? 0) : 0), 0)}</span>}</div>
        {!disabled && <div className="row">
          <button type="button" className="btn sm" onClick={() => onChange(seq.slice(0, Math.max(spec.start ? 1 : 0, seq.length - 1)))}>⟲ 한 칸 취소</button>
          <button type="button" className="btn sm ghost" onClick={() => onChange(spec.start ? [spec.start] : [])}>처음부터</button>
        </div>}
      </div>
      {msg && <p className="small" style={{ color: '#a63d24' }}>{msg}</p>}
    </div>
  );
}

export function ColorInput({ spec, value, onChange, disabled }: InputProps<Record<string, number>>) {
  if (spec.kind !== 'color') return null;
  const col = value ?? {};
  const bad = spec.graph.edges.map((e, i) => (col[e.a] !== undefined && col[e.a] === col[e.b] ? i : -1)).filter((i) => i >= 0);
  const click = (id: string) => {
    const cur = col[id];
    const next = cur === undefined ? 0 : cur + 1 >= spec.colors ? undefined : cur + 1;
    const n = { ...col };
    if (next === undefined) delete n[id]; else n[id] = next;
    onChange(n);
  };
  return (
    <div className="stack">
      <GraphView graph={spec.graph} nodeColors={col} badEdges={bad} onNode={disabled ? undefined : click} />
      <p className="small muted">점을 누를 때마다 색이 바뀌어요 ({spec.colors}가지). 같은 색끼리 이어진 선은 빨간 점선으로 보여요.</p>
    </div>
  );
}

export function EdgesInput({ spec, value, onChange, disabled }: InputProps<number[]>) {
  if (spec.kind !== 'edges') return null;
  const sel = value ?? [];
  const cost = sel.reduce((s, i) => s + (spec.graph.edges[i].w ?? 1), 0);
  const connected = isConnectedGraph(spec.graph, sel);
  return (
    <div className="stack">
      <GraphView graph={spec.graph} weights={spec.weights} selectedEdges={sel} onEdge={disabled ? undefined : (i) => onChange(sel.includes(i) ? sel.filter((x) => x !== i) : [...sel, i])} />
      <div className="row"><span className="chip teal">고른 길 {sel.length}개</span><span className="chip amber">비용 합계 {cost}</span><span className={`chip ${connected ? 'teal' : 'coral'}`}>{connected ? '모두 이어짐' : '아직 끊긴 곳 있음'}</span></div>
      <p className="small muted">선을 누르면 고르고, 다시 누르면 취소돼요.</p>
    </div>
  );
}

export function AssignInput({ spec, value, onChange, disabled }: InputProps<Record<string, string>>) {
  if (spec.kind !== 'assign') return null;
  const a = value ?? {};
  return (
    <div className="stack">
      {spec.items.map((it) => (
        <div key={it.id} className="assign-item" data-item={it.id}>
          <span className="label">{it.token && <TokenSvg token={it.token} />}{it.label}</span>
          <span className="seg">
            {spec.bins.map((b) => (
              <button key={b.id} type="button" disabled={disabled} className={a[it.id] === b.id ? 'on' : ''} onClick={() => onChange({ ...a, [it.id]: b.id })}>{b.label}</button>
            ))}
          </span>
        </div>
      ))}
    </div>
  );
}

export function TruthInput({ spec, value, onChange, disabled }: InputProps<(boolean | null)[]>) {
  if (spec.kind !== 'truth') return null;
  const rows = truthRows(spec.vars);
  const v = value ?? rows.map(() => null);
  const cycle = (i: number) => { const n = v.slice(); n[i] = n[i] === null || n[i] === undefined ? true : n[i] ? false : null; onChange(n); };
  return (
    <div className="table-scroll">
      <table className="data truth">
        <thead><tr>{spec.vars.map((x) => <th key={x}>{x}</th>)}<th>{spec.exprLabel}</th></tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {spec.vars.map((x) => <td key={x}>{r[x] ? '참' : '거짓'}</td>)}
              <td><button type="button" disabled={disabled} className={v[i] === true ? 't' : v[i] === false ? 'f' : ''} onClick={() => cycle(i)} aria-label={`${i + 1}번째 줄 결과`}>{v[i] === true ? '참' : v[i] === false ? '거짓' : '?'}</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="small muted">결과 칸을 누르면 참 → 거짓 → ? 순서로 바뀌어요.</p>
    </div>
  );
}

export function TogglesInput({ spec, value, onChange, disabled }: InputProps<Record<string, string>>) {
  if (spec.kind !== 'toggles') return null;
  const a = value ?? {};
  return (
    <div className="stack">
      {spec.switches.map((s) => (
        <div key={s.id} className="assign-item">
          <span className="label">🎚 {s.label}</span>
          <span className="seg">{s.options.map((o) => <button key={o.id} type="button" disabled={disabled} className={a[s.id] === o.id ? 'on' : ''} onClick={() => onChange({ ...a, [s.id]: o.id })}>{o.label}</button>)}</span>
        </div>
      ))}
    </div>
  );
}

export function PlaceInput({ spec, value, onChange, disabled }: InputProps<(string | null)[]>) {
  const [pick, setPick] = useState<string | null>(null);
  if (spec.kind !== 'place') return null;
  const grid = value ?? Array(spec.rows * spec.cols).fill(null);
  const clickCell = (i: number) => {
    const n = grid.slice();
    if (pick) {
      const old = n.indexOf(pick);
      if (old >= 0) n[old] = null;
      n[i] = pick;
      setPick(null);
    } else n[i] = null;
    onChange(n);
  };
  return (
    <div className="stack">
      <div className="place-grid" style={{ gridTemplateColumns: `repeat(${spec.cols}, 56px)` }}>
        {grid.map((c, i) => <button type="button" key={i} disabled={disabled} className={`place-cell ${c ? 'filled' : ''}`} onClick={() => clickCell(i)} aria-label={`칸 ${i + 1}`}>{c ?? ''}</button>)}
      </div>
      {!disabled && (
        <div className="row">
          {spec.symbols.map((s) => <button key={s} type="button" className={`btn sm ${pick === s ? 'primary' : ''}`} style={{ opacity: grid.includes(s) ? 0.5 : 1 }} onClick={() => setPick(pick === s ? null : s)}>{s}</button>)}
          <button type="button" className="btn sm ghost" onClick={() => onChange(Array(spec.rows * spec.cols).fill(null))}>↺ 비우기</button>
        </div>
      )}
      <p className="small muted">{pick ? `${pick}${pp(pick, '을')} 놓을 칸을 누르세요.` : '버튼을 고른 뒤 칸을 누르세요. 채운 칸을 그냥 누르면 비워져요.'}</p>
    </div>
  );
}

export function BitsInput({ spec, value, onChange, disabled }: InputProps<boolean[]>) {
  if (spec.kind !== 'bits') return null;
  const on = value ?? spec.values.map(() => false);
  const total = spec.values.reduce((s, v, i) => s + (on[i] ? v : 0), 0);
  return (
    <div className="stack">
      <BitCards values={spec.values} on={on} onToggle={disabled ? undefined : (i) => { const n = on.slice(); n[i] = !n[i]; onChange(n); }} />
      <p className="mono" style={{ textAlign: 'center' }}>보이는 점: <b>{total}</b> · 이진수 {on.map((b) => (b ? 1 : 0)).join('')}</p>
    </div>
  );
}

export function AnswerInput(p: InputProps<unknown>) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const props = p as InputProps<any>;
  switch (p.spec.kind) {
    case 'choice': return <ChoiceInput {...props} />;
    case 'number': return <NumberInput {...props} />;
    case 'order': return <OrderInput {...props} />;
    case 'path': return <PathInput {...props} />;
    case 'color': return <ColorInput {...props} />;
    case 'edges': return <EdgesInput {...props} />;
    case 'assign': return <AssignInput {...props} />;
    case 'truth': return <TruthInput {...props} />;
    case 'toggles': return <TogglesInput {...props} />;
    case 'place': return <PlaceInput {...props} />;
    case 'bits': return <BitsInput {...props} />;
  }
}
