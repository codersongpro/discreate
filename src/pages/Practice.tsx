/* 연습 모드: 완료한(또는 열린) 차시의 문제를 원하는 난이도로 계속 풀기 */
import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { DAYS, getDay, generate, strandOfProblem } from '../content/curriculum';
import { ProblemCard } from '../components/ProblemCard';
import { useCourse, useStudyTimer } from '../engine/hooks';
import { randomSeed } from '../core/rng';
import type { Level } from '../core/types';

export function Practice() {
  const d = Number(useParams().day);
  const [sp] = useSearchParams();
  const meta = getDay(d);
  const { unlocked } = useCourse();
  const strandLevel = useStore((s) => (meta ? s.strands[meta.strand].level : 2));
  const record = useStore((s) => s.record);
  const [level, setLevel] = useState<Level>((Number(sp.get('level')) || strandLevel) as Level);
  const [seed, setSeed] = useState(randomSeed);
  const [solved, setSolved] = useState(0);
  useStudyTimer(0);
  const problem = useMemo(() => (meta ? generate(d, level, seed) : null), [d, level, seed, meta]);
  if (!meta || !problem) return <div className="card">존재하지 않는 차시예요.</div>;
  if (!unlocked(d)) return <div className="card stack"><h2>🔒 아직 열리지 않은 차시예요</h2><Link className="btn" to="/">연구소로</Link></div>;
  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="spread">
        <div><div className="eyebrow">연습 모드 · DAY {String(d).padStart(2, '0')}</div><h1>{meta.title}</h1></div>
        <Link className="btn sm ghost" to={`/day/${d}`}>차시로 돌아가기</Link>
      </div>
      <div className="card tight row">
        <span className="small">난이도</span>
        {([1, 2, 3, 4, 5] as Level[]).map((l) => <button key={l} className={`btn sm ${l === level ? 'primary' : ''}`} onClick={() => { setLevel(l); setSeed(randomSeed()); }}>{l}</button>)}
        <select className="input" style={{ maxWidth: 220, minHeight: 36 }} value={d} onChange={(e) => (window.location.hash = `#/practice/${e.target.value}`)} aria-label="차시 바꾸기">
          {DAYS.filter((x) => unlocked(x.day)).map((x) => <option key={x.day} value={x.day}>{x.day}일차 · {x.title}</option>)}
        </select>
        <span className="chip teal">이번에 푼 문제 {solved}</span>
      </div>
      <ProblemCard
        key={problem.id}
        problem={problem}
        badge="연습"
        onDone={(o, ms) => { record({ day: d, strand: strandOfProblem(d, seed), level, seed, title: problem.title, practice: true, ms, ...o }, o); if (o.correct) setSolved(solved + 1); }}
        onNext={() => setSeed(randomSeed())}
        nextLabel="새 문제 →"
      />
    </div>
  );
}
