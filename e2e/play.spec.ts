import { test, expect } from '@playwright/test';
import { SEED, start, playSapl, playReaction, playFlick, playTrack, playIff, playMinimap, playTiming, playBlackout, playCooldown, playTeamfight, playCommand, expectResult } from './helpers';

test('사플 테스트 완주 → 점수·나이대 → 도전 링크 → 같은 문제로 비교', async ({ page }) => {
  await page.goto(`t/sapl/?s=${SEED}`);
  await expect(page.locator('[data-versus]')).toContainText('공유받은 문제');
  await start(page);
  await playSapl(page, SEED);
  const score = await expectResult(page);
  expect(score).toBeGreaterThanOrEqual(800); // 전부 정답이면 800점 이상
  await expect(page.locator('[data-attempt]')).toContainText('첫 판 기록');

  await page.locator('#nick').fill('테스터');
  await page.locator('[data-link]').click();
  await expect(page.locator('[data-toast]')).toContainText('도전 링크');
  const link = await page.locator('#stage').getAttribute('data-last-link');
  expect(link).toContain(`s=${SEED}`); expect(link).toContain(`p=${score}`);

  // 받은 사람 입장: 같은 문제, 상대 기록 표시, 끝나면 비교
  expect(link!.startsWith('https://monandoll.github.io/play/t/sapl/?')).toBe(true);
  await page.goto("t/sapl/" + new URL(link!).search); // 배포 주소 대신 로컬 미리보기로
  await expect(page.locator('[data-versus]')).toContainText('테스터');
  await expect(page.locator('[data-versus]')).toContainText(`${score}점`);
  await start(page);
  await playSapl(page, SEED);
  await expectResult(page);
  await expect(page.locator('[data-vs]')).toBeVisible();
  await expect(page.locator('[data-attempt]')).toContainText('2번째 판');
});

test('결과 이미지 저장', async ({ page }) => {
  await page.goto(`t/flick/?s=${SEED}`);
  await start(page);
  await playFlick(page);
  const score = await expectResult(page);
  expect(score).toBeGreaterThan(500);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('[data-save]').click()]);
  expect(dl.suggestedFilename()).toBe(`flick-${score}.png`);
});

test('반응속도 대결 완주(속임 신호는 참는다)', async ({ page }) => {
  await page.goto(`t/reaction/?s=${SEED}`);
  await start(page);
  await playReaction(page);
  const score = await expectResult(page);
  expect(score).toBeGreaterThan(300);
  await expect(page.locator('.slip-t')).toContainText('실수');
  await expect(page.locator('.slip-t')).toContainText('0번');
});

test('FPS 피지컬 테스트: 3종목 이어서 → 종합 점수·유형', async ({ page }) => {
  await page.goto(`d/fps/?s=${SEED}`);
  await start(page);
  await playSapl(page, SEED);
  await expect(page.locator('[data-between]')).toContainText('1 / 3');
  await page.locator('[data-next]').click();
  await playReaction(page);
  await expect(page.locator('[data-between]')).toContainText('2 / 3');
  await page.locator('[data-next]').click();
  await playFlick(page);
  const score = await expectResult(page);
  expect(score).toBeGreaterThan(400);
  await expect(page.locator('[data-grade]')).toContainText('타입');
  await expect(page.locator('.slip-t')).toContainText('사플 테스트');
});

test('점수를 고친 도전 링크는 기록을 버린다', async ({ page }) => {
  const { buildChallengeQuery } = await import('../src/lib/challenge');
  const good = buildChallengeQuery({ seed: 31, score: 640, nick: 'tester', input: 'mouse' }, 'flick');
  await page.goto('t/flick/?' + good);
  await expect(page.locator('[data-versus]')).toContainText('640점');
  await page.goto('t/flick/?' + good.replace('p=640', 'p=999'));
  await expect(page.locator('[data-versus]')).toContainText('확인할 수 없어');
  await expect(page.locator('[data-versus]')).not.toContainText('999');
  await page.goto('t/flick/?s=31&p=999&n=tester'); // 서명이 아예 없는 링크
  await expect(page.locator('[data-versus]')).toContainText('확인할 수 없어');
});

test('저장된 최고 기록을 손으로 고치면 없는 것으로 친다', async ({ page }) => {
  const { packRecord } = await import('../src/lib/records');
  await page.goto('');
  await page.evaluate((good) => { localStorage.setItem('mnd_best_sapl', good); localStorage.setItem('mnd_best_flick', '1000'); localStorage.setItem('mnd_best_track', good.replace('725', '999')); }, packRecord('sapl', 'best', 725));
  await page.reload();
  await expect(page.locator('[data-select] a[data-id="sapl"] [data-best]')).toHaveText('0725');
  await expect(page.locator('[data-select] a[data-id="flick"] [data-best]')).toHaveText('----');
  await expect(page.locator('[data-select] a[data-id="track"] [data-best]')).toHaveText('----');
  await expect(page.locator('[data-hi]')).toHaveText('0725');
});

test('깨진 도전 링크는 무시하고 새 문제로 시작', async ({ page }) => {
  await page.goto('t/sapl/?s=abc&p=99999');
  await expect(page.locator('[data-start]')).toBeEnabled({ timeout: 20_000 }); // 긴 테스트와 같이 돌 때 스크립트 로드가 늦을 수 있다
  await expect(page.locator('[data-versus]')).toBeHidden();
});

test('트래킹 에임 완주', async ({ page }) => {
  await page.goto(`t/track/?s=${SEED}`); await start(page); await playTrack(page);
  expect(await expectResult(page)).toBeGreaterThan(700);
});

test('피아식별 완주(아군은 쏘지 않는다)', async ({ page }) => {
  await page.goto(`t/iff/?s=${SEED}`); await start(page); await playIff(page);
  expect(await expectResult(page)).toBeGreaterThan(600);
  await expect(page.locator('.slip-t')).toContainText('10 / 10');
});

test('미니맵 기억 완주(전부 맞히면 1000점)', async ({ page }) => {
  await page.goto(`t/minimap/?s=${SEED}`); await start(page); await playMinimap(page, SEED);
  expect(await expectResult(page)).toBe(1000);
});

test('칼타이밍 완주', async ({ page }) => {
  await page.goto(`t/timing/?s=${SEED}`); await start(page); await playTiming(page);
  expect(await expectResult(page)).toBeGreaterThan(400);
});

test('게이머 체력장: 7종목 이어서 → 기록표, 내 기록에 저장', async ({ page, isMobile }) => {
  test.skip(isMobile, '긴 테스트라 PC에서만 돌린다');
  test.setTimeout(300_000);
  await page.goto(`d/all/?s=${SEED}`); await start(page);
  const next = async (n: number) => { await expect(page.locator('[data-between]')).toContainText(`${n} / 7`, { timeout: 60_000 }); await page.locator('[data-next]').click(); };
  await playSapl(page, SEED); await next(1);
  await playReaction(page); await next(2);
  await playFlick(page); await next(3);
  await playTrack(page); await next(4);
  await playIff(page); await next(5);
  await playMinimap(page, SEED + 5); await next(6);
  await playTiming(page);
  const score = await expectResult(page);
  expect(score).toBeGreaterThan(500);
  await expect(page.locator('[data-grade]')).toContainText('타입');
  await page.goto('me/');
  await expect(page.locator('tr[data-id="all"] [data-best]')).toHaveText(`${score}점`);
  await expect(page.locator('tr[data-id="all"] [data-first]')).toHaveText(`${score}점`);
});

test('암전 서바이벌: 40웨이브 완주(아군은 건드리지 않는다)', async ({ page }) => {
  test.skip(test.info().project.name === 'mobile', '긴 테스트는 PC에서만 돌린다'); test.setTimeout(200_000);
  await page.goto(`t/blackout/?s=${SEED}`); await start(page); await playBlackout(page, SEED);
  expect(await expectResult(page)).toBe(1000);
  await expect(page.locator('.slip-t')).toContainText('40 / 40');
  await expect(page.locator('[data-rank]')).toContainText('S');
});

test('쿨타임 테스트: 75초 완주, 헛손질 없음', async ({ page }) => {
  test.skip(test.info().project.name === 'mobile', '긴 테스트는 PC에서만 돌린다'); test.setTimeout(200_000);
  await page.goto(`t/cooldown/?s=${SEED}`); await start(page); await playCooldown(page, SEED);
  await expect(page.locator('[data-result]')).toBeVisible({ timeout: 100_000 });
  expect(await expectResult(page)).toBeGreaterThan(700);
  await expect(page.locator('.slip-t')).toContainText('0번');
});

test('한타 각 테스트: 30판 완주', async ({ page }) => {
  test.skip(test.info().project.name === 'mobile', '긴 테스트는 PC에서만 돌린다'); test.setTimeout(200_000);
  await page.goto(`t/teamfight/?s=${SEED}`); await start(page); await playTeamfight(page, SEED);
  expect(await expectResult(page)).toBeGreaterThan(900);
  await expect(page.locator('.slip-t')).toContainText('30 / 30');
});

test('한타 각 테스트: 3번 틀리면 끝난다', async ({ page }) => {
  await page.goto(`t/teamfight/?s=${SEED}`); await start(page);
  for (let k = 0; k < 3; k++) {
    await expect(page.locator(`.tf[data-round="${k}"]:is([data-phase="show"],[data-phase="ask"])`)).toBeVisible({ timeout: 10_000 });
    const text = await page.evaluate(() => 0); void text;
    // 일부러 반대로 고른다
    const { makeRounds } = await import('../src/tests/teamfight/score');
    const r = makeRounds(SEED)[k];
    await page.locator(`[data-answer="${r.ally > r.enemy ? 'retreat' : 'fight'}"]`).dispatchEvent('pointerdown');
  }
  expect(await expectResult(page)).toBe(0);
  await expect(page.locator('.slip-t')).toContainText('3 / 30');
});

test('탄막 피하기: 가만히 있으면 목숨을 다 잃고 끝난다', async ({ page }) => {
  test.skip(test.info().project.name === 'mobile', '긴 테스트는 PC에서만 돌린다'); test.setTimeout(120_000);
  await page.goto(`t/dodge/?s=${SEED}`); await start(page);
  await expect(page.locator('[data-field="dodge"] canvas')).toBeVisible();
  const score = await (async () => { await expect(page.locator('[data-result]')).toBeVisible({ timeout: 80_000 }); return expectResult(page); })();
  expect(score).toBeGreaterThan(0); expect(score).toBeLessThanOrEqual(1000);
  await expect(page.locator('.slip-t')).toContainText('버틴 시간');
});

test('허들 달리기: 안 뛰면 세 번 걸리고 끝난다', async ({ page }) => {
  await page.goto(`t/hurdle/?s=${SEED}`); await start(page);
  await expect(page.locator('[data-field="hurdle"] canvas')).toBeVisible();
  expect(await expectResult(page)).toBe(0);
  await expect(page.locator('.slip-t')).toContainText('남은 목숨');
});

test('허들 달리기: 제때 뛰면 넘는다', async ({ page }) => {
  test.skip(test.info().project.name === 'mobile', '긴 테스트는 PC에서만 돌린다'); test.setTimeout(150_000);
  const { makeCourse, JUMP_MS } = await import('../src/tests/hurdle/score');
  await page.goto(`t/hurdle/?s=${SEED}`); await start(page);
  await expect(page.locator('[data-field="hurdle"] canvas')).toBeVisible();
  // 게임 시계와 맞추기 위해 캔버스가 뜬 시각을 기준으로, 허들 도착 시각의 점프 절반 전에 누른다
  await page.evaluate(({ times, half }) => new Promise<void>((done) => {
    const t0 = performance.now(); let i = 0;
    const step = () => {
      const cv = document.querySelector('[data-field="hurdle"] canvas');
      if (!cv) return done();
      if (i < times.length && performance.now() - t0 >= times[i] - half) { cv.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); i++; }
      requestAnimationFrame(step);
    };
    step();
  }), { times: makeCourse(SEED).map((h) => h.t), half: JUMP_MS / 2 });
  expect(await expectResult(page)).toBeGreaterThan(700);
});

test('탑 쌓기: 계속 누르면 언젠가 끝나고 결과가 나온다', async ({ page }) => {
  test.skip(test.info().project.name === 'mobile', '긴 테스트는 PC에서만 돌린다'); test.setTimeout(120_000);
  await page.goto(`t/stack/?s=${SEED}`); await start(page);
  const cv = page.locator('[data-field="stack"] canvas');
  await expect(cv).toBeVisible();
  await page.waitForTimeout(60); await cv.dispatchEvent('pointerdown'); // 출발 직후: 왼쪽이나 오른쪽 끝이라 일부만 겹친다
  for (let k = 0; k < 40 && (await cv.count()); k++) { await page.waitForTimeout(350); if (await cv.count()) await cv.dispatchEvent('pointerdown').catch(() => {}); }
  const score = await expectResult(page);
  expect(score).toBeGreaterThanOrEqual(0); expect(score).toBeLessThanOrEqual(1000);
  await expect(page.locator('.slip-t')).toContainText('쌓은 층');
});

test('커맨드 입력: 12개를 틀리지 않고 넣는다', async ({ page }) => {
  await page.goto(`t/command/?s=${SEED}`); await start(page); await playCommand(page, SEED);
  expect(await expectResult(page)).toBeGreaterThan(850);
  await expect(page.locator('.slip-t')).toContainText('12 / 12');
});

test('커맨드 입력: 틀린 키를 누르면 그 커맨드는 실패한다', async ({ page }) => {
  const { makeCommands } = await import('../src/tests/command/score');
  await page.goto(`t/command/?s=${SEED}`); await start(page);
  await expect(page.locator('.cm[data-cmd="0"][data-phase="input"]')).toBeVisible({ timeout: 10_000 });
  const first = makeCommands(SEED)[0].seq[0];
  await page.keyboard.press(first === 'U' ? 'ArrowDown' : 'ArrowUp');
  await expect(page.locator('.cm-status')).toContainText('실패');
});

test('반동 제어: 반동을 안 잡고 누르고만 있으면 거의 안 맞는다', async ({ page }) => {
  test.skip(test.info().project.name === 'mobile', '긴 테스트는 PC에서만 돌린다'); test.setTimeout(120_000);
  await page.goto(`t/recoil/?s=${SEED}`); await start(page);
  const wrap = page.locator('[data-field="recoil"]'), cv = wrap.locator('canvas');
  await expect(cv).toBeVisible();
  for (let s = 0; s < 5; s++) {
    await expect(wrap).toHaveAttribute('data-spray', String(s), { timeout: 10_000 });
    await page.waitForTimeout(900);
    const box = (await cv.boundingBox())!, tx = Number(await wrap.getAttribute('data-tx')), ty = Number(await wrap.getAttribute('data-ty'));
    const o = { clientX: box.x + (tx / 800) * box.width, clientY: box.y + (ty / 450) * box.height, bubbles: true, pointerId: 1 };
    await cv.dispatchEvent('pointerdown', o);
    await page.waitForTimeout(3300); // 30발
  }
  const score = await expectResult(page);
  expect(score).toBeLessThan(200); // 과녁이 움직이고 반동이 커서, 가만히 누르고만 있으면 낮게 나와야 한다
  await expect(page.locator('.slip-t')).toContainText('150발');
});

test('무빙샷: 가만히 있어도 끝나고 결과가 나온다', async ({ page }) => {
  test.skip(test.info().project.name === 'mobile', '긴 테스트는 PC에서만 돌린다'); test.setTimeout(120_000);
  await page.goto(`t/strafe/?s=${SEED}`); await start(page);
  await expect(page.locator('[data-field="strafe"] canvas')).toBeVisible();
  await expect(page.locator('[data-result]')).toBeVisible({ timeout: 70_000 });
  expect(await expectResult(page)).toBe(0);
  await expect(page.locator('.slip-t')).toContainText('잡은 표적');
});

test('무빙샷: 표적을 쏘면 점수가 오른다', async ({ page }) => {
  test.skip(test.info().project.name === 'mobile', '긴 테스트는 PC에서만 돌린다'); test.setTimeout(120_000);
  const { makeTargets } = await import('../src/tests/strafe/score');
  await page.goto(`t/strafe/?s=${SEED}`); await start(page);
  const cv = page.locator('[data-field="strafe"] canvas');
  await expect(cv).toBeVisible();
  await page.evaluate((ts) => new Promise<void>((done) => {
    const t0 = performance.now(); let i = 0;
    const step = () => {
      const c = document.querySelector('[data-field="strafe"] canvas');
      if (!c) return done();
      if (i < ts.length && performance.now() - t0 >= ts[i].t + 500) { const r = c.getBoundingClientRect(); c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', clientX: r.left + (ts[i].x / 800) * r.width, clientY: r.top + (ts[i].y / 450) * r.height })); i++; }
      requestAnimationFrame(step);
    };
    step();
  }), makeTargets(SEED));
  expect(await expectResult(page)).toBeGreaterThan(60); // 가만히 서 있어 일찍 죽더라도 몇 개는 잡는다
});

test('돌 깎기: 치지 않고 바로 납품만 하면 첫날 목표를 못 채우고 끝난다', async ({ page }) => {
  await page.goto(`t/chisel/?s=${SEED}`); await start(page);
  for (let i = 0; i < 4; i++) {
    await expect(page.locator('.ch[data-phase="work"]')).toBeVisible({ timeout: 10_000 });
    await page.locator('[data-bank]').dispatchEvent('pointerdown');
    await expect(page.locator('.ch[data-phase="work"]')).toHaveCount(0);
  }
  expect(await expectResult(page)).toBe(71); // 40 / 70 을 채웠다: (0 + 40/70) / 8 × 1000
  await expect(page.locator('.slip-t')).toContainText('40 / 70');
});

test('돌 깎기: 치면 값이 오르거나 깨지고, 목표를 채우면 상점이 열린다', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto(`t/chisel/?s=${SEED}`); await start(page);
  await expect(page.locator('.ch[data-phase="work"]')).toBeVisible();
  await expect(page.locator('[data-value]')).toHaveText('10');
  // 돌마다 두 번 치고 납품한다. 깨지면 다음 돌로 넘어간다. 상점이나 결과가 나올 때까지.
  for (let guard = 0; guard < 40; guard++) {
    if (await page.locator('.ch[data-phase="shop"], [data-result]').count()) break;
    if (!(await page.locator('.ch[data-phase="work"]').count())) { await page.waitForTimeout(150); continue; }
    const v = Number(await page.locator('[data-value]').textContent());
    if (v >= 30) await page.locator('[data-bank]').dispatchEvent('pointerdown'); else await page.locator('[data-strike]').dispatchEvent('pointerdown');
    await page.waitForTimeout(120);
  }
  await expect(page.locator('.ch[data-phase="shop"], [data-result]').first()).toBeVisible({ timeout: 20_000 });
  if (await page.locator('.ch[data-phase="shop"]').count()) {
    await expect(page.locator('[data-nextday]')).toContainText('목표 130');
    await page.locator('[data-nextday]').click();
    await expect(page.locator('.ch[data-day="1"][data-phase="work"]')).toBeVisible({ timeout: 10_000 });
  }
});
