/* 학습 기록 저장소 — 브라우저 localStorage 에만 저장 (서버 전송 없음) */
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Level, Strand } from '../core/types';
import { nextStrandState, starsFor, todayKey, type Outcome, type StrandState } from '../engine/adaptive';

export interface Attempt {
  ts: number; day: number; strand: Strand; level: Level; seed: number; title: string;
  correct: boolean; tries: number; hints: number; revealed: boolean; ms: number; stars: number; practice: boolean;
}
export interface SessionProblem { seed: number; level: Level; done?: boolean; stars?: number; challenge?: boolean }
export interface DayProgress {
  step: number; // 0 질문·실험 1 발견 확인 2 문제 3 정리
  explored: boolean;
  insight?: { picked: number; correct: boolean };
  problems: SessionProblem[];
  completedAt?: string;
  startedAt?: string;
  ms: number;
}
export interface FreeNote { id: string; title: string; body: string; ts: number }
export interface MadeProblem { id: string; kind: 'graph' | 'knights' | 'text'; title: string; data: unknown; ts: number }

export const ALL_STRANDS: Strand[] = ['sets', 'logic', 'counting', 'reasoning', 'graphs', 'algorithms'];
const initialStrands = () => Object.fromEntries(ALL_STRANDS.map((s) => [s, { level: 2, streak: 0 }])) as Record<Strand, StrandState>;

export interface LabState {
  name: string;
  strands: Record<Strand, StrandState>;
  diagnosticDone: boolean;
  days: Record<number, DayProgress>;
  attempts: Attempt[];
  notes: Record<number, string>;
  freeNotes: FreeNote[];
  made: MadeProblem[];
  settings: { unlockMode: 'daily' | 'free'; pinHash: string | null; problemsPerDay: number };
  activity: Record<string, number>; // 날짜 → 학습 시간(ms)

  setName(name: string): void;
  getDay(day: number): DayProgress;
  updateDay(day: number, patch: Partial<DayProgress>): void;
  record(a: Omit<Attempt, 'ts' | 'stars'>, o: Outcome): number;
  addTime(day: number, ms: number): void;
  setNote(day: number, text: string): void;
  saveFreeNote(n: FreeNote): void;
  deleteFreeNote(id: string): void;
  saveMade(p: MadeProblem): void;
  deleteMade(id: string): void;
  finishDiagnostic(levels: Partial<Record<Strand, Level>>): void;
  setSettings(p: Partial<LabState['settings']>): void;
  importData(json: string): boolean;
  reset(): void;
}

const emptyDay = (): DayProgress => ({ step: 0, explored: false, problems: [], ms: 0 });

const initial = {
  name: '',
  strands: initialStrands(),
  diagnosticDone: false,
  days: {} as Record<number, DayProgress>,
  attempts: [] as Attempt[],
  notes: {} as Record<number, string>,
  freeNotes: [] as FreeNote[],
  made: [] as MadeProblem[],
  settings: { unlockMode: 'daily' as const, pinHash: null, problemsPerDay: 4 },
  activity: {} as Record<string, number>,
};

export const useStore = create<LabState>()(
  persist(
    (set, get) => ({
      ...initial,
      setName: (name) => set({ name: name.slice(0, 20) }),
      getDay: (day) => get().days[day] ?? emptyDay(),
      updateDay: (day, patch) => set((s) => ({ days: { ...s.days, [day]: { ...(s.days[day] ?? emptyDay()), ...patch } } })),
      record: (a, o) => {
        const stars = starsFor(o);
        set((s) => ({
          attempts: [...s.attempts, { ...a, ts: Date.now(), stars }].slice(-2000),
          strands: { ...s.strands, [a.strand]: nextStrandState(s.strands[a.strand], o) },
        }));
        return stars;
      },
      addTime: (day, ms) => set((s) => {
        const k = todayKey();
        const d = s.days[day] ?? emptyDay();
        return { activity: { ...s.activity, [k]: (s.activity[k] ?? 0) + ms }, days: day > 0 ? { ...s.days, [day]: { ...d, ms: d.ms + ms } } : s.days };
      }),
      setNote: (day, text) => set((s) => ({ notes: { ...s.notes, [day]: text.slice(0, 4000) } })),
      saveFreeNote: (n) => set((s) => ({ freeNotes: [{ ...n, title: n.title.slice(0, 60), body: n.body.slice(0, 4000) }, ...s.freeNotes.filter((x) => x.id !== n.id)] })),
      deleteFreeNote: (id) => set((s) => ({ freeNotes: s.freeNotes.filter((x) => x.id !== id) })),
      saveMade: (p) => set((s) => ({ made: [p, ...s.made.filter((x) => x.id !== p.id)].slice(0, 100) })),
      deleteMade: (id) => set((s) => ({ made: s.made.filter((x) => x.id !== id) })),
      finishDiagnostic: (levels) => set((s) => ({
        diagnosticDone: true,
        strands: Object.fromEntries(ALL_STRANDS.map((k) => [k, { level: levels[k] ?? s.strands[k].level, streak: 0 }])) as Record<Strand, StrandState>,
      })),
      setSettings: (p) => set((s) => ({ settings: { ...s.settings, ...p } })),
      importData: (json) => {
        try {
          const d = JSON.parse(json);
          if (!d || typeof d !== 'object' || !d.strands || !d.days) return false;
          const pick = <K extends keyof typeof initial>(k: K) => (d[k] !== undefined ? d[k] : initial[k]);
          set({
            name: String(pick('name')).slice(0, 20), strands: pick('strands'), diagnosticDone: !!pick('diagnosticDone'), days: pick('days'),
            attempts: Array.isArray(d.attempts) ? d.attempts : [], notes: pick('notes'), freeNotes: Array.isArray(d.freeNotes) ? d.freeNotes : [],
            made: Array.isArray(d.made) ? d.made : [], settings: { ...initial.settings, ...pick('settings') }, activity: pick('activity'),
          });
          return true;
        } catch { return false; }
      },
      reset: () => set({ ...initial, strands: initialStrands() }),
    }),
    { name: 'discrete-lab-v1', version: 1, storage: createJSONStorage(() => localStorage) },
  ),
);

export function exportData(): string {
  const { name, strands, diagnosticDone, days, attempts, notes, freeNotes, made, settings, activity } = useStore.getState();
  return JSON.stringify({ app: 'discrete-lab', version: 1, exportedAt: new Date().toISOString(), name, strands, diagnosticDone, days, attempts, notes, freeNotes, made, settings, activity }, null, 2);
}

/** 보호자 PIN: SHA-256 해시만 저장 (아이가 실수로 들어가지 않게 막는 용도이며 보안 장치는 아님) */
export async function hashPin(pin: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`discrete-lab:${pin}`));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
