import { test, expect, SEED, start, playMinimap, expectResult } from './helpers';

test('순위 등록: 이름을 적고 올리면 순위표에 서버가 계산한 점수로 나온다', async ({ page }) => {
  await page.goto(`t/minimap/?s=${SEED}`);
  await expect(page.locator('[data-board] [data-rows]')).toContainText('아직 기록이 없습니다');
  await start(page); await playMinimap(page, SEED);
  const score = await expectResult(page); // 안에서 "검증봇" 이름으로 순위 등록까지 한다
  const row = page.locator('[data-board] [data-rows] tr').first();
  await expect(row).toContainText('검증봇');
  await expect(row).toContainText(String(score));
  // 한 판은 한 번만 올릴 수 있다
  await expect(page.locator('[data-submit-rank]')).toBeDisabled();
});

test('순위 등록: 이름이 없으면 보내지 않고 안내한다', async ({ page }) => {
  let posted = 0;
  await page.route(/workers\.dev\/rank$/, (route) => { if (route.request().method() === 'POST') posted++; return route.fallback(); });
  await page.goto(`t/minimap/?s=${SEED}`); await start(page); await playMinimap(page, SEED);
  await expect(page.locator('[data-result]')).toBeVisible({ timeout: 30_000 });
  await page.locator('#nick').fill('');
  await page.locator('[data-submit-rank]').click();
  await expect(page.locator('[data-toast]')).toContainText('이름을');
  expect(posted).toBe(0);
});

test('순위 등록: 서버가 기록을 거부하면 순위에 오르지 않는다', async ({ page }) => {
  await page.route(/workers\.dev\/rank$/, (route) => route.request().method() === 'POST'
    ? route.fulfill({ status: 400, headers: { 'access-control-allow-origin': '*' }, json: { error: 'record' } }) : route.fallback());
  await page.goto(`t/minimap/?s=${SEED}`); await start(page); await playMinimap(page, SEED);
  await expect(page.locator('[data-result]')).toBeVisible({ timeout: 30_000 });
  await page.locator('#nick').fill('조작러');
  await page.locator('[data-submit-rank]').click();
  await expect(page.locator('[data-toast]')).toContainText('확인되지 않아');
  await expect(page.locator('[data-board] [data-rows]')).not.toContainText('조작러');
});

test('순위 서버에 닿지 못하면 순위 등록 버튼이 보이지 않는다(게임과 결과는 그대로)', async ({ page }) => {
  await page.route(/workers\.dev\/session$/, (route) => route.abort());
  await page.goto(`t/minimap/?s=${SEED}`); await start(page); await playMinimap(page, SEED);
  await expect(page.locator('[data-result]')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('[data-result]')).toHaveAttribute('data-score', '1000');
  await expect(page.locator('[data-submit-rank]')).toBeHidden();
});
