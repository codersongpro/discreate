/* 하루 탐구: ① 질문·실험 → ② 발견 확인 → ③ 적응형 문제 + 도전 → ④ 정리·노트 */
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { getDay, generate, strandOfProblem, STRANDS, TOTAL_DAYS } from '../content/curriculum';
import { EXPLORERS } from '../explorers';
import { ProblemCard } from '../components/ProblemCard';
import { useCourse, useStudyTimer } from '../engine/hooks';
import { todayKey } from '../engine/adaptive';
import { randomSeed } from '../core/rng';
import type { Level } from '../core/types';

const STEP_NAMES = ['질문·실험', '발견 확인', '문제 풀기', '정리'];

export function DayPage() {
  const d = Number(useParams().day);
  const meta = getDay(d);
  const nav = useNavigate();
  const { unlocked } = useCourse();
  const progress = useStore((s) => s.days[d]) ?? { step: 0, explored: false, problems: [], ms: 0 };
  const updateDay = useStore((s) => s.updateDay);
  const perDay = useStore((s) => s.settings.problemsPerDay);
  const record = useStore((s) => s.record);
  const note = useStore((s) => s.notes[d] ?? '');
  const setNote = useStore((s) => s.setNote);
  useStudyTimer(Number.isFinite(d) ? d : 0);

  if (!meta) return <div className="card">존재하지 않는 차시예요. <Link to="/">연구소로</Link></div>;
  if (!unlocked(d)) return <div className="card stack"><h2>🔒 아직 열리지 않았어요</h2><p>앞 차시를 마치면 열려요. 하루에 한 차시씩 열리도록 설정되어 있다면 내일 다시 와 주세요.</p><Link className="btn" to="/">연구소로</Link></div>;

  const Explorer = EXPLORERS[meta.explorer];
  const total = perDay + 1;
  const probsDone = progress.problems.filter((p) => p.done).length;
  const reach = [true, progress.explored, !!progress.insight, probsDone >= total || !!progress.completedAt];
  const step = progress.step;
  const go = (s: number) => { updateDay(d, { step: s, startedAt: progress.startedAt ?? new Date().toISOString() }); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  /** 다음 문제 만들기: 현재 영역 난이도 기준, 마지막은 도전(+1) */
  const makeProblem = (index: number) => {
    const seed = randomSeed();
    const strand = d === 30 ? strandOfProblem(30, seed) : meta.strand;
    const base = useStore.getState().strands[strand].level;
    const challenge = index === total - 1;
    return { seed, level: (challenge ? Math.min(5, base + 1) : base) as Level, challenge };
  };

  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="spread">
        <div>
          <div className="eyebrow"><span style={{ color: STRANDS[meta.strand].color }}>● {STRANDS[meta.strand].label}</span> · {meta.week}주차 · DAY {String(d).padStart(2, '0')}</div>
          <h1>{meta.title}</h1>
          <span className="chip violet">{meta.concept}</span>
        </div>
        <Link className="btn sm ghost no-print" to="/">← 연구소</Link>
      </div>
      <div className="steps" role="tablist">
        {STEP_NAMES.map((n, i) => (
          <button key={i} role="tab" aria-selected={step === i} className={step === i ? 'on' : reach[i] && i < step ? 'done' : ''} disabled={!reach[i]} onClick={() => go(i)}>
            {i + 1}<span> · {n}</span>
          </button>
        ))}
      </div>

      {step === 0 && (
        <>
          <div className="card"><div className="eyebrow">오늘의 질문</div><h2 style={{ marginTop: 4 }}>{meta.hook}</h2><p className="muted">{meta.explorerGuide}</p></div>
          <div className="card"><div className="eyebrow" style={{ marginBottom: 10 }}>탐구 실험</div><Explorer /></div>
          <div className="row" style={{ justifyContent: 'flex-end' }}><button className="btn primary" data-testid="explored" onClick={() => { updateDay(d, { explored: true, step: 1, startedAt: progress.startedAt ?? new Date().toISOString() }); window.scrollTo({ top: 0 }); }}>실험 완료 · 발견 확인하기 →</button></div>
        </>
      )}

      {step === 1 && <InsightStep d={d} onNext={() => go(2)} />}

      {step === 2 && (
        <ProblemsStep
          d={d} total={total} problems={progress.problems}
          ensureFirst={() => { if (progress.problems.length === 0) updateDay(d, { problems: [makeProblem(0)] }); }}
          onDone={(i, o, ms) => {
            const sp = progress.problems[i];
            const p = generate(d, sp.level, sp.seed);
            const stars = record({ day: d, strand: d === 30 ? strandOfProblem(30, sp.seed) : meta.strand, level: sp.level, seed: sp.seed, title: p.title, correct: o.correct, tries: o.tries, hints: o.hints, revealed: o.revealed, ms, practice: false }, o);
            const list = useStore.getState().days[d]?.problems ?? progress.problems;
            updateDay(d, { problems: list.map((x, k) => (k === i ? { ...x, done: true, stars } : x)) });
          }}
          onNext={(i) => {
            const list = useStore.getState().days[d]?.problems ?? [];
            if (i + 1 < total) { if (list.length <= i + 1) updateDay(d, { problems: [...list, makeProblem(i + 1)] }); window.scrollTo({ top: 0, behavior: 'smooth' }); }
            else go(3);
          }}
        />
      )}

      {step === 3 && (
        <>
          <div className="card stack">
            <div className="eyebrow">오늘의 핵심 깨달음</div>
            <h2>{meta.bigIdea}</h2>
            <div className="row"><span className="stars">{'★'.repeat(progress.problems.reduce((s, p) => s + (p.stars ?? 0), 0))}</span><span className="small muted">문제 {progress.problems.filter((p) => p.done).length}개 · 별 {progress.problems.reduce((s, p) => s + (p.stars ?? 0), 0)}/{total * 3}</span></div>
          </div>
          <div className="card stack">
            <div className="eyebrow">탐구 노트</div>
            <label className="field"><span>{meta.extend}</span>
              <textarea className="input" value={note} onChange={(e) => setNote(d, e.target.value)} placeholder="내가 발견한 것, 궁금한 것, 그림으로 그린 생각을 적어 보세요." data-testid="day-note" /></label>
            <p className="small muted">자동으로 저장돼요. 노트는 탐구 노트 메뉴에서 다시 볼 수 있어요.</p>
          </div>
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <Link className="btn" to={`/practice/${d}`}>연습 더 하기</Link>
            {!progress.completedAt ? (
              <button className="btn accent" data-testid="complete" onClick={() => { updateDay(d, { completedAt: `${todayKey()}T${new Date().toTimeString().slice(0, 8)}` }); nav('/'); window.scrollTo({ top: 0 }); }}>오늘 탐구 완료 ✓</button>
            ) : (
              <>{d < TOTAL_DAYS && unlocked(d + 1) && <Link className="btn accent" to={`/day/${d + 1}`}>{d + 1}일차로 →</Link>}<span className="chip teal">완료한 차시예요</span></>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function InsightStep({ d, onNext }: { d: number; onNext: () => void }) {
  const meta = getDay(d);
  const saved = useStore((s) => s.days[d]?.insight);
  const updateDay = useStore((s) => s.updateDay);
  const [pick, setPick] = useState<number | null>(saved?.picked ?? null);
  const [tries, setTries] = useState(0);
  const answered = !!saved;
  const check = () => {
    if (pick === null) return;
    const ok = pick === meta.insight.answer;
    setTries(tries + 1);
    if (ok || tries >= 1) updateDay(d, { insight: { picked: pick, correct: ok && tries === 0 } });
  };
  const wrongNow = pick !== null && tries > 0 && !answered;
  return (
    <div className="card stack">
      <div className="eyebrow">발견 확인</div>
      <h2>{meta.insight.q}</h2>
      <div className="choices">
        {meta.insight.options.map((o, i) => (
          <button key={i} className={`choice ${pick === i ? 'on' : ''} ${answered && i === meta.insight.answer ? 'right' : ''}`} disabled={answered} onClick={() => setPick(i)} data-testid={`insight-${i}`}><span className="mark">{pick === i ? '✓' : ''}</span>{o}</button>
        ))}
      </div>
      {wrongNow && <div className="callout bad">실험으로 돌아가 다시 관찰해 봐도 좋아요. 한 번 더 골라 볼까요?</div>}
      {answered && <div className={`callout ${saved!.correct ? 'ok' : 'idea'}`}><b>{saved!.correct ? '맞아요!' : `정답은 "${meta.insight.options[meta.insight.answer]}"`}</b><p style={{ margin: '4px 0 0' }}>{meta.insight.why}</p></div>}
      <div className="actions">
        {!answered ? <button className="btn primary" disabled={pick === null} onClick={check} data-testid="insight-submit">확인하기</button> : <button className="btn accent" onClick={onNext} data-testid="to-problems">문제 풀러 가기 →</button>}
      </div>
    </div>
  );
}

function ProblemsStep({ d, total, problems, ensureFirst, onDone, onNext }: {
  d: number; total: number; problems: { seed: number; level: Level; done?: boolean; challenge?: boolean }[];
  ensureFirst: () => void; onDone: (i: number, o: import('../engine/adaptive').Outcome, ms: number) => void; onNext: (i: number) => void;
}) {
  if (problems.length === 0) { queueMicrotask(ensureFirst); return <div className="card">문제를 준비하는 중…</div>; }
  const i = Math.min(problems.findIndex((p) => !p.done) === -1 ? problems.length - 1 : problems.findIndex((p) => !p.done), problems.length - 1);
  const sp = problems[i];
  return <ProblemSlot key={`${sp.seed}-${i}`} d={d} i={i} total={total} sp={sp} onDone={onDone} onNext={onNext} />;
}

function ProblemSlot({ d, i, total, sp, onDone, onNext }: { d: number; i: number; total: number; sp: { seed: number; level: Level; done?: boolean; challenge?: boolean }; onDone: (i: number, o: import('../engine/adaptive').Outcome, ms: number) => void; onNext: (i: number) => void }) {
  const problem = useMemo(() => generate(d, sp.level, sp.seed), [d, sp.level, sp.seed]);
  const nav = useNavigate();
  const [initiallyDone] = useState(!!sp.done); // 방금 푼 문제는 결과 화면을 유지
  return (
    <>
      <div className="spread">
        <div className="row">{Array.from({ length: total }, (_, k) => <span key={k} className={`chip ${k < i || (k === i && sp.done) ? 'teal' : k === i ? 'amber' : ''}`}>{k === total - 1 ? '도전' : k + 1}</span>)}</div>
        <span className="small muted">난이도는 풀이에 맞춰 자동으로 조절돼요</span>
      </div>
      <ProblemCard
        problem={problem}
        badge={sp.challenge ? '🏔 도전 문제' : `문제 ${i + 1}/${total - 1}`}
        finished={initiallyDone}
        onDone={(o, ms) => onDone(i, o, ms)}
        onNext={() => onNext(i)}
        nextLabel={i + 1 < total ? '다음 문제 →' : '정리하러 가기 →'}
        onVariant={() => nav(`/practice/${d}?level=${sp.level}`)}
      />
    </>
  );
}
