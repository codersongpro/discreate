import { pp } from './util';
/* 4주차: 그래프 이론 (19~24일) */
import type { Generator, Graph, Visual } from '../../core/types';
import type { Rng } from '../../core/rng';
import {
  randomGraph, degree, isWalk, bfsPath, separatingVertices, allSimplePaths, dijkstra, shortestPath, walkWeight,
  countShortestPaths, canDrawOneStroke, isEulerTrail, findEulerTrail, oddVertices, isProperColoring, findColoring,
  chromaticNumber, isTree, mst, isSpanningTree, LETTERS,
} from '../../core/graph';
import { choiceCheck, makeChoices, fixedChoices, numberCheck, ok, no } from './util';

/** A(입구) ~ Z(목적지) 라벨을 가진 그래프 */
function azGraph(rng: Rng, n: number, extra: number, weights?: [number, number]): Graph {
  const g = randomGraph(rng, { n, extra, weights });
  // 가장 멀리 떨어진 두 점을 A, Z 로
  let best: [number, number, number] = [0, 1, -1];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const d = (bfsPath(g, g.nodes[i].id, g.nodes[j].id)?.length ?? 0) * 100 + Math.abs(g.nodes[i].x - g.nodes[j].x);
    if (d > best[2]) best = [i, j, d];
  }
  const [ai, zi] = g.nodes[best[0]].x < g.nodes[best[1]].x ? [best[0], best[1]] : [best[1], best[0]];
  const inner = LETTERS.slice(1, n - 1);
  const map = new Map<string, string>();
  let k = 0;
  g.nodes.forEach((nd, i) => map.set(nd.id, i === ai ? 'A' : i === zi ? 'Z' : inner[k++]));
  g.nodes.forEach((nd) => (nd.id = map.get(nd.id)!));
  g.edges.forEach((e) => { e.a = map.get(e.a)!; e.b = map.get(e.b)!; });
  g.nodes.sort((a, b) => a.id.localeCompare(b.id));
  return g;
}

/** 안전 통로(차수 2 방들) + 위험 통로 + 바쁜 중앙부를 가진 기지 */
function spiderBase(rng: Rng): { g: Graph; busy: string[] } {
  const k = rng.int(2, 3);
  const flip = rng.chance(0.5);
  const Y = (y: number) => (flip ? 70 - y : y);
  const nodes: Graph['nodes'] = [{ id: 'A', x: 6, y: 35 }, { id: 'Z', x: 94, y: 35 }];
  const top = Array.from({ length: k }, (_, i) => ({ id: `t${i}`, x: 18 + ((i + 1) * 64) / (k + 1), y: Y(rng.int(7, 13)) }));
  const bot = Array.from({ length: k }, (_, i) => ({ id: `b${i}`, x: 18 + ((i + 1) * 64) / (k + 1), y: Y(rng.int(57, 63)) }));
  const mid = [0, 1, 2].map((i) => ({ id: `m${i}`, x: 28 + i * 22 + rng.int(-3, 3), y: Y(35 + rng.int(-4, 4)) }));
  nodes.push(...top, ...bot, ...mid);
  const edges: Graph['edges'] = [];
  const chain = (arr: { id: string }[]) => {
    edges.push({ a: 'A', b: arr[0].id });
    for (let i = 1; i < arr.length; i++) edges.push({ a: arr[i - 1].id, b: arr[i].id });
    edges.push({ a: arr.at(-1)!.id, b: 'Z' });
  };
  chain(top); chain(bot); chain(mid);
  // 위험 통로의 방 하나 이상을 중앙과 이어 바쁘게 만들기
  const cross = rng.sample(bot.map((_, i) => i), rng.int(1, Math.min(2, k)));
  for (const j of cross) {
    const near = mid.reduce((m, x) => (Math.abs(x.x - bot[j].x) < Math.abs(m.x - bot[j].x) ? x : m));
    edges.push({ a: near.id, b: bot[j].id });
  }
  const g: Graph = { nodes, edges };
  // 안쪽 방 이름 섞기
  const inner = nodes.filter((x) => x.id !== 'A' && x.id !== 'Z');
  const names = rng.shuffle(LETTERS.slice(1, inner.length + 1));
  const map = new Map(inner.map((x, i) => [x.id, names[i]]));
  inner.forEach((x) => (x.id = map.get(x.id)!));
  edges.forEach((e) => { e.a = map.get(e.a) ?? e.a; e.b = map.get(e.b) ?? e.b; });
  nodes.sort((a, b) => a.id.localeCompare(b.id));
  const busy = nodes.map((x) => x.id).filter((x) => x !== 'A' && x !== 'Z' && degree(g, x) >= 3);
  return { g, busy };
}

const pathAns = (a: unknown) => (Array.isArray(a) ? (a as string[]) : []);

/* ---------- 19일: 경로와 안전한 길 ---------- */
export const day19: Generator = (level, rng) => {
  for (let t = 0; t < 400; t++) {
    const n = level <= 2 ? 7 : level <= 4 ? 8 : 9;
    const g = azGraph(rng, n, level <= 2 ? 3 : 5);
    const inner = g.nodes.map((x) => x.id).filter((x) => x !== 'A' && x !== 'Z');
    if (level === 1) {
      const p = bfsPath(g, 'A', 'Z')!;
      return {
        title: '입구에서 방까지',
        story: '지하 연구 기지는 방(점)과 통로(선)로 이루어져 있어요.',
        prompt: '입구 A에서 출발해 Z 방까지 가는 길을 점을 차례로 눌러 만들어 보세요.',
        input: { kind: 'path', graph: g, start: 'A', end: 'Z', mode: 'nodes' },
        check: (a) => {
          const s = pathAns(a);
          if (s[0] !== 'A' || s.at(-1) !== 'Z') return no('A에서 시작해 Z에서 끝나야 해요.');
          return isWalk(g, s) ? ok() : no('통로로 이어지지 않은 곳이 있어요.');
        },
        answer: p,
        explain: `예를 들어 ${p.join(' → ')} 처럼 통로로 이어진 점을 따라가면 돼요.`,
        hints: ['A와 이어진 방부터 살펴봐요.', 'Z와 이어진 방이 어디인지 거꾸로 찾아도 좋아요.', `${p.slice(0, 2).join(' → ')} 로 시작할 수 있어요.`],
      };
    }
    if (level === 2) {
      const blocked = rng.sample(inner, 2);
      const p = bfsPath(g, 'A', 'Z', new Set(blocked));
      if (!p || bfsPath(g, 'A', 'Z')!.length === p.length) continue;
      return {
        title: '공사 중인 방 피하기',
        prompt: `방 ${blocked.join(', ')}${pp(String(blocked.join(', ')), '은')} 공사 중이라 지나갈 수 없어요. A에서 Z까지 가는 길을 만드세요.`,
        input: { kind: 'path', graph: g, start: 'A', end: 'Z', mode: 'nodes', blocked },
        check: (a) => {
          const s = pathAns(a);
          if (s[0] !== 'A' || s.at(-1) !== 'Z') return no('A에서 시작해 Z에서 끝나야 해요.');
          if (!isWalk(g, s)) return no('통로로 이어지지 않은 곳이 있어요.');
          if (s.some((x) => blocked.includes(x))) return no('공사 중인 방을 지나갔어요.');
          return ok();
        },
        answer: p,
        explain: `${p.join(' → ')}${pp(p[p.length - 1], '은')} 공사 중인 방을 지나지 않아요.`,
        hints: ['공사 중인 방을 지우고 그래프를 다시 보세요.', '막힌 방 주변을 돌아가는 통로를 찾아요.', `${p.slice(0, 3).join(' → ')} …`],
      };
    }
    // 3~4: 연결된 통로가 3개 이상인 "바쁜 방"을 모두 피하기
    if (level <= 4) {
      const { g: sg, busy } = spiderBase(rng);
      const g = sg;
      const safe = bfsPath(g, 'A', 'Z', new Set(busy));
      if (!safe || busy.length < 2) continue;
      const paths = allSimplePaths(g, 'A', 'Z', 300);
      const goodPaths = rng.shuffle(paths.filter((p) => p.every((x) => !busy.includes(x))));
      const badPaths = rng.shuffle(paths.filter((p) => p.some((x) => busy.includes(x)) && p.length <= 7));
      if (level === 4 && (goodPaths.length < 1 || badPaths.length < 3)) continue;
      const story = '거미가 연구 기지의 방 하나에 몰래 거미줄을 쳤어요. 어느 방인지는 몰라요. 거미는 입구 A와 Z 방에는 가지 않고, 통로가 3개 이상 연결된 "바쁜 방"에만 거미줄을 쳐요.';
      if (level === 3) {
        return {
          title: '거미줄을 피하는 길',
          story,
          prompt: '거미가 어느 바쁜 방에 거미줄을 쳤더라도 안전하게 A에서 Z까지 가는 길을 만드세요.',
          input: { kind: 'path', graph: g, start: 'A', end: 'Z', mode: 'nodes' },
          check: (a) => {
            const s = pathAns(a);
            if (s[0] !== 'A' || s.at(-1) !== 'Z') return no('A에서 시작해 Z에서 끝나야 해요.');
            if (!isWalk(g, s)) return no('통로로 이어지지 않은 곳이 있어요.');
            const hit = s.filter((x) => busy.includes(x));
            return hit.length ? no(`${hit.join(', ')}${pp(String(hit.join(', ')), '은')} 통로가 3개 이상인 바쁜 방이에요.`) : ok();
          },
          answer: safe,
          explain: `바쁜 방: ${busy.join(', ')}. 이 방들을 모두 피하는 길: ${safe.join(' → ')}.`,
          hints: ['먼저 방마다 연결된 통로의 수(차수)를 세어 보세요.', '차수가 3 이상인 방에 ✕ 표시를 해요.', `바쁜 방은 ${busy.join(', ')}이에요.`],
        };
      }
      const opts = [goodPaths[0], ...badPaths.slice(0, 3)].map((p) => p.join(' → '));
      const { options, ids } = makeChoices(rng, [opts[0]], opts.slice(1));
      void inner;
      return {
        title: '안전한 통로 고르기',
        story,
        prompt: '거미가 어느 바쁜 방에 거미줄을 쳤더라도 안전한 길을 고르세요.',
        visual: { kind: 'graph', graph: g },
        input: { kind: 'choice', options },
        check: choiceCheck(ids, () => '그 길에 통로가 3개 이상인 방이 있는지 확인해 보세요.'),
        answer: ids,
        explain: `바쁜 방은 ${busy.join(', ')}. 이 방을 하나도 지나지 않는 길은 ${opts[0]}뿐이에요.`,
        hints: ['방마다 연결된 통로를 세어요.', '선택지의 길마다 바쁜 방이 끼어 있는지 확인해요.', `바쁜 방: ${busy.join(', ')}`],
      };
    }
    // 5: 한 방만 막아도 A-Z가 끊기는 방 (절단점)
    const cut = separatingVertices(g, 'A', 'Z');
    if (cut.length < 1 || cut.length > 3) continue;
    const { options, ids } = fixedChoices(inner, cut);
    return {
      title: '꼭 지나야 하는 방',
      prompt: '어떤 방 하나가 막히면 A에서 Z로 갈 방법이 전혀 없어져요. 그런 방을 모두 고르세요.',
      visual: { kind: 'graph', graph: g },
      input: { kind: 'choice', options, multi: true },
      check: choiceCheck(ids, () => '그 방을 지워도 A에서 Z로 돌아가는 길이 있는지 확인해 보세요.'),
      answer: ids,
      explain: `${cut.join(', ')}: 이 방을 막으면 A와 Z가 둘로 나뉘어요. A에서 Z로 가는 모든 길이 이 방을 지나기 때문이에요.`,
      hints: ['방 하나를 손으로 가리고 A에서 Z로 갈 수 있는지 확인해요.', 'A에서 Z로 가는 서로 다른 길을 여러 개 찾아보세요. 모든 길에 공통으로 있는 방은?', `답은 ${cut.length}개예요.`],
    };
  }
  throw new Error('day19 생성 실패');
};

/* ---------- 20일: 한붓그리기 ---------- */
function eulerGraph(rng: Rng, n: number, extra: number, wantOdd: number): Graph | null {
  for (let t = 0; t < 300; t++) {
    const g = randomGraph(rng, { n, extra });
    const odd = oddVertices(g).length;
    if (odd === wantOdd || (wantOdd === -1 && odd <= 2)) return g;
  }
  return null;
}

export const day20: Generator = (level, rng) => {
  if (level <= 2) {
    const g = eulerGraph(rng, level === 1 ? 5 : 6, level === 1 ? 2 : 4, -1)!;
    const trail = findEulerTrail(g)!;
    const odd = oddVertices(g);
    return {
      title: '한붓그리기',
      story: '연필을 떼지 않고, 같은 선을 두 번 지나지 않고 모든 선을 그리는 것을 한붓그리기라고 해요.',
      prompt: '점을 차례로 눌러 모든 선을 정확히 한 번씩 지나가세요.',
      input: { kind: 'path', graph: g, mode: 'edges' },
      check: (a) => (isEulerTrail(g, pathAns(a)) ? ok() : no(pathAns(a).length - 1 < g.edges.length ? '아직 지나지 않은 선이 있어요.' : '같은 선을 두 번 지났거나 이어지지 않은 곳이 있어요.')),
      answer: trail,
      explain: odd.length ? `차수가 홀수인 점 ${odd.join(', ')} 중 하나에서 시작해 다른 하나에서 끝나야 해요. 예: ${trail.join(' → ')}` : `모든 점의 차수가 짝수라 어디서 시작해도 출발점으로 돌아와요. 예: ${trail.join(' → ')}`,
      hints: ['점마다 차수를 세어 보세요. 홀수인 점은 몇 개인가요?', '차수가 홀수인 점이 있다면, 거기서 시작해야 해요.', `${trail[0]}에서 시작해 보세요.`],
    };
  }
  if (level === 3) {
    const items: { label: string; graph: Graph }[] = [];
    const yes: string[] = [];
    for (let i = 0; i < 4; i++) {
      const want = i < 2 ? rng.pick([0, 2]) : rng.pick([4, 6]);
      const g = eulerGraph(rng, 5, rng.int(2, 5), want) ?? eulerGraph(rng, 5, 3, -1)!;
      items.push({ label: `그림 ${i + 1}`, graph: g });
    }
    const shuffled = rng.shuffle(items).map((it, i) => ({ ...it, label: `그림 ${i + 1}` }));
    shuffled.forEach((it) => { if (canDrawOneStroke(it.graph)) yes.push(it.label); });
    if (!yes.length) return day20(level, rng);
    const options = shuffled.map((it, i) => ({ id: `o${i}`, label: it.label, visual: { kind: 'graph', graph: it.graph } as Visual }));
    const ids = options.filter((o) => yes.includes(o.label)).map((o) => o.id);
    return {
      title: '그릴 수 있는 그림 찾기',
      prompt: '한붓그리기가 가능한 그림을 모두 고르세요.',
      input: { kind: 'choice', options, multi: true },
      check: choiceCheck(ids, () => '그림마다 차수가 홀수인 점의 개수를 세어 보세요.'),
      answer: ids,
      explain: `차수가 홀수인 점이 0개 또는 2개인 그림만 한붓그리기가 돼요: ${yes.join(', ')}.`,
      hints: ['직접 그려 보기 전에 점의 차수를 세어 보세요.', '지나가는 점에서는 들어오고 나가는 선이 짝을 이뤄요.', '홀수 차수 점이 0개 또는 2개여야 해요.'],
    };
  }
  if (level === 4) {
    const g = eulerGraph(rng, 6, 4, 2)!;
    const odd = oddVertices(g);
    const { options, ids } = fixedChoices(g.nodes.map((x) => x.id), odd);
    return {
      title: '어디서 시작할까',
      prompt: '이 그림을 한붓그리기 하려면 어느 점에서 시작해야 할까요? 가능한 시작점을 모두 고르세요.',
      visual: { kind: 'graph', graph: g },
      input: { kind: 'choice', options, multi: true },
      check: choiceCheck(ids),
      answer: ids,
      explain: `차수가 홀수인 점은 ${odd.join(', ')}. 하나에서 시작하면 다른 하나에서 끝나요.`,
      hints: ['점마다 차수를 세요.', '시작점과 끝점만 홀수 차수가 될 수 있어요.', `홀수 차수인 점은 2개예요.`],
    };
  }
  const want = rng.pick([4, 6]);
  const g = eulerGraph(rng, 7, 5, want) ?? eulerGraph(rng, 7, 5, 4)!;
  const k = Math.max(0, (oddVertices(g).length - 2) / 2);
  return {
    title: '선 몇 개를 더하면',
    prompt: '선을 최소 몇 개 더 그리면 이 그림을 한붓그리기 할 수 있을까요? (새 선은 어떤 두 점 사이에도 그릴 수 있어요)',
    visual: { kind: 'graph', graph: g },
    input: { kind: 'number', unit: '개' },
    check: numberCheck(k),
    answer: k,
    explain: `홀수 차수 점이 ${oddVertices(g).length}개예요. 선 하나는 홀수 점 2개를 짝수로 바꿀 수 있어요. 2개까지는 남아도 되니 (${oddVertices(g).length} − 2) ÷ 2 = ${k}개.`,
    hints: ['홀수 차수 점을 모두 찾아 표시해요.', '홀수 점 두 개를 선으로 이으면 둘 다 짝수가 돼요.', '홀수 점이 2개 남을 때까지만 이으면 돼요.'],
  };
};

/* ---------- 21일: 최단 경로 ---------- */
export const day21: Generator = (level, rng) => {
  for (let t = 0; t < 300; t++) {
    const weighted = level >= 3;
    const g = azGraph(rng, level <= 2 ? 7 + level : 7, level <= 2 ? 4 : 5, weighted ? [1, 9] : undefined);
    const best = weighted ? dijkstra(g, 'A').get('Z')! : bfsPath(g, 'A', 'Z')!.length - 1;
    const sp = shortestPath(g, 'A', 'Z')!;
    if (!weighted && best < 3) continue;
    if (level <= 3) {
      return {
        title: weighted ? '가장 가까운 길 (거리)' : '가장 적은 통로',
        story: weighted ? '선 위의 수는 통로의 길이(분)예요.' : '',
        prompt: weighted ? 'A에서 Z까지 걸리는 시간이 가장 짧은 길을 만드세요.' : 'A에서 Z까지 통로를 가장 적게 지나는 길을 만드세요.',
        input: { kind: 'path', graph: g, start: 'A', end: 'Z', mode: 'nodes', weights: weighted },
        check: (a) => {
          const s = pathAns(a);
          if (s[0] !== 'A' || s.at(-1) !== 'Z') return no('A에서 시작해 Z에서 끝나야 해요.');
          if (!isWalk(g, s)) return no('통로로 이어지지 않은 곳이 있어요.');
          const w = weighted ? walkWeight(g, s) : s.length - 1;
          return w === best ? ok() : no(`이 길은 ${w}${weighted ? '분' : '개 통로'}이에요. 더 짧은 길이 있어요.`);
        },
        answer: sp,
        explain: `가장 짧은 길: ${sp.join(' → ')} (${best}${weighted ? '분' : '개 통로'}).`,
        hints: weighted ? ['A에서 가까운 점부터 "A에서 여기까지 최소 몇 분?"을 적어 가요.', '어떤 점의 최소 시간 = 이웃의 최소 시간 + 통로 길이 중 가장 작은 값.', `가장 짧은 시간은 ${best}분이에요.`] : ['A에서 한 걸음에 갈 수 있는 점, 두 걸음에 갈 수 있는 점을 차례로 표시해요.', 'Z에 처음 닿는 걸음 수가 답이에요.', `통로 ${best}개면 충분해요.`],
      };
    }
    if (level === 4) {
      return {
        title: '최단 시간 계산',
        story: '선 위의 수는 통로의 길이(분)예요.',
        prompt: 'A에서 Z까지 가장 빨리 가면 몇 분 걸릴까요?',
        visual: { kind: 'graph', graph: g, weights: true },
        input: { kind: 'number', unit: '분' },
        check: numberCheck(best),
        answer: best,
        explain: `${sp.join(' → ')} = ${best}분. 점마다 "A에서 최소 몇 분"을 적어 가면(다익스트라 방법) 빠짐없이 찾을 수 있어요.`,
        hints: ['A는 0분. A의 이웃은 통로 길이만큼이에요.', '아직 확정 안 된 점 중 가장 작은 값부터 확정해요.', '확정된 점을 거쳐 더 빨라지는 이웃이 있으면 값을 고쳐요.'],
      };
    }
    const cnt = countShortestPaths(g, 'A', 'Z');
    if (cnt < 2) {
      // 동점 경로를 만들기 위해 가중치를 작게 해서 다시 시도
      const g2 = azGraph(rng, 7, 6, [1, 3]);
      const c2 = countShortestPaths(g2, 'A', 'Z');
      if (c2 < 2) continue;
      const b2 = dijkstra(g2, 'A').get('Z')!;
      return shortestCountProblem(g2, b2, c2);
    }
    return shortestCountProblem(g, best, cnt);
  }
  throw new Error('day21 생성 실패');
};

function shortestCountProblem(g: Graph, best: number, cnt: number) {
  const all = allSimplePaths(g, 'A', 'Z', 500).filter((p) => walkWeight(g, p) === best);
  return {
    title: '최단 경로는 몇 개?',
    story: '선 위의 수는 통로의 길이(분)예요.',
    prompt: `A에서 Z까지 가장 짧은 시간은 ${best}분이에요. 그렇게 갈 수 있는 서로 다른 길은 몇 가지일까요?`,
    visual: { kind: 'graph', graph: g, weights: true } as Visual,
    input: { kind: 'number' as const, unit: '가지' },
    check: numberCheck(cnt),
    answer: cnt,
    explain: `${best}분짜리 길: ${all.map((p) => p.join('→')).join(' / ')} → ${cnt}가지.`,
    hints: ['먼저 점마다 A에서의 최단 시간을 적어요.', '최단 시간에 맞게 이어지는 통로만 남겨 보세요.', '각 점까지 최단으로 오는 방법 수 = 그 점으로 최단으로 이어지는 이웃들의 방법 수 합.'] as [string, string, string],
  };
}

/* ---------- 22일: 그래프 색칠 ---------- */
export const day22: Generator = (level, rng) => {
  const n = level <= 2 ? 5 : level === 3 ? 7 : 6;
  const g = randomGraph(rng, { n, extra: level === 1 ? 2 : rng.int(3, 6) });
  const chi = chromaticNumber(g);
  if (chi < 2) return day22(level, rng);
  if (level <= 3) {
    const k = level === 1 ? Math.max(3, chi) : chi;
    return {
      title: level === 3 ? '지도 색칠' : '이웃은 다른 색',
      story: level === 3 ? '점은 나라, 선은 국경을 맞댄 두 나라예요. 이웃 나라는 다른 색이어야 해요.' : '선으로 이어진 두 점은 서로 다른 색이어야 해요.',
      prompt: `${k}가지 색만 써서 모든 점을 칠하세요. (점을 누를 때마다 색이 바뀌어요)`,
      input: { kind: 'color', graph: g, colors: k },
      check: (a) => {
        const col = (a ?? {}) as Record<string, number>;
        const missing = g.nodes.filter((x) => col[x.id] === undefined).length;
        if (missing) return no(`아직 칠하지 않은 점이 ${missing}개 있어요.`);
        const bad = g.edges.filter((e) => col[e.a] === col[e.b]).length;
        return isProperColoring(g, col, k) ? ok() : no(`같은 색끼리 이어진 선이 ${bad}개 있어요.`);
      },
      answer: findColoring(g, k)!,
      explain: `이웃끼리 다른 색이 되게 ${k}가지 색으로 칠할 수 있어요. 이 그래프는 최소 ${chi}가지 색이 필요해요.`,
      hints: ['이웃이 가장 많은 점부터 칠하세요.', '세 점이 서로 모두 이어진 삼각형이 있다면 그 셋은 모두 달라야 해요.', '한 점의 색을 정하면 그 이웃의 후보가 줄어들어요.'],
    };
  }
  const schedule = level === 5;
  return {
    title: schedule ? '동아리 시간표' : '최소 색의 수',
    story: schedule ? `점은 동아리, 선은 "같은 학생이 둘 다 하는 동아리"예요. 이어진 동아리는 같은 시간에 열 수 없어요.` : '',
    prompt: schedule ? '모든 동아리를 열려면 시간대가 최소 몇 개 필요할까요?' : '이웃한 점이 다른 색이 되도록 칠하려면 최소 몇 가지 색이 필요할까요?',
    visual: { kind: 'graph', graph: g },
    input: { kind: 'number', unit: schedule ? '개' : '가지' },
    check: numberCheck(chi, (x) => (x > chi ? '그 수로도 되지만, 더 적게도 가능해요.' : '그 수로는 어딘가에서 이웃이 같은 색이 돼요.')),
    answer: chi,
    explain: `${chi}가지면 충분하고(직접 칠해 보면 돼요), ${chi - 1}가지로는 ${chi === 3 ? '삼각형(또는 홀수 고리)' : chi === 4 ? '서로 모두 이어진 네 점 같은 구조' : '선 하나'} 때문에 불가능해요. 색칠 = 시간표 = 충돌 없는 묶음 나누기!`,
    hints: ['직접 칠해 보며 몇 가지가 필요한지 확인해요.', '서로 모두 이어진 점 무리(삼각형 등)를 찾아요. 그 개수보다 적은 색은 불가능해요.', '홀수 개 점으로 된 고리도 2가지 색으로는 안 돼요.'],
  };
};

/* ---------- 23일: 나무(트리) ---------- */
export const day23: Generator = (level, rng) => {
  if (level === 1) {
    const items: { label: string; graph: Graph }[] = [];
    const tree = randomGraph(rng, { n: 6, extra: 0 });
    items.push({ label: 'T', graph: tree });
    for (let i = 0; i < 3; i++) {
      const g = randomGraph(rng, { n: 6, extra: rng.int(1, 3) });
      if (i === 2) g.edges.splice(rng.int(0, g.edges.length - 1), 1); // 끊어진 그래프가 될 수 있음
      if (isTree(g)) { i--; continue; }
      items.push({ label: `x${i}`, graph: g });
    }
    const sh = rng.shuffle(items);
    const options = sh.map((it, i) => ({ id: `o${i}`, label: `그림 ${i + 1}`, visual: { kind: 'graph', graph: it.graph } as Visual }));
    const ids = options.filter((_, i) => sh[i].label === 'T').map((o) => o.id);
    return {
      title: '나무 찾기',
      story: '모든 점이 이어져 있고, 돌아오는 고리(사이클)가 없는 그래프를 "나무(트리)"라고 해요.',
      prompt: '나무인 그래프를 고르세요.',
      input: { kind: 'choice', options },
      check: choiceCheck(ids, () => '그 그림에 고리가 있거나 떨어진 점이 있지 않나요?'),
      answer: ids,
      explain: '나무는 모두 이어져 있으면서 고리가 없어요. 그래서 두 점 사이의 길이 딱 하나예요.',
      hints: ['고리(한 바퀴 돌아 제자리로 오는 길)가 있는지 찾아보세요.', '모든 점이 하나로 이어져 있는지도 확인해요.', '점 6개짜리 나무의 선은 5개예요.'],
    };
  }
  if (level === 2) {
    const n = rng.int(7, 30);
    return {
      title: '나무의 선',
      prompt: `점이 ${n}개인 나무(트리)에는 선이 몇 개 있을까요?`,
      input: { kind: 'number', unit: '개' },
      check: numberCheck(n - 1),
      answer: n - 1,
      explain: `점 하나에서 시작해 새 점을 붙일 때마다 선이 하나씩 생겨요 → 선 = 점 − 1 = ${n - 1}개.`,
      hints: ['점 2개, 3개, 4개짜리 나무를 그려 보세요.', '새 점을 붙이려면 선이 몇 개 필요할까요?', '선의 수 = 점의 수 − 1'],
    };
  }
  if (level <= 4) {
    // 결정 나무로 분류하기
    const QS = [
      { q: '날개가 있나요?', f: (x: number[]) => x[0] === 1 },
      { q: '다리가 4개인가요?', f: (x: number[]) => x[1] === 1 },
      { q: '물에서 사나요?', f: (x: number[]) => x[2] === 1 },
    ];
    const order = rng.shuffle([0, 1, 2]);
    const leaves = ['상자 1', '상자 2', '상자 3', '상자 4'];
    const [q0, q1, q2] = order.map((i) => QS[i]);
    const tree = { q: q0.q, yes: { q: q1.q, yes: { leaf: leaves[0] }, no: { leaf: leaves[1] } }, no: { q: q2.q, yes: { leaf: leaves[2] }, no: { leaf: leaves[3] } } };
    const classify = (x: number[]) => (q0.f(x) ? (q1.f(x) ? leaves[0] : leaves[1]) : q2.f(x) ? leaves[2] : leaves[3]);
    const NAMES = ['참새', '개구리', '고양이', '돌고래', '오리', '말', '물개', '박쥐'];
    const props: Record<string, number[]> = { 참새: [1, 0, 0], 개구리: [0, 1, 1], 고양이: [0, 1, 0], 돌고래: [0, 0, 1], 오리: [1, 0, 1], 말: [0, 1, 0], 물개: [0, 0, 1], 박쥐: [1, 0, 0] };
    const desc = (n: string) => `${n}(날개 ${props[n][0] ? 'O' : 'X'}, 다리 4개 ${props[n][1] ? 'O' : 'X'}, 물 ${props[n][2] ? 'O' : 'X'})`;
    if (level === 3) {
      const a = rng.pick(NAMES);
      const { options, ids } = fixedChoices(leaves, [classify(props[a])]);
      return {
        title: '분류 나무',
        story: '질문 나무는 위에서부터 예/아니오로 따라 내려가며 물건을 나눠요.',
        prompt: `${desc(a)}${pp(String(desc(a)), '은')} 어느 상자로 갈까요?`,
        visual: { kind: 'tree', tree },
        input: { kind: 'choice', options },
        check: choiceCheck(ids),
        answer: ids,
        explain: `맨 위 질문부터 차례로 답하면 ${classify(props[a])}에 도착해요.`,
        hints: ['맨 위 질문부터 시작해요.', '"예"면 왼쪽, "아니오"면 오른쪽 가지로 내려가요.', `첫 질문 "${q0.q}"의 답은 ${q0.f(props[a]) ? '예' : '아니오'}예요.`],
      };
    }
    const ani = rng.sample(NAMES, 5);
    const expected = Object.fromEntries(ani.map((a) => [a, classify(props[a])]));
    return {
      title: '분류 나무로 나누기',
      prompt: '동물들을 질문 나무에 따라 상자에 넣으세요.',
      visual: { kind: 'tree', tree },
      input: { kind: 'assign', items: ani.map((a) => ({ id: a, label: desc(a) })), bins: leaves.map((l) => ({ id: l, label: l })) },
      check: (a) => {
        const r = (a ?? {}) as Record<string, string>;
        const wrong = ani.filter((x) => r[x] !== expected[x]);
        return wrong.length === 0 ? ok() : no(`${wrong.length}마리가 잘못된 상자에 있어요.`);
      },
      answer: expected,
      explain: ani.map((a) => `${a} → ${expected[a]}`).join(', '),
      hints: ['동물마다 맨 위 질문부터 따라가요.', '질문 하나에 답할 때마다 갈 수 있는 상자가 절반으로 줄어요.', `${ani[0]}${pp(String(ani[0]), '은')} ${expected[ani[0]]}.`],
    };
  }
  const n = rng.int(5, 64);
  const k = Math.ceil(Math.log2(n));
  return {
    title: '스무고개의 비밀',
    prompt: `카드 ${n}장 중 하나를 친구가 몰래 골랐어요. "예/아니오" 질문만 할 수 있을 때, 어떤 카드든 반드시 맞히려면 질문이 최소 몇 개 필요할까요?`,
    input: { kind: 'number', unit: '개' },
    check: numberCheck(k),
    answer: k,
    explain: `질문 하나마다 후보를 절반으로 나눌 수 있어요. 질문 ${k}개로는 2^${k} = ${2 ** k}장까지, ${k - 1}개로는 ${2 ** (k - 1)}장까지만 구별돼요. 질문 나무의 잎이 ${n}개 이상이어야 하니까요.`,
    hints: ['질문 1개로 몇 장까지 구별할 수 있나요? 2개라면?', '질문이 하나 늘 때마다 구별할 수 있는 수가 2배가 돼요.', `2를 몇 번 곱해야 ${n} 이상이 될까요?`],
  };
};

/* ---------- 24일: 최소 연결 비용 ---------- */
export const day24: Generator = (level, rng) => {
  const n = level + 3;
  const g = randomGraph(rng, { n, extra: Math.min(level + 1, 5), weights: [1, 9] });
  const m = mst(g);
  if (level <= 4) {
    return {
      title: '마을 잇기',
      story: '눈 덮인 마을(점)들을 썰매 길(선)로 이어야 해요. 선 위의 수는 길을 닦는 비용이에요.',
      prompt: '모든 마을이 서로 오갈 수 있도록, 비용이 가장 적게 드는 길들을 고르세요.',
      input: { kind: 'edges', graph: g, weights: true },
      check: (a) => {
        const idx = [...new Set(Array.isArray(a) ? (a as number[]) : [])];
        const sub = { ...g, edges: idx.map((i) => g.edges[i]) };
        const cost = idx.reduce((s, i) => s + (g.edges[i].w ?? 1), 0);
        if (!g.nodes.every((x) => bfsPath(sub, g.nodes[0].id, x.id))) return no('아직 이어지지 않은 마을이 있어요.');
        if (!isSpanningTree(g, idx)) return no(`모두 이어졌어요! 그런데 고리가 있어요. 빼도 되는 길이 있어요. (지금 비용 ${cost})`);
        return cost === m.weight ? ok() : no(`모두 이어졌어요. 비용 ${cost} — 더 싸게 만들 수 있어요.`);
      },
      answer: m.edges,
      explain: `가장 싼 길부터 고르되, 고리를 만드는 길은 건너뛰어요(크러스컬 방법). 최소 비용은 ${m.weight}이고 길은 ${n - 1}개예요 — 결과는 나무!`,
      hints: ['가장 싼 길부터 차례로 골라 보세요.', '이미 이어진 두 마을을 또 잇는 길(고리를 만드는 길)은 필요 없어요.', `마을이 ${n}개이니 길은 ${n - 1}개면 충분해요.`],
    };
  }
  return {
    title: '최소 비용 계산',
    story: '선 위의 수는 길을 닦는 비용이에요.',
    prompt: '모든 마을을 잇는 데 필요한 최소 비용은 얼마일까요?',
    visual: { kind: 'graph', graph: g, weights: true },
    input: { kind: 'number' },
    check: numberCheck(m.weight),
    answer: m.weight,
    explain: `싼 길부터 고리를 피해 고르면: ${m.edges.map((i) => `${g.edges[i].a}-${g.edges[i].b}(${g.edges[i].w})`).join(', ')} → ${m.weight}.`,
    hints: ['비용 순서대로 길을 나열해요.', '고리를 만드는 길은 건너뛰어요.', `길은 정확히 ${n - 1}개를 고르게 돼요.`],
  };
};

