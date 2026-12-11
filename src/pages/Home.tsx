import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore, ALL_STRANDS } from '../store/useStore';
import { DAYS, WEEKS, STRANDS } from '../content/curriculum';
import { useCourse, streakOf, fmtMin } from '../engine/hooks';
import { todayKey } from '../engine/adaptive';
import { gameMeta } from '../games/logic';
import { GameIcon } from '../games/GameIcon';
import { useGames } from './Arcade';
import { UNIT } from '../games/GameShell';

/** 히어로 배경: 점과 선으로 그린 별자리 */
function HeroArt() {
  const P = [[40, 200], [110, 120], [190, 160], [250, 70], [320, 130], [290, 220], [200, 240], [150, 40]];
  const E = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 2], [1, 7], [7, 3]];
  return (
    <svg className="hero-art" viewBox="0 0 340 260" aria-hidden>
      {E.map(([a, b], i) => <line key={i} x1={P[a][0]} y1={P[a][1]} x2={P[b][0]} y2={P[b][1]} stroke="#fff" strokeWidth="2.5" />)}
      {P.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 7 : 11} fill={i % 3 === 0 ? '#ffb224' : i % 3 === 1 ? '#2dd4bf' : '#fff'} />)}
    </svg>
  );
}

/** 가장 길게 이어서 공부한 날 수 */
function longestStreak(activity: Record<string, number>): number {
  const keys = Object.keys(activity).filter((k) => activity[k] > 0).sort();
  let best = 0, cur = 0, prev: Date | null = null;
  for (const k of keys) {
    const d = new Date(`${k}T00:00:00`);
    cur = prev && Math.round((d.getTime() - prev.getTime()) / 86_400_000) === 1 ? cur + 1 : 1;
    best = Math.max(best, cur);
    prev = d;
  }
  return best;
}

export function Home() {
  const name = useStore((s) => s.name);
  const setName = useStore((s) => s.setName);
  const strands = useStore((s) => s.strands);
  const diagnosticDone = useStore((s) => s.diagnosticDone);
  const activity = useStore((s) => s.activity);
  const attempts = useStore((s) => s.attempts);
  const notes = useStore((s) => s.notes);
  const made = useStore((s) => s.made);
  const gameLog = useStore((s) => s.gameLog);
  const { days, unlocked, doneCount, nextDay } = useCourse();
  const { daily, dailyDone, games } = useGames();
  const [draft, setDraft] = useState('');
  const nav = useNavigate();
  const stars = Object.values(days).reduce((s, d) => s + d.problems.reduce((t, p) => t + (p.stars ?? 0), 0), 0);
  const total = Object.values(activity).reduce((s, x) => s + x, 0);
  const next = nextDay ? DAYS[nextDay - 1] : null;
  const canStart = next ? unlocked(next.day) : false;
  const doneToday = Object.values(days).some((d) => d.completedAt?.startsWith(todayKey()));

  if (!name) {
    return (
      <div className="modal-back" role="dialog" aria-modal="true" aria-labelledby="welcome">
        <div className="card modal stack">
          <div className="eyebrow">Discrete Lab에 오신 것을 환영해요</div>
          <h2 id="welcome">연구원 이름을 정해 주세요</h2>
          <p className="muted">30일 동안 집합, 논리, 경우의 수, 그래프, 알고리즘을 직접 실험해요. 하루에 한 가지씩 이산수학의 큰 생각을 발견하게 돼요.</p>
          <input className="input" value={draft} maxLength={20} onChange={(e) => setDraft(e.target.value)} placeholder="예: 지안" aria-label="이름" onKeyDown={(e) => e.key === 'Enter' && draft.trim() && setName(draft.trim())} />
          <button className="btn primary block" disabled={!draft.trim()} onClick={() => setName(draft.trim())}>연구소 들어가기</button>
          <p className="small muted">기록은 이 기기의 브라우저에만 저장되고, 다른 곳으로 보내지 않아요.</p>
        </div>
      </div>
    );
  }

  const weekDone = (w: number) => DAYS.filter((d) => d.week === w).every((d) => days[d.day]?.completedAt);
  const BADGES = [
    { icon: '🔭', label: '첫 발견', on: doneCount >= 1, c: ['#d6f5ef', '#2bb5a0'] },
    { icon: '🔥', label: '3일 연속', on: longestStreak(activity) >= 3, c: ['#ffe3d3', '#f08a4b'] },
    { icon: '⚡', label: '7일 연속', on: longestStreak(activity) >= 7, c: ['#fff0c2', '#e5a000'] },
    { icon: '⭐', label: '별 50개', on: stars >= 50, c: ['#fff0c2', '#e5a000'] },
    { icon: '🎮', label: '첫 게임', on: Object.keys(games).length > 0, c: ['#e7e4ff', '#6d5dfc'] },
    { icon: '🎯', label: '오늘의 게임 5일', on: Object.keys(gameLog).length >= 5, c: ['#e7e4ff', '#6d5dfc'] },
    { icon: '📝', label: '노트 5개', on: Object.values(notes).filter((t) => t.trim()).length >= 5, c: ['#dff1ff', '#2f9bdb'] },
    { icon: '🧩', label: '출제자', on: made.length > 0, c: ['#fbe0f1', '#d6409f'] },
    ...WEEKS.map((w) => ({ icon: ['🧺', '💡', '🔢', '🕸', '⚙️'][w.week - 1] ?? '🏁', label: `${w.week}주차 완주`, on: weekDone(w.week), c: ['#e3f7e8', '#30a46c'] })),
    { icon: '🎓', label: '30일 완주', on: doneCount >= 30, c: ['#fff0c2', '#c98800'] },
  ];
  const earned = BADGES.filter((b) => b.on).length;
  const dg = daily ? gameMeta(daily) : null;

  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="home-top">
        <section className="hero">
          <HeroArt />
          <div className="eyebrow">{name} 연구원 · {doneCount}/30일 완료</div>
          {next ? (
            <>
              <h1 style={{ marginTop: 6 }}>{next.day}일차 · {next.title}</h1>
              <p className="muted" style={{ maxWidth: 560 }}>{next.hook}</p>
              <div className="row" style={{ marginTop: 14 }}>
                {canStart ? <Link className="btn accent lg" to={`/day/${next.day}`} data-testid="start-today">{days[next.day]?.step ? '이어서 탐구하기 →' : '오늘의 탐구 시작 →'}</Link>
                  : <span className="chip amber">{doneToday ? '오늘 탐구 완료!' : ''} {next.day}일차는 내일 열려요 🌙</span>}
                {!diagnosticDone && <Link className="btn outline" to="/diagnostic">출발 진단평가 (5분)</Link>}
              </div>
            </>
          ) : (
            <><h1>30일 코스를 모두 마쳤어요! 🎓</h1><p className="muted">탐구 노트를 다시 읽어 보고, 문제 만들기로 친구에게 도전장을 보내 보세요.</p></>
          )}
          <div className="hero-stats">
            <span>🔥 연속 <b>{streakOf(activity)}</b>일</span><span>⭐ 별 <b>{stars}</b>개</span><span>⏱ <b>{fmtMin(total)}</b></span><span>🧪 문제 <b>{attempts.length}</b>개</span>
          </div>
        </section>

        <section className="card" style={{ '--g': dg?.color ?? 'var(--primary)' } as React.CSSProperties}>
          {dg ? (
            <Link to={`/games/${dg.id}`} className="today-mini" data-testid="home-game">
              <div className="eyebrow">오늘의 게임 {dailyDone && '· 완료 ✓'}</div>
              <div className="row" style={{ flexWrap: 'nowrap' }}>
                <span className="game-badge lg" style={{ '--g': dg.color } as React.CSSProperties}><GameIcon id={dg.id} size={26} /></span>
                <div><b style={{ fontSize: 19 }}>{dg.title}</b><div className="small muted">{dg.tagline}</div></div>
              </div>
              <div className="row small"><span className="chip">{dg.concept}</span>{games[dg.id] ? <span className="chip amber">최고 {games[dg.id].best}{UNIT[dg.mode]}</span> : <span className="chip teal">처음 해 봐요</span>}</div>
              <p className="small muted" style={{ margin: 0 }}>{dg.how}</p>
              <span className="btn primary block">{dailyDone ? '한 번 더 하기' : '1분 게임 하기'} →</span>
            </Link>
          ) : (
            <div className="stack">
              <div className="eyebrow">게임장</div>
              <b style={{ fontSize: 18 }}>탐구를 마치면 게임이 열려요</b>
              <p className="small muted">1일차를 마치면 첫 게임 "분류 러시"를 할 수 있어요. 차시를 마칠수록 게임이 9개까지 늘어나요.</p>
              <Link className="btn block" to="/games">게임장 둘러보기</Link>
            </div>
          )}
        </section>
      </div>

      <section className="card">
        <div className="spread"><h2 style={{ margin: 0 }}>배지</h2><span className="small muted">{earned}/{BADGES.length}개 모음</span></div>
        <div className="badges" style={{ marginTop: 14 }}>
          {BADGES.map((b) => (
            <div key={b.label} className={`badge ${b.on ? '' : 'off'}`} style={{ '--b': b.c[0], '--b2': b.c[1] } as React.CSSProperties} aria-label={`${b.label} 배지${b.on ? '' : ' (아직)'}`}>
              <span className="medal">{b.icon}</span>{b.label}
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <div className="spread"><h2 style={{ margin: 0 }}>나의 수학 지도</h2><span className="small muted">영역별 지금 난이도 (1~5단계)</span></div>
        <div className="grid3" style={{ marginTop: 12 }}>
          {ALL_STRANDS.map((s) => (
            <div key={s}>
              <div className="spread small"><b><span style={{ color: STRANDS[s].color }}>●</span> {STRANDS[s].label}</b><span className="mono">{strands[s].level}단계</span></div>
              <div className="bar"><i style={{ width: `${strands[s].level * 20}%`, background: STRANDS[s].color }} /></div>
            </div>
          ))}
        </div>
      </section>

      {WEEKS.map((w) => (
        <section key={w.week} className="card">
          <div className="spread"><div><div className="eyebrow">{w.week}주차</div><h2 style={{ margin: 0 }}>{w.title}</h2></div><span className="small muted" style={{ maxWidth: 520 }}>{w.desc}</span></div>
          <div className="daymap" style={{ marginTop: 14 }}>
            {DAYS.filter((d) => d.week === w.week).map((d) => {
              const p = days[d.day];
              const open = unlocked(d.day);
              const st = p?.problems.reduce((s, x) => s + (x.stars ?? 0), 0) ?? 0;
              const cls = p?.completedAt ? 'done' : d.day === nextDay && open ? 'today' : !open ? 'locked' : '';
              return (
                <button key={d.day} className={`daycell ${cls}`} style={{ '--sc': STRANDS[d.strand].color } as React.CSSProperties} onClick={() => (open ? nav(`/day/${d.day}`) : undefined)} disabled={!open} data-testid={`day-${d.day}`} aria-label={`${d.day}일차 ${d.title}${p?.completedAt ? ' 완료' : !open ? ' 잠김' : ''}`}>
                  <span className="dnode">{p?.completedAt ? '✓' : d.day}</span>
                  <span className="t">{d.title}</span>
                  <span className="sub">{p?.completedAt ? `★ ${st} · ${STRANDS[d.strand].label}` : !open ? '🔒 잠김' : d.concept}</span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
      <p className="small muted" style={{ textAlign: 'center' }}>마친 차시는 언제든 다시 열어 <Link to="/practice/1">연습 모드</Link>에서 새 문제를 풀 수 있어요.</p>
    </div>
  );
}
