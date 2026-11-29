import { test, expect } from '@playwright/test';
import { buildChallengeQuery } from '../src/lib/challenge';

for (const [w, h] of [[1920, 1080], [1080, 1920]] as const) {
  test(`오버레이 ${w}x${h}: 투명 배경, 점수·나이대 표시`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('obs/?t=sapl&' + buildChallengeQuery({ seed: 1, score: 700, nick: '테스터' }, 'sapl'));
    const ov = page.locator('#ov');
    await expect(ov).toBeVisible();
    await expect(ov).toContainText('700'); await expect(ov).toContainText('테스터'); await expect(ov).toContainText('20대 후반');
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
    const box = (await ov.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(w); expect(box.y + box.height).toBeLessThanOrEqual(h);
  });
}

test('방송에서 쓰기: 도전 링크 → 오버레이 주소', async ({ page }) => {
  await page.goto('streamer/');
  await page.locator('#in').fill('https://monandoll.github.io/play/t/sapl/?s=5&p=640&n=abc&i=mouse');
  await expect(page.locator('#out-h')).toContainText('/play/obs/?s=5&p=640&n=abc&i=mouse&t=sapl');
});

test('오버레이: 점수를 고친 주소는 표시하지 않는다', async ({ page }) => {
  await page.goto('obs/?t=sapl&' + buildChallengeQuery({ seed: 1, score: 700, nick: '테스터' }, 'sapl').replace('p=700', 'p=1000'));
  await expect(page.locator('#ov')).toBeHidden();
  await expect(page.locator('#ov-empty')).toBeVisible();
});
