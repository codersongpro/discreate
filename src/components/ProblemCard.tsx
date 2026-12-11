/* 문제 하나: 풀기 → 채점 → 힌트(3단계) → 풀이 보기 → 결과 보고 */
import { useEffect, useRef, useState } from 'react';
import type { Problem } from '../core/types';
import { AnswerInput } from './inputs';
import { VisualView } from './visuals';
import { Burst } from './Burst';
import { starsFor, type Outcome } from '../engine/adaptive';

export interface ProblemCardProps {
  problem: Problem;
  badge?: string;
  onDone: (o: Outcome, ms: number) => void;
  onNext?: () => void;
  nextLabel?: string;
  onVariant?: () => void;
  /** 이미 푼 문제를 다시 볼 때 */
  finished?: boolean;
}

export function ProblemCard({ problem, badge, onDone, onNext, nextLabel = '다음 문제 →', onVariant, finished }: ProblemCardProps) {
  const [answer, setAnswer] = useState<unknown>(undefined);
  const [tries, setTries] = useState(0);
  const [hints, setHints] = useState(0);
  const [status, setStatus] = useState<'solving' | 'correct' | 'revealed'>(finished ? 'correct' : 'solving');
  const [msg, setMsg] = useState('');
  const t0 = useRef(Date.now());
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAnswer(finished ? problem.answer : undefined); setTries(0); setHints(0); setStatus(finished ? 'correct' : 'solving'); setMsg('');
    t0.current = Date.now();
  }, [problem.id, finished, problem.answer]);

  const done = status !== 'solving';
  const submit = () => {
    const r = problem.check(answer);
    const nt = tries + 1;
    setTries(nt);
    if (r.ok) {
      setStatus('correct');
      setMsg(r.msg ?? '');
      onDone({ correct: true, tries: nt, hints, revealed: false }, Date.now() - t0.current);
    } else {
      setMsg(r.msg ?? '아직 아니에요. 다시 생각해 볼까요?');
    }
  };
  const reveal = () => {
    setStatus('revealed');
    setAnswer(problem.answer);
    onDone({ correct: false, tries: Math.max(tries, 1), hints, revealed: true }, Date.now() - t0.current);
  };
  const stars = done ? starsFor({ correct: status === 'correct', tries: Math.max(1, tries), hints, revealed: status === 'revealed' }) : 0;
  const correctIds = done && problem.input.kind === 'choice' ? (problem.answer as string[]) : undefined;

  return (
    <div className="card" ref={top} data-testid="problem">
      <div className="problem-head">
        {badge && <span className="chip amber">{badge}</span>}
        <span className="level-dots" aria-label={`난이도 ${problem.level}단계`}>{[1, 2, 3, 4, 5].map((l) => <i key={l} className={l <= problem.level ? 'on' : ''} />)}</span>
        <span className="small muted">난이도 {problem.level}</span>
      </div>
      <h2>{problem.title}</h2>
      {problem.story && <p className="pre muted">{problem.story}</p>}
      <p className="pre" style={{ fontWeight: 600, fontSize: 17 }}>{problem.prompt}</p>
      {problem.visual && <div style={{ margin: '12px 0' }}><VisualView v={problem.visual} /></div>}
      <div style={{ marginTop: 12 }}>
        <AnswerInput spec={problem.input} value={answer} onChange={setAnswer} disabled={done} correctIds={correctIds} />
      </div>

      {hints > 0 && (
        <div className="stack" style={{ marginTop: 14 }}>
          {problem.hints.slice(0, hints).map((h, i) => <div key={i} className="callout hint"><b>힌트 {i + 1}</b> · {h}</div>)}
        </div>
      )}
      {msg && status === 'solving' && <div className="callout bad" style={{ marginTop: 14 }} role="status">{msg}</div>}
      {status === 'correct' && !finished && (
        <div className="callout ok pop" style={{ marginTop: 14, position: 'relative' }} role="status">
          <Burst />
          <div className="spread"><b>정답이에요!</b><span className="stars" aria-label={`별 ${stars}개`}>{'★'.repeat(stars)}{'☆'.repeat(3 - stars)}</span></div>
          <p className="pre" style={{ margin: '6px 0 0' }}>{problem.explain}</p>
        </div>
      )}
      {status === 'revealed' && (
        <div className="callout idea" style={{ marginTop: 14 }} role="status"><b>풀이</b><p className="pre" style={{ margin: '6px 0 0' }}>{problem.explain}</p><p className="small muted" style={{ margin: '6px 0 0' }}>위에 정답이 표시되어 있어요. "비슷한 문제"로 다시 도전해 보세요.</p></div>
      )}
      {finished && <div className="callout ok" style={{ marginTop: 14 }}><p className="pre" style={{ margin: 0 }}>{problem.explain}</p></div>}

      <div className="actions">
        {!done && <button className="btn primary" onClick={submit} data-testid="submit">제출하기</button>}
        {!done && hints < 3 && <button className="btn" onClick={() => setHints(hints + 1)} data-testid="hint">💡 힌트 {hints + 1}/3</button>}
        {!done && tries >= 1 && <button className="btn ghost" onClick={reveal} data-testid="reveal">풀이 보기</button>}
        {done && onNext && <button className="btn accent" onClick={onNext} data-testid="next">{nextLabel}</button>}
        {done && onVariant && <button className="btn" onClick={onVariant}>🔁 비슷한 문제</button>}
      </div>
    </div>
  );
}
