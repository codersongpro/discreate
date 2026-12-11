/* 탐구 실험: 집합(1~4일), 논리(5~10일) */
import { useMemo, useState } from 'react';
import { ALL_TOKENS, atom, and, or, not, KO, SHAPES, COLORS, SIZES, subsets, type Rule } from '../core/sets';
import { TokenSvg, VennView, TablesView } from '../components/visuals';
import { V, NOT, AND, OR, IMP, evalExpr, showExpr, truthRows, solveKnights, claimTrue, showClaim, KNIGHT_NAMES, type Expr, type Claim } from '../core/logic';
import { pp } from '../core/korean';
import type { Shape, Color, Size } from '../core/types';

type Val = Shape | Color | Size;
const VALS: Val[] = [...COLORS, ...SHAPES, ...SIZES];
const valLabel = (v: Val) => (SHAPES as string[]).includes(v) ? KO[v] : `${KO[v]} 것`;

function ValSelect({ value, onChange, label }: { value: Val; onChange: (v: Val) => void; label: string }) {
  return (
    <label className="field" style={{ minWidth: 130 }}><span>{label}</span>
      <select className="input" value={value} onChange={(e) => onChange(e.target.value as Val)}>{VALS.map((v) => <option key={v} value={v}>{valLabel(v)}</option>)}</select>
    </label>
  );
}

function buildRule(a: Val, op: string, b: Val, neg: boolean): Rule {
  let r = atom(a);
  if (op === 'and') r = and(r, atom(b));
  if (op === 'or') r = or(r, atom(b));
  return neg ? not(r) : r;
}

export function SetSortExplorer() {
  const [a, setA] = useState<Val>('red');
  const [op, setOp] = useState('none');
  const [b, setB] = useState<Val>('circle');
  const [neg, setNeg] = useState(false);
  const rule = buildRule(a, op, b, neg);
  const inside = ALL_TOKENS.filter(rule.test), outside = ALL_TOKENS.filter((t) => !rule.test(t));
  return (
    <div className="stack">
      <div className="row" style={{ alignItems: 'flex-end' }}>
        <ValSelect label="성질 1" value={a} onChange={setA} />
        <label className="field"><span>연결</span><select className="input" value={op} onChange={(e) => setOp(e.target.value)}><option value="none">(없음)</option><option value="and">그리고</option><option value="or">또는</option></select></label>
        {op !== 'none' && <ValSelect label="성질 2" value={b} onChange={setB} />}
        <label className="row small" style={{ minHeight: 44 }}><input type="checkbox" checked={neg} onChange={(e) => setNeg(e.target.checked)} /> 전체를 "아닌 것"으로</label>
      </div>
      <div className="callout idea">규칙: <b>{rule.label}</b> · 집합의 원소 <b data-testid="set-count">{inside.length}</b>개 / 전체 18개</div>
      <div className="grid2">
        <div className="viz-wrap" style={{ border: '2px dashed var(--teal)' }}><div className="eyebrow">집합 안</div><div className="row">{inside.map((t, i) => <TokenSvg key={i} token={t} size={38} />)}</div></div>
        <div className="viz-wrap"><div className="eyebrow">집합 밖</div><div className="row">{outside.map((t, i) => <TokenSvg key={i} token={t} size={38} />)}</div></div>
      </div>
    </div>
  );
}

export function VennExplorer() {
  const [a, setA] = useState<Val>('red');
  const [b, setB] = useState<Val>('circle');
  const A = atom(a), B = atom(b);
  const reg = (t: (typeof ALL_TOKENS)[number]) => `${+A.test(t)}${+B.test(t)}`;
  const counts: Record<string, number> = { '10': 0, '01': 0, '11': 0, '00': 0 };
  ALL_TOKENS.forEach((t) => counts[reg(t)]++);
  const names: Record<string, string> = { '11': 'A ∩ B (둘 다)', '10': 'A − B (A만)', '01': 'B − A (B만)', '00': '둘 다 아님' };
  return (
    <div className="stack">
      <div className="row"><ValSelect label="A" value={a} onChange={setA} /><ValSelect label="B" value={b} onChange={setB} /></div>
      <VennView sets={[`A: ${A.label}`, `B: ${B.label}`]} counts={counts} />
      <div className="grid2">
        {Object.keys(names).map((k) => (
          <div key={k} className="viz-wrap"><div className="eyebrow">{names[k]} · {counts[k]}개</div><div className="row">{ALL_TOKENS.filter((t) => reg(t) === k).map((t, i) => <TokenSvg key={i} token={t} size={30} />)}</div></div>
        ))}
      </div>
      <div className="callout">|A| = {counts['10'] + counts['11']}, |B| = {counts['01'] + counts['11']}, |A ∩ B| = {counts['11']}, |A ∪ B| = {counts['10'] + counts['01'] + counts['11']}</div>
    </div>
  );
}

const FR = ['🍎', '🍐', '🍊', '🍇', '🍓'];
export function SubsetsExplorer() {
  const [n, setN] = useState(3);
  const [seen, setSeen] = useState<Record<number, number>>({ 3: 8 });
  const items = FR.slice(0, n);
  const all = subsets(items);
  const change = (k: number) => { setN(k); setSeen((s) => ({ ...s, [k]: 2 ** k })); };
  return (
    <div className="stack">
      <div className="row"><span>원소 수</span>{[1, 2, 3, 4, 5].map((k) => <button key={k} className={`btn sm ${k === n ? 'primary' : ''}`} onClick={() => change(k)}>{k}</button>)}</div>
      <p>집합 {'{'} {items.join(' ')} {'}'}의 부분집합 <b data-testid="subset-count">{all.length}</b>개 <span className="small muted">(<span style={{ background: '#ffe3a3' }}>노란색</span> 은 새로 넣은 {items.at(-1)}{pp(items.at(-1) ?? '', '이')} 들어간 부분집합)</span></p>
      <div className="row" style={{ maxHeight: 220, overflow: 'auto' }}>
        {all.map((s, i) => <span key={i} className="chip" style={{ background: s.includes(items.at(-1)!) ? '#ffe3a3' : undefined, fontSize: 15 }}>{'{'}{s.join('') || ' '}{'}'}</span>)}
      </div>
      <table className="data" style={{ maxWidth: 360 }}><thead><tr><th>원소 수</th>{[1, 2, 3, 4, 5].map((k) => <th key={k}>{k}</th>)}</tr></thead>
        <tbody><tr><td>부분집합 수</td>{[1, 2, 3, 4, 5].map((k) => <td key={k}>{seen[k] ?? '?'}</td>)}</tr></tbody></table>
    </div>
  );
}

export function VennCountExplorer() {
  const [r, setR] = useState({ a: 6, b: 4, ab: 3, none: 2 });
  const Slider = ({ k, label }: { k: keyof typeof r; label: string }) => (
    <label className="field"><span>{label}: {r[k]}</span><input type="range" min={0} max={12} value={r[k]} onChange={(e) => setR({ ...r, [k]: +e.target.value })} style={{ width: '100%' }} /></label>
  );
  const A = r.a + r.ab, B = r.b + r.ab, U = r.a + r.b + r.ab;
  return (
    <div className="grid2">
      <VennView sets={['축구', '줄넘기']} counts={{ '10': r.a, '01': r.b, '11': r.ab, '00': r.none }} />
      <div className="stack">
        <Slider k="a" label="축구만" /><Slider k="ab" label="둘 다" /><Slider k="b" label="줄넘기만" /><Slider k="none" label="둘 다 아님" />
        <div className="callout"><div className="mono">|A| + |B| = {A} + {B} = <b>{A + B}</b></div><div className="mono">|A ∪ B| = <b>{U}</b></div><div className="mono">차이 = {A + B - U} = |A ∩ B|</div></div>
      </div>
    </div>
  );
}

/* ---------- 논리 ---------- */
const PRESETS: [string, Expr][] = [
  ['A 그리고 B', AND(V('A'), V('B'))], ['A 또는 B', OR(V('A'), V('B'))], ['아님 A', NOT(V('A'))],
  ['(A 또는 B) 그리고 아님 C', AND(OR(V('A'), V('B')), NOT(V('C')))], ['A 이면 B', IMP(V('A'), V('B'))],
  ['아님 (A 그리고 B)', NOT(AND(V('A'), V('B')))], ['아님 A 또는 아님 B', OR(NOT(V('A')), NOT(V('B')))],
  ['아님 (A 또는 B)', NOT(OR(V('A'), V('B')))], ['아님 A 그리고 아님 B', AND(NOT(V('A')), NOT(V('B')))], ['아님 A 또는 B', OR(NOT(V('A')), V('B'))],
];
const VARS = ['A', 'B', 'C'];

function Lamp({ on }: { on: boolean }) {
  return (
    <svg width={90} height={110} viewBox="0 0 90 110" role="img" aria-label={on ? '전구 켜짐' : '전구 꺼짐'}>
      {on && <circle cx={45} cy={42} r={40} fill="#ffd166" opacity={0.35} />}
      <circle cx={45} cy={42} r={26} fill={on ? '#ffd166' : '#e8ecf2'} stroke="#1e1b4b" strokeWidth={2} />
      <rect x={33} y={68} width={24} height={20} rx={3} fill="#9b98b8" stroke="#1e1b4b" strokeWidth={2} />
      <text x={45} y={106} textAnchor="middle" fontSize={12} fontWeight={700}>{on ? '참' : '거짓'}</text>
    </svg>
  );
}

export function LogicExplorer() {
  const [env, setEnv] = useState<Record<string, boolean>>({ A: true, B: false, C: false });
  const [k, setK] = useState(0);
  const e = PRESETS[k][1];
  const rows = truthRows(VARS);
  const cur = rows.findIndex((r) => VARS.every((v) => r[v] === env[v]));
  return (
    <div className="stack">
      <label className="field"><span>식 고르기</span><select className="input" value={k} onChange={(ev) => setK(+ev.target.value)}>{PRESETS.map(([l], i) => <option key={i} value={i}>{l}</option>)}</select></label>
      <div className="row" style={{ justifyContent: 'center', gap: 24 }}>
        {VARS.map((v) => <button key={v} className={`btn ${env[v] ? 'teal' : ''}`} style={{ minWidth: 90 }} onClick={() => setEnv({ ...env, [v]: !env[v] })} aria-pressed={env[v]}>{v}: {env[v] ? '켬(참)' : '끔(거짓)'}</button>)}
        <Lamp on={evalExpr(e, env)} />
      </div>
      <div className="table-scroll"><table className="data"><thead><tr>{VARS.map((v) => <th key={v}>{v}</th>)}<th>{showExpr(e)}</th></tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className={i === cur ? 'hl' : ''}>{VARS.map((v) => <td key={v}>{r[v] ? '참' : '거짓'}</td>)}<td><b>{evalExpr(e, r) ? '참' : '거짓'}</b></td></tr>)}</tbody></table></div>
    </div>
  );
}

export function TruthExplorer() {
  const [i, setI] = useState(5);
  const [j, setJ] = useState(6);
  const rows = truthRows(['A', 'B']);
  const c1 = rows.map((r) => evalExpr(PRESETS[i][1], r)), c2 = rows.map((r) => evalExpr(PRESETS[j][1], r));
  const same = c1.every((x, k) => x === c2[k]);
  const two = PRESETS.filter(([l]) => !l.includes('C'));
  const idx = (l: string) => PRESETS.findIndex(([x]) => x === l);
  return (
    <div className="stack">
      <div className="grid2">
        <label className="field"><span>식 1</span><select className="input" value={i} onChange={(e) => setI(+e.target.value)}>{two.map(([l]) => <option key={l} value={idx(l)}>{l}</option>)}</select></label>
        <label className="field"><span>식 2</span><select className="input" value={j} onChange={(e) => setJ(+e.target.value)}>{two.map(([l]) => <option key={l} value={idx(l)}>{l}</option>)}</select></label>
      </div>
      <table className="data"><thead><tr><th>A</th><th>B</th><th>식 1</th><th>식 2</th></tr></thead>
        <tbody>{rows.map((r, k) => <tr key={k} className={c1[k] !== c2[k] ? 'hl' : ''}><td>{r.A ? '참' : '거짓'}</td><td>{r.B ? '참' : '거짓'}</td><td>{c1[k] ? '참' : '거짓'}</td><td>{c2[k] ? '참' : '거짓'}</td></tr>)}</tbody></table>
      <div className={`callout ${same ? 'ok' : ''}`}>{same ? '네 줄이 모두 같아요. 두 식은 논리적으로 같아요!' : '노란 줄에서 결과가 달라요. 두 식은 서로 다른 식이에요.'}</div>
    </div>
  );
}

export function ImplicationExplorer() {
  const cases = [['비가 온다', '우산을 쓴다'], ['비가 온다', '우산을 안 쓴다'], ['비가 안 온다', '우산을 쓴다'], ['비가 안 온다', '우산을 안 쓴다']];
  const truth = [true, false, true, true];
  const [ans, setAns] = useState<(boolean | null)[]>([null, null, null, null]);
  return (
    <div className="stack">
      <div className="callout idea">약속: <b>"비가 오면 우산을 쓴다."</b> 날마다 약속을 지켰는지 골라 보세요.</div>
      {cases.map((c, i) => (
        <div key={i} className="assign-item">
          <span className="label">{i + 1}일째: {c[0]}, {c[1]}</span>
          <span className="seg"><button className={ans[i] === true ? 'on' : ''} onClick={() => setAns(ans.map((x, k) => (k === i ? true : x)))}>지킴</button><button className={ans[i] === false ? 'on' : ''} onClick={() => setAns(ans.map((x, k) => (k === i ? false : x)))}>어김</button></span>
          {ans[i] !== null && <span className={`chip ${ans[i] === truth[i] ? 'teal' : 'coral'}`}>{ans[i] === truth[i] ? '맞아요' : truth[i] ? '약속은 비 오는 날만 말했어요' : '비가 왔는데 우산을 안 썼어요'}</span>}
        </div>
      ))}
      <p className="small muted">비가 안 오는 날, 약속은 아무것도 요구하지 않아요. 그래서 그런 날은 약속을 어긴 게 아니에요.</p>
    </div>
  );
}

const K_CLAIMS: Claim[] = [{ t: 'is', who: 1, knight: false }, { t: 'diff', a: 1, b: 2 }, { t: 'is', who: 0, knight: true }];
export function KnightsExplorer() {
  const names = KNIGHT_NAMES.slice(0, 3);
  const [kn, setKn] = useState([true, true, true]);
  const sols = useMemo(() => solveKnights(3, K_CLAIMS), []);
  const consistent = K_CLAIMS.map((c, i) => claimTrue(c, kn) === kn[i]);
  const all = consistent.every(Boolean);
  return (
    <div className="stack">
      {K_CLAIMS.map((c, i) => (
        <div key={i} className="assign-item">
          <span className="label"><span className="speech"><span className="who">{names[i]}</span></span>"{showClaim(c, names, i)}"</span>
          <span className="seg"><button className={kn[i] ? 'on' : ''} onClick={() => setKn(kn.map((x, k) => (k === i ? true : x)))}>기사</button><button className={!kn[i] ? 'on' : ''} onClick={() => setKn(kn.map((x, k) => (k === i ? false : x)))}>거짓말쟁이</button></span>
          <span className={`chip ${consistent[i] ? 'teal' : 'coral'}`}>{claimTrue(c, kn) ? '말이 참' : '말이 거짓'} · {consistent[i] ? '성격과 맞음' : '모순!'}</span>
        </div>
      ))}
      <div className={`callout ${all ? 'ok' : ''}`}>{all ? `모순 없는 답을 찾았어요! 이런 답은 모두 ${sols.length}가지뿐이에요.` : '모순(✗)이 있는 주민이 있어요. 그 사람의 성격을 바꿔 보거나, 처음 가정을 바꿔 보세요.'}</div>
    </div>
  );
}

const CRE = [['코코', 0, 1, 0], ['바비', 1, 1, 1], ['루미', 0, 0, 0], ['토토', 1, 0, 1], ['피코', 0, 1, 1], ['모아', 1, 1, 0], ['니니', 0, 0, 1], ['얀', 1, 0, 0]] as const;
const FA = [['다리', ['2개', '4개']], ['사는 곳', ['물', '땅']], ['먹이', ['풀', '고기']]] as const;
export function FilterExplorer() {
  const [sw, setSw] = useState<(number | null)[]>([null, null, null]);
  const pass = CRE.map((c) => sw.every((s, a) => s === null || c[a + 1] === s));
  return (
    <div className="grid2">
      <div className="stack">
        {FA.map(([l, vals], a) => (
          <div key={l} className="assign-item"><span className="label">🎚 {l}</span>
            <span className="seg">{[0, 1].map((v) => <button key={v} className={sw[a] === v ? 'on' : ''} onClick={() => setSw(sw.map((x, k) => (k === a ? v : x)))}>{vals[v]}</button>)}<button className={sw[a] === null ? 'on' : ''} onClick={() => setSw(sw.map((x, k) => (k === a ? null : x)))}>상관없음</button></span></div>
        ))}
        <div className="callout">남은 생물: <b>{pass.filter(Boolean).length}</b> / 8 · 사용한 스위치 {sw.filter((x) => x !== null).length}개</div>
      </div>
      <table className="data"><thead><tr><th>이름</th>{FA.map(([l]) => <th key={l}>{l}</th>)}</tr></thead>
        <tbody>{CRE.map((c, i) => <tr key={i} className={pass[i] ? 'hl' : 'dim'}><td>{c[0]}</td>{FA.map(([, vals], a) => <td key={a}>{vals[c[a + 1] as number]}</td>)}</tr>)}</tbody></table>
    </div>
  );
}

const J1 = [['Z-03', '펭귄', '극지관'], ['Z-07', '낙타', '사막관'], ['Z-11', '수달', '숲속관'], ['Z-15', '거북', '바다관']];
const J2 = [['Z-11', '물고기', '20%'], ['Z-03', '물고기', '65%'], ['Z-15', '풀', '45%'], ['Z-07', '풀', '10%']];
export function JoinExplorer() {
  const [pick, setPick] = useState<number | null>(null);
  const match = pick === null ? -1 : J2.findIndex((r) => r[0] === J1[pick][0]);
  return (
    <div className="stack">
      <p className="small muted">왼쪽 표의 줄을 눌러 보세요. 같은 번호를 가진 오른쪽 줄이 함께 빛나요.</p>
      <div className="grid2">
        <div className="table-scroll"><div className="eyebrow">동물 위치</div><table className="data"><thead><tr><th>번호</th><th>이름</th><th>구역</th></tr></thead>
          <tbody>{J1.map((r, i) => <tr key={i} className={pick === i ? 'hl' : ''} onClick={() => setPick(i)} style={{ cursor: 'pointer' }}>{r.map((c, k) => <td key={k}>{c}</td>)}</tr>)}</tbody></table></div>
        <TablesView tables={[{ title: '먹이 상태', columns: ['번호', '먹이', '남은 양'], rows: J2 }]} highlight={{ 0: match >= 0 ? [match] : [] }} />
      </div>
      {pick !== null && <div className="callout idea">합친 정보: <b>{J1[pick][1]}</b>({J1[pick][2]})는 {J2[match][1]}{pp(String(J2[match][1]), '을')} 먹고, 남은 양은 {J2[match][2]}예요.</div>}
    </div>
  );
}
