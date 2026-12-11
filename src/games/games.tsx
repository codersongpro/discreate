/* 미니게임 9종의 한 판(라운드) 화면. 규칙은 logic.ts, 점수·시간은 GameShell이 맡음 */
import { useEffect, useRef, useState } from 'react';
import type { Rng } from '../core/rng';
import { evalExpr, showExpr } from '../core/logic';
import { pp } from '../core/korean';
import { BitCards, MachineView, TokenSvg } from '../components/visuals';
import { ColorInput, PathInput } from '../components/inputs';
import { LANGS } from '../content/gen/week5';
import {
  sortRound, lampRound, nimStart, nimRobotMove, nimSkill, NIM_MAX, hanoiStart, hanoiMove, hanoiDone, hanoiMin, hanoiStars,
  BIT_VALUES, bitsTarget, bitsValue, strokeGraph, strokeOk, strokeHint, routeRound, routeCheck, colorRound, colorOk, machineRound,
  type GameId, type Pegs,
} from './logic';

export interface GameProps {
  rng: Rng;
  level: number;
  round: number;
  /** ok: 성공 여부, stars: 단계형 게임의 별(1~3), msg: 짧은 안내 */
  onResult: (ok: boolean, stars?: number, msg?: string) => void;
}

/** 키보드 단축키: 왼쪽/오른쪽 화살표로 두 버튼 고르기 */
function useArrowKeys(left: () => void, right: () => void) {
  const ref = useRef({ left, right });
  ref.current = { left, right };
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); ref.current.left(); }
      if (e.key === 'ArrowRight') { e.preventDefault(); ref.current.right(); }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);
}

/** 한 번만 결과를 보내도록 막는 도우미 */
function useOnce(onResult: GameProps['onResult']) {
  const sent = useRef(false);
  return (ok: boolean, stars?: number, msg?: string) => { if (!sent.current) { sent.current = true; onResult(ok, stars, msg); } };
}

/* ---------- 분류 러시 ---------- */
function SortGame({ rng, level, onResult }: GameProps) {
  const [q] = useState(() => sortRound(rng, level));
  const send = useOnce(onResult);
  const answer = (inside: boolean) => send(inside === q.answer, undefined, inside === q.answer ? undefined : `이 도형은 모임${q.answer ? '에 들어가요' : '에 들어가지 않아요'}.`);
  useArrowKeys(() => answer(true), () => answer(false));
  return (
    <div className="game-stage">
      <div className="rule-card"><span className="eyebrow">모임 규칙</span><b>{q.rule.label}</b></div>
      <div className="token-stage"><TokenSvg token={q.token} size={120} /></div>
      <div className="game-choices">
        <button className="btn game-yes" onClick={() => answer(true)} data-testid="g-yes">○ 들어가요</button>
        <button className="btn game-no" onClick={() => answer(false)} data-testid="g-no">✕ 안 들어가요</button>
      </div>
      <p className="small muted center hide-touch">키보드 ← → 로도 고를 수 있어요.</p>
    </div>
  );
}

/* ---------- 논리 램프 ---------- */
function Lamp({ on }: { on: boolean }) {
  return (
    <svg width="96" height="116" viewBox="0 0 96 116" aria-label={on ? '램프 켜짐' : '램프 꺼짐'} role="img" className={`lamp ${on ? 'on' : ''}`}>
      {on && <circle cx="48" cy="44" r="44" fill="#ffd60a" opacity="0.25" />}
      <circle cx="48" cy="44" r="28" fill={on ? '#ffd60a' : '#e9e6f5'} stroke="#1e1b4b" strokeWidth="3" />
      <rect x="35" y="74" width="26" height="22" rx="4" fill="#9d99b8" stroke="#1e1b4b" strokeWidth="3" />
      <path d="M38 84h20" stroke="#1e1b4b" strokeWidth="2" />
    </svg>
  );
}
function LampGame({ rng, level, onResult }: GameProps) {
  const [q] = useState(() => lampRound(rng, level));
  const [env, setEnv] = useState(q.start);
  const send = useOnce(onResult);
  const on = evalExpr(q.expr, env);
  useEffect(() => { if (on) { const t = setTimeout(() => send(true), 450); return () => clearTimeout(t); } }, [on]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="game-stage">
      <div className="rule-card"><span className="eyebrow">이 식이 참이 되게 하세요</span><b className="mono">{showExpr(q.expr)}</b></div>
      <Lamp on={on} />
      <div className="game-choices">
        {q.vars.map((v) => (
          <button key={v} className={`btn switch ${env[v] ? 'on' : ''}`} aria-pressed={env[v]} disabled={on} onClick={() => setEnv({ ...env, [v]: !env[v] })} data-testid={`g-sw-${v}`}>
            <span className="knob" />{v}: {env[v] ? '참' : '거짓'}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- 돌 가져가기 ---------- */
function NimGame({ rng, round, onResult }: GameProps) {
  const [left, setLeft] = useState(() => nimStart(rng));
  const [turn, setTurn] = useState<'me' | 'bot' | 'end'>('me');
  const [log, setLog] = useState<string[]>([]);
  const send = useOnce(onResult);
  const take = (k: number) => {
    if (turn !== 'me' || k > left) return;
    const n = left - k;
    setLeft(n); setLog((l) => [`나: ${k}개`, ...l]);
    if (n === 0) { setTurn('end'); setTimeout(() => send(true, undefined, '마지막 돌을 내가 가져갔어요!'), 500); } else setTurn('bot');
  };
  useEffect(() => {
    if (turn !== 'bot') return;
    const t = setTimeout(() => {
      const k = nimRobotMove(left, rng, nimSkill(round));
      const n = left - k;
      setLeft(n); setLog((l) => [`로봇: ${k}개`, ...l]);
      if (n === 0) { setTurn('end'); setTimeout(() => send(false, undefined, '로봇이 마지막 돌을 가져갔어요.'), 500); } else setTurn('me');
    }, 750);
    return () => clearTimeout(t);
  }, [turn]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="game-stage">
      <div className="rule-card"><span className="eyebrow">남은 돌</span><b data-testid="g-left">{left}개</b></div>
      <div className="stones" aria-hidden>{Array.from({ length: left }, (_, i) => <i key={i} />)}</div>
      <p className="center" aria-live="polite"><b>{turn === 'me' ? '내 차례예요. 몇 개 가져갈까요?' : turn === 'bot' ? '로봇이 생각하는 중…' : '판이 끝났어요.'}</b></p>
      <div className="game-choices">
        {Array.from({ length: NIM_MAX }, (_, i) => i + 1).map((k) => (
          <button key={k} className="btn primary" disabled={turn !== 'me' || k > left} onClick={() => take(k)} data-testid={`g-take-${k}`}>{k}개</button>
        ))}
      </div>
      {log.length > 0 && <p className="small muted center mono">{log.slice(0, 6).join(' · ')}</p>}
    </div>
  );
}

/* ---------- 하노이 탑 ---------- */
const HANOI_N = [3, 3, 4, 4, 5];
const DISK_COLORS = ['#5b6cff', '#12a594', '#ffb224', '#f76b15', '#d6409f'];
function HanoiGame({ round, onResult }: GameProps) {
  const n = HANOI_N[Math.min(round, HANOI_N.length - 1)];
  const [pegs, setPegs] = useState<Pegs>(() => hanoiStart(n));
  const [sel, setSel] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [msg, setMsg] = useState('');
  const send = useOnce(onResult);
  const click = (i: number) => {
    setMsg('');
    if (sel === null) { if (pegs[i].length) setSel(i); return; }
    if (sel === i) { setSel(null); return; }
    const q = hanoiMove(pegs, sel, i);
    if (!q) { setMsg('작은 원판 위에는 큰 원판을 올릴 수 없어요.'); setSel(null); return; }
    setPegs(q); setSel(null);
    const m = moves + 1;
    setMoves(m);
    if (hanoiDone(q, n)) setTimeout(() => send(true, hanoiStars(m, n), `${m}번 만에 옮겼어요. 가장 적은 횟수는 ${hanoiMin(n)}번이에요.`), 350);
  };
  return (
    <div className="game-stage">
      <div className="rule-card"><span className="eyebrow">원판 {n}개 · 가장 적은 횟수 {hanoiMin(n)}번</span><b>옮긴 횟수 {moves}번</b></div>
      <div className="pegs">
        {pegs.map((p, i) => (
          <button key={i} className={`peg ${sel === i ? 'sel' : ''}`} onClick={() => click(i)} aria-label={`${i + 1}번 기둥, 원판 ${p.length}개${sel === i ? ', 선택됨' : ''}`} data-testid={`g-peg-${i}`}>
            <span className="pole" />
            {p.map((d, k) => <span key={d} className={`disk ${sel === i && k === p.length - 1 ? 'lift' : ''}`} style={{ width: `${30 + (d / n) * 62}%`, background: DISK_COLORS[(d - 1) % DISK_COLORS.length] }} />)}
          </button>
        ))}
      </div>
      <p className="small center" style={{ minHeight: 22, color: msg ? 'var(--coral-ink)' : undefined }} aria-live="polite">{msg || (sel === null ? '옮길 원판이 있는 기둥을 누르세요.' : '어느 기둥으로 옮길까요?')}</p>
    </div>
  );
}

/* ---------- 이진 블리츠 ---------- */
function BitsGame({ rng, level, onResult }: GameProps) {
  const [target] = useState(() => bitsTarget(rng, level));
  const [on, setOn] = useState(() => BIT_VALUES.map(() => false));
  const send = useOnce(onResult);
  const v = bitsValue(on);
  useEffect(() => { if (v === target) { const t = setTimeout(() => send(true), 350); return () => clearTimeout(t); } }, [v]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="game-stage">
      <div className="rule-card"><span className="eyebrow">목표 수</span><b className="mono" data-testid="g-target">{target}</b></div>
      <BitCards values={BIT_VALUES} on={on} onToggle={(i) => setOn(on.map((x, k) => (k === i ? !x : x)))} />
      <p className="center mono">지금 <b>{v}</b> · 이진수 {on.map((b) => (b ? 1 : 0)).join('')}</p>
    </div>
  );
}

/* ---------- 한붓 퍼즐 ---------- */
function StrokeGame({ rng, level, onResult }: GameProps) {
  const [g] = useState(() => strokeGraph(rng, level));
  const [seq, setSeq] = useState<string[]>([]);
  const [hint, setHint] = useState<string | null>(null);
  const send = useOnce(onResult);
  const done = seq.length - 1 === g.edges.length && strokeOk(g, seq);
  useEffect(() => { if (done) { const t = setTimeout(() => send(true, hint ? 2 : 3), 400); return () => clearTimeout(t); } }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  const used = Math.max(0, seq.length - 1);
  const last = seq.at(-1);
  const stuck = !done && last !== undefined && used > 0 && used < g.edges.length && !canMoveOn(g, seq);
  return (
    <div className="game-stage wide">
      <PathInput spec={{ kind: 'path', graph: g, mode: 'edges' }} value={seq} onChange={setSeq} disabled={done} />
      {stuck && <div className="callout bad small">더 갈 수 있는 선이 없어요. "처음부터"를 눌러 다른 점에서 시작해 보세요.</div>}
      <div className="row" style={{ justifyContent: 'center' }}>
        {hint ? <span className="chip amber">힌트: {hint}에서 시작해 보세요</span>
          : <button className="btn sm" onClick={() => setHint(strokeHint(g))}>💡 시작점 힌트 (별 −1)</button>}
      </div>
    </div>
  );
}
/** 마지막 점에서 아직 안 지난 선이 남았는지 */
function canMoveOn(g: ReturnType<typeof strokeGraph>, seq: string[]): boolean {
  const used = new Set<number>();
  for (let i = 1; i < seq.length; i++) {
    const k = g.edges.findIndex((e, j) => !used.has(j) && ((e.a === seq[i - 1] && e.b === seq[i]) || (e.b === seq[i - 1] && e.a === seq[i])));
    if (k >= 0) used.add(k);
  }
  const last = seq.at(-1)!;
  return g.edges.some((e, j) => !used.has(j) && (e.a === last || e.b === last));
}

/* ---------- 최단 경로 레이스 ---------- */
function RouteGame({ rng, level, onResult }: GameProps) {
  const [r] = useState(() => routeRound(rng, level));
  const [seq, setSeq] = useState<string[]>([r.s]);
  const send = useOnce(onResult);
  useEffect(() => {
    if (seq.at(-1) !== r.t) return;
    const res = routeCheck(r, seq);
    const t = setTimeout(() => (res === 'best' ? send(true) : send(false, undefined, `더 빠른 길이 있었어요. 가장 빠른 길은 ${r.best}분이에요.`)), 350);
    return () => clearTimeout(t);
  }, [seq]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="game-stage wide">
      <div className="rule-card"><span className="eyebrow">S에서 T까지 가장 빠른 길</span><b>선 위의 수를 더한 값이 가장 작게</b></div>
      <PathInput spec={{ kind: 'path', graph: r.graph, start: r.s, end: r.t, mode: 'nodes', weights: true }} value={seq} onChange={setSeq} disabled={seq.at(-1) === r.t} />
    </div>
  );
}

/* ---------- 지도 색칠 ---------- */
function ColorGame({ rng, level, onResult }: GameProps) {
  const [r] = useState(() => colorRound(rng, level));
  const [col, setCol] = useState<Record<string, number>>({});
  const t0 = useRef(Date.now());
  const send = useOnce(onResult);
  const done = colorOk(r, col);
  useEffect(() => {
    if (!done) return;
    const sec = (Date.now() - t0.current) / 1000;
    const t = setTimeout(() => send(true, sec < 25 ? 3 : sec < 50 ? 2 : 1, `${Math.round(sec)}초 만에 칠했어요.`), 400);
    return () => clearTimeout(t);
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="game-stage wide">
      <div className="rule-card"><span className="eyebrow">쓸 수 있는 색</span><b>{r.k}가지</b></div>
      <ColorInput spec={{ kind: 'color', graph: r.graph, colors: r.k }} value={col} onChange={setCol} disabled={done} />
    </div>
  );
}

/* ---------- 기계 판정관 ---------- */
function MachineGame({ rng, level, onResult }: GameProps) {
  const [q] = useState(() => machineRound(rng, level, rng.int(0, LANGS.length - 1)));
  const send = useOnce(onResult);
  const word = q.input.join('');
  const answer = (pass: boolean) => send(pass === q.answer, undefined, pass === q.answer ? undefined : `"${word}"${pp(word, '은')} ${q.answer ? '통과' : '거부'}예요.`);
  useArrowKeys(() => answer(true), () => answer(false));
  return (
    <div className="game-stage wide">
      <MachineView m={q.machine} height={220} />
      <div className="rule-card"><span className="eyebrow">입력 (시작 상태: {q.machine.start})</span><b className="mono" data-testid="g-word">{q.input.map((x, i) => <span key={i} className="sym">{x}</span>)}</b></div>
      <div className="game-choices">
        <button className="btn game-yes" onClick={() => answer(true)} data-testid="g-yes">◎ 통과</button>
        <button className="btn game-no" onClick={() => answer(false)} data-testid="g-no">✕ 거부</button>
      </div>
    </div>
  );
}

export const GAME_VIEWS: Record<GameId, (p: GameProps) => JSX.Element> = {
  sort: SortGame, lamp: LampGame, nim: NimGame, hanoi: HanoiGame, bits: BitsGame, stroke: StrokeGame, route: RouteGame, color: ColorGame, machine: MachineGame,
};

/** 게임을 마친 뒤 보여 줄 수학 한 줄 */
export const GAME_TIPS: Record<GameId, string> = {
  sort: '"그리고"는 두 조건을 모두 지켜야 하고, "또는"은 하나만 지켜도 돼요. 2일차 벤 다이어그램을 떠올려 보세요.',
  lamp: '"그리고" 식은 모두 참이어야 켜지고, "또는" 식은 하나만 참이어도 켜져요.',
  nim: '내가 가져간 뒤 남은 돌이 4의 배수가 되게 해 보세요. 그러면 로봇이 몇 개를 가져가든 다시 4의 배수로 맞출 수 있어요.',
  hanoi: '원판이 하나 늘 때마다 가장 적은 횟수는 "앞의 횟수 × 2 + 1"이 돼요. 3개는 7번, 4개는 15번, 5개는 31번이에요.',
  bits: '큰 카드부터 정하면 빨라요. 목표 수가 16보다 크거나 같으면 16 카드를 먼저 켜요.',
  stroke: '차수가 홀수인 점이 2개 있으면 그중 한 점에서 시작해야 해요. 홀수인 점이 없으면 어디서 시작해도 돼요.',
  route: '가까운 점부터 "S에서 여기까지 가장 빨리 몇 분?"을 적어 나가면 길을 놓치지 않아요.',
  color: '삼각형처럼 서로 모두 이어진 점들은 모두 다른 색이어야 해요. 그런 곳부터 칠해 보세요.',
  machine: '입력 글자를 하나씩 읽으면서 손가락으로 화살표를 따라가 보세요. 끝난 곳이 이중 원이면 통과예요.',
};
