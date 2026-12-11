/* 탐구 노트: 차시별 노트 + 자유 노트 (쓰기·수정·삭제·내려받기·인쇄) */
import { useState } from 'react';
import { useStore } from '../store/useStore';
import { DAYS } from '../content/curriculum';

function download(name: string, text: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function Notes() {
  const notes = useStore((s) => s.notes);
  const setNote = useStore((s) => s.setNote);
  const free = useStore((s) => s.freeNotes);
  const save = useStore((s) => s.saveFreeNote);
  const del = useStore((s) => s.deleteFreeNote);
  const days = useStore((s) => s.days);
  const name = useStore((s) => s.name);
  const [edit, setEdit] = useState<{ id: string; title: string; body: string } | null>(null);
  const dayList = DAYS.filter((d) => notes[d.day] || days[d.day]?.completedAt);
  const exportAll = () => {
    const parts = [`${name}의 Discrete Lab 탐구 노트`, '', ...dayList.map((d) => `■ ${d.day}일차 ${d.title}\n질문: ${d.extend}\n${notes[d.day] || '(비어 있음)'}\n`), '■ 자유 노트', ...free.map((n) => `· ${n.title}\n${n.body}\n`)];
    download('탐구노트.txt', parts.join('\n'));
  };
  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="spread"><div><div className="eyebrow">자기 주도 탐구</div><h1>탐구 노트</h1></div>
        <div className="row no-print"><button className="btn sm" onClick={exportAll}>📄 내려받기(.txt)</button><button className="btn sm" onClick={() => window.print()}>🖨 인쇄</button></div></div>

      <section className="card stack">
        <div className="spread"><h2 style={{ margin: 0 }}>나의 발견·질문 노트</h2><button className="btn sm primary no-print" data-testid="new-note" onClick={() => setEdit({ id: String(Date.now()), title: '', body: '' })}>+ 새 노트</button></div>
        {edit && (
          <div className="stack callout">
            <input className="input" placeholder="제목 (예: 홀짝이 또 나왔다!)" value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} aria-label="노트 제목" />
            <textarea className="input" placeholder="궁금한 것, 발견한 규칙, 내가 만든 예…" value={edit.body} onChange={(e) => setEdit({ ...edit, body: e.target.value })} aria-label="노트 내용" />
            <div className="row"><button className="btn primary sm" disabled={!edit.title.trim() && !edit.body.trim()} onClick={() => { save({ ...edit, title: edit.title.trim() || '제목 없음', ts: Date.now() }); setEdit(null); }} data-testid="save-note">저장</button><button className="btn sm ghost" onClick={() => setEdit(null)}>취소</button></div>
          </div>
        )}
        {free.length === 0 && !edit && <p className="muted">아직 노트가 없어요. 실험하다가 떠오른 질문을 적어 보세요.</p>}
        {free.map((n) => (
          <div key={n.id} className="card tight">
            <div className="spread"><b>{n.title}</b><span className="small muted">{new Date(n.ts).toLocaleDateString('ko-KR')}</span></div>
            <p className="pre" style={{ margin: '6px 0' }}>{n.body}</p>
            <div className="row no-print"><button className="btn sm" onClick={() => setEdit(n)}>수정</button><button className="btn sm danger" onClick={() => confirm('이 노트를 지울까요?') && del(n.id)}>삭제</button></div>
          </div>
        ))}
      </section>

      <section className="card stack">
        <h2 style={{ margin: 0 }}>차시별 탐구 노트</h2>
        {dayList.length === 0 && <p className="muted">차시를 마치면 여기에 그날의 노트가 모여요.</p>}
        {dayList.map((d) => (
          <div key={d.day} className="stack" style={{ borderTop: '1px solid var(--line)', paddingTop: 12 }}>
            <div className="eyebrow">{d.day}일차 · {d.title}</div>
            <p className="small muted" style={{ margin: 0 }}>{d.extend}</p>
            <textarea className="input" value={notes[d.day] ?? ''} onChange={(e) => setNote(d.day, e.target.value)} aria-label={`${d.day}일차 노트`} style={{ minHeight: 90 }} />
          </div>
        ))}
      </section>
    </div>
  );
}
