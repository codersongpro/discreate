/* 수학 시각화 컴포넌트 (SVG) — 그래프, 벤 다이어그램, 상태 기계, 나무, 표 … */
import type { ReactNode } from 'react';
import type { Graph, Machine, DecisionNode, Token, Visual, TableSpec } from '../core/types';

export const PALETTE = ['#f2555a', '#0d9488', '#e5a000', '#4f46e5', '#8f8cab'];
const TOKEN_FILL: Record<Token['color'], string> = { red: '#e63946', blue: '#3a86ff', yellow: '#ffbe0b' };

/* ---------- 도형 토큰 ---------- */
export function TokenSvg({ token, size = 34 }: { token: Token; size?: number }) {
  const r = token.size === 'big' ? 15 : 9;
  const fill = TOKEN_FILL[token.color];
  const stroke = '#1e1b4b';
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden>
      {token.shape === 'circle' && <circle cx={18} cy={18} r={r} fill={fill} stroke={stroke} strokeWidth={1.5} />}
      {token.shape === 'square' && <rect x={18 - r} y={18 - r} width={2 * r} height={2 * r} rx={2} fill={fill} stroke={stroke} strokeWidth={1.5} />}
      {token.shape === 'triangle' && <polygon points={`18,${18 - r * 1.15} ${18 + r * 1.1},${18 + r * 0.85} ${18 - r * 1.1},${18 + r * 0.85}`} fill={fill} stroke={stroke} strokeWidth={1.5} strokeLinejoin="round" />}
    </svg>
  );
}

/* ---------- 그래프 ---------- */
export interface GraphViewProps {
  graph: Graph;
  weights?: boolean;
  highlight?: string[];
  nodeColors?: Record<string, number | undefined>;
  blocked?: string[];
  path?: string[];
  selectedEdges?: number[];
  badEdges?: number[];
  dimNodes?: string[];
  labels?: Record<string, string>;
  onNode?: (id: string) => void;
  onEdge?: (idx: number) => void;
  onBackground?: (x: number, y: number) => void;
  height?: number;
  gates?: boolean;
}

export function GraphView(p: GraphViewProps) {
  const g = p.graph;
  const pos = new Map(g.nodes.map((n) => [n.id, n]));
  const pathEdges = new Set<string>();
  (p.path ?? []).forEach((v, i, arr) => { if (i) pathEdges.add([arr[i - 1], v].sort().join('|')); });
  const sel = new Set(p.selectedEdges ?? []);
  const bad = new Set(p.badEdges ?? []);
  const clickable = !!(p.onNode || p.onEdge);
  const handleBg = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!p.onBackground || e.target !== e.currentTarget) return;
    const svg = e.currentTarget;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const m = svg.getScreenCTM();
    if (!m) return;
    const q = pt.matrixTransform(m.inverse());
    p.onBackground(q.x, q.y);
  };
  return (
    <div className="viz-wrap">
      <svg className={`viz ${clickable ? 'clickable' : ''}`} viewBox="0 0 100 70" style={{ maxHeight: p.height ?? 420 }} onClick={handleBg} role="img" aria-label="그래프">
        {g.edges.map((e, i) => {
          const a = pos.get(e.a), b = pos.get(e.b);
          if (!a || !b) return null;
          const onPath = pathEdges.has([e.a, e.b].sort().join('|'));
          const color = bad.has(i) ? '#e63946' : sel.has(i) ? '#0d9488' : onPath ? '#6d5dfc' : '#9b98b8';
          const w = sel.has(i) || onPath ? 1.4 : 0.8;
          const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
          return (
            <g key={i} onClick={p.onEdge ? (ev) => { ev.stopPropagation(); p.onEdge!(i); } : undefined} style={{ cursor: p.onEdge ? 'pointer' : undefined }} data-edge={`${e.a}-${e.b}`}>
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="transparent" strokeWidth={5} />
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color} strokeWidth={w} strokeDasharray={bad.has(i) ? '1.5 1' : undefined} strokeLinecap="round" />
              {p.weights && e.w !== undefined && (
                <g>
                  <rect x={mx - 3} y={my - 2.6} width={6} height={5.2} rx={1.2} fill="#fff" stroke={color} strokeWidth={0.4} />
                  <text x={mx} y={my + 1.3} fontSize={3.6} textAnchor="middle" fontWeight={700} fill="#1e1b4b">{e.w}</text>
                </g>
              )}
              {p.gates && (e.w ?? 0) > 0 && (
                <g>
                  {Array.from({ length: e.w ?? 0 }, (_, k) => {
                    const t = (k + 1) / ((e.w ?? 0) + 1);
                    const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
                    return <rect key={k} x={x - 1.6} y={y - 1.6} width={3.2} height={3.2} fill="#8c5a2b" stroke="#fff" strokeWidth={0.4} rx={0.4} />;
                  })}
                </g>
              )}
            </g>
          );
        })}
        {g.nodes.map((n) => {
          const c = p.nodeColors?.[n.id];
          const hl = p.highlight?.includes(n.id);
          const blocked = p.blocked?.includes(n.id);
          const inPath = p.path?.includes(n.id);
          const last = p.path?.at(-1) === n.id;
          const dim = p.dimNodes?.includes(n.id);
          const fill = c !== undefined ? PALETTE[c] : blocked ? '#cfd5df' : last ? '#ffb224' : inPath ? '#e4e1ff' : hl ? '#ffe3a3' : '#fff';
          const isStar = n.id === '★';
          return (
            <g key={n.id} className="node" onClick={p.onNode ? (ev) => { ev.stopPropagation(); p.onNode!(n.id); } : undefined} data-node={n.id} opacity={dim ? 0.35 : 1}>
              <circle cx={n.x} cy={n.y} r={6} fill="transparent" />
              {isStar ? (
                <text x={n.x} y={n.y + 2.6} fontSize={8} textAnchor="middle" fill="#f4a300">★</text>
              ) : n.label === '' ? (
                <circle cx={n.x} cy={n.y} r={1.4} fill="#9b98b8" />
              ) : (
                <>
                  <circle cx={n.x} cy={n.y} r={4} fill={fill} strokeDasharray={blocked ? '1.2 0.8' : undefined} stroke={hl ? '#e5a000' : '#1e1b4b'} strokeWidth={hl ? 1.1 : 0.7} />
                  <text x={n.x} y={n.y + 1.35} fontSize={3.8} textAnchor="middle" fontWeight={700} fill={c !== undefined ? '#fff' : '#1e1b4b'}>{p.labels?.[n.id] ?? n.label ?? n.id}</text>
                  {blocked && (
                    <g aria-label="막힌 방">
                      <circle cx={n.x + 3.4} cy={n.y - 3.4} r={1.9} fill="#e63946" stroke="#fff" strokeWidth={0.4} />
                      <path d={`M${n.x + 2.6} ${n.y - 4.2} l1.6 1.6 M${n.x + 4.2} ${n.y - 4.2} l-1.6 1.6`} stroke="#fff" strokeWidth={0.5} strokeLinecap="round" />
                    </g>
                  )}
                </>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* ---------- 벤 다이어그램 ---------- */
const CIRCLES_2 = [{ x: 38, y: 36, r: 22 }, { x: 62, y: 36, r: 22 }];
const CIRCLES_3 = [{ x: 40, y: 28, r: 18 }, { x: 60, y: 28, r: 18 }, { x: 50, y: 45, r: 18 }];
const REGION_POS_2: Record<string, [number, number]> = { '10': [27, 37], '01': [73, 37], '11': [50, 37], '00': [7, 8] };
const REGION_POS_3: Record<string, [number, number]> = { '100': [33, 22], '010': [67, 22], '001': [50, 56], '110': [50, 20], '101': [39, 40], '011': [61, 40], '111': [50, 34], '000': [7, 8] };
const SET_COLORS = ['#e76f51', '#1d7fb8', '#2a9d8f'];

export function VennView({ sets, counts, shade, height = 260, children }: { sets: string[]; counts?: Record<string, number | string>; shade?: string[]; height?: number; children?: ReactNode }) {
  const C = sets.length === 3 ? CIRCLES_3 : CIRCLES_2;
  const RP = sets.length === 3 ? REGION_POS_3 : REGION_POS_2;
  const uid = sets.join('').replace(/[^a-zA-Z0-9]/g, '') + sets.length;
  return (
    <div className="viz-wrap">
      <svg className="viz" viewBox="0 0 100 70" style={{ maxHeight: height }} role="img" aria-label="벤 다이어그램">
        <defs>
          {C.map((c, i) => (
            <clipPath key={i} id={`vc${uid}${i}`}><circle cx={c.x} cy={c.y} r={c.r} /></clipPath>
          ))}
          {(shade ?? []).map((reg) => (
            <mask key={reg} id={`vm${uid}${reg}`}>
              <rect x={0} y={0} width={100} height={70} fill="#fff" />
              {C.map((c, i) => (reg[i] === '0' ? <circle key={i} cx={c.x} cy={c.y} r={c.r} fill="#000" /> : null))}
            </mask>
          ))}
        </defs>
        <rect x={1} y={1} width={98} height={68} rx={3} fill="#fff" stroke="#b9c2d0" strokeWidth={0.5} />
        {(shade ?? []).map((reg) => {
          let el: ReactNode = <rect x={1} y={1} width={98} height={68} fill="#ffd166" opacity={0.85} />;
          C.forEach((_, i) => { if (reg[i] === '1') el = <g clipPath={`url(#vc${uid}${i})`}>{el}</g>; });
          return <g key={reg} mask={`url(#vm${uid}${reg})`}>{el}</g>;
        })}
        {C.map((c, i) => (
          <circle key={i} cx={c.x} cy={c.y} r={c.r} fill={SET_COLORS[i]} fillOpacity={shade ? 0 : 0.1} stroke={SET_COLORS[i]} strokeWidth={0.9} />
        ))}
        {sets.map((s, i) => {
          const c = C[i];
          const lx = sets.length === 3 ? (i === 0 ? c.x - c.r + 2 : i === 1 ? c.x + c.r - 2 : c.x) : i === 0 ? c.x - 10 : c.x + 10;
          const ly = sets.length === 3 ? (i === 2 ? 68 : 7) : 10;
          return <text key={i} x={lx} y={ly} fontSize={sets.length === 3 ? 4.2 : 3.6} fontWeight={700} textAnchor={sets.length === 3 && i === 0 ? 'start' : sets.length === 3 && i === 1 ? 'end' : 'middle'} fill={SET_COLORS[i]}>{s}</text>;
        })}
        {counts && Object.entries(counts).map(([reg, v]) => RP[reg] && (
          <text key={reg} x={RP[reg][0]} y={RP[reg][1] + 1.5} fontSize={5} textAnchor="middle" fontWeight={800} fill="#1e1b4b">{v}</text>
        ))}
        {children}
      </svg>
    </div>
  );
}

/* ---------- 표 ---------- */
export function TablesView({ tables, highlight }: { tables: TableSpec[]; highlight?: Record<number, number[]> }) {
  return (
    <div className="tables">
      {tables.map((t, ti) => (
        <div key={ti} className="table-scroll">
          <div className="eyebrow" style={{ marginBottom: 4 }}>{t.title}</div>
          <table className="data">
            <thead><tr>{t.columns.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
            <tbody>
              {t.rows.map((r, ri) => (
                <tr key={ri} className={highlight?.[ti]?.includes(ri) ? 'hl' : ''}>{r.map((c, i) => <td key={i}>{c}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}

/* ---------- 상태 기계 ---------- */
export function MachineView({ m, current, height = 300 }: { m: Machine; current?: string; height?: number }) {
  const n = m.states.length;
  const W = 100, H = n <= 2 ? 46 : 70;
  const P = new Map(m.states.map((s, i) => {
    if (n <= 3) return [s, { x: n === 1 ? 50 : 18 + (i * 64) / (n - 1), y: n === 3 && i === 1 ? 22 : H / 2 + (n === 3 ? 10 : 0) }];
    const ang = -Math.PI / 2 + (i / n) * Math.PI * 2;
    return [s, { x: 50 + Math.cos(ang) * 30, y: 36 + Math.sin(ang) * 22 }];
  }));
  // (from,to) → 라벨 묶음
  const groups = new Map<string, string[]>();
  for (const s of m.states) for (const a of m.alphabet) {
    const t = m.trans[s]?.[a];
    if (t === undefined) continue;
    const key = `${s}→${t}`;
    groups.set(key, [...(groups.get(key) ?? []), a]);
  }
  const R = 6.5;
  return (
    <div className="viz-wrap">
      <svg className="viz" viewBox={`0 0 ${W} ${H}`} style={{ maxHeight: height }} role="img" aria-label="상태 기계">
        <defs>
          <marker id="arr" viewBox="0 0 10 10" refX={9} refY={5} markerWidth={4} markerHeight={4} orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#403d6e" /></marker>
          <marker id="arrq" viewBox="0 0 10 10" refX={9} refY={5} markerWidth={4} markerHeight={4} orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#e76f51" /></marker>
        </defs>
        {[...groups.entries()].map(([key, labels]) => {
          const [from, to] = key.split('→');
          const a = P.get(from)!;
          const unknown = to.startsWith('?');
          const label = labels.join(', ');
          const color = unknown ? '#e76f51' : '#403d6e';
          if (unknown) {
            // 도착이 지워진 화살표: 짧은 화살표 + 물음표
            const dir = from === m.states[0] ? -1 : 1;
            const ex = a.x + 14 * dir * 0.6, ey = a.y + 13;
            return (
              <g key={key}>
                <line x1={a.x} y1={a.y + R} x2={ex} y2={ey} stroke={color} strokeWidth={0.6} strokeDasharray="1.2 0.8" markerEnd="url(#arrq)" />
                <text x={ex} y={ey + 4} fontSize={3.6} textAnchor="middle" fill={color} fontWeight={700}>{label} → {to}</text>
              </g>
            );
          }
          const b = P.get(to)!;
          if (from === to) {
            return (
              <g key={key}>
                <path d={`M ${a.x - 3} ${a.y - R + 0.8} C ${a.x - 9} ${a.y - R - 10}, ${a.x + 9} ${a.y - R - 10}, ${a.x + 3} ${a.y - R + 0.8}`} fill="none" stroke={color} strokeWidth={0.6} markerEnd="url(#arr)" />
                <text x={a.x} y={a.y - R - 8} fontSize={3.4} textAnchor="middle" fill="#1e1b4b" fontWeight={700}>{label}</text>
              </g>
            );
          }
          const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
          const ux = dx / d, uy = dy / d;
          const nx = -uy, ny = ux;
          const bend = groups.has(`${to}→${from}`) ? 5 : 2;
          const sx = a.x + ux * R + nx * 1.5, sy = a.y + uy * R + ny * 1.5;
          const ex = b.x - ux * R + nx * 1.5, ey = b.y - uy * R + ny * 1.5;
          const cx = (sx + ex) / 2 + nx * bend, cy = (sy + ey) / 2 + ny * bend;
          return (
            <g key={key}>
              <path d={`M ${sx} ${sy} Q ${cx} ${cy} ${ex} ${ey}`} fill="none" stroke={color} strokeWidth={0.6} markerEnd="url(#arr)" />
              <rect x={cx - label.length * 1.1 - 1} y={cy - 2.6} width={label.length * 2.2 + 2} height={4.4} rx={1} fill="#fbfcfd" />
              <text x={cx} y={cy + 0.9} fontSize={3.4} textAnchor="middle" fill="#1e1b4b" fontWeight={700}>{label}</text>
            </g>
          );
        })}
        {m.states.map((s) => {
          const p = P.get(s)!;
          const on = current === s;
          return (
            <g key={s} data-state={s}>
              {s === m.start && <line x1={p.x - R - 7} y1={p.y} x2={p.x - R - 0.5} y2={p.y} stroke="#403d6e" strokeWidth={0.6} markerEnd="url(#arr)" />}
              <circle cx={p.x} cy={p.y} r={R} fill={on ? '#f4a300' : '#fff'} stroke="#1e1b4b" strokeWidth={0.7} />
              {m.accept.includes(s) && <circle cx={p.x} cy={p.y} r={R - 1.3} fill="none" stroke="#1e1b4b" strokeWidth={0.5} />}
              <text x={p.x} y={p.y + 1.2} fontSize={s.length > 2 ? 2.9 : 3.6} textAnchor="middle" fontWeight={700}>{s}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* ---------- 결정 나무 ---------- */
export function TreeView({ tree, height = 260 }: { tree: DecisionNode; height?: number }) {
  const els: ReactNode[] = [];
  const walk = (n: DecisionNode, x: number, y: number, span: number, key: string) => {
    if (n.leaf) {
      els.push(<g key={key}><rect x={x - 8} y={y - 3.5} width={16} height={7} rx={1.5} fill="#dcf6f1" stroke="#0d9488" strokeWidth={0.5} /><text x={x} y={y + 1.2} fontSize={3.2} textAnchor="middle" fontWeight={700}>{n.leaf}</text></g>);
      return;
    }
    const cy = y + 20;
    const kids: [DecisionNode | undefined, number, string][] = [[n.yes, x - span / 2, '예'], [n.no, x + span / 2, '아니오']];
    for (const [k, kx, lab] of kids) {
      if (!k) continue;
      els.push(<g key={`${key}${lab}`}><line x1={x} y1={y + 3.5} x2={kx} y2={cy - 3.5} stroke="#9b98b8" strokeWidth={0.5} /><text x={(x + kx) / 2 + (lab === '예' ? -3 : 4)} y={(y + cy) / 2} fontSize={3} fill={lab === '예' ? '#0d9488' : '#e76f51'} fontWeight={700} textAnchor="middle">{lab}</text></g>);
      walk(k, kx, cy, span / 2, key + lab);
    }
    const w = Math.max(22, (n.q?.length ?? 0) * 2.6);
    els.push(<g key={key}><rect x={x - w / 2} y={y - 3.8} width={w} height={7.6} rx={3.8} fill="#fff" stroke="#1e1b4b" strokeWidth={0.5} /><text x={x} y={y + 1.2} fontSize={3.1} textAnchor="middle" fontWeight={700}>{n.q}</text></g>);
  };
  walk(tree, 50, 6, 48, 'r');
  return <div className="viz-wrap"><svg className="viz" viewBox="0 0 100 52" style={{ maxHeight: height }} role="img" aria-label="질문 나무">{els}</svg></div>;
}

/* ---------- 격자 길 ---------- */
export function GridView({ rows, cols, blocked, values }: { rows: number; cols: number; blocked: [number, number][]; values?: (number | null)[][] }) {
  const cell = Math.min(80 / cols, 56 / rows);
  const ox = (100 - cell * cols) / 2, oy = (70 - cell * rows) / 2;
  const bl = new Set(blocked.map(([r, c]) => `${r},${c}`));
  return (
    <div className="viz-wrap">
      <svg className="viz" viewBox="0 0 100 70" style={{ maxHeight: 300 }} role="img" aria-label="격자">
        {Array.from({ length: rows + 1 }, (_, r) => <line key={`h${r}`} x1={ox} y1={oy + r * cell} x2={ox + cols * cell} y2={oy + r * cell} stroke="#9b98b8" strokeWidth={0.6} />)}
        {Array.from({ length: cols + 1 }, (_, c) => <line key={`v${c}`} x1={ox + c * cell} y1={oy} x2={ox + c * cell} y2={oy + rows * cell} stroke="#9b98b8" strokeWidth={0.6} />)}
        {Array.from({ length: rows + 1 }, (_, r) => Array.from({ length: cols + 1 }, (_, c) => {
          const x = ox + c * cell, y = oy + r * cell;
          const v = values?.[r]?.[c];
          if (bl.has(`${r},${c}`)) return <text key={`${r}${c}`} x={x} y={y + 2.2} fontSize={7} textAnchor="middle" fill="#e63946" fontWeight={800}>✕</text>;
          return <g key={`${r}${c}`}><circle cx={x} cy={y} r={v !== undefined && v !== null ? 3.2 : 1.1} fill={v !== undefined && v !== null ? '#fff' : '#403d6e'} stroke="#1e1b4b" strokeWidth={v !== undefined && v !== null ? 0.4 : 0} />{v !== undefined && v !== null && <text x={x} y={y + 1.2} fontSize={3.2} textAnchor="middle" fontWeight={700}>{v}</text>}</g>;
        }))}
        <text x={ox - 1} y={oy - 2.5} fontSize={3.4} fontWeight={700} fill="#0d9488">출발</text>
        <text x={ox + cols * cell + 1} y={oy + rows * cell + 5} fontSize={3.4} fontWeight={700} textAnchor="end" fill="#e76f51">도착</text>
      </svg>
    </div>
  );
}

/* ---------- 기타 ---------- */
export function BitCards({ values, on, onToggle }: { values: number[]; on: boolean[]; onToggle?: (i: number) => void }) {
  return (
    <div className="row" style={{ justifyContent: 'center' }}>
      {values.map((v, i) => (
        <button key={i} type="button" className={`bitcard ${on[i] ? '' : 'off'}`} onClick={onToggle ? () => onToggle(i) : undefined} disabled={!onToggle} aria-pressed={on[i]} aria-label={`${v}점 카드 ${on[i] ? '앞면' : '뒷면'}`}>
          <span className="dots">{Array.from({ length: v }, (_, k) => <i key={k} />)}</span>
          <b className="mono">{on[i] ? v : ''}</b>
          <span className="mono small">{on[i] ? '1' : '0'}</span>
        </button>
      ))}
    </div>
  );
}

export function Statements({ lines }: { lines: { who: string; text: string }[] }) {
  return <div className="stack">{lines.map((l, i) => <div key={i} className="speech"><div className="who">{l.who}</div><div className="bubble">{l.text}</div></div>)}</div>;
}

export function Clues({ clues, met }: { clues: { a: string; b: string; dir: 'h' | 'v' }[]; met?: boolean[] }) {
  return (
    <div className="row" style={{ gap: 14 }}>
      {clues.map((c, i) => (
        <span key={i} className={`clue ${c.dir === 'v' ? 'v' : ''} ${met?.[i] ? 'met' : ''}`}><span className="keycap">{c.a}</span><span className="keycap">{c.b}</span></span>
      ))}
    </div>
  );
}

export function VisualView({ v }: { v: Visual }) {
  switch (v.kind) {
    case 'graph': return <GraphView graph={v.graph} weights={v.weights} highlight={v.highlight} />;
    case 'gates': return <><GraphView graph={v.graph} gates labels={{}} /><p className="small muted">■ = 울타리 문 · ★ = 산꼭대기</p></>;
    case 'tables': return <TablesView tables={v.tables} />;
    case 'machine': return <MachineView m={v.machine} />;
    case 'tree': return <TreeView tree={v.tree} />;
    case 'tokens': {
      const groups = [...new Set(v.tokens.map((t) => t.label ?? ''))];
      return (
        <div className="viz-wrap stack">
          {groups.map((g) => (
            <div key={g} className="row">
              {g && <span className={`chip ${g === '안' ? 'teal' : 'coral'}`}>{g === '안' ? '상자 안' : g === '밖' ? '상자 밖' : g}</span>}
              {v.tokens.filter((t) => (t.label ?? '') === g).map((t) => <TokenSvg key={t.id} token={t.token} size={40} />)}
            </div>
          ))}
        </div>
      );
    }
    case 'statements': return <Statements lines={v.lines} />;
    case 'bits': return <BitCards values={v.values} on={v.on} />;
    case 'clues': return <div className="viz-wrap"><div className="eyebrow" style={{ marginBottom: 6 }}>기억나는 쌍</div><Clues clues={v.clues} /></div>;
    case 'cards': return <div className="row" style={{ justifyContent: 'center' }}>{v.cards.map((c, i) => <div key={i} className="flipcard">{c}</div>)}</div>;
    case 'grid': return <GridView rows={v.rows} cols={v.cols} blocked={v.blocked} />;
    case 'venn': return <VennView sets={v.sets} counts={v.counts} shade={v.shade} />;
    case 'ops': return <div className="viz-wrap"><div className="eyebrow" style={{ marginBottom: 6 }}>명령 (왼쪽부터 차례로)</div><div className="ops">{v.ops.map((o, i) => <span key={i}>{o.startsWith('넣기') ? <>넣기 <b>{o.slice(3)}</b></> : o}</span>)}</div></div>;
  }
}
