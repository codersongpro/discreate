/* 학생이 만든 문제 → 풀 수 있는 문제로 변환 (정답은 앱이 수학적으로 계산) */
import type { Graph, ProblemBody } from '../core/types';
import type { MadeProblem } from '../store/useStore';
import { dijkstra, shortestPath, isWalk, walkWeight, canDrawOneStroke, oddVertices, chromaticNumber, connected } from '../core/graph';
import { solveKnights, showClaim, KNIGHT_NAMES, type Claim } from '../core/logic';
import { choiceCheck, fixedChoices, numberCheck, recordCheck, ok, no, pp } from './gen/util';

export interface GraphMade { graph: Graph; question: 'shortest' | 'euler' | 'color'; start: string; end: string }
export interface KnightsMade { n: number; claims: Claim[] }
export interface TextMade { question: string; answer: number; hint: string }

export function analyzeGraph(m: GraphMade): { ok: boolean; msg: string; answerText?: string } {
  const g = m.graph;
  if (g.nodes.length < 3) return { ok: false, msg: '점이 3개 이상 필요해요.' };
  if (g.edges.length < 2) return { ok: false, msg: '선을 2개 이상 그려 주세요.' };
  if (m.question === 'shortest') {
    if (!m.start || !m.end || m.start === m.end) return { ok: false, msg: '출발점과 도착점을 서로 다르게 정해 주세요.' };
    if (!connected(g, m.start, m.end)) return { ok: false, msg: `${m.start}에서 ${m.end}로 가는 길이 없어요.` };
    const d = dijkstra(g, m.start).get(m.end)!;
    return { ok: true, msg: '좋은 문제예요!', answerText: `가장 짧은 거리 ${d} (예: ${shortestPath(g, m.start, m.end)!.join('→')})` };
  }
  if (m.question === 'euler') return { ok: true, msg: '좋은 문제예요!', answerText: `차수가 홀수인 점 ${oddVertices(g).length}개, 한붓그리기 ${canDrawOneStroke(g) ? '돼요' : '안 돼요'}` };
  return { ok: true, msg: '좋은 문제예요!', answerText: `적어도 ${chromaticNumber(g)}가지 색` };
}

export function buildMade(p: MadeProblem): ProblemBody {
  if (p.kind === 'graph') {
    const m = p.data as GraphMade;
    const g = m.graph;
    const weighted = g.edges.some((e) => (e.w ?? 1) !== 1);
    if (m.question === 'shortest') {
      const best = dijkstra(g, m.start).get(m.end)!;
      return {
        title: p.title, prompt: `${m.start}에서 ${m.end}까지 ${weighted ? '거리의 합이' : '지나는 선이'} 가장 작은 길을 만드세요.`,
        input: { kind: 'path', graph: g, start: m.start, end: m.end, mode: 'nodes', weights: weighted },
        check: (a) => { const s = (a as string[]) ?? []; if (s[0] !== m.start || s.at(-1) !== m.end || !isWalk(g, s)) return no('출발점에서 도착점까지 이어진 길을 만들어 주세요.'); return walkWeight(g, s) === best ? ok() : no('더 짧은 길이 있어요.'); },
        answer: shortestPath(g, m.start, m.end)!, explain: `가장 짧은 거리는 ${best}예요.`,
        hints: ['출발점에서 가까운 점부터 거리를 적어 보세요.', '어떤 점까지 가장 짧은 거리는 "이웃까지 가장 짧은 거리 + 선의 길이" 중 가장 작은 값이에요.', `가장 짧은 거리는 ${best}예요.`],
      };
    }
    if (m.question === 'euler') {
      const can = canDrawOneStroke(g);
      const { options, ids } = fixedChoices(['그릴 수 있다', '그릴 수 없다'], [can ? '그릴 수 있다' : '그릴 수 없다']);
      return {
        title: p.title, prompt: '이 그림을 한붓에 그릴 수 있을까요?', visual: { kind: 'graph', graph: g },
        input: { kind: 'choice', options }, check: choiceCheck(ids), answer: ids,
        explain: `차수가 홀수인 점이 ${oddVertices(g).length}개라서 ${can ? '한붓에 그릴 수 있어요' : '한붓에 그릴 수 없어요'}.`,
        hints: ['점마다 차수를 세어 보세요.', '차수가 홀수인 점이 몇 개인지 세어 보세요.', '그런 점이 0개나 2개면 한붓에 그릴 수 있어요.'],
      };
    }
    const chi = chromaticNumber(g);
    return {
      title: p.title, prompt: '이웃한 점끼리 색이 다르게 칠하려면 적어도 몇 가지 색이 필요할까요?', visual: { kind: 'graph', graph: g },
      input: { kind: 'number', unit: '가지' }, check: numberCheck(chi), answer: chi, explain: `적어도 ${chi}가지 색이 필요해요.`,
      hints: ['직접 칠해 보세요.', '서로 모두 이어진 점들을 찾아보세요.', `${chi - 1}가지로는 부족해요.`],
    };
  }
  if (p.kind === 'knights') {
    const m = p.data as KnightsMade;
    const names = KNIGHT_NAMES.slice(0, m.n);
    const sol = solveKnights(m.n, m.claims)[0];
    const expected = Object.fromEntries(names.map((nm, i) => [nm, sol[i] ? 'knight' : 'knave']));
    return {
      title: p.title, story: '기사는 늘 참말만 하고, 거짓말쟁이는 늘 거짓말만 해요.', prompt: '각 주민이 누구인지 밝혀 보세요.',
      visual: { kind: 'statements', lines: m.claims.map((c, i) => ({ who: names[i], text: showClaim(c, names, i) })) },
      input: { kind: 'assign', items: names.map((nm) => ({ id: nm, label: nm })), bins: [{ id: 'knight', label: '기사' }, { id: 'knave', label: '거짓말쟁이' }] },
      check: recordCheck(expected, '주민'), answer: expected, explain: names.map((nm, i) => `${nm}=${sol[i] ? '기사' : '거짓말쟁이'}`).join(', '),
      hints: [`${names[0]}${pp(names[0], '이')} 기사라고 가정해 보세요.`, '모순이 생기면 가정을 바꿔요.', `${names[0]}${pp(names[0], '은')} ${sol[0] ? '기사' : '거짓말쟁이'}예요.`],
    };
  }
  const m = p.data as TextMade;
  return {
    title: p.title, prompt: m.question, input: { kind: 'number' }, check: numberCheck(m.answer), answer: m.answer,
    explain: `만든 사람이 정한 답은 ${m.answer}이에요.`, hints: [m.hint || '문제를 그림으로 그려 보세요.', '작은 경우부터 차례로 세어 보세요.', '빠뜨린 경우가 없는지 확인해 보세요.'],
  };
}
