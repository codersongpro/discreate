import { pp, josa } from './util';
/* 2주차: 논리 심화, 자료 다루기, 세기의 원리 (7~12일) */
import type { Generator } from '../../core/types';
import { V, NOT, IMP, evalExpr, truthRows, solveKnights, showClaim, KNIGHT_NAMES, type Claim, type Expr } from '../../core/logic';
import { permutations } from '../../core/combinatorics';
import { choiceCheck, makeChoices, fixedChoices, numberCheck, recordCheck, ok, no } from './util';

/* ---------- 7일: 만약 ~이면 ---------- */
const PROMISES: [string, string, string, string][] = [
  // [P, Q, not P, not Q]
  ['비가 온다', '우산을 쓴다', '비가 안 온다', '우산을 안 쓴다'],
  ['숙제를 끝낸다', '게임을 한다', '숙제를 못 끝낸다', '게임을 안 한다'],
  ['버튼을 누른다', '문이 열린다', '버튼을 안 누른다', '문이 안 열린다'],
  ['로봇 배터리가 부족하다', '충전소로 간다', '배터리가 충분하다', '충전소로 가지 않는다'],
];
const CARD_SETS: [string, string, string, string, string, string][] = [
  // 규칙 앞면 P, 뒷면 Q; 보이는 면: P, notP, Q, notQ
  ['빨간색', '별', '빨간색', '파란색', '★ 별', '● 달', ],
  ['짝수', '동그라미', '4', '7', '○ 동그라미', '△ 세모'],
  ['고양이 그림', '초록 테두리', '고양이', '강아지', '초록 테두리', '노란 테두리'],
];

export const day7: Generator = (level, rng) => {
  const [P, Q, nP, nQ] = rng.pick(PROMISES);
  const rule = `"${P}면, ${Q}."`;
  const cases: [string, boolean][] = [
    [`${P}, ${Q}`, true], [`${P}, ${nQ}`, false], [`${nP}, ${Q}`, true], [`${nP}, ${nQ}`, true],
  ];
  if (level <= 2) {
    const multi = level === 2;
    const correct = cases.filter(([, k]) => (multi ? k : !k)).map(([c]) => c);
    const { options, ids } = makeChoices(rng, correct, cases.map(([c]) => c));
    return {
      title: '약속을 어긴 때',
      story: `약속: ${rule}`,
      prompt: multi ? '약속을 지킨 경우를 모두 고르세요.' : '약속을 어긴 경우는 어느 것일까요?',
      input: { kind: 'choice', options, multi },
      check: choiceCheck(ids, () => `"${P}"가 아닐 때는 약속과 상관이 없어요.`),
      answer: ids,
      explain: `"P면 Q"라는 약속은 P인데 Q가 아닐 때만 깨져요. "${nP}"일 때는 무엇을 해도 약속을 어긴 게 아니에요.`,
      hints: ['약속이 언제, 무엇을 하라고 했는지 살펴보세요.', `"${nP}"일 때도 약속을 어길 수 있을까요?`, `약속을 어긴 경우는 딱 하나, "${P}, ${nQ}"예요.`],
    };
  }
  if (level === 3) {
    const [front, back, sP, snP, sQ, snQ] = rng.pick(CARD_SETS);
    const faces = rng.shuffle([sP, snP, sQ, snQ]);
    const { options, ids } = makeChoices(rng, [sP, snQ], faces);
    return {
      title: '뒤집어 볼 카드',
      story: `카드 앞면에는 색이나 수나 그림이 있고, 뒷면에는 모양이나 테두리가 있어요.\n규칙: "앞면이 ${josa(front, '이면', '면')} 뒷면은 ${josa(back, '이다', '다')}."`,
      prompt: '규칙을 지켰는지 알아보려면 꼭 뒤집어 봐야 하는 카드를 모두 고르세요.',
      visual: { kind: 'cards', cards: faces },
      input: { kind: 'choice', options, multi: true },
      check: choiceCheck(ids, (p) => (p.some((x) => options.find((o) => o.id === x)?.label === sQ) ? `"${sQ}" 카드는 뒷면이 무엇이어도 규칙이 깨지지 않아요.` : undefined)),
      answer: ids,
      explain: `규칙을 깰 수 있는 카드만 뒤집으면 돼요. "${sP}" 카드는 뒷면이 ${back}${pp(back, '이')} 아닐 수 있어요. "${snQ}" 카드는 앞면이 ${front}일 수 있어요.`,
      hints: ['규칙이 깨지는 경우는 하나뿐이에요. 앞면은 조건에 맞는데 뒷면이 맞지 않을 때예요.', `"${sQ}" 카드는 앞면이 무엇이면 규칙이 깨질까요?`, `뒤집을 카드는 2장이에요. 그중 한 장은 "${sP}" 카드예요.`],
    };
  }
  if (level === 4) {
    const opts = [`${nQ}면, ${nP}.`, `${Q}면, ${P}.`, `${nP}면, ${nQ}.`, `${P.replace(/다$/, '고')} ${nQ}.`];
    const { options, ids } = makeChoices(rng, [opts[0]], opts.slice(1));
    return {
      title: '같은 뜻의 문장',
      story: `규칙: ${rule}`,
      prompt: '이 규칙과 언제나 뜻이 같은 문장은 무엇일까요?',
      input: { kind: 'choice', options },
      check: choiceCheck(ids, () => '뜻이 같은 두 문장은 거짓이 되는 경우도 똑같아요.'),
      answer: ids,
      explain: `"P면 Q"와 대우 "Q가 아니면 P가 아니다"는 뜻이 같아요. 둘 다 P인데 Q가 아닐 때만 거짓이에요. 앞뒤를 바꾼 "Q면 P"는 뜻이 달라요.`,
      hints: ['문장마다 거짓이 되는 경우를 찾아 비교해 보세요.', '원래 규칙은 P인데 Q가 아닐 때만 거짓이에요.', '앞뒤를 바꾸고 둘 다 "아니다"로 만든 문장을 찾아보세요.'],
    };
  }
  // 5: 연쇄 추론 — 모든 경우를 따져 확실한 결론 찾기
  const names = ['A', 'B', 'C', 'D'];
  const desc: Record<string, string> = { A: '오늘 탐사를 간다', B: '헬멧을 챙긴다', C: '배터리를 충전한다', D: '지도를 출력한다' };
  const rules: Expr[] = [IMP(V('A'), V('B')), IMP(V('B'), V('C')), rng.chance(0.5) ? IMP(V('D'), V('C')) : IMP(V('C'), V('D'))];
  const fact = rng.pick([{ e: V('A'), t: 'A가 참이에요' }, { e: NOT(V('C')), t: 'C가 거짓이에요' }, { e: V('C'), t: 'C가 참이에요' }, { e: NOT(V('D')), t: 'D가 거짓이에요' }]);
  const models = truthRows(names).filter((env) => rules.every((r) => evalExpr(r, env)) && evalExpr(fact.e, env));
  const target = rng.pick(names.filter((n) => !fact.t.startsWith(n)));
  const vals = new Set(models.map((m) => m[target]));
  const verdict = vals.size === 2 ? '알 수 없다' : [...vals][0] ? '참' : '거짓';
  const { options, ids } = fixedChoices(['참', '거짓', '알 수 없다'], [verdict]);
  const showR = (e: Expr) => (e.t === 'imp' && e.a.t === 'var' && e.b.t === 'var' ? `${e.a.v}면 ${e.b.v}` : '');
  return {
    title: '꼬리를 무는 추론',
    story: `A: ${desc.A}, B: ${desc.B}, C: ${desc.C}, D: ${desc.D}.\n규칙: ${rules.map(showR).join(' / ')}\n알고 있는 사실: ${fact.t}.`,
    prompt: `그렇다면 ${target}(${desc[target]})는 참일까요, 거짓일까요?`,
    input: { kind: 'choice', options },
    check: choiceCheck(ids, () => '될 수 있는 경우를 모두 적어 보세요. 그 경우마다 답이 같은지 확인해 보세요.'),
    answer: ids,
    explain: `규칙과 사실에 모두 맞는 경우는 ${models.length}가지예요. ${target}는 ${verdict === '알 수 없다' ? '참일 때도 있고 거짓일 때도 있어서 알 수 없어요' : `이 경우들에서 언제나 ${verdict === '참' ? '참이에요' : '거짓이에요'}`}.`,
    hints: ['"A면 B"는 A가 참일 때만 B를 알려 줘요. B가 참이라고 A를 알 수는 없어요.', '"B면 C"에서 C가 거짓이면 B는 어떨까요? 대우를 떠올려 보세요.', '규칙을 모두 지키는 경우를 하나씩 만들어 보세요.'],
  };
};

/* ---------- 8일: 기사와 거짓말쟁이 ---------- */
export const day8: Generator = (level, rng) => {
  const n = level <= 2 ? 2 : level <= 4 ? 3 : 4;
  for (let tries = 0; tries < 2000; tries++) {
    const claims: Claim[] = Array.from({ length: n }, (_, i) => {
      const others = Array.from({ length: n }, (_, j) => j).filter((j) => j !== i);
      const r = rng.next();
      const o = rng.pick(others);
      if (level === 1) return (r < 0.6 ? { t: 'is', who: o, knight: rng.chance(0.5) } : { t: 'count', k: rng.int(0, n) }) as Claim;
      if (r < 0.4) return { t: 'is', who: o, knight: rng.chance(0.5) } as Claim;
      if (r < 0.7 || level === 2) {
        const pair = rng.chance(0.5) ? [i, o] : rng.sample(Array.from({ length: n }, (_, j) => j), 2);
        return { t: rng.chance(0.5) ? 'same' : 'diff', a: pair[0], b: pair[1] } as Claim;
      }
      if (level >= 5 && r < 0.85) return { t: 'or', a: { t: 'is', who: o, knight: rng.chance(0.5) }, b: { t: 'is', who: i, knight: false } } as Claim;
      return { t: 'count', k: rng.int(0, n) } as Claim;
    });
    const sols = solveKnights(n, claims);
    if (sols.length !== 1) continue;
    const sol = sols[0];
    if (level >= 3 && sol.every((x) => x === sol[0])) continue; // 너무 단순한 경우 제외
    const names = KNIGHT_NAMES.slice(0, n);
    const expected = Object.fromEntries(names.map((nm, i) => [nm, sol[i] ? 'knight' : 'knave']));
    const first = names[0];
    return {
      title: '기사와 거짓말쟁이의 섬',
      story: '이 섬에는 언제나 참말만 하는 기사와, 언제나 거짓말만 하는 거짓말쟁이가 살아요.',
      prompt: '주민마다 기사인지 거짓말쟁이인지 알아내 보세요.',
      visual: { kind: 'statements', lines: claims.map((c, i) => ({ who: names[i], text: showClaim(c, names, i) })) },
      input: { kind: 'assign', items: names.map((nm) => ({ id: nm, label: nm })), bins: [{ id: 'knight', label: '기사' }, { id: 'knave', label: '거짓말쟁이' }] },
      check: recordCheck(expected, '주민'),
      answer: expected,
      explain: `${names.map((nm, i) => `${nm}=${sol[i] ? '기사' : '거짓말쟁이'}`).join(', ')}. 이렇게 정하면 기사의 말은 모두 참이고 거짓말쟁이의 말은 모두 거짓이에요. 다르게 정하면 어딘가에서 말이 맞지 않아요.`,
      hints: [`"${first}가 기사라면?" 하고 정해 보세요. 그러면 ${first}의 말은 참이에요. 나머지가 어떻게 되는지 따라가 보세요.`, '따라가다가 말이 안 맞는 사람이 나오면, 처음 정한 것의 반대가 정답이에요.', `${first}는 ${sol[0] ? '기사' : '거짓말쟁이'}예요.`],
    };
  }
  throw new Error('day8 생성 실패');
};

/* ---------- 9일: 조건으로 자료 거르기 ---------- */
const ATTRS = [
  { key: 'legs', label: '다리', vals: ['2개', '4개'] },
  { key: 'home', label: '사는 곳', vals: ['물', '땅'] },
  { key: 'size', label: '크기', vals: ['작다', '크다'] },
  { key: 'food', label: '먹이', vals: ['풀', '고기'] },
];
const CREATURES = ['코코', '바비', '루미', '토토', '피코', '모아', '니니', '얀', '포포', '리코'];

export const day9: Generator = (level, rng) => {
  const nA = level === 1 ? 2 : level <= 3 ? 3 : 4;
  const nR = level === 1 ? 4 : level === 2 ? 6 : 8;
  const attrs = ATTRS.slice(0, nA);
  for (let t = 0; t < 500; t++) {
    const recs = rng.sample(CREATURES, nR).map((name) => ({ name, v: attrs.map(() => rng.int(0, 1)) }));
    const allowAny = level >= 4;
    const optsPer = allowAny ? [0, 1, 2] : [0, 1]; // 2 = 상관없음
    const settings: number[][] = [[]];
    for (let a = 0; a < nA; a++) settings.splice(0, settings.length, ...settings.flatMap((s) => optsPer.map((o) => [...s, o])));
    const filt = (s: number[]) => recs.filter((r) => s.every((o, a) => o === 2 || r.v[a] === o));
    const target = rng.pick(recs);
    const good = settings.filter((s) => { const f = filt(s); return f.length === 1 && f[0] === target; });
    if (!good.length) continue;
    const used = (s: number[]) => s.filter((o) => o !== 2).length;
    const minUsed = Math.min(...good.map(used));
    if (level === 5 && minUsed === nA) continue;
    if (level === 3 && good.length === 0) continue;
    const answer = good.find((s) => used(s) === minUsed)!;
    const switches = attrs.map((a) => ({ id: a.key, label: a.label, options: [...a.vals.map((v, i) => ({ id: String(i), label: v })), ...(allowAny ? [{ id: '2', label: '상관없음' }] : [])] }));
    const toSetting = (ans: unknown) => attrs.map((a) => Number((ans as Record<string, string>)?.[a.key] ?? NaN));
    return {
      title: '조건 스위치로 거르기',
      story: '탐사 기지의 생물 도감이에요. 스위치마다 하나를 고르면 그 조건에 맞는 생물만 화면에 남아요.',
      prompt: `화면에 ${target.name}만 남도록 스위치를 정하세요.${level === 5 ? ' 단, "상관없음"이 아닌 스위치는 가장 적게 써야 해요.' : ''}`,
      visual: { kind: 'tables', tables: [{ title: '생물 도감', columns: ['이름', ...attrs.map((a) => a.label)], rows: recs.map((r) => [r.name, ...r.v.map((x, a) => attrs[a].vals[x])]) }] },
      input: { kind: 'toggles', switches },
      check: (ans) => {
        const s = toSetting(ans);
        if (s.some((x) => Number.isNaN(x))) return no('모든 스위치를 정해 주세요.');
        const f = filt(s);
        if (f.length === 0) return no('아무도 남지 않았어요. 조건이 맞지 않는 곳이 있어요.');
        if (f.length > 1) return no(`${f.map((r) => r.name).join(', ')}${pp(String(f.map((r) => r.name).join(', ')), '이')} 남았어요. 더 걸러야 해요.`);
        if (f[0] !== target) return no(`${f[0].name}만 남았어요. 찾는 생물이 아니에요.`);
        if (level === 5 && used(s) > minUsed) return no(`${target.name}만 남았어요! 그런데 스위치를 ${minUsed}개만 써도 돼요.`);
        return ok();
      },
      answer: Object.fromEntries(attrs.map((a, i) => [a.key, String(answer[i])])),
      explain: `${target.name}의 특징: ${attrs.map((a, i) => `${a.label} ${a.vals[target.v[i]]}`).join(', ')}\n${level >= 4 ? `꼭 필요한 조건만 고르면 ${minUsed}개로 충분해요.` : '이 조건에 모두 맞는 생물은 하나뿐이에요.'}`,
      hints: [`먼저 표에서 ${target.name} 줄을 찾아 특징을 읽어 보세요.`, '스위치 하나를 정할 때마다 남은 생물을 지워 보세요.', `${target.name}: ${attrs.map((a, i) => `${a.label} ${a.vals[target.v[i]]}`).join(', ')}`],
    };
  }
  throw new Error('day9 생성 실패');
};

/* ---------- 10일: 두 표 연결하기 ---------- */
const ZONES = ['열대관', '사막관', '극지관', '숲속관', '바다관', '동굴관'];
const ANIMALS = ['펭귄', '낙타', '수달', '거북', '앵무새', '여우', '판다', '물범'];
const KEEPERS = ['한 박사', '윤 연구원', '서 사육사', '강 박사', '임 연구원', '조 사육사'];

export const day10: Generator = (level, rng) => {
  const n = level <= 2 ? 4 + level - 1 : 6;
  const ids = rng.sample(Array.from({ length: 20 }, (_, i) => `Z-${String(i + 1).padStart(2, '0')}`), n).sort();
  const names = rng.sample(ANIMALS, n);
  const zones = Array.from({ length: n }, () => rng.pick(ZONES));
  const food = Array.from({ length: n }, () => rng.int(1, 19) * 5);
  const kind = ids.map(() => rng.pick(['풀', '물고기', '열매']));
  const limit = 30;
  // 조건에 맞는 동물: 남은 먹이 < limit (+ 레벨 3: 먹이 종류)
  const cond = (i: number) => food[i] < limit && (level !== 3 || kind[i] === kind[0]);
  const matches = ids.map((_, i) => i).filter(cond);
  const wantMulti = level >= 4;
  if (matches.length === 0 || (!wantMulti && matches.length !== 1) || (wantMulti && matches.length < 2)) return day10(level, rng);
  const zoneSet = [...new Set(zones)];
  if (wantMulti && new Set(matches.map((i) => zones[i])).size === zoneSet.length) return day10(level, rng);
  const t1 = { title: '동물 위치', columns: ['번호', '이름', '구역'], rows: ids.map((id, i) => [id, names[i], zones[i]]) };
  const order = rng.shuffle(ids.map((_, i) => i));
  const t2 = { title: '먹이 상태', columns: ['번호', '먹이', '남은 양'], rows: order.map((i) => [ids[i], kind[i], `${food[i]}%`]) };
  const condText = level === 3 ? `먹이가 "${kind[0]}"이고 남은 양이 ${limit}%보다 적은` : `남은 먹이가 ${limit}%보다 적은`;
  if (level === 5) {
    const keeper = Object.fromEntries(zoneSet.map((z) => [z, rng.pick(KEEPERS)]));
    const t3 = { title: '구역 담당자', columns: ['구역', '담당자'], rows: rng.shuffle(zoneSet).map((z) => [z, keeper[z]]) };
    const correct = [...new Set(matches.map((i) => keeper[zones[i]]))];
    const { options, ids: oid } = makeChoices(rng, correct, [...new Set(Object.values(keeper))]);
    if (options.length < 3) return day10(level, rng);
    return {
      title: '세 표 연결하기',
      story: '동물원 관리 화면에 표가 세 개 있어요. 번호와 구역 이름이 표들을 이어 주는 열쇠예요.',
      prompt: `${condText} 동물에게 먹이를 주러 가야 하는 담당자를 모두 고르세요.`,
      visual: { kind: 'tables', tables: [t1, t2, t3] },
      input: { kind: 'choice', options, multi: true },
      check: choiceCheck(oid),
      answer: oid,
      explain: `조건에 맞는 동물: ${matches.map((i) => `${names[i]}(${zones[i]})`).join(', ')} → 담당자: ${correct.join(', ')}.`,
      hints: ['먼저 "먹이 상태" 표에서 조건에 맞는 번호를 찾아요.', '그 번호로 "동물 위치" 표에서 구역을 찾고, 구역으로 담당자를 찾아요.', `조건에 맞는 번호: ${matches.map((i) => ids[i]).join(', ')}`],
    };
  }
  const correct = [...new Set(matches.map((i) => zones[i]))];
  const { options, ids: oid } = makeChoices(rng, correct, rng.sample(ZONES, 5));
  return {
    title: '두 표 연결하기',
    story: '동물원 관리 화면에 표가 두 개 있어요. 두 표는 "번호"로 이어져 있어요.',
    prompt: `${condText} 동물이 있는 구역을 ${wantMulti ? '모두 ' : ''}고르세요.`,
    visual: { kind: 'tables', tables: [t1, t2] },
    input: { kind: 'choice', options, multi: wantMulti },
    check: choiceCheck(oid, () => '오른쪽 표의 줄 순서는 왼쪽 표와 달라요. 번호로 짝을 맞춰 보세요.'),
    answer: oid,
    explain: `조건에 맞는 동물의 번호는 ${matches.map((i) => ids[i]).join(', ')} → 구역: ${correct.join(', ')}.`,
    hints: ['"먹이 상태" 표에서 조건에 맞는 줄을 먼저 찾아요.', '그 줄의 번호를 "동물 위치" 표에서 찾아요. 두 표의 줄 순서가 다르니 조심하세요.', `조건에 맞는 번호: ${matches.map((i) => ids[i]).join(', ')}`],
  };
};

/* ---------- 11일: 곱의 법칙 ---------- */
export const day11: Generator = (level, rng) => {
  if (level <= 2) {
    const cats = level === 1 ? [['티셔츠', rng.int(2, 4)], ['바지', rng.int(2, 3)]] : [['티셔츠', rng.int(2, 4)], ['바지', rng.int(2, 3)], ['모자', rng.int(2, 3)]];
    const n = cats.reduce((s, [, k]) => s * (k as number), 1);
    return {
      title: '옷 입는 방법',
      prompt: `${cats.map(([c, k]) => `${c} ${k}벌`).join(', ')}이 있어요. 하나씩 골라 입는 방법은 모두 몇 가지일까요?`,
      input: { kind: 'number', unit: '가지' },
      check: numberCheck(n, (x) => (x === cats.reduce((s, [, k]) => s + (k as number), 0) ? '더하면 안 돼요. 티셔츠 하나마다 다른 옷을 모두 짝지어 보세요.' : undefined)),
      answer: n,
      explain: `${cats.map(([, k]) => k).join(' × ')} = ${n}. 티셔츠 하나마다 다른 옷을 모두 짝지을 수 있어서 곱해요.`,
      hints: ['나뭇가지 그림(수형도)을 그려 보세요.', '티셔츠 하나에 바지가 몇 가지씩 짝지어지나요?', '종류마다 개수를 곱해요.'],
    };
  }
  if (level === 3) {
    const shirts = ['빨강', '파랑', '노랑', '초록'].slice(0, rng.int(3, 4));
    const pants = ['검정', '회색', '하양'].slice(0, rng.int(2, 3));
    const bad: [string, string][] = rng.sample(shirts.flatMap((s) => pants.map((p) => [s, p] as [string, string])), rng.int(1, 2));
    const n = shirts.length * pants.length - bad.length;
    return {
      title: '안 어울리는 조합',
      prompt: `셔츠 ${shirts.length}벌(${shirts.join(', ')})과 바지 ${pants.length}벌(${pants.join(', ')})이 있어요. 그런데 ${bad.map(([s, p]) => `${s} 셔츠와 ${p} 바지`).join(', ')}는 함께 입지 않아요. 입을 수 있는 방법은 몇 가지일까요?`,
      input: { kind: 'number', unit: '가지' },
      check: numberCheck(n),
      answer: n,
      explain: `모두 ${shirts.length}×${pants.length} = ${shirts.length * pants.length}가지에서 안 되는 ${bad.length}가지를 빼면 ${n}가지예요.`,
      hints: ['먼저 아무 조건이 없을 때 몇 가지인지 구해 보세요.', '그다음 안 되는 조합만 빼요.', `전체는 ${shirts.length * pants.length}가지예요.`],
    };
  }
  if (level === 4) {
    const m = rng.int(3, 5), k = rng.int(2, 3);
    const distinct = rng.chance(0.5);
    const syms = ['★', '●', '▲', '■', '♦'].slice(0, m);
    const all = permutations(syms).length; // 안 쓰지만 탐색 기반 계산을 위해 아래 사용
    void all;
    let count = 0;
    const rec = (cur: string[]) => {
      if (cur.length === k) { count++; return; }
      for (const s of syms) if (!distinct || !cur.includes(s)) rec([...cur, s]);
    };
    rec([]);
    return {
      title: '비밀 기호 자물쇠',
      prompt: `자물쇠에 칸이 ${k}개 있고, 칸마다 기호 ${m}가지(${syms.join(' ')}) 중 하나를 넣어요.${distinct ? ' 같은 기호는 두 번 쓸 수 없어요.' : ' 같은 기호를 여러 번 써도 돼요.'} 만들 수 있는 비밀번호는 몇 가지일까요?`,
      input: { kind: 'number', unit: '가지' },
      check: numberCheck(count),
      answer: count,
      explain: distinct ? `첫 칸은 ${m}가지, 다음 칸은 하나 줄어서 ${m - 1}가지예요. ${Array.from({ length: k }, (_, i) => m - i).join('×')} = ${count}가지예요.` : `칸마다 ${m}가지씩이니 ${m}${pp(String(m), '을')} ${k}번 곱해요. 모두 ${count}가지예요.`,
      hints: ['칸을 하나씩 차례로 채운다고 생각해 보세요.', distinct ? '이미 쓴 기호는 다음 칸에서 쓸 수 없어요.' : '칸마다 선택지가 똑같아요.', '칸마다 고를 수 있는 수를 곱해요.'],
    };
  }
  // 5: 길 세기 (곱 + 합)
  const x = rng.int(2, 4), y = rng.int(2, 4), z = rng.int(1, 3);
  const n = x * y + z;
  return {
    title: '마을 사이의 길',
    prompt: `연구소에서 숲 기지까지 길이 ${x}개, 숲 기지에서 호수 기지까지 길이 ${y}개 있어요. 또 연구소에서 호수 기지로 바로 가는 길이 ${z}개 있어요. 연구소에서 호수 기지까지 가는 방법은 모두 몇 가지일까요? 같은 기지를 두 번 지나지는 않아요.`,
    input: { kind: 'number', unit: '가지' },
    check: numberCheck(n),
    answer: n,
    explain: `숲 기지를 거치는 방법은 ${x}×${y} = ${x * y}가지, 바로 가는 방법은 ${z}가지예요. 합하면 ${n}가지예요. 차례로 이어지는 길(그리고)은 곱하고, 서로 다른 길(또는)은 더해요.`,
    hints: ['길을 두 종류로 나눠 보세요. 숲 기지를 거치는 길과 바로 가는 길이에요.', '숲 기지를 거치는 길은 앞 구간 길 하나마다 뒤 구간 길을 모두 이을 수 있어요.', '두 종류는 겹치지 않으니 더해요.'],
  };
};

/* ---------- 12일: 순열 (줄 세우기) ---------- */
const KIDS = ['지우', '하늘', '도윤', '서아', '민재', '유나'];
export const day12: Generator = (level, rng) => {
  const n = level === 1 ? 3 : level === 2 ? rng.int(4, 5) : level <= 4 ? rng.int(4, 5) : 5;
  const people = rng.sample(KIDS, n);
  const [a, b] = people;
  const perms = permutations(people);
  let pred: (p: string[]) => boolean = () => true;
  let condText = '';
  let explain = '';
  if (level === 3) {
    if (rng.chance(0.5)) { pred = (p) => p[0] === a; condText = `${a}${pp(a, '이')} 맨 앞에 서야 해요.`; explain = `맨 앞은 정해졌으니 나머지 ${n - 1}명만 줄 세우면 돼요.`; }
    else { pred = (p) => p[0] !== a && p[n - 1] !== a; condText = `${a}${pp(a, '은')} 양 끝에 서지 않아요.`; explain = `${a}${pp(a, '이')} 설 수 있는 자리는 가운데 ${n - 2}곳이에요. 나머지 ${n - 1}명은 남은 자리에 마음대로 서요.`; }
  } else if (level === 4) {
    pred = (p) => Math.abs(p.indexOf(a) - p.indexOf(b)) === 1;
    condText = `${a}${pp(a, '과')} ${b}${pp(b, '은')} 꼭 붙어 서야 해요.`;
    explain = `${a}${pp(a, '과')} ${b}${pp(b, '을')} 한 덩어리로 묶으면 ${n - 1}개를 줄 세우는 셈이에요. 여기에 덩어리 안에서 두 사람이 서는 순서 2가지를 곱해요.`;
  } else if (level === 5) {
    if (rng.chance(0.5)) { pred = (p) => p.indexOf(a) < p.indexOf(b); condText = `${a}${pp(a, '이')} ${b}보다 앞에 서야 해요. 붙어 서지 않아도 돼요.`; explain = `${a}${pp(a, '이')} 앞인 줄과 ${b}${pp(b, '이')} 앞인 줄은 딱 절반씩이에요.`; }
    else { const k = 3; const sub = permutations(people).map((p) => p.slice(0, k).join()); const cnt = new Set(sub).size; return {
      title: '금·은·동 메달', prompt: `${n}명(${people.join(', ')})이 달리기를 해요. 1등, 2등, 3등이 정해지는 경우는 모두 몇 가지일까요?`,
      input: { kind: 'number', unit: '가지' }, check: numberCheck(cnt), answer: cnt,
      explain: `1등 ${n}가지 × 2등 ${n - 1}가지 × 3등 ${n - 2}가지 = ${cnt}.`,
      hints: ['1등 자리부터 차례로 채워요.', '1등이 된 사람은 2등이 될 수 없어요.', `${n} × ${n - 1} × ${n - 2}`] }; }
  }
  const cnt = perms.filter(pred).length;
  return {
    title: '줄 세우기',
    prompt: `${n}명(${people.join(', ')})이 한 줄로 서요. ${condText} 줄을 서는 방법은 모두 몇 가지일까요?`,
    input: { kind: 'number', unit: '가지' },
    check: numberCheck(cnt),
    answer: cnt,
    explain: level <= 2 ? `첫 자리는 ${n}가지, 둘째 자리는 ${n - 1}가지, … 이렇게 곱해요. ${Array.from({ length: n }, (_, i) => n - i).join('×')} = ${cnt}가지예요.` : `${explain} 모두 ${cnt}가지예요.`,
    hints: ['맨 앞자리부터 한 자리씩 채운다고 생각해 보세요.', level <= 2 ? '한 사람이 서면 다음 자리 후보는 한 명 줄어요.' : '조건이 있는 사람을 먼저 세우고, 나머지를 세워요.', level <= 2 ? `${Array.from({ length: n }, (_, i) => n - i).join(' × ')}` : '조건이 없다면 몇 가지인지 먼저 구해 보고 비교해 보세요.'],
  };
};

