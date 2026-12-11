/* 30일 이산수학 탐구 코스: 기초(집합·논리) → 세기·증명 감각 → 그래프 → 알고리즘 */
import type { Generator, Level, Problem, Strand } from '../core/types';
import { makeRng } from '../core/rng';
import { day1, day2, day3, day4, day5, day6 } from './gen/week1';
import { day7, day8, day9, day10, day11, day12 } from './gen/week2';
import { day13, day14, day15, day16, day17, day18 } from './gen/week3';
import { day19, day20, day21, day22, day23, day24 } from './gen/week4';
import { day25, day26, day27, day28, day29 } from './gen/week5';

export type ExplorerKey =
  | 'setSort' | 'venn' | 'subsets' | 'vennCount' | 'logic' | 'truth' | 'implication' | 'knights' | 'filter' | 'join'
  | 'countTree' | 'perm' | 'pascal' | 'pigeon' | 'parity' | 'stairs' | 'binary' | 'degree' | 'block' | 'euler'
  | 'dijkstra' | 'coloring' | 'tree' | 'mst' | 'balance' | 'place' | 'machine' | 'machineDesign' | 'stack' | 'review';

export interface DayMeta {
  day: number;
  week: number;
  strand: Strand;
  title: string;
  concept: string; // 수학 용어
  hook: string; // 오늘의 질문
  explorer: ExplorerKey;
  explorerGuide: string; // 실험에서 해 볼 것
  insight: { q: string; options: string[]; answer: number; why: string };
  bigIdea: string;
  extend: string; // 노트에 적어 볼 질문
}

export const STRANDS: Record<Strand, { label: string; color: string }> = {
  sets: { label: '집합', color: '#2a9d8f' },
  logic: { label: '논리', color: '#5c6ac4' },
  counting: { label: '세기', color: '#e76f51' },
  reasoning: { label: '증명 감각', color: '#b5838d' },
  graphs: { label: '그래프', color: '#1d7fb8' },
  algorithms: { label: '알고리즘', color: '#d4a017' },
};

export const WEEKS = [
  { week: 1, title: '모으고 판단하기', desc: '집합과 명제 — 수학의 언어 배우기' },
  { week: 2, title: '추론하고 세기', desc: '조건 추론, 자료 다루기, 곱의 법칙' },
  { week: 3, title: '규칙을 증명하기', desc: '조합, 비둘기집, 불변량, 점화식, 이진수' },
  { week: 4, title: '연결을 탐험하기', desc: '그래프 이론 — 경로, 한붓그리기, 색칠, 나무' },
  { week: 5, title: '기계처럼 생각하기', desc: '순서, 제약, 상태 기계, 스택과 큐' },
];

export const DAYS: DayMeta[] = [
  { day: 1, week: 1, strand: 'sets', title: '같은 것끼리 묶기', concept: '집합과 원소', hook: '"빨간 것"과 "동그란 것"은 둘 다 모임을 만들어요. 모임을 정확하게 정하려면 무엇이 필요할까요?', explorer: 'setSort', explorerGuide: '규칙을 바꿔 보며 어떤 도형이 집합 안에 들어오는지 관찰하세요. "그리고", "또는", "아님"을 써 보세요.',
    insight: { q: '규칙 "빨간 것 그리고 원"의 집합은 규칙 "빨간 것"의 집합과 비교해 어떨까요?', options: ['항상 더 크거나 같다', '항상 더 작거나 같다', '항상 같다', '알 수 없다'], answer: 1, why: '"그리고"로 조건이 늘어나면 통과하기 어려워져 집합이 작아지거나 그대로예요.' },
    bigIdea: '집합은 "들어간다/안 들어간다"가 분명하게 정해진 모임이에요. 조건을 "그리고"로 더하면 집합은 작아지고, "또는"으로 더하면 커져요.', extend: '우리 집 물건으로 집합 두 개를 만들고, 두 집합에 모두 들어가는 물건을 찾아 적어 보세요.' },
  { day: 2, week: 1, strand: 'sets', title: '겹치는 모임', concept: '교집합 · 합집합 · 차집합', hook: '두 모임이 겹치면 세상은 몇 조각으로 나뉠까요?', explorer: 'venn', explorerGuide: '두 원의 규칙을 바꿔 보고, 네 영역에 들어간 도형 수를 비교하세요.',
    insight: { q: '두 집합의 벤 다이어그램은 평면을 몇 개의 영역으로 나눌까요? (바깥 포함)', options: ['3개', '4개', '6개', '8개'], answer: 1, why: 'A에 속하나(예/아니오) × B에 속하나(예/아니오) = 2×2 = 4개. 세 집합이면 2×2×2 = 8개예요.' },
    bigIdea: '교집합(∩)은 "그리고", 합집합(∪)은 "또는", 차집합(−)은 "빼기"예요. 원소마다 각 집합에 속하는지 예/아니오로 답하면 위치가 정해져요.', extend: '집합 3개짜리 벤 다이어그램에서 8개 영역에 각각 이름을 붙여 보세요.' },
  { day: 3, week: 1, strand: 'sets', title: '고르는 방법은 몇 가지?', concept: '부분집합과 2ⁿ', hook: '원소가 하나 늘어나면 고르는 방법은 얼마나 늘까요?', explorer: 'subsets', explorerGuide: '원소 수를 1개부터 5개까지 늘리며 부분집합 개수를 표에 적어 보세요.',
    insight: { q: '원소가 6개인 집합의 부분집합은 몇 개일까요?', options: ['12개', '32개', '36개', '64개'], answer: 3, why: '원소마다 넣는다/안 넣는다 2가지 → 2×2×2×2×2×2 = 64.' },
    bigIdea: '원소 하나하나가 "넣는다/안 넣는다"를 정하므로 부분집합의 수는 2를 원소 수만큼 곱한 2ⁿ이에요. 하나 늘면 두 배!', extend: '왜 원소가 하나 늘면 정확히 두 배가 되는지, 새 원소를 "넣은 쪽"과 "안 넣은 쪽"으로 나눠 설명해 보세요.' },
  { day: 4, week: 1, strand: 'sets', title: '두 번 센 것 빼기', concept: '포함·배제의 원리', hook: '축구를 좋아하는 친구 10명, 줄넘기를 좋아하는 친구 8명. 합쳐서 18명일까요?', explorer: 'vennCount', explorerGuide: '각 영역의 수를 바꾸며 |A| + |B|와 |A ∪ B|가 언제 같아지는지 찾아보세요.',
    insight: { q: '|A| + |B| = |A ∪ B|가 되는 때는 언제일까요?', options: ['A가 B보다 클 때', '겹치는 원소가 없을 때', '항상', 'A와 B가 같을 때'], answer: 1, why: '겹치는 부분이 있으면 두 번 세어지니까, 겹치는 게 없을 때만 같아요.' },
    bigIdea: '|A ∪ B| = |A| + |B| − |A ∩ B|. 더하면 겹친 부분이 두 번 세어지니 한 번 빼 줘요. 세 집합이면 빼고, 다시 더해요.', extend: '세 집합의 포함·배제 공식에서 "세 집합 모두" 부분이 몇 번 더해지고 몇 번 빠지는지 세어 보세요.' },
  { day: 5, week: 1, strand: 'logic', title: '참과 거짓의 스위치', concept: '명제와 논리 연산', hook: '"그리고"와 "또는"은 일상에서 쓰는 뜻과 수학에서 쓰는 뜻이 같을까요?', explorer: 'logic', explorerGuide: '스위치를 켜고 끄며 식을 바꿔 보세요. 전구가 켜지는 조건을 말로 정리해 보세요.',
    insight: { q: '"A 또는 B"가 거짓이 되는 경우는?', options: ['A만 거짓일 때', 'B만 거짓일 때', 'A와 B가 모두 거짓일 때', '항상 참이다'], answer: 2, why: '"또는"은 하나라도 참이면 참이에요. 둘 다 거짓일 때만 거짓이에요.' },
    bigIdea: '명제는 참·거짓이 분명한 문장이에요. 그리고(둘 다), 또는(하나라도), 아님(반대)으로 명제를 조립하면 컴퓨터 회로가 돼요.', extend: '"그리고"만 있는 회로와 "또는"만 있는 회로를 생활 속 예(문, 경보기)로 설명해 보세요.' },
  { day: 6, week: 1, strand: 'logic', title: '모든 경우를 표로', concept: '진리표와 드모르간 법칙', hook: '모양이 다른 두 식이 사실은 같은 뜻일 수 있을까요?', explorer: 'truth', explorerGuide: '두 식을 골라 진리표를 나란히 놓고, 모든 줄이 같은 짝을 찾아보세요.',
    insight: { q: '변수가 3개인 진리표에는 줄이 몇 개 있을까요?', options: ['3줄', '6줄', '8줄', '9줄'], answer: 2, why: '변수마다 참/거짓 2가지 → 2×2×2 = 8줄. 부분집합의 수와 같은 이유예요!' },
    bigIdea: '진리표는 모든 경우를 빠짐없이 확인하는 도구예요. "아님(A 그리고 B)"는 "아님 A 또는 아님 B"와 같아요(드모르간 법칙).', extend: '"아님(A 또는 B)"를 말로 바꿔 보세요. 예: "비도 안 오고 눈도 안 온다".' },
  { day: 7, week: 2, strand: 'logic', title: '만약 ~라면', concept: '조건문과 대우', hook: '"비가 오면 우산을 쓴다"는 약속을 어긴 사람은 누구일까요?', explorer: 'implication', explorerGuide: '네 가지 상황마다 약속이 지켜졌는지 판정해 보세요.',
    insight: { q: '"P면 Q"와 항상 같은 뜻인 것은?', options: ['Q면 P', 'P가 아니면 Q가 아니다', 'Q가 아니면 P가 아니다', 'P이고 Q'], answer: 2, why: '대우("Q가 아니면 P가 아니다")는 원래 문장과 거짓이 되는 경우가 똑같아요.' },
    bigIdea: '"P면 Q"는 P인데 Q가 아닐 때만 거짓이에요. 대우는 같은 뜻이지만, 거꾸로 뒤집은 "Q면 P"는 다른 뜻이에요.', extend: '참인 "~면 ~" 문장인데, 거꾸로 하면 거짓이 되는 예를 2개 만들어 보세요.' },
  { day: 8, week: 2, strand: 'logic', title: '기사와 거짓말쟁이', concept: '가정과 모순(귀류법)', hook: '"나는 거짓말쟁이야"라고 말할 수 있는 주민은 누구일까요?', explorer: 'knights', explorerGuide: '각 주민을 기사/거짓말쟁이로 바꿔 보며, 모든 말이 성격과 맞는 배정을 찾으세요.',
    insight: { q: '이 섬에서 "나는 거짓말쟁이야"라고 말할 수 있는 주민은?', options: ['기사만', '거짓말쟁이만', '둘 다', '아무도 없다'], answer: 3, why: '기사가 말하면 거짓말이 되고, 거짓말쟁이가 말하면 참말이 돼요. 둘 다 모순이에요.' },
    bigIdea: '"이렇다고 가정하면?"을 따라가다 모순이 나오면 그 가정은 틀렸어요. 이것이 수학자들이 쓰는 귀류법이에요.', extend: '정답이 딱 하나인 기사와 거짓말쟁이 문제를 직접 만들어 보세요. (문제 만들기에서 검사할 수 있어요)' },
  { day: 9, week: 2, strand: 'logic', title: '조건으로 거르기', concept: '논리곱 필터와 데이터', hook: '수많은 자료 중 하나를 정확히 찾으려면 조건이 몇 개 필요할까요?', explorer: 'filter', explorerGuide: '스위치를 하나씩 정하며 남는 자료가 어떻게 줄어드는지 보세요.',
    insight: { q: '스위치 하나를 "상관없음"에서 특정 값으로 바꾸면 남는 자료는?', options: ['늘거나 같다', '줄거나 같다', '항상 절반이 된다', '알 수 없다'], answer: 1, why: '조건이 "그리고"로 더해지는 것이니까 통과하는 자료는 줄거나 그대로예요 (1일차의 집합과 같아요!).' },
    bigIdea: '필터는 조건들을 "그리고"로 묶은 집합이에요. 꼭 필요한 조건만 골라야 효율적인 검색이 돼요.', extend: '도서관에서 책 한 권을 찾을 때 쓰는 조건들을 적고, 가장 적은 조건으로 찾는 방법을 생각해 보세요.' },
  { day: 10, week: 2, strand: 'logic', title: '표와 표를 잇기', concept: '관계와 결합(조인)', hook: '정보가 여러 표에 나뉘어 있다면 어떻게 합칠까요?', explorer: 'join', explorerGuide: '왼쪽 표의 줄을 누르면 같은 번호를 가진 오른쪽 표의 줄이 빛나요.',
    insight: { q: '두 표를 이어 주는 열(열쇠)은 어떤 성질이 있어야 할까요?', options: ['숫자여야 한다', '두 표에 모두 있고, 대상마다 달라야 한다', '첫 번째 열이어야 한다', '가나다순이어야 한다'], answer: 1, why: '열쇠가 겹치면 어느 줄과 이어야 할지 알 수 없어요. 그래서 학번·주민번호 같은 고유 번호를 써요.' },
    bigIdea: '관계는 "누가 무엇과 이어져 있는가"를 나타내요. 공통 열쇠로 표를 이으면 흩어진 정보가 하나로 합쳐져요(데이터베이스의 원리).', extend: '우리 반 정보를 두 개의 표로 나눠 보고, 두 표를 잇는 열쇠를 정해 보세요.' },
  { day: 11, week: 2, strand: 'counting', title: '그리고는 곱하기', concept: '곱의 법칙과 합의 법칙', hook: '티셔츠 3벌, 바지 2벌. 왜 3+2가 아니라 3×2일까요?', explorer: 'countTree', explorerGuide: '종류별 개수를 바꾸며 나뭇가지 그림(수형도)의 끝이 몇 개인지 세어 보세요.',
    insight: { q: '선택이 "차례로 모두"(그리고) 일어나면 경우의 수는?', options: ['더한다', '곱한다', '뺀다', '나눈다'], answer: 1, why: '첫 선택 하나마다 다음 선택이 모두 붙으니까 곱해요. "이것 또는 저것"처럼 겹치지 않는 경우는 더해요.' },
    bigIdea: '차례로 일어나는 선택(그리고)은 곱하고, 겹치지 않는 경우(또는)는 더해요. 수형도의 잎 개수가 답이에요.', extend: '아침 메뉴(밥/빵 × 음료 3가지)의 수형도를 그리고 잎을 세어 보세요.' },
  { day: 12, week: 2, strand: 'counting', title: '줄 세우기', concept: '순열과 계승(n!)', hook: '5명이 한 줄로 서는 방법은 100가지보다 많을까요?', explorer: 'perm', explorerGuide: '글자 수를 늘리며 모든 순서를 나열해 보세요. 개수의 규칙을 찾아요.',
    insight: { q: '4명이 줄 서는 방법은 3명이 줄 서는 방법의 몇 배?', options: ['2배', '3배', '4배', '6배'], answer: 2, why: '새로 온 사람이 설 자리가 4군데이니까 4배예요. 그래서 n! = n × (n−1)!' },
    bigIdea: 'n명을 줄 세우는 방법은 n × (n−1) × … × 1 = n! 가지예요. 조건이 있으면 조건 있는 사람부터 세워요.', extend: '6명이 둥근 탁자에 앉는 방법은 한 줄로 서는 방법과 어떻게 다를지 생각해 보세요.' },
  { day: 13, week: 3, strand: 'counting', title: '순서 없이 고르기', concept: '조합과 파스칼 삼각형', hook: '격자 길을 세는 방법과 팀을 뽑는 방법이 같은 수가 나오는 이유는?', explorer: 'pascal', explorerGuide: '교차점마다 "위 + 왼쪽"을 더해 수를 채워 보세요. 대각선으로 읽으면 무엇이 보이나요?',
    insight: { q: '어떤 교차점까지 가는 길의 수는?', options: ['위 교차점 수 × 왼쪽 교차점 수', '위 교차점 수 + 왼쪽 교차점 수', '가로 칸 수 × 세로 칸 수', '항상 2의 거듭제곱'], answer: 1, why: '그 점에는 위에서 오거나 왼쪽에서 오는 두 가지뿐이고 겹치지 않으니 더해요 (합의 법칙).' },
    bigIdea: '순서 없이 k개를 고르는 수 C(n,k)는 파스칼 삼각형에 있어요. 격자 길은 "→와 ↓ 중 ↓을 언제 할지 고르기"와 같아요.', extend: '파스칼 삼각형의 각 줄의 합을 구해 보세요. 3일차의 어떤 수와 같나요?' },
  { day: 14, week: 3, strand: 'reasoning', title: '비둘기집 원리', concept: '최악의 경우와 보장', hook: '13명이 모이면 반드시 생일이 같은 달인 사람이 있을까요?', explorer: 'pigeon', explorerGuide: '구슬을 상자에 넣어 보세요. 아무리 고르게 넣어도 어떤 상자에는 몇 개 이상 들어가나요?',
    insight: { q: '구슬 10개를 상자 3개에 넣으면 반드시 어떤 상자에는 최소 몇 개?', options: ['3개', '4개', '5개', '10개'], answer: 1, why: '모든 상자가 3개 이하면 9개뿐이에요. 10개니까 어떤 상자는 4개 이상이에요.' },
    bigIdea: 'n+1마리 비둘기가 n개의 집에 들어가면 어떤 집에는 반드시 2마리 이상! "반드시"를 보이려면 가장 운이 나쁜 경우를 생각해요.', extend: '"우리 학교에 생일이 같은 사람이 반드시 있다"를 비둘기집 원리로 설명해 보세요.' },
  { day: 15, week: 3, strand: 'reasoning', title: '변하지 않는 것', concept: '홀짝성과 불변량', hook: '두 사람이 문을 지날 때마다 순서가 바뀐다면, 문을 많이 지난 뒤 누가 앞일까요?', explorer: 'parity', explorerGuide: '문을 통과시키며 순서를 관찰하세요. 문의 개수와 순서 사이의 규칙을 찾아요.',
    insight: { q: '문을 7개 지나면 처음과 비교해 순서는?', options: ['처음과 같다', '바뀌어 있다', '알 수 없다', '문마다 다르다'], answer: 1, why: '두 번 바뀌면 원래대로, 7은 홀수라 바뀐 상태예요. 과정이 복잡해도 홀짝만 보면 돼요.' },
    bigIdea: '아무리 복잡하게 변해도 변하지 않는 성질(불변량)을 찾으면 결과를 바로 알 수 있어요. 홀짝은 가장 강력한 불변량이에요.', extend: '초콜릿 자르기 문제에서 "한 번 자를 때마다 조각이 1개 늘어난다"는 불변량으로 답을 설명해 보세요.' },
  { day: 16, week: 3, strand: 'reasoning', title: '앞의 것으로 다음을', concept: '점화식과 피보나치 수열', hook: '계단 10칸을 1칸 또는 2칸씩 오르는 방법을 하나하나 셀 수 있을까요?', explorer: 'stairs', explorerGuide: '계단 수를 늘리며 모든 방법을 나열하고, 표의 수 사이 규칙을 찾아보세요.',
    insight: { q: '계단 n칸을 오르는 방법 f(n)의 규칙은?', options: ['f(n) = 2 × f(n−1)', 'f(n) = f(n−1) + f(n−2)', 'f(n) = n × 2', 'f(n) = f(n−1) + 1'], answer: 1, why: '마지막 걸음이 1칸이면 f(n−1)가지, 2칸이면 f(n−2)가지 — 겹치지 않으니 더해요.' },
    bigIdea: '큰 문제를 "마지막 한 걸음"으로 나누면 작은 같은 문제가 나와요. 이 관계식(점화식)으로 아무리 큰 수도 차례로 구할 수 있어요.', extend: '토끼 쌍, 해바라기 씨앗 등 피보나치 수가 나오는 곳을 찾아 적어 보세요.' },
  { day: 17, week: 3, strand: 'reasoning', title: '0과 1의 비밀', concept: '이진수와 오류 검출', hook: '카드 5장만으로 0부터 31까지 모든 수를 나타낼 수 있을까요?', explorer: 'binary', explorerGuide: '점 카드를 뒤집어 0부터 차례로 수를 만들어 보세요. 가장 작은 카드는 얼마나 자주 바뀌나요?',
    insight: { q: '카드(1, 2, 4, 8, 16)로 만들 수 없는 수(0~31)는 몇 개?', options: ['0개', '1개', '5개', '16개'], answer: 0, why: '카드마다 켬/끔 → 2⁵ = 32가지 상태가 0~31 각각을 딱 하나씩 만들어요.' },
    bigIdea: '켬/끔 두 가지만으로 모든 수를 나타낼 수 있어요(이진수). 1의 개수의 홀짝(패리티)을 붙이면 오류도 찾아낼 수 있어요.', extend: '내 이름의 글자 수, 나이, 생일을 이진수로 바꿔 적어 보세요.' },
  { day: 18, week: 3, strand: 'graphs', title: '점과 선의 세계', concept: '그래프와 차수, 악수 정리', hook: '친구 관계, 지하철, 인터넷 — 모두 같은 그림으로 그릴 수 있을까요?', explorer: 'degree', explorerGuide: '선을 더하고 지우며 "차수의 합"과 "선의 개수"를 비교하세요.',
    insight: { q: '차수가 홀수인 점의 개수는 항상?', options: ['홀수', '짝수', '0개', '정해져 있지 않다'], answer: 1, why: '차수의 합(=선×2)은 짝수예요. 홀수들을 더해 짝수가 되려면 홀수가 짝수 개여야 해요.' },
    bigIdea: '그래프는 대상(점)과 관계(선)를 나타내요. 모든 차수의 합 = 선의 수 × 2 (악수 정리). 그래서 홀수 차수 점은 항상 짝수 개예요.', extend: '우리 가족이나 반 친구 관계를 그래프로 그리고 차수를 적어 보세요.' },
  { day: 19, week: 4, strand: 'graphs', title: '안전한 길 찾기', concept: '경로, 연결성, 절단점', hook: '어느 방이 막혀도 목적지에 갈 수 있으려면 어떤 길로 가야 할까요?', explorer: 'block', explorerGuide: '방을 눌러 막아 보세요. A와 Z가 끊기는 방은 어떤 방인가요?',
    insight: { q: 'A에서 Z로 가는 길이 서로 겹치는 방 없이 두 개 있다면, 방 하나가 막히면?', options: ['반드시 끊긴다', '여전히 갈 수 있다', '방에 따라 다르다', '길이 3개가 된다'], answer: 1, why: '막힌 방은 두 길 중 하나에만 있으니 다른 길로 갈 수 있어요. 겹치지 않는 길이 많을수록 튼튼한 네트워크예요.' },
    bigIdea: '그래프에서 길(경로)을 찾고, 어떤 점이 없어지면 연결이 끊기는지(절단점) 아는 것은 통신망·도로 설계의 핵심이에요.', extend: '우리 동네에서 학교까지 가는 길 중, 한 곳이 공사 중이어도 갈 수 있는 길을 찾아 그려 보세요.' },
  { day: 20, week: 4, strand: 'graphs', title: '한붓그리기', concept: '오일러 경로', hook: '어떤 그림은 한붓에 그려지고 어떤 그림은 절대 안 되는 이유는?', explorer: 'euler', explorerGuide: '여러 그림을 한붓에 그려 보고, 성공한 그림과 실패한 그림의 "홀수 차수 점" 수를 비교하세요.',
    insight: { q: '한붓그리기가 가능한 그래프의 홀수 차수 점의 수는?', options: ['0개 또는 2개', '1개', '짝수면 모두 가능', '상관없다'], answer: 0, why: '지나가는 점은 들어오고 나가는 선이 짝을 이뤄 차수가 짝수예요. 시작점과 끝점만 홀수가 될 수 있어요.' },
    bigIdea: '연결된 그래프는 홀수 차수 점이 0개 또는 2개일 때만 한붓그리기가 돼요(오일러, 1736년 쾨니히스베르크의 다리 문제).', extend: '홀수 차수 점이 4개인 그림을 그리고, 선을 하나 더해 한붓그리기가 되게 만들어 보세요.' },
  { day: 21, week: 4, strand: 'graphs', title: '가장 빠른 길', concept: '최단 경로(다익스트라)', hook: '내비게이션은 수많은 길 중 가장 빠른 길을 어떻게 찾을까요?', explorer: 'dijkstra', explorerGuide: '"한 단계" 버튼을 눌러 가까운 점부터 거리가 확정되는 과정을 관찰하세요.',
    insight: { q: '다익스트라 방법에서 다음에 확정하는 점은?', options: ['알파벳이 가장 빠른 점', '아직 확정 안 된 점 중 거리가 가장 작은 점', '선이 가장 많은 점', '아무 점이나'], answer: 1, why: '가장 가까운 점은 다른 점을 돌아와도 더 빨라질 수 없으니까(거리는 음수가 아님) 바로 확정할 수 있어요.' },
    bigIdea: '가까운 곳부터 차례로 "최단 거리"를 확정해 나가면 모든 길을 다 따져 보지 않아도 최단 경로를 찾을 수 있어요.', extend: '집에서 갈 수 있는 장소 5곳의 지도를 그리고, 걸리는 시간을 선에 적어 최단 경로를 찾아보세요.' },
  { day: 22, week: 4, strand: 'graphs', title: '이웃은 다른 색', concept: '그래프 색칠과 채색수', hook: '세계 지도를 칠하는 데 색이 몇 가지면 충분할까요?', explorer: 'coloring', explorerGuide: '색을 최대한 적게 써서 칠해 보세요. 더 줄일 수 없는 이유를 찾아보세요.',
    insight: { q: '세 점이 서로 모두 이어진 삼각형을 칠하려면 최소 몇 색?', options: ['1색', '2색', '3색', '4색'], answer: 2, why: '세 점 모두 서로 이웃이라 셋 다 달라야 해요. 그래서 삼각형이 있으면 최소 3색이에요.' },
    bigIdea: '이웃끼리 다른 색이 되게 칠하는 최소 색 수를 채색수라고 해요. 시간표 짜기, 주파수 배정이 모두 색칠 문제예요. 평면 지도는 4색이면 충분해요(4색 정리).', extend: '반 친구들의 방과 후 활동 충돌표를 그래프로 그리고, 필요한 최소 시간대를 구해 보세요.' },
  { day: 23, week: 4, strand: 'graphs', title: '나무 구조', concept: '트리와 결정 트리', hook: '가계도, 폴더, 스무고개의 공통점은?', explorer: 'tree', explorerGuide: '선을 더하고 지우며 "모두 연결됨"과 "고리 없음"이 동시에 되는 순간의 선 개수를 확인하세요.',
    insight: { q: '점이 10개인 나무에서 선을 하나 더 그리면?', options: ['여전히 나무다', '반드시 고리가 생긴다', '연결이 끊긴다', '점이 늘어난다'], answer: 1, why: '나무는 두 점 사이 길이 딱 하나예요. 선을 더하면 두 번째 길이 생겨 고리가 돼요.' },
    bigIdea: '나무는 연결되어 있고 고리가 없는 그래프예요. 점이 n개면 선은 항상 n−1개. 예/아니오 질문 나무로 자료를 빠르게 분류할 수 있어요.', extend: '좋아하는 동물 8마리를 예/아니오 질문 3개로 구별하는 질문 나무를 만들어 보세요.' },
  { day: 24, week: 4, strand: 'graphs', title: '가장 싸게 연결하기', concept: '최소 신장 트리(크러스컬)', hook: '마을을 모두 잇는 데 길을 최소 몇 개, 가장 싸게 놓으려면?', explorer: 'mst', explorerGuide: '선을 골라 모든 마을을 이어 보세요. "가장 싼 것부터" 방법과 내 방법을 비교하세요.',
    insight: { q: '모든 마을을 가장 싸게 이은 결과는 항상 어떤 모양일까요?', options: ['고리 모양', '나무 모양', '별 모양', '일직선'], answer: 1, why: '고리가 있으면 그중 하나를 빼도 여전히 연결되니 더 싸져요. 그래서 최적의 답에는 고리가 없어요 → 나무!' },
    bigIdea: '가장 싼 선부터 고르되 고리를 만드는 선은 건너뛰면(크러스컬) 최소 비용 연결망이 돼요. 욕심쟁이(그리디) 방법이 항상 최선인 특별한 경우예요.', extend: '그리디(지금 가장 좋은 것 고르기) 방법이 실패하는 예를 생각해 보세요. (예: 동전 거스름돈)' },
  { day: 25, week: 5, strand: 'algorithms', title: '순서 정하기', concept: '순서 관계와 위상 정렬', hook: '저울 비교 몇 번이면 광석의 무게 순서를 확실히 알 수 있을까요?', explorer: 'balance', explorerGuide: '저울로 두 광석씩 비교해 무게 순서를 밝혀 보세요. 비교를 몇 번 했나요?',
    insight: { q: 'A>B, B>C를 알면 A와 C는?', options: ['알 수 없다', 'A>C가 확실하다', 'C>A가 확실하다', '무게가 같다'], answer: 1, why: '무게의 크기 비교는 이어져요(추이성). 그래서 모든 쌍을 비교하지 않아도 순서를 알 수 있어요.' },
    bigIdea: '"~보다 앞"이라는 관계를 화살표로 그리면 순서를 정할 수 있어요. 먼저 할 일이 없는 것부터 꺼내는 것이 위상 정렬이에요.', extend: '내 아침 준비 과정의 "먼저 해야 하는 일" 관계를 화살표로 그리고, 가능한 순서를 2가지 적어 보세요.' },
  { day: 26, week: 5, strand: 'algorithms', title: '조건 퍼즐', concept: '제약 충족과 탐색', hook: '기억나는 단서 몇 개만으로 원래 배치를 되살릴 수 있을까요?', explorer: 'place', explorerGuide: '버튼을 배치하면서 어떤 단서가 지켜졌는지(초록) 확인하세요. 단서를 이어 붙이면 더 쉬워져요.',
    insight: { q: '단서를 하나 더 알게 되면 가능한 배치의 수는?', options: ['늘거나 같다', '줄거나 같다', '항상 1이 된다', '변하지 않는다'], answer: 1, why: '단서는 조건을 "그리고"로 더하는 것이라 가능한 배치를 거를 뿐이에요. 답이 하나 남을 때까지 단서가 필요해요.' },
    bigIdea: '제약 조건 퍼즐은 "가능한 것들의 집합"을 단서로 줄여 가는 일이에요. 확실한 것부터 채우고, 막히면 가정해 보고(백트래킹) 돌아와요.', extend: '정답이 하나뿐인 배치 퍼즐을 만들려면 단서가 최소 몇 개 필요한지 직접 실험해 보세요.' },
  { day: 27, week: 5, strand: 'algorithms', title: '상태 기계', concept: '유한 상태 기계(오토마타)', hook: '자판기와 신호등은 무엇을 "기억"할까요?', explorer: 'machine', explorerGuide: '입력 버튼을 눌러 기계의 상태가 어떻게 옮겨 가는지 따라가 보세요.',
    insight: { q: '상태 기계가 다음 상태를 정할 때 보는 것은?', options: ['지금까지의 모든 입력', '지금 상태와 지금 입력', '다음 입력', '아무것도 보지 않는다'], answer: 1, why: '상태 기계는 과거 전체를 기억하지 않고, 필요한 것만 "지금 상태"에 요약해 둬요.' },
    bigIdea: '상태 기계는 "지금 상태 + 입력 → 다음 상태"의 규칙만으로 움직여요. 상태는 과거에서 꼭 필요한 정보만 요약한 기억이에요.', extend: '엘리베이터나 세탁기를 상태 기계로 그려 보세요. 상태와 입력에는 무엇이 있나요?' },
  { day: 28, week: 5, strand: 'algorithms', title: '기계 설계하기', concept: '언어를 판정하는 기계', hook: 'a의 개수가 짝수인지 판정하려면 몇 개를 기억해야 할까요?', explorer: 'machineDesign', explorerGuide: '기계를 골라 여러 입력을 넣어 보고, 각 상태가 무엇을 기억하는지 이름을 붙여 보세요.',
    insight: { q: 'a의 개수가 짝수인지 판정하는 기계에 필요한 최소 상태 수는?', options: ['1개', '2개', 'a의 개수만큼', '무한히 많이'], answer: 1, why: '개수를 다 셀 필요 없이 "지금까지 짝수/홀수"만 기억하면 돼요. 불변량과 같은 생각이에요!' },
    bigIdea: '기계를 설계할 때는 "무엇을 기억해야 판정할 수 있나"를 먼저 정해요. 기억해야 할 것의 종류가 곧 상태예요.', extend: '"b로 끝나는 입력"을 판정하는 기계의 상태 이름을 정하고 화살표를 그려 보세요.' },
  { day: 29, week: 5, strand: 'algorithms', title: '쌓기와 줄 서기', concept: '스택과 큐', hook: '접시를 쌓을 때와 줄을 설 때, 먼저 나오는 것은 각각 무엇일까요?', explorer: 'stack', explorerGuide: '스택과 큐에 같은 순서로 넣고 꺼내며, 나오는 순서를 비교하세요.',
    insight: { q: '1, 2, 3을 차례로 스택에 넣었다가 모두 꺼내면 나오는 순서는?', options: ['1, 2, 3', '3, 2, 1', '2, 1, 3', '아무 순서나'], answer: 1, why: '스택은 나중에 넣은 것이 먼저 나와요(LIFO). 큐라면 1, 2, 3 그대로 나와요(FIFO).' },
    bigIdea: '스택은 "나중에 들어간 것 먼저", 큐는 "먼저 들어간 것 먼저". 되돌리기 버튼은 스택, 프린터 대기열은 큐예요.', extend: '컴퓨터나 생활 속에서 스택과 큐를 쓰는 예를 각각 3개씩 찾아보세요.' },
  { day: 30, week: 5, strand: 'reasoning', title: '종합 탐구', concept: '30일의 연결', hook: '30일 동안 배운 개념들은 서로 어떻게 이어져 있을까요?', explorer: 'review', explorerGuide: '개념 지도를 눌러 보며, 서로 같은 아이디어가 다시 나온 곳을 찾아보세요.',
    insight: { q: '부분집합의 수(3일), 진리표의 줄 수(6일), 이진 카드의 상태 수(17일)가 모두 2ⁿ인 이유는?', options: ['우연이다', '모두 "n개 각각 두 가지 중 하나"를 고르기 때문', '모두 n을 두 번 곱해서', '모두 홀짝 문제라서'], answer: 1, why: '세 가지 모두 n개가 각각 예/아니오(넣음/뺌, 참/거짓, 켬/끔)를 고르는 같은 구조예요. 곱의 법칙으로 2ⁿ!' },
    bigIdea: '이산수학은 "셀 수 있는 것들의 구조"를 다뤄요. 집합·논리·세기·그래프·알고리즘은 서로 다른 옷을 입은 같은 생각들이에요.', extend: '30일 중 가장 놀라웠던 연결 하나를 골라, 동생이나 친구에게 설명하듯 적어 보세요.' },
];

const GENS: Record<number, Generator> = {
  1: day1, 2: day2, 3: day3, 4: day4, 5: day5, 6: day6, 7: day7, 8: day8, 9: day9, 10: day10,
  11: day11, 12: day12, 13: day13, 14: day14, 15: day15, 16: day16, 17: day17, 18: day18, 19: day19, 20: day20,
  21: day21, 22: day22, 23: day23, 24: day24, 25: day25, 26: day26, 27: day27, 28: day28, 29: day29,
};

/** 30일차: 1~29일에서 골고루 섞어 출제 */
const FINAL_POOL = [3, 8, 9, 12, 14, 15, 16, 19, 20, 22, 24, 26, 28, 29, 4, 6, 10, 13, 21, 25];

export function dayOfProblem(dayId: number, seed: number): number {
  if (dayId !== 30) return dayId;
  return FINAL_POOL[makeRng(seed ^ 0x5bd1e995).int(0, FINAL_POOL.length - 1)];
}

export function generate(dayId: number, level: Level, seed: number): Problem {
  const src = dayOfProblem(dayId, seed);
  const gen = GENS[src];
  const body = gen(level, makeRng(seed));
  return { ...body, id: `${dayId}:${level}:${seed}`, dayId, level, seed, title: dayId === 30 ? `${body.title} · ${src}일차` : body.title };
}

export const strandOfProblem = (dayId: number, seed: number): Strand => DAYS[dayOfProblem(dayId, seed) - 1].strand;
export const getDay = (d: number) => DAYS[d - 1];
export const TOTAL_DAYS = DAYS.length;
export const GENERATOR_DAYS = Object.keys(GENS).map(Number);
