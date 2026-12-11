/* 게임장: 배운 차시를 마치면 열리는 미니게임 목록 + 오늘의 게임 */
import { Link, useParams, Navigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { pp } from '../core/korean';
import { todayKey } from '../engine/adaptive';
import { GAMES, dailyGame, gameMeta, type GameId } from '../games/logic';
import { GameIcon } from '../games/GameIcon';
import { GameShell, UNIT } from '../games/GameShell';

/** 열린 게임과 오늘의 게임 */
export function useGames() {
  const days = useStore((s) => s.days);
  const games = useStore((s) => s.games);
  const gameLog = useStore((s) => s.gameLog);
  const isOpen = (unlockDay: number) => !!days[unlockDay]?.completedAt;
  const open = GAMES.filter((g) => isOpen(g.unlockDay)).map((g) => g.id);
  const daily = dailyGame(open);
  const playedToday = gameLog[todayKey()] ?? [];
  return { open, daily, games, playedToday, isOpen, dailyDone: !!daily && playedToday.includes(daily) };
}

export function Arcade() {
  const { open, daily, games, playedToday, dailyDone } = useGames();
  const d = daily ? gameMeta(daily)! : null;
  return (
    <div className="stack" style={{ gap: 20 }}>
      <div>
        <div className="eyebrow">하루 한 판, 배운 것으로 놀기</div>
        <h1>게임장</h1>
        <p className="muted">차시를 마치면 그날 배운 내용으로 하는 게임이 열려요. 한 판은 1~3분이면 끝나요.</p>
      </div>

      {d ? (
        <Link to={`/games/${d.id}`} className="today-game" style={{ '--g': d.color } as React.CSSProperties} data-testid="daily-game">
          <span className="game-badge xl"><GameIcon id={d.id} size={40} /></span>
          <span className="stack" style={{ flex: 1 }}>
            <span className="eyebrow">오늘의 게임 {dailyDone && '· 오늘 완료 ✓'}</span>
            <b className="title">{d.title}</b>
            <span>{d.tagline}</span>
          </span>
          <span className="btn accent">{dailyDone ? '한 번 더' : '플레이'} →</span>
        </Link>
      ) : (
        <div className="card callout idea">1일차를 마치면 첫 게임 <b>분류 러시</b>가 열려요. 먼저 오늘의 탐구를 해 볼까요? <Link to="/">연구소로 가기</Link></div>
      )}

      <div className="game-grid">
        {GAMES.map((g) => {
          const on = open.includes(g.id);
          const r = games[g.id];
          return on ? (
            <Link key={g.id} to={`/games/${g.id}`} className="game-tile" style={{ '--g': g.color } as React.CSSProperties} data-testid={`game-${g.id}`}>
              <span className="game-badge"><GameIcon id={g.id} /></span>
              <b>{g.title}</b>
              <span className="small muted">{g.tagline}</span>
              <span className="row small" style={{ marginTop: 'auto' }}>
                <span className="chip">{g.concept}</span>
                {r ? <span className="chip amber">최고 {r.best}{UNIT[g.mode]}</span> : <span className="chip teal">새 게임</span>}
                {playedToday.includes(g.id) && <span className="chip">오늘 ✓</span>}
              </span>
            </Link>
          ) : (
            <div key={g.id} className="game-tile locked" aria-label={`${g.title} 잠김`}>
              <span className="game-badge"><GameIcon id={g.id} /></span>
              <b>{g.title}</b>
              <span className="small muted">🔒 {g.unlockDay}일차를 마치면 열려요</span>
              <span className="row small" style={{ marginTop: 'auto' }}><span className="chip">{g.concept}</span></span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function GamePlay() {
  const { id } = useParams();
  const { open, daily } = useGames();
  const meta = id ? gameMeta(id) : undefined;
  if (!meta) return <Navigate to="/games" replace />;
  if (!open.includes(meta.id as GameId)) {
    return <div className="card stack"><h2>🔒 아직 열리지 않은 게임이에요</h2><p>{meta.unlockDay}일차를 마치면 <b>{meta.title}</b>{pp(meta.title, '을')} 할 수 있어요.</p><Link className="btn" to="/games">게임장으로</Link></div>;
  }
  return <GameShell key={meta.id} meta={meta} isDaily={daily === meta.id} />;
}
