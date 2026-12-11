/* 게임 진행 틀: 준비 → 플레이(시간·점수·콤보) → 결과. 게임 종류별 규칙은 games.tsx */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { todayKey } from '../engine/adaptive';
import { Burst } from '../components/Burst';
import { GameIcon } from './GameIcon';
import { GAME_TIPS, GAME_VIEWS } from './games';
import { TIME_LIMIT, hashStr, roundRng, scoreFor, stageLevel, type GameMeta } from './logic';

type Phase = 'ready' | 'play' | 'between' | 'over';
const ROUNDS = { stages: 5, match: 3, timed: Infinity } as const;
export const UNIT = { timed: '점', stages: '별', match: '승' } as const;

export function GameShell({ meta, isDaily }: { meta: GameMeta; isDaily: boolean }) {
  const rec = useStore((s) => s.games[meta.id]);
  const recordGame = useStore((s) => s.recordGame);
  const [phase, setPhase] = useState<Phase>('ready');
  const [seed, setSeed] = useState(0);
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [left, setLeft] = useState(TIME_LIMIT);
  const [flash, setFlash] = useState<{ ok: boolean; msg?: string; n: number; stars?: number } | null>(null);
  const [newBest, setNewBest] = useState(false);
  const scoreRef = useRef(0);
  const t0 = useRef(0);
  const total = ROUNDS[meta.mode];
  const timed = meta.mode === 'timed';
  const View = GAME_VIEWS[meta.id];

  const start = () => {
    setSeed(hashStr(`${todayKey()}:${meta.id}:${rec?.plays ?? 0}:${Date.now() % 997}`));
    setRound(0); setScore(0); setCombo(0); setFlash(null); setNewBest(false); setLeft(TIME_LIMIT);
    scoreRef.current = 0; t0.current = Date.now();
    setPhase('play');
  };
  const finish = () => {
    setNewBest(recordGame(meta.id, scoreRef.current, Date.now() - t0.current));
    setPhase('over');
    window.scrollTo({ top: 0 });
  };

  // 시간 제한 게임 타이머
  useEffect(() => {
    if (phase !== 'play' || !timed) return;
    const end = t0.current + TIME_LIMIT * 1000;
    const id = window.setInterval(() => {
      const l = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(l);
      if (l === 0) { window.clearInterval(id); finish(); }
    }, 200);
    return () => window.clearInterval(id);
  }, [phase, timed]); // eslint-disable-line react-hooks/exhaustive-deps

  const onResult = (ok: boolean, stars?: number, msg?: string) => {
    if (timed) {
      const c = ok ? combo + 1 : 0;
      const gain = ok ? scoreFor(c) : 0;
      scoreRef.current += gain;
      setScore(scoreRef.current); setCombo(c);
      setFlash({ ok, msg, n: round, stars: gain });
      setRound(round + 1);
      return;
    }
    const gain = meta.mode === 'stages' ? (stars ?? 1) : ok ? 1 : 0;
    scoreRef.current += gain;
    setScore(scoreRef.current);
    setFlash({ ok, msg, n: round, stars });
    setPhase('between');
  };
  const nextRound = () => {
    if (round + 1 >= total) return finish();
    setRound(round + 1); setFlash(null); setPhase('play');
  };

  // 시간 제한 게임: 짧은 피드백은 잠시 뒤 사라짐
  useEffect(() => {
    if (!timed || !flash) return;
    const t = setTimeout(() => setFlash(null), flash.ok ? 700 : 1600);
    return () => clearTimeout(t);
  }, [flash, timed]);

  const unit = UNIT[meta.mode];
  const maxScore = meta.mode === 'stages' ? 15 : meta.mode === 'match' ? 3 : null;

  return (
    <div className="stack game-page" style={{ '--g': meta.color } as React.CSSProperties}>
      <div className="spread">
        <div className="row" style={{ gap: 12 }}>
          <span className="game-badge lg"><GameIcon id={meta.id} size={26} /></span>
          <div>
            <div className="eyebrow">{meta.concept} · {meta.unlockDay}일차에 배움{isDaily ? ' · 오늘의 게임' : ''}</div>
            <h1 style={{ margin: 0 }}>{meta.title}</h1>
          </div>
        </div>
        <Link className="btn sm ghost" to="/games">← 게임장</Link>
      </div>

      {phase === 'ready' && (
        <section className="card stack game-ready">
          <p style={{ fontSize: 17 }}>{meta.how}</p>
          <div className="row">
            <span className="chip">{timed ? `${TIME_LIMIT}초 동안 많이 풀기` : meta.mode === 'stages' ? '5단계 도전' : '로봇과 3판'}</span>
            {rec && <span className="chip amber">최고 기록 {rec.best}{unit}</span>}
            {rec && <span className="chip">{rec.plays}번 했어요</span>}
          </div>
          <button className="btn primary lg" onClick={start} data-testid="game-start">시작하기</button>
        </section>
      )}

      {(phase === 'play' || phase === 'between') && (
        <section className="card game-card">
          <div className="hud">
            {timed ? <span className={`hud-time ${left <= 10 ? 'low' : ''}`}>⏱ {left}초</span> : <span>{meta.mode === 'stages' ? '단계' : '판'} {round + 1}/{total}</span>}
            <span>{unit === '점' ? '점수' : unit} <b data-testid="game-score">{score}</b></span>
            {timed && combo >= 2 && <span className="hud-combo">콤보 ×{combo}</span>}
          </div>
          {timed && <div className="bar hud-bar"><i style={{ width: `${(left / TIME_LIMIT) * 100}%` }} /></div>}
          <div className="game-body">
            {phase === 'play' && <View key={`${seed}-${round}`} rng={roundRng(seed, round)} level={timed ? stageLevel(round) : Math.min(5, round + 1)} round={round} onResult={onResult} />}
            {phase === 'between' && flash && (
              <div className="stack center between">
                {flash.ok && <Burst />}
                <h2>{meta.mode === 'match' ? (flash.ok ? '이겼어요!' : '아쉽게 졌어요') : '단계 성공!'}</h2>
                {meta.mode === 'stages' && <div className="stars big">{'★'.repeat(flash.stars ?? 1)}{'☆'.repeat(3 - (flash.stars ?? 1))}</div>}
                {flash.msg && <p className="muted">{flash.msg}</p>}
                {meta.mode === 'match' && !flash.ok && <p className="small">💡 {GAME_TIPS.nim}</p>}
                <button className="btn primary" onClick={nextRound} data-testid="game-next">{round + 1 >= total ? '결과 보기' : '다음 →'}</button>
              </div>
            )}
            {timed && flash && <div className={`flash ${flash.ok ? 'ok' : 'bad'}`} key={flash.n} role="status">{flash.ok ? <>정답 +{flash.stars}</> : <>{flash.msg ?? '아쉬워요'}</>}</div>}
          </div>
          {timed && <div className="row" style={{ justifyContent: 'flex-end' }}><button className="btn sm ghost" onClick={() => onResult(false, undefined, '건너뛰었어요.')}>건너뛰기</button></div>}
        </section>
      )}

      {phase === 'over' && (
        <section className="card stack center game-over">
          {newBest && <Burst count={20} />}
          <div className="eyebrow">결과</div>
          <div className="big-score" data-testid="game-final">{score}<small>{maxScore ? ` / ${maxScore}` : ''}{unit}</small></div>
          {newBest ? <span className="chip amber">🏅 새 최고 기록!</span> : rec && <span className="chip">최고 기록 {rec.best}{unit}</span>}
          <div className="callout idea" style={{ textAlign: 'left' }}><b>수학 한 줄</b><p style={{ margin: '4px 0 0' }}>{GAME_TIPS[meta.id]}</p></div>
          <div className="row" style={{ justifyContent: 'center' }}>
            <button className="btn primary" onClick={start} data-testid="game-again">다시 하기</button>
            <Link className="btn" to="/games">다른 게임</Link>
          </div>
        </section>
      )}
    </div>
  );
}
