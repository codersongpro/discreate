/* 실제 브라우저에서 핵심 흐름이 작동하고 저장되는지 확인하는 E2E 테스트 */
import { test, expect, type Page } from '@playwright/test';

const KEY = 'discrete-lab-v1';

async function onboard(page: Page) {
  await page.goto('/');
  await page.getByRole('textbox', { name: '이름' }).fill('지안');
  await page.getByText('연구소 들어가기').click();
  await expect(page.getByText('나의 수학 지도')).toBeVisible();
}

/** 저장소를 직접 고친 뒤 새로고침해 반영 (예: 앞 차시 완료 처리) */
async function patchState(page: Page, fn: string) {
  await page.evaluate(([k, f]) => {
    const st = JSON.parse(localStorage.getItem(k)!);
    new Function('s', f)(st.state);
    localStorage.setItem(k, JSON.stringify(st));
  }, [KEY, fn]);
  await page.reload();
}

/** 문제 하나 처리: 빈 답 제출(오답) → 풀이 보기 → 다음 */
async function passProblem(page: Page) {
  const card = page.getByTestId('problem').last();
  await card.getByTestId('submit').click();
  await card.getByTestId('reveal').click();
  await card.getByTestId('next').click();
}

test('온보딩: 이름이 저장되고 1일차만 열려 있다', async ({ page }) => {
  await onboard(page);
  await expect(page.getByTestId('day-1')).toBeEnabled();
  await expect(page.getByTestId('day-2')).toBeDisabled();
  await page.reload();
  await expect(page.getByText('지안 연구원', { exact: false })).toBeVisible();
});

test('그래프 차시(19일차) 전체 흐름: 실험 → 발견 → 문제 → 정리 → 완료 후 새로고침해도 유지', async ({ page }) => {
  await onboard(page);
  await patchState(page, `s.settings.unlockMode='free'; for (let d=1; d<=18; d++) s.days[d]={step:3,explored:true,problems:[],ms:0,completedAt:'2026-12-01T10:00:00'};`);
  await page.getByTestId('day-19').click();
  await expect(page.getByRole('heading', { name: '안전한 길 찾기' })).toBeVisible();
  // 탐구 실험: 방을 눌러 막아 보기
  await page.locator('[data-node="B"]').first().click();
  await expect(page.getByText(/막힌 방: B/)).toBeVisible();
  await page.getByTestId('explored').click();
  // 발견 확인: 오답 후 정답
  await page.getByTestId('insight-0').click();
  await page.getByTestId('insight-submit').click();
  await page.getByTestId('insight-1').click();
  await page.getByTestId('insight-submit').click();
  await page.getByTestId('to-problems').click();
  // 기본 4문제 + 도전 1문제
  for (let i = 0; i < 5; i++) await passProblem(page);
  await page.getByTestId('day-note').fill('바쁜 방을 피해서 길을 찾았다');
  await page.getByTestId('complete').click();
  await expect(page.getByText('나의 수학 지도')).toBeVisible();
  await page.reload();
  const day = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!).state.days[19], KEY);
  expect(day.completedAt).toBeTruthy();
  expect(day.problems).toHaveLength(5);
  expect(day.problems.every((p: { done: boolean }) => p.done)).toBe(true);
  // 풀이를 봤으므로 그래프 난이도는 내려가 있어야 함
  const lv = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!).state.strands.graphs.level, KEY);
  expect(lv).toBeLessThan(2);
  await page.goto('/#/notes');
  await expect(page.getByLabel('19일차 노트')).toHaveValue('바쁜 방을 피해서 길을 찾았다');
});

test('진단평가 12문제를 끝내면 영역별 수준이 정해진다', async ({ page }) => {
  await onboard(page);
  await page.goto('/#/diagnostic');
  for (let i = 0; i < 12; i++) await passProblem(page);
  await page.getByTestId('diag-finish').click();
  const st = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!).state, KEY);
  expect(st.diagnosticDone).toBe(true);
  // 모두 틀렸으므로(3단계 틀림 → 2단계 틀림) 모든 영역이 1단계
  for (const s of Object.values(st.strands) as { level: number }[]) expect(s.level).toBe(1);
});

test('보호자: PIN 만들기 → 설정 변경 → 잠금 후 틀린 PIN 거부', async ({ page }) => {
  await onboard(page);
  await page.goto('/#/parent');
  await page.getByTestId('pin').fill('2468');
  await page.getByTestId('pin2').fill('2468');
  await page.getByTestId('pin-ok').click();
  await page.getByTestId('unlock-mode').selectOption('free');
  const st = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!).state.settings, KEY);
  expect(st.unlockMode).toBe('free');
  expect(st.pinHash).toMatch(/^[0-9a-f]{64}$/); // 평문 PIN은 저장하지 않음
  await page.reload();
  await page.getByTestId('pin').fill('1111');
  await page.getByTestId('pin-ok').click();
  await expect(page.getByText('PIN이 맞지 않아요.')).toBeVisible();
  await page.getByTestId('pin').fill('2468');
  await page.getByTestId('pin-ok').click();
  await expect(page.getByTestId('unlock-mode')).toBeVisible();
});

test('문제 만들기: 답이 하나일 때만 저장되고, 저장한 문제를 풀 수 있다', async ({ page }) => {
  await onboard(page);
  await page.goto('/#/maker');
  await page.getByRole('tab', { name: '기사와 거짓말쟁이' }).click();
  await page.getByRole('button', { name: '2명' }).click();
  await expect(page.getByTestId('save-made')).toBeDisabled();
  // 루나: "도도는 거짓말쟁이야", 도도: "기사는 정확히 1명" → 답이 하나 (루나=거짓말쟁이, 도도=기사)
  await page.getByLabel('루나 발언 종류').selectOption('is-n');
  await page.getByLabel('도도 발언 종류').selectOption('count');
  await page.getByLabel('도도 기사 수').selectOption('1');
  await expect(page.getByTestId('knight-check')).toContainText('답이 딱 하나');
  await page.getByTestId('save-made').click();
  await page.getByTestId('play-made').first().click();
  await expect(page.getByTestId('problem')).toBeVisible();
});

test('탐구 노트: 자유 노트를 저장하면 새로고침 후에도 남아 있다', async ({ page }) => {
  await onboard(page);
  await page.goto('/#/notes');
  await page.getByTestId('new-note').click();
  await page.getByLabel('노트 제목').fill('홀짝 규칙');
  await page.getByLabel('노트 내용').fill('게이트를 짝수 번 지나면 순서가 그대로다');
  await page.getByTestId('save-note').click();
  await page.reload();
  await expect(page.getByText('홀짝 규칙')).toBeVisible();
});

test('게임장: 1일차를 마치면 분류 러시가 열리고, 한 판 기록이 남는다', async ({ page }) => {
  test.setTimeout(120_000);
  await onboard(page);
  await page.goto('/#/games');
  await expect(page.getByLabel('분류 러시 잠김')).toBeVisible();
  await patchState(page, "s.days[1] = { step: 3, explored: true, problems: [], ms: 0, completedAt: '2026-01-01T10:00:00' };");
  await expect(page.getByTestId('daily-game')).toBeVisible();
  await page.getByTestId('game-sort').click();
  await page.getByTestId('game-start').click();
  for (let i = 0; i < 4; i++) await page.getByTestId('g-yes').click();
  await expect(page.getByText(/점수/)).toBeVisible();
  // 60초 제한이 끝나면 결과 화면과 기록이 남음
  await page.waitForTimeout(61_000);
  await expect(page.getByTestId('game-final')).toBeVisible();
  const rec = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!).state.games.sort, KEY);
  expect(rec.plays).toBe(1);
});

test('게임: 하노이 탑 3개를 최소 횟수로 옮기면 별 3개', async ({ page }) => {
  await onboard(page);
  await patchState(page, "s.days[16] = { step: 3, explored: true, problems: [], ms: 0, completedAt: '2026-01-01T10:00:00' };");
  await page.goto('/#/games/hanoi');
  await page.getByTestId('game-start').click();
  for (const [a, b] of [[0, 2], [0, 1], [2, 1], [0, 2], [1, 0], [1, 2], [0, 2]]) {
    await page.getByTestId(`g-peg-${a}`).click();
    await page.getByTestId(`g-peg-${b}`).click();
  }
  await expect(page.getByText('단계 성공!')).toBeVisible();
  await expect(page.getByTestId('game-score')).toHaveText('3');
});
