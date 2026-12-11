/* 출발 진단평가: 6개 영역 × (3단계 → 맞으면 4단계 / 틀리면 2단계) = 12문제 */
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore, ALL_STRANDS } from '../store/useStore';
import { generate, STRANDS } from '../content/curriculum';
import { DIAG_DAYS, diagnosticNext, diagnosticResult } from '../engine/adaptive';
import { ProblemCard } from '../components/ProblemCard';
import type { Level, Strand } from '../core/types';
import { randomSeed } from '../core/rng';

export function Diagnostic() {
  const finish = useStore((s) => s.finishDiagnostic);
  const nav = useNavigate();
  const [idx, setIdx] = useState(0); // 0..11
  const [first, setFirst] = useState<Record<string, boolean>>({});
  const [result, setResult] = useState<Partial<Record<Strand, Level>>>({});
  const [doneNow, setDoneNow] = useState(false);
  const [seed] = useState(randomSeed);
  const strand = ALL_STRANDS[Math.floor(idx / 2)];
  const isFirst = idx % 2 === 0;
  const level: Level = isFirst ? 3 : diagnosticNext(first[strand]);
  const finished = idx >= 12;
  const problem = useMemo(() => (finished ? null : generate(DIAG_DAYS[strand], level, seed + idx * 101)), [finished, strand, level, seed, idx]);

  if (finished) {
    return (
      <div className="card stack">
        <div className="eyebrow">진단 결과</div>
        <h1>출발 수준이 정해졌어요</h1>
        {ALL_STRANDS.map((s) => (
          <div key={s}><div className="spread small"><b style={{ color: STRANDS[s].color }}>{STRANDS[s].label}</b><span className="mono">{result[s]}단계</span></div><div className="bar"><i style={{ width: `${(result[s] ?? 1) * 20}%`, background: STRANDS[s].color }} /></div></div>
        ))}
        <p className="muted">결과는 문제를 풀면서 계속 자동으로 조절돼요. 점수가 아니라 시작점일 뿐이에요.</p>
        <button className="btn accent" onClick={() => { finish(result); nav('/'); }} data-testid="diag-finish">연구소로 →</button>
      </div>
    );
  }
  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="spread"><div><div className="eyebrow">출발 진단평가 · {idx + 1}/12</div><h1>{STRANDS[strand].label} 영역</h1></div><Link className="btn sm ghost" to="/">나중에 하기</Link></div>
      <div className="bar"><i style={{ width: `${(idx / 12) * 100}%` }} /></div>
      <p className="small muted">아직 배우지 않은 내용도 나와요. 모르면 "풀이 보기"를 눌러도 괜찮아요. 힌트는 쓰지 않는 것이 정확한 진단에 좋아요.</p>
      {problem && (
        <ProblemCard key={problem.id} problem={problem} badge={`진단 ${idx + 1}`}
          onDone={(o) => {
            const ok = o.correct && o.hints === 0 && o.tries <= 2;
            if (isFirst) setFirst({ ...first, [strand]: ok });
            else setResult({ ...result, [strand]: diagnosticResult(first[strand], ok) });
            setDoneNow(true);
          }}
          onNext={() => { setIdx(idx + 1); setDoneNow(false); window.scrollTo({ top: 0 }); }}
          nextLabel={doneNow && idx === 11 ? '결과 보기 →' : '다음 →'}
        />
      )}
    </div>
  );
}
