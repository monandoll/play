import { test, expect } from '@playwright/test';

test('관리자 화면: 서버가 연결되지 않았으면 안내만 나온다', async ({ page }) => {
  await page.goto(`${(process.env.ADMIN_PATH || 'console').replace(/[^a-z0-9-]/gi, '')}/`);
  await expect(page.locator('h1')).toHaveText('접속 현황');
  await expect(page.locator('#msg')).toContainText(/서버가 아직 연결되지 않았습니다|토큰을 넣으면/);
  await expect(page.locator('#view')).toBeHidden();
  expect(await page.locator('meta[name="robots"]').getAttribute('content')).toBe('noindex');
});
