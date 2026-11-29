import { test, expect } from '@playwright/test';

const pages = [
  { path: 't/sapl/', h1: '사플 테스트', must: ['규칙', '점수는 이렇게 계산합니다', '게임 나이대', '점수 올리는 법', '기기마다 다른 점', '자주 묻는 질문', '사플 테스트가 뭔가요?'] },
  { path: 't/reaction/', h1: '반응속도 대결', must: ['규칙', '중앙값', '자주 묻는 질문'] },
  { path: 't/flick/', h1: '플릭 에임 테스트', must: ['규칙', '표적당 최대 50점', '자주 묻는 질문'] },
  { path: 'd/fps/', h1: 'FPS 피지컬 테스트', must: ['종목', '종합 점수', '자주 묻는 질문'] },
  { path: '', h1: '게이머가 방송에서 붙는 30초 테스트', must: ['사플 테스트', '반응속도 대결', 'FPS 피지컬 테스트'] },
  { path: 'c/sound/', h1: '소리 테스트 모음', must: ['사플 테스트'] },
  { path: 'streamer/', h1: '방송에서 쓰기', must: ['사용법 3단계', 'OBS'] },
];

for (const p of pages) {
  test(`JS 끔: /${p.path} 본문이 HTML로 나온다`, async ({ page }) => {
    await page.goto(p.path);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText(p.h1);
    for (const m of p.must) await expect(page.locator('main')).toContainText(m);
    if (p.path.startsWith('t/') || p.path.startsWith('d/')) {
      await expect(page.locator('noscript')).toHaveCount(1);
      expect(await page.locator('details').count()).toBeGreaterThanOrEqual(5);
    }
  });
}
