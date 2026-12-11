import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore, ALL_STRANDS } from '../store/useStore';
import { DAYS, WEEKS, STRANDS } from '../content/curriculum';
import { useCourse, streakOf, fmtMin } from '../engine/hooks';

export function Home() {
  const name = useStore((s) => s.name);
  const setName = useStore((s) => s.setName);
  const strands = useStore((s) => s.strands);
  const diagnosticDone = useStore((s) => s.diagnosticDone);
  const activity = useStore((s) => s.activity);
  const attempts = useStore((s) => s.attempts);
  const { days, unlocked, doneCount, nextDay } = useCourse();
  const [draft, setDraft] = useState('');
  const nav = useNavigate();
  const stars = Object.values(days).reduce((s, d) => s + d.problems.reduce((t, p) => t + (p.stars ?? 0), 0), 0);
  const total = Object.values(activity).reduce((s, x) => s + x, 0);
  const next = nextDay ? DAYS[nextDay - 1] : null;
  const canStart = next ? unlocked(next.day) : false;

  if (!name) {
    return (
      <div className="modal-back" role="dialog" aria-modal="true" aria-labelledby="welcome">
        <div className="card modal stack">
          <div className="eyebrow">Discrete Lab에 오신 것을 환영해요</div>
          <h2 id="welcome">연구원 이름을 정해 주세요</h2>
          <p className="muted">30일 동안 집합, 논리, 세기, 그래프, 알고리즘을 실험하며 이산수학의 큰 생각들을 발견하게 돼요.</p>
          <input className="input" value={draft} maxLength={20} onChange={(e) => setDraft(e.target.value)} placeholder="예: 지안" aria-label="이름" onKeyDown={(e) => e.key === 'Enter' && draft.trim() && setName(draft.trim())} />
          <button className="btn primary block" disabled={!draft.trim()} onClick={() => setName(draft.trim())}>연구소 들어가기</button>
          <p className="small muted">기록은 이 기기의 브라우저에만 저장되고 어디로도 전송되지 않아요.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="stack" style={{ gap: 20 }}>
      <section className="hero">
        <div className="eyebrow" style={{ color: 'rgba(255,255,255,0.65)' }}>연구원 {name} · 진행 {doneCount}/30일</div>
        {next ? (
          <>
            <h1 style={{ marginTop: 6 }}>{next.day}일차 · {next.title}</h1>
            <p className="muted" style={{ maxWidth: 640 }}>{next.hook}</p>
            <div className="row" style={{ marginTop: 12 }}>
              {canStart ? <Link className="btn accent" to={`/day/${next.day}`} data-testid="start-today">{days[next.day]?.step ? '이어서 탐구하기 →' : '오늘의 탐구 시작 →'}</Link>
                : <span className="chip amber">오늘 탐구를 마쳤어요! {next.day}일차는 내일 열려요 🌙</span>}
              {!diagnosticDone && <Link className="btn" to="/diagnostic" style={{ background: 'transparent', color: '#fff', borderColor: 'rgba(255,255,255,0.4)' }}>출발 진단평가 (5분)</Link>}
            </div>
          </>
        ) : (
          <><h1>30일 코스를 모두 마쳤어요! 🎓</h1><p className="muted">탐구 노트를 다시 읽어 보고, 문제 만들기로 친구에게 도전장을 보내 보세요.</p></>
        )}
        <div className="row" style={{ marginTop: 16, gap: 18 }}>
          <span>🔥 연속 <b>{streakOf(activity)}</b>일</span><span>⭐ 별 <b>{stars}</b>개</span><span>⏱ 탐구 <b>{fmtMin(total)}</b></span><span>🧪 푼 문제 <b>{attempts.length}</b>개</span>
        </div>
      </section>

      <section className="card">
        <div className="spread"><h2>나의 수학 지도</h2><span className="small muted">영역별 현재 난이도 (1~5단계)</span></div>
        <div className="grid3" style={{ marginTop: 8 }}>
          {ALL_STRANDS.map((s) => (
            <div key={s}>
              <div className="spread small"><b style={{ color: STRANDS[s].color }}>{STRANDS[s].label}</b><span className="mono">{strands[s].level}단계</span></div>
              <div className="bar"><i style={{ width: `${strands[s].level * 20}%`, background: STRANDS[s].color }} /></div>
            </div>
          ))}
        </div>
      </section>

      {WEEKS.map((w) => (
        <section key={w.week} className="card">
          <div className="spread"><div><div className="eyebrow">{w.week}주차</div><h2 style={{ margin: 0 }}>{w.title}</h2></div><span className="small muted">{w.desc}</span></div>
          <div className="daymap" style={{ marginTop: 12 }}>
            {DAYS.filter((d) => d.week === w.week).map((d) => {
              const p = days[d.day];
              const open = unlocked(d.day);
              const st = p?.problems.reduce((s, x) => s + (x.stars ?? 0), 0) ?? 0;
              const cls = p?.completedAt ? 'done' : d.day === nextDay && open ? 'today' : !open ? 'locked' : '';
              return (
                <button key={d.day} className={`daycell ${cls}`} onClick={() => (open ? nav(`/day/${d.day}`) : undefined)} disabled={!open} data-testid={`day-${d.day}`} style={{ textAlign: 'left', cursor: open ? 'pointer' : 'not-allowed', font: 'inherit' }} aria-label={`${d.day}일차 ${d.title}${p?.completedAt ? ' 완료' : !open ? ' 잠김' : ''}`}>
                  <span className="strand-dot" style={{ background: STRANDS[d.strand].color }} />
                  <span className="n">DAY {String(d.day).padStart(2, '0')}</span>
                  <span className="t">{d.title}</span>
                  <span className="small muted" style={{ fontSize: 11 }}>{p?.completedAt ? `★ ${st}` : !open ? '🔒' : d.concept}</span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
      <p className="small muted" style={{ textAlign: 'center' }}>완료한 차시는 언제든 다시 열어 <Link to="/practice/1">연습 모드</Link>로 새 문제를 풀 수 있어요.</p>
    </div>
  );
}
