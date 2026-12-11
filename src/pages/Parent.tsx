/* 보호자 대시보드: PIN 잠금 → 진행·영역별 성취·달력·문제 기록·노트·설정 */
import { useRef, useState } from 'react';
import { useStore, exportData, hashPin, ALL_STRANDS } from '../store/useStore';
import { DAYS, STRANDS } from '../content/curriculum';
import { useCourse, streakOf, fmtMin } from '../engine/hooks';
import { todayKey } from '../engine/adaptive';
import { GAMES } from '../games/logic';
import { UNIT } from '../games/GameShell';

export function Parent() {
  const pinHash = useStore((s) => s.settings.pinHash);
  const setSettings = useStore((s) => s.setSettings);
  const [open, setOpen] = useState(false);
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  const [err, setErr] = useState('');
  if (!open) {
    const creating = !pinHash;
    return (
      <div className="card stack" style={{ maxWidth: 460, margin: '0 auto' }}>
        <div className="eyebrow">보호자 전용</div>
        <h1>{creating ? '보호자 PIN 만들기' : 'PIN을 입력하세요'}</h1>
        <p className="small muted">{creating ? '학습 기록과 설정을 보는 화면이에요. 숫자 4~6자리 PIN을 정해 주세요.' : '보호자 대시보드를 열려면 PIN이 필요해요.'} PIN은 아이가 실수로 들어오지 않게 막는 장치이며, 기록은 이 기기에만 저장돼요.</p>
        <input className="input num-input" style={{ maxWidth: '100%' }} type="password" inputMode="numeric" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} placeholder="PIN" aria-label="PIN" data-testid="pin" />
        {creating && <input className="input num-input" style={{ maxWidth: '100%' }} type="password" inputMode="numeric" maxLength={6} value={pin2} onChange={(e) => setPin2(e.target.value.replace(/\D/g, ''))} placeholder="PIN 다시 입력" aria-label="PIN 확인" data-testid="pin2" />}
        {err && <div className="callout bad">{err}</div>}
        <button className="btn primary" data-testid="pin-ok" onClick={async () => {
          if (pin.length < 4) return setErr('4자리 이상 입력해 주세요.');
          if (creating) {
            if (pin !== pin2) return setErr('두 PIN이 달라요.');
            setSettings({ pinHash: await hashPin(pin) });
            setOpen(true);
          } else if ((await hashPin(pin)) === pinHash) setOpen(true);
          else { setErr('PIN이 맞지 않아요.'); setPin(''); }
        }}>{creating ? 'PIN 저장하고 열기' : '열기'}</button>
      </div>
    );
  }
  return <Dashboard />;
}

function Dashboard() {
  const s = useStore();
  const { doneCount } = useCourse();
  const fileRef = useRef<HTMLInputElement>(null);
  const [toast, setToast] = useState('');
  const show = (t: string) => { setToast(t); setTimeout(() => setToast(''), 2500); };
  const real = s.attempts.filter((a) => !a.practice);
  const first = s.attempts.filter((a) => a.correct && a.tries === 1 && a.hints === 0).length;
  const totalMs = Object.values(s.activity).reduce((x, y) => x + y, 0);
  const days35 = Array.from({ length: 35 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 34 + i); return todayKey(d); });
  const maxAct = Math.max(1, ...days35.map((k) => s.activity[k] ?? 0));
  const byStrand = ALL_STRANDS.map((st) => {
    const list = s.attempts.filter((a) => a.strand === st);
    return { st, n: list.length, acc: list.length ? Math.round((list.filter((a) => a.correct).length / list.length) * 100) : null, first: list.length ? Math.round((list.filter((a) => a.correct && a.tries === 1 && a.hints === 0).length / list.length) * 100) : null, hints: list.reduce((x, a) => x + a.hints, 0) };
  });
  const weakest = byStrand.filter((b) => b.n >= 3).sort((a, b) => (a.first ?? 0) - (b.first ?? 0))[0];
  return (
    <div className="stack" style={{ gap: 16 }}>
      <div><div className="eyebrow">보호자 대시보드</div><h1>{s.name || '학습자'}의 탐구 기록</h1></div>
      <div className="grid3">
        <div className="card tight"><div className="eyebrow">코스 진행</div><h2 style={{ margin: 0 }}>{doneCount} / 30일</h2><div className="bar"><i style={{ width: `${(doneCount / 30) * 100}%` }} /></div></div>
        <div className="card tight"><div className="eyebrow">총 탐구 시간 · 연속</div><h2 style={{ margin: 0 }}>{fmtMin(totalMs)} · {streakOf(s.activity)}일</h2></div>
        <div className="card tight"><div className="eyebrow">푼 문제 · 한 번에 정답</div><h2 style={{ margin: 0 }}>{s.attempts.length}개 · {s.attempts.length ? Math.round((first / s.attempts.length) * 100) : 0}%</h2><span className="small muted">코스 {real.length} / 연습 {s.attempts.length - real.length}</span></div>
      </div>

      <section className="card stack">
        <h2>영역별 성장</h2>
        <div className="table-scroll"><table className="data">
          <thead><tr><th>영역</th><th>현재 난이도</th><th>푼 문제</th><th>정답률</th><th>한 번에 정답</th><th>힌트 사용</th></tr></thead>
          <tbody>{byStrand.map((b) => <tr key={b.st}><td style={{ color: STRANDS[b.st].color, fontWeight: 700 }}>{STRANDS[b.st].label}</td><td>{'●'.repeat(s.strands[b.st].level)}{'○'.repeat(5 - s.strands[b.st].level)}</td><td>{b.n}</td><td>{b.acc ?? '-'}{b.acc !== null && '%'}</td><td>{b.first ?? '-'}{b.first !== null && '%'}</td><td>{b.hints}</td></tr>)}</tbody>
        </table></div>
        {weakest && <div className="callout idea small">💬 대화 제안: <b>{STRANDS[weakest.st].label}</b> 영역에서 한 번에 맞히는 비율이 가장 낮아요. 정답보다 "어떻게 생각했어?"라고 과정을 물어봐 주세요. 힌트를 쓰는 것도 좋은 학습 전략이라고 격려해 주세요.</div>}
      </section>

      <div className="grid2">
        <section className="card stack">
          <h2>최근 5주 학습 달력</h2>
          <div className="heat">{days35.map((k) => <i key={k} title={`${k}: ${fmtMin(s.activity[k] ?? 0)}`} style={{ background: s.activity[k] ? `rgba(27,153,139,${0.25 + 0.75 * ((s.activity[k] ?? 0) / maxAct)})` : undefined }} />)}</div>
          <span className="small muted">진할수록 오래 탐구한 날 (오른쪽 아래가 오늘)</span>
        </section>
        <section className="card stack">
          <h2>최근 문제 기록</h2>
          <div className="table-scroll" style={{ maxHeight: 260, overflow: 'auto' }}><table className="data small">
            <thead><tr><th>날짜</th><th>차시</th><th>문제</th><th>단계</th><th>결과</th></tr></thead>
            <tbody>{s.attempts.slice(-30).reverse().map((a, i) => <tr key={i}><td>{new Date(a.ts).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' })}</td><td>{a.day}</td><td style={{ textAlign: 'left' }}>{a.title}{a.practice ? ' (연습)' : ''}</td><td>{a.level}</td><td>{a.revealed ? '풀이 봄' : a.correct ? '★'.repeat(a.stars) : '✗'}{a.hints ? ` 💡${a.hints}` : ''}</td></tr>)}</tbody>
          </table></div>
        </section>
      </div>

      <section className="card stack">
        <h2>게임 기록</h2>
        <p className="small muted">게임은 차시를 마치면 열려요. 게임 시간도 총 탐구 시간에 들어가요. 게임을 한 날: {Object.keys(s.gameLog).length}일</p>
        <div className="table-scroll"><table className="data small">
          <thead><tr><th>게임</th><th>개념</th><th>한 횟수</th><th>최고 기록</th><th>평균</th><th>마지막</th></tr></thead>
          <tbody>{GAMES.map((g) => { const r = s.games[g.id]; return (
            <tr key={g.id} className={r ? '' : 'dim'}><td style={{ textAlign: 'left' }}>{g.title}</td><td>{g.concept}</td><td>{r?.plays ?? 0}</td><td>{r ? `${r.best}${UNIT[g.mode]}` : '-'}</td><td>{r ? (r.total / r.plays).toFixed(1) : '-'}</td><td>{r ? r.last.slice(5).replace('-', '/') : '-'}</td></tr>
          ); })}</tbody>
        </table></div>
      </section>

      <section className="card stack">
        <h2>차시별 기록</h2>
        <div className="table-scroll"><table className="data small">
          <thead><tr><th>일차</th><th>주제</th><th>완료</th><th>별</th><th>시간</th><th>발견 확인</th><th>노트</th></tr></thead>
          <tbody>{DAYS.map((d) => { const p = s.days[d.day]; return (
            <tr key={d.day} className={p ? '' : 'dim'}><td>{d.day}</td><td style={{ textAlign: 'left' }}>{d.title}</td><td>{p?.completedAt ? p.completedAt.slice(5, 10).replace('-', '/') : p ? '진행 중' : '-'}</td><td>{p ? p.problems.reduce((x, y) => x + (y.stars ?? 0), 0) : '-'}</td><td>{p ? fmtMin(p.ms) : '-'}</td><td>{p?.insight ? (p.insight.correct ? '○' : '△') : '-'}</td><td style={{ textAlign: 'left', maxWidth: 260 }}>{s.notes[d.day]?.slice(0, 60) ?? ''}</td></tr>); })}</tbody>
        </table></div>
      </section>

      <section className="card stack">
        <h2>설정</h2>
        <div className="grid2">
          <label className="field"><span>차시 열림 방식</span>
            <select className="input" value={s.settings.unlockMode} onChange={(e) => s.setSettings({ unlockMode: e.target.value as 'daily' | 'free' })} data-testid="unlock-mode">
              <option value="daily">하루에 한 차시씩 (방학 30일 루틴)</option><option value="free">마치면 바로 다음 차시 열기</option>
            </select></label>
          <label className="field"><span>하루 연습 문제 수 (+ 도전 1문제)</span>
            <select className="input" value={s.settings.problemsPerDay} onChange={(e) => s.setSettings({ problemsPerDay: +e.target.value })}>{[3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}문제</option>)}</select></label>
          <label className="field"><span>학습자 이름</span><input className="input" value={s.name} maxLength={20} onChange={(e) => s.setName(e.target.value)} /></label>
          <div className="field"><span className="small" style={{ fontWeight: 600 }}>PIN</span><button className="btn sm" onClick={() => { s.setSettings({ pinHash: null }); show('PIN이 지워졌어요. 다음에 들어올 때 새로 만들어요.'); }}>PIN 다시 만들기</button></div>
        </div>
        <div className="row" style={{ borderTop: '1px solid var(--line)', paddingTop: 12 }}>
          <button className="btn sm" onClick={() => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([exportData()], { type: 'application/json' })); a.download = `discrete-lab-${todayKey()}.json`; a.click(); }}>⬇ 기록 백업(JSON)</button>
          <button className="btn sm" onClick={() => fileRef.current?.click()}>⬆ 백업 불러오기</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; if (f.size > 5_000_000) return show('파일이 너무 커요.'); show(s.importData(await f.text()) ? '불러왔어요.' : '올바른 백업 파일이 아니에요.'); e.target.value = ''; }} />
          <button className="btn sm danger" onClick={() => { if (confirm('모든 학습 기록을 지울까요? 되돌릴 수 없어요.') && confirm('정말 지울까요? 백업을 먼저 받아 두는 것을 권해요.')) { s.reset(); show('초기화했어요.'); } }}>모든 기록 초기화</button>
        </div>
        <p className="small muted">모든 데이터는 이 브라우저(localStorage)에만 저장돼요. 다른 기기로 옮길 때는 백업 파일을 사용하세요.</p>
      </section>

      <section className="card stack">
        <h2>보호자 가이드</h2>
        <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>
          <li>하루 20~30분: 실험(10분) → 발견 확인 → 문제 5개 → 노트. 실험 단계를 건너뛰지 않도록 격려해 주세요.</li>
          <li>난이도는 자동 조절돼요. 첫 시도에 힌트 없이 두 번 연속 맞히면 오르고, 풀이를 보면 내려가요.</li>
          <li>"맞았니?"보다 "어떤 규칙을 발견했어?", "다른 방법도 있을까?"를 물어봐 주세요. 탐구 노트가 좋은 대화 재료예요.</li>
          <li>문제 만들기에서 아이가 만든 문제를 함께 풀어 보세요. 답이 하나인 문제를 만드는 일은 아주 높은 수준의 사고예요.</li>
        </ul>
      </section>
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
