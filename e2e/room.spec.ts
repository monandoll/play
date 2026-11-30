import { test, expect, start, playMinimap, expectResult } from './helpers';
import { roomSeed } from '../src/lib/room';

test('방 만들기: 방 이름과 게임을 고르면 방 링크와 방 순위 오버레이 주소가 나온다', async ({ page }) => {
  await page.goto('streamer/');
  await expect(page.locator('#room-copy')).toBeDisabled();
  await page.locator('#room-name').fill('돌쌤');
  await expect(page.locator('#room-msg')).toContainText('영문 소문자와 숫자');
  await page.locator('#room-name').fill('Dol Ssam');
  await page.locator('#room-game').selectOption('minimap');
  await expect(page.locator('#room-link')).toHaveText(`https://monandoll.github.io/play/t/minimap/?r=dolssam&s=${roomSeed('dolssam', 'minimap')}`);
  await expect(page.locator('#room-obs')).toHaveText('https://monandoll.github.io/play/obs/?room=dolssam&t=minimap');
  await page.locator('#room-game').selectOption('all');
  await expect(page.locator('#room-link')).toContainText('/play/d/all/?r=dolssam&s=');
  await expect(page.locator('#room-copy')).toBeEnabled();
});

test('방 링크: 같은 문제 → 순위 등록이 그 방으로 → 방 순위표, 다른 게임으로 넘어가도 방 유지', async ({ page }) => {
  const seed = roomSeed('dolssam', 'minimap');
  const posts: { room?: string; seed?: number }[] = [];
  page.on('request', (r) => { if (/workers\.dev\/rank$/.test(r.url()) && r.method() === 'POST') posts.push(JSON.parse(r.postData()!)); });
  await page.goto(`t/minimap/?r=dolssam&s=${seed}`);
  await expect(page.locator('[data-versus]')).toContainText('dolssam 방의 문제');
  const mine = page.locator('[data-board] [data-scope="room"]');
  await expect(mine).toHaveText('dolssam 방'); await expect(mine).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-board] [data-rows]')).toContainText('이 방에는 아직 기록이 없습니다');
  await start(page); await playMinimap(page, seed);
  expect(await expectResult(page)).toBe(1000); // 방 문제 번호로 만든 정답이 그대로 맞는다 = 같은 문제
  expect(posts[0]).toMatchObject({ room: 'dolssam', seed });
  await expect(page.locator('[data-board] [data-rows] tr').first()).toContainText('검증봇');
  // 도전 링크에도 방이 따라간다
  await page.locator('[data-link]').click();
  expect(await page.locator('#stage').getAttribute('data-last-link')).toContain('r=dolssam');
  // 전체로 바꿔 볼 수 있다
  await page.locator('[data-board] [data-scope="all"]').click();
  await expect(page.locator('[data-board] [data-scope="all"]')).toHaveAttribute('aria-pressed', 'true');

  // 같은 탭에서 다른 게임으로: 주소에 방이 없어도 방 순위표가 뜬다
  await page.goto('t/flick/');
  await expect(page.locator('[data-board] [data-scope="room"]')).toHaveText('dolssam 방');
  await expect(page.locator('[data-board] [data-rows]')).toContainText('이 방에는 아직 기록이 없습니다');
});

test('방 없이 들어오면 범위 고르기가 보이지 않는다', async ({ page }) => {
  await page.goto('t/minimap/');
  await expect(page.locator('[data-board] [data-rows]')).toContainText('아직 기록이 없습니다');
  await expect(page.locator('[data-board] [data-scope-group]')).toBeHidden();
});
