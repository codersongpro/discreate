/* 탐구 실험: 알고리즘(25~29일)과 30일 종합 */
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Machine } from '../core/types';
import { MachineView, Clues } from '../components/visuals';
import { PlaceInput } from '../components/inputs';
import { linearExtensions, satisfiesClues, type Rel } from '../core/puzzles';
import { run, accepts, allStrings } from '../core/automata';
import { generate, DAYS, STRANDS } from '../content/curriculum';
import { LANGS } from '../content/gen/week5';

const STONES = ['루비', '오팔', '토파즈', '자수정', '진주'];
export function BalanceExplorer() {
  const weights = useMemo(() => { const w = [3, 7, 1, 9, 5]; return Object.fromEntries(STONES.map((s, i) => [s, w[i]])); }, []);
  const [pick, setPick] = useState<string | null>(null);
  const [rels, setRels] = useState<Rel[]>([]);
  const ext = linearExtensions(STONES, rels);
  const compare = (s: string) => {
    if (!pick) return setPick(s);
    if (pick === s) return setPick(null);
    const r: Rel = weights[pick] > weights[s] ? [pick, s] : [s, pick];
    if (!rels.some((x) => x[0] === r[0] && x[1] === r[1])) setRels([...rels, r]);
    setPick(null);
  };
  return (
    <div className="stack">
      <p className="small muted">광석 두 개를 차례로 눌러 저울에 올려 보세요. 무게는 숨겨져 있어요.</p>
      <div className="row">{STONES.map((s) => <button key={s} className={`btn ${pick === s ? 'accent' : ''}`} onClick={() => compare(s)}>💎 {s}</button>)}</div>
      <div className="callout">비교 {rels.length}번: {rels.map(([a, b]) => `${a} > ${b}`).join(', ') || '아직 없음'}</div>
      <div className={`callout ${ext.length === 1 ? 'ok' : 'idea'}`}>나올 수 있는 무게 순서: <b>{ext.length}</b>가지 {ext.length === 1 ? `· 순서를 알아냈어요! ${ext[0].join(' > ')}` : ext.length <= 6 ? `(${ext.map((e) => e.join('>')).join(' / ')})` : ''}</div>
      <button className="btn sm ghost" onClick={() => setRels([])}>처음부터</button>
    </div>
  );
}

export function PlaceExplorer() {
  const p = useMemo(() => generate(26, 4, 2026), []);
  const [grid, setGrid] = useState<(string | null)[] | undefined>(undefined);
  const clues = p.visual?.kind === 'clues' ? p.visual.clues : [];
  const spec = p.input;
  const rows = spec.kind === 'place' ? spec.rows : 2, cols = spec.kind === 'place' ? spec.cols : 3;
  const met = clues.map((c) => !!grid && satisfiesClues(grid, rows, cols, [c]));
  return (
    <div className="grid2">
      <div className="stack"><div className="eyebrow">단서 (지키면 초록색)</div><Clues clues={clues} met={met} /></div>
      <div className="stack"><PlaceInput spec={spec} value={grid} onChange={setGrid} />{met.length > 0 && met.every(Boolean) && grid?.every(Boolean) && <div className="callout ok">모든 단서를 지켰어요!</div>}</div>
    </div>
  );
}

const PRESET_M: { name: string; m: Machine }[] = [
  { name: '회전문', m: { states: ['잠김', '열림'], start: '잠김', accept: ['열림'], alphabet: ['코인', '밀기'], trans: { 잠김: { 코인: '열림', 밀기: '잠김' }, 열림: { 코인: '열림', 밀기: '잠김' } } } },
  { name: '신호등', m: { states: ['초록', '노랑', '빨강'], start: '초록', accept: ['초록'], alphabet: ['타이머'], trans: { 초록: { 타이머: '노랑' }, 노랑: { 타이머: '빨강' }, 빨강: { 타이머: '초록' } } } },
  { name: '짝수 a', m: LANGS[0].m },
];

export function MachineExplorer() {
  const [k, setK] = useState(0);
  const [input, setInput] = useState<string[]>([]);
  const m = PRESET_M[k].m;
  const tr = run(m, input);
  return (
    <div className="stack">
      <div className="row">{PRESET_M.map((p, i) => <button key={i} className={`btn sm ${i === k ? 'primary' : ''}`} onClick={() => { setK(i); setInput([]); }}>{p.name}</button>)}</div>
      <MachineView m={m} current={tr.at(-1)} />
      <div className="row">{m.alphabet.map((a) => <button key={a} className="btn" onClick={() => setInput([...input, a])}>입력: {a}</button>)}<button className="btn ghost sm" onClick={() => setInput([])}>처음 상태로</button></div>
      <div className="callout mono">상태 기록: {tr.join(' → ')}</div>
    </div>
  );
}

export function MachineDesignExplorer() {
  const [k, setK] = useState(0);
  const [input, setInput] = useState<string[]>([]);
  const L = LANGS[k];
  const tr = run(L.m, input);
  const tests = allStrings(['a', 'b'], 3);
  return (
    <div className="stack">
      <label className="field"><span>기계 고르기 (어떤 기계인지 맞혀 보세요)</span>
        <select className="input" value={k} onChange={(e) => { setK(+e.target.value); setInput([]); }}>{LANGS.map((_, i) => <option key={i} value={i}>기계 {i + 1}</option>)}</select></label>
      <div className="grid2">
        <div className="stack">
          <MachineView m={L.m} current={tr.at(-1)} />
          <div className="row"><button className="btn" onClick={() => setInput([...input, 'a'])}>a</button><button className="btn" onClick={() => setInput([...input, 'b'])}>b</button><button className="btn ghost sm" onClick={() => setInput([])}>지우기</button></div>
          <div className={`callout ${accepts(L.m, input) ? 'ok' : 'bad'}`}>입력 "{input.join('') || '(빈 입력)'}" · {accepts(L.m, input) ? '받아들여요' : '받아들이지 않아요'}</div>
        </div>
        <div className="stack">
          <div className="eyebrow">짧은 입력 시험표</div>
          <div className="row mono">{tests.map((s) => <span key={s.join('') || 'e'} className={`chip ${accepts(L.m, s) ? 'teal' : ''}`}>{s.join('') || 'ε'} {accepts(L.m, s) ? '✓' : '✗'}</span>)}</div>
          <details><summary className="small">정답 보기: 이 기계가 받아들이는 입력</summary><p>{L.desc}</p></details>
        </div>
      </div>
    </div>
  );
}

export function StackExplorer() {
  const [next, setNext] = useState(1);
  const [st, setSt] = useState<number[]>([]);
  const [qu, setQu] = useState<number[]>([]);
  const [outS, setOutS] = useState<number[]>([]);
  const [outQ, setOutQ] = useState<number[]>([]);
  const push = () => { if (next > 6) return; setSt([...st, next]); setQu([...qu, next]); setNext(next + 1); };
  const pop = () => { if (!st.length) return; setOutS([...outS, st.at(-1)!]); setSt(st.slice(0, -1)); setOutQ([...outQ, qu[0]]); setQu(qu.slice(1)); };
  const reset = () => { setNext(1); setSt([]); setQu([]); setOutS([]); setOutQ([]); };
  const Box = ({ n }: { n: number }) => <span className="keycap">{n}</span>;
  return (
    <div className="stack">
      <div className="row"><button className="btn primary" onClick={push} disabled={next > 6}>넣기 {next <= 6 ? next : ''}</button><button className="btn accent" onClick={pop} disabled={!st.length}>꺼내기</button><button className="btn ghost sm" onClick={reset}>처음부터</button></div>
      <div className="grid2">
        <div className="viz-wrap stack"><div className="eyebrow">스택 (위로 쌓고 맨 위에서 꺼내요)</div>
          <div style={{ display: 'flex', flexDirection: 'column-reverse', gap: 4, minHeight: 150, width: 64, border: '2px solid var(--ink)', borderTop: 'none', padding: 6, borderRadius: '0 0 10px 10px' }}>{st.map((n) => <Box key={n} n={n} />)}</div>
          <div>나온 순서: <b className="mono">{outS.join(' ') || '-'}</b></div></div>
        <div className="viz-wrap stack"><div className="eyebrow">큐 (줄을 서고 맨 앞에서 꺼내요)</div>
          <div className="row" style={{ minHeight: 60, border: '2px solid var(--ink)', borderLeft: 'none', borderRight: 'none', padding: 6 }}>{qu.map((n) => <Box key={n} n={n} />)}</div>
          <div>나온 순서: <b className="mono">{outQ.join(' ') || '-'}</b></div></div>
      </div>
    </div>
  );
}

const LINKS: { name: string; days: number[]; idea: string }[] = [
  { name: '2ⁿ: 두 가지 중 하나씩', days: [3, 6, 17, 23], idea: '부분집합, 진리표의 줄, 이진 카드, 질문 나무의 끝은 모두 예/아니오를 n번 고른 결과예요.' },
  { name: '"그리고"의 세 얼굴', days: [1, 2, 9, 11], idea: '교집합(∩), 조건을 더하는 필터, 곱의 법칙. "그리고"는 거를 때도 쓰이고 곱할 때도 쓰여요.' },
  { name: '홀짝의 힘', days: [15, 17, 18, 20, 28], idea: '불변량, 패리티 검사, 악수 정리, 한붓그리기, 짝수 a 기계. 모두 홀짝만 기억하면 풀려요.' },
  { name: '나무 구조', days: [11, 16, 23, 24], idea: '수형도, 계단 경우 나누기, 결정 나무, 최소 신장 트리. 가지가 갈라지지만 고리는 없어요.' },
  { name: '가정하고 따라가기', days: [7, 8, 19, 26], idea: '조건문, 귀류법, 길 막기 실험, 백트래킹. 모두 "만약 이렇다면?"에서 시작해요.' },
  { name: '작은 문제로 큰 문제를', days: [12, 13, 16, 21], idea: '순열, 파스칼 삼각형, 점화식, 다익스트라. 이미 구한 답을 다시 써서 큰 답을 구해요.' },
];

export function ReviewExplorer() {
  const [k, setK] = useState(0);
  return (
    <div className="stack">
      <div className="row">{LINKS.map((l, i) => <button key={i} className={`btn sm ${i === k ? 'primary' : ''}`} onClick={() => setK(i)}>{l.name}</button>)}</div>
      <div className="callout idea">{LINKS[k].idea}</div>
      <div className="grid3">
        {LINKS[k].days.map((d) => (
          <Link key={d} to={`/practice/${d}`} className="card tight" style={{ textDecoration: 'none', borderLeft: `4px solid ${STRANDS[DAYS[d - 1].strand].color}` }}>
            <div className="eyebrow">{d}일차 · {STRANDS[DAYS[d - 1].strand].label}</div><b>{DAYS[d - 1].title}</b><p className="small muted" style={{ margin: 0 }}>{DAYS[d - 1].concept}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
