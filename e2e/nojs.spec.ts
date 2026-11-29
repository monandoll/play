import { test, expect } from '@playwright/test';

const pages = [
  { path: 't/sapl/', h1: '사플 테스트', must: ['규칙', '점수는 이렇게 계산합니다', '게임 나이대', '점수 올리는 법', '기기마다 다른 점', '자주 묻는 질문', '사플 테스트가 뭔가요?'] },
  { path: 't/reaction/', h1: '반응속도 대결', must: ['규칙', '중앙값', '자주 묻는 질문'] },
  { path: 't/flick/', h1: '플릭 에임 테스트', must: ['규칙', '표적당 최대 50점', '자주 묻는 질문'] },
  { path: 'd/fps/', h1: 'FPS 피지컬 테스트', must: ['종목', '종합 점수', '자주 묻는 질문'] },
  { path: '', h1: '게이머 체력장', must: ['사플 테스트', '반응속도 대결', '칼타이밍 테스트', '암전 서바이벌', 'FPS 피지컬 테스트', '친구랑 붙는 법'] },
  { path: 'd/all/', h1: '게이머 체력장', must: ['종목', '7종목', '자주 묻는 질문'] },
  { path: 't/track/', h1: '트래킹 에임 테스트', must: ['규칙', '자주 묻는 질문'] },
  { path: 't/iff/', h1: '피아식별 테스트', must: ['규칙', '150점', '자주 묻는 질문'] },
  { path: 't/minimap/', h1: '미니맵 기억 테스트', must: ['규칙', '자주 묻는 질문'] },
  { path: 't/timing/', h1: '칼타이밍 테스트', must: ['규칙', '자주 묻는 질문'] },
  { path: 't/blackout/', h1: '암전 서바이벌', must: ['규칙', '아군', '자주 묻는 질문'] },
  { path: 't/cooldown/', h1: '쿨타임 테스트', must: ['규칙', '헛손질', '자주 묻는 질문'] },
  { path: 't/teamfight/', h1: '한타 각 테스트', must: ['규칙', '스트라이크', '자주 묻는 질문'] },
  { path: 'd/bonus/', h1: '보너스 스테이지', must: ['종목', '자주 묻는 질문'] },
  { path: 't/dodge/', h1: '탄막 피하기', must: ['규칙', '목숨', '자주 묻는 질문'] },
  { path: 't/hurdle/', h1: '허들 달리기', must: ['규칙', '점프', '자주 묻는 질문'] },
  { path: 't/stack/', h1: '탑 쌓기', must: ['규칙', 'PERFECT', '자주 묻는 질문'] },
  { path: 'c/arcade/', h1: '아케이드 게임 모음', must: ['탄막 피하기'] },
  { path: 't/recoil/', h1: '반동 제어 테스트', must: ['규칙', '연사', '자주 묻는 질문'] },
  { path: 't/command/', h1: '커맨드 입력 테스트', must: ['규칙', 'J K L', '자주 묻는 질문'] },
  { path: 't/strafe/', h1: '무빙샷 테스트', must: ['규칙', 'WASD', '자주 묻는 질문'] },
  { path: 't/chisel/', h1: '돌 깎기', must: ['규칙', '납품', '깨질 확률', '자주 묻는 질문'] },
  { path: 'me/', h1: '내 기록', must: ['종목별 기록', '사플 테스트'] },
  { path: 'c/sound/', h1: '소리 테스트 모음', must: ['사플 테스트'] },
  { path: 'streamer/', h1: '방송에서 쓰기', must: ['사용법 3단계', 'OBS'] },
];

for (const p of pages) {
  test(`JS 끔: /${p.path} 본문이 HTML로 나온다`, async ({ page }) => {
    await page.goto(p.path);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toContainText(p.h1);
    for (const m of p.must) await expect(page.locator('main')).toContainText(m);
    if (p.path.startsWith('t/') || p.path.startsWith('d/')) {
      await expect(page.locator('noscript')).toHaveCount(1);
      expect(await page.locator('details').count()).toBeGreaterThanOrEqual(5);
    }
  });
}
