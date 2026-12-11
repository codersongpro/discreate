/* 탐구 실험: 세기(11~13일), 증명 감각(14~17일) */
import { useState, type ReactNode } from 'react';
import { permutations, nCr } from '../core/combinatorics';
import { pp } from '../core/korean';
import { GridView, BitCards } from '../components/visuals';

function Stepper({ label, value, set, min, max }: { label: string; value: number; set: (n: number) => void; min: number; max: number }) {
  return (
    <div className="row"><span style={{ minWidth: 60 }}>{label}</span>
      <button className="btn sm" onClick={() => set(Math.max(min, value - 1))} aria-label={`${label} 줄이기`}>−</button>
      <b className="mono" style={{ minWidth: 24, textAlign: 'center' }}>{value}</b>
      <button className="btn sm" onClick={() => set(Math.min(max, value + 1))} aria-label={`${label} 늘리기`}>+</button>
    </div>
  );
}

export function CountTreeExplorer() {
  const [s, setS] = useState(3), [p, setP] = useState(2), [h, setH] = useState(0);
  const cats = [{ n: s, c: '#e76f51', l: '셔츠' }, { n: p, c: '#1d7fb8', l: '바지' }, ...(h ? [{ n: h, c: '#2a9d8f', l: '모자' }] : [])];
  const leaves = cats.reduce((x, c) => x * c.n, 1);
  const H = Math.max(140, leaves * 14 + 20);
  const els: ReactNode[] = [];
  const draw = (lvl: number, y0: number, y1: number, x: number, y: number, key: string) => {
    if (lvl === cats.length) return;
    const n = cats[lvl].n, step = (y1 - y0) / n;
    for (let i = 0; i < n; i++) {
      const cy = y0 + step * (i + 0.5), cx = x + 90;
      els.push(<line key={`${key}l${i}`} x1={x} y1={y} x2={cx} y2={cy} stroke="#b9c2d0" />);
      els.push(<g key={`${key}n${i}`}><circle cx={cx} cy={cy} r={7} fill={cats[lvl].c} /><text x={cx} y={cy + 3.5} fontSize={9} fill="#fff" textAnchor="middle" fontWeight={700}>{i + 1}</text></g>);
      draw(lvl + 1, y0 + step * i, y0 + step * (i + 1), cx, cy, `${key}${i}`);
    }
  };
  draw(0, 10, H - 10, 14, H / 2, 'r');
  return (
    <div className="grid2">
      <div className="stack">
        <Stepper label="셔츠" value={s} set={setS} min={1} max={3} />
        <Stepper label="바지" value={p} set={setP} min={1} max={3} />
        <Stepper label="모자" value={h} set={setH} min={0} max={2} />
        <div className="callout idea">가지 끝의 개수 = {cats.map((c) => c.n).join(' × ')} = <b data-testid="leaves">{leaves}</b>가지</div>
      </div>
      <div className="viz-wrap" style={{ maxHeight: 420, overflow: 'auto' }}><svg width={14 + 90 * cats.length + 20} height={H}>{els}<circle cx={14} cy={H / 2} r={5} fill="#14213d" /></svg></div>
    </div>
  );
}

export function PermExplorer() {
  const [n, setN] = useState(3);
  const letters = 'ABCDE'.slice(0, n).split('');
  const ps = permutations(letters);
  return (
    <div className="stack">
      <Stepper label="글자 수" value={n} set={setN} min={1} max={5} />
      <p>{letters.join(', ')}{pp(letters.at(-1) ?? '', '을')} 한 줄로 세우는 방법: <b>{ps.length}</b>가지 = {letters.map((_, i) => n - i).join(' × ')}</p>
      <div className="row mono" style={{ maxHeight: 220, overflow: 'auto', gap: 6 }}>{ps.map((p) => <span key={p.join('')} className="chip" style={{ fontFamily: 'var(--mono)' }}>{p.join('')}</span>)}</div>
      <table className="data" style={{ maxWidth: 380 }}><thead><tr><th>n</th>{[1, 2, 3, 4, 5].map((k) => <th key={k}>{k}</th>)}</tr></thead><tbody><tr><td>n!</td>{[1, 2, 6, 24, 120].map((v, i) => <td key={i} style={{ opacity: i < n ? 1 : 0.25 }}>{v}</td>)}</tr></tbody></table>
    </div>
  );
}

export function PascalExplorer() {
  const [r, setR] = useState(3), [c, setC] = useState(3), [filled, setFilled] = useState(1);
  const total = (r + 1) * (c + 1);
  const vals: (number | null)[][] = Array.from({ length: r + 1 }, (_, y) => Array.from({ length: c + 1 }, (_, x) => (y * (c + 1) + x < filled ? nCr(x + y, y) : null)));
  return (
    <div className="grid2">
      <div className="stack">
        <GridView rows={r} cols={c} blocked={[]} values={vals} />
        <div className="row">
          <button className="btn primary sm" onClick={() => setFilled(Math.min(total, filled + 1))} disabled={filled >= total}>다음 교차점 채우기</button>
          <button className="btn sm" onClick={() => setFilled(total)}>모두 채우기</button>
          <button className="btn sm ghost" onClick={() => setFilled(1)}>처음부터</button>
        </div>
      </div>
      <div className="stack">
        <Stepper label="세로 칸" value={r} set={(v) => { setR(v); setFilled(1); }} min={1} max={5} />
        <Stepper label="가로 칸" value={c} set={(v) => { setC(v); setFilled(1); }} min={1} max={5} />
        <div className="callout">교차점의 수는 위에서 오는 수와 왼쪽에서 오는 수를 더한 값이에요.</div>
        <div className="eyebrow">파스칼 삼각형</div>
        <div className="mono" style={{ textAlign: 'center', lineHeight: 1.9 }}>
          {Array.from({ length: 7 }, (_, n) => <div key={n}>{Array.from({ length: n + 1 }, (_, k) => nCr(n, k)).join('  ')}</div>)}
        </div>
      </div>
    </div>
  );
}

export function PigeonExplorer() {
  const [m, setM] = useState(3);
  const [boxes, setBoxes] = useState<number[]>([0, 0, 0]);
  const n = boxes.reduce((s, x) => s + x, 0);
  const add = (even: boolean) => {
    const b = boxes.slice();
    const i = even ? b.indexOf(Math.min(...b)) : Math.floor(Math.random() * m);
    b[i]++;
    setBoxes(b);
  };
  return (
    <div className="stack">
      <Stepper label="상자" value={m} set={(v) => { setM(v); setBoxes(Array(v).fill(0)); }} min={2} max={6} />
      <div className="row">
        <button className="btn primary sm" onClick={() => add(true)}>가장 빈 상자에 넣기</button>
        <button className="btn sm" onClick={() => add(false)}>아무 상자에 넣기</button>
        <button className="btn sm ghost" onClick={() => setBoxes(Array(m).fill(0))}>비우기</button>
      </div>
      <div className="row" style={{ alignItems: 'flex-end' }}>
        {boxes.map((b, i) => (
          <div key={i} style={{ width: 64, minHeight: 90, border: '2px solid var(--ink)', borderTop: 'none', borderRadius: '0 0 10px 10px', display: 'flex', flexWrap: 'wrap-reverse', gap: 3, padding: 4, alignContent: 'flex-start' }}>
            {Array.from({ length: b }, (_, k) => <i key={k} style={{ width: 12, height: 12, borderRadius: '50%', background: 'var(--amber)' }} />)}
          </div>
        ))}
      </div>
      <div className="callout idea">구슬 {n}개, 상자 {m}개 · 가장 많이 든 상자: <b>{Math.max(...boxes)}</b>개. 아무리 고르게 넣어도 <b>{Math.ceil(n / m) || 0}</b>개 이상 든 상자가 꼭 생겨요. ({n}÷{m}을 올림한 값)</div>
    </div>
  );
}

export function ParityExplorer() {
  const [gates, setGates] = useState(0);
  const [coin, setCoin] = useState(0);
  const order = gates % 2 === 0 ? ['미루', '소이'] : ['소이', '미루'];
  return (
    <div className="grid2">
      <div className="stack">
        <div className="eyebrow">문 통과 실험</div>
        <div className="row" style={{ fontSize: 22 }}><span className="chip teal">앞</span><b>{order[0]}</b><span>→</span><b>{order[1]}</b><span className="chip">뒤</span></div>
        <div className="row"><button className="btn primary" onClick={() => setGates(gates + 1)}>■ 문 하나 통과</button><button className="btn ghost sm" onClick={() => setGates(0)}>처음부터</button></div>
        <p className="mono">지난 문: {gates}개 ({gates % 2 === 0 ? '짝수' : '홀수'}) · {gates % 2 === 0 ? '처음 순서' : '바뀐 순서'}</p>
      </div>
      <div className="stack">
        <div className="eyebrow">동전 뒤집기</div>
        <div style={{ width: 90, height: 90, borderRadius: '50%', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 22, background: coin % 2 ? '#8d99ae' : 'var(--amber)', border: '3px solid var(--ink)' }}>{coin % 2 ? '뒷면' : '앞면'}</div>
        <div className="row"><button className="btn" onClick={() => setCoin(coin + 1)}>뒤집기</button><span className="mono">{coin}번</span></div>
      </div>
    </div>
  );
}

function stairSeqs(n: number): number[][] {
  if (n === 0) return [[]];
  const out: number[][] = [];
  for (const s of [1, 2]) if (n - s >= 0) for (const r of stairSeqs(n - s)) out.push([s, ...r]);
  return out;
}

export function StairsExplorer() {
  const [n, setN] = useState(4);
  const seqs = stairSeqs(n);
  const f = Array.from({ length: 8 }, (_, k) => stairSeqs(k).length);
  return (
    <div className="stack">
      <Stepper label="계단" value={n} set={setN} min={1} max={7} />
      <p>계단 {n}칸을 오르는 방법 <b>{seqs.length}</b>가지 <span className="small muted">(마지막 걸음이 1칸인 것과 2칸인 것으로 나눠 보세요)</span></p>
      <div className="grid2">
        <div className="viz-wrap"><div className="eyebrow">마지막 걸음 1칸 · {seqs.filter((s) => s.at(-1) === 1).length}가지</div><div className="row mono">{seqs.filter((s) => s.at(-1) === 1).map((s, i) => <span key={i} className="chip">{s.join('+')}</span>)}</div></div>
        <div className="viz-wrap"><div className="eyebrow">마지막 걸음 2칸 · {seqs.filter((s) => s.at(-1) === 2).length}가지</div><div className="row mono">{seqs.filter((s) => s.at(-1) === 2).map((s, i) => <span key={i} className="chip">{s.join('+')}</span>)}</div></div>
      </div>
      <table className="data"><thead><tr><th>칸</th>{f.slice(1).map((_, k) => <th key={k}>{k + 1}</th>)}</tr></thead><tbody><tr><td>방법</td>{f.slice(1).map((v, k) => <td key={k} style={{ opacity: k + 1 <= n ? 1 : 0.25 }}>{v}</td>)}</tr></tbody></table>
    </div>
  );
}

export function BinaryExplorer() {
  const vals = [16, 8, 4, 2, 1];
  const [num, setNum] = useState(0);
  const [target, setTarget] = useState(13);
  const on = vals.map((v) => (num & v) !== 0);
  return (
    <div className="stack">
      <BitCards values={vals} on={on} onToggle={(i) => setNum(num ^ vals[i])} />
      <p className="mono" style={{ textAlign: 'center', fontSize: 20 }}>점 <b data-testid="bin-num">{num}</b>개 = 이진수 {on.map((b) => (b ? 1 : 0)).join('')}</p>
      <div className="row" style={{ justifyContent: 'center' }}>
        <button className="btn" onClick={() => setNum((num + 1) % 32)}>+1 세기</button>
        <button className="btn ghost" onClick={() => setNum(0)}>0으로</button>
      </div>
      <div className={`callout ${num === target ? 'ok' : 'hint'}`}>도전: 카드를 뒤집어 <b>{target}</b>{pp(String(target), '을')} 만들어 보세요. {num === target && '성공! '}<button className="btn sm" onClick={() => setTarget(Math.floor(Math.random() * 31) + 1)}>새 도전</button></div>
    </div>
  );
}
