import { expect, type Page } from '@playwright/test';
import { makeRounds as saplRounds } from '../src/tests/sapl/score';
import { makeRounds as mapRounds } from '../src/tests/minimap/score';

export const SEED = 4242;

export async function start(page: Page) {
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  page.on('console', (m) => { if (m.type() === 'error') console.log('[console]', m.text()); });
  const btn = page.locator('[data-start]');
  await expect(btn).toBeEnabled();
  await btn.click();
}

/** 사플: 정답 방향을 눌러 완주한다(시드로 정답을 안다). */
export async function playSapl(page: Page, seed: number) {
  await page.locator('[data-go]').click();
  for (const dir of saplRounds(seed)) {
    const b = page.locator(`.sapl-dir[data-dir="${dir}"]`);
    await expect(b).toBeEnabled({ timeout: 10_000 });
    await page.waitForTimeout(220); // 0.15초 안에 누르면 무효
    await b.dispatchEvent('pointerdown');
    await expect(b).toBeDisabled();
  }
}

/** 반응속도: 연두색이면 누르고 파란색이면 참는다. */
export async function playReaction(page: Page) {
  const pad = page.locator('[data-pad]');
  await expect(pad).toBeVisible();
  for (;;) {
    const state = await Promise.race([
      pad.waitFor({ state: 'detached', timeout: 60_000 }).then(() => 'done' as const),
      page.waitForFunction(() => document.querySelector('[data-pad]')?.getAttribute('data-state') === 'go', null, { timeout: 60_000, polling: 'raf' }).then(() => 'go' as const),
    ]).catch(() => 'done' as const);
    if (state === 'done') break;
    await page.waitForTimeout(160);
    if ((await pad.getAttribute('data-state').catch(() => null)) === 'go') await pad.dispatchEvent('pointerdown');
    await page.waitForFunction(() => document.querySelector('[data-pad]')?.getAttribute('data-state') !== 'go', null, { timeout: 5000 }).catch(() => {});
  }
}

/** 플릭: 표적 20개를 맞힌다. */
export async function playFlick(page: Page) {
  const dot = page.locator('[data-target]');
  for (let i = 0; i < 20; i++) {
    await expect(dot).toBeVisible();
    await page.waitForTimeout(140);
    await dot.dispatchEvent('pointerdown');
  }
}

export async function expectResult(page: Page) {
  const r = page.locator('[data-result]');
  await expect(r).toBeVisible({ timeout: 30_000 });
  const score = Number(await r.getAttribute('data-score'));
  await expect(page.locator('[data-age]')).not.toBeEmpty();
  return score;
}

/** 트래킹: 표적 가운데로 포인터를 계속 옮긴다(마우스·터치 공통으로 포인터 이벤트를 직접 보낸다). */
export async function playTrack(page: Page) {
  await expect(page.locator('[data-field] [data-target]')).toBeVisible();
  await page.evaluate(() => new Promise<void>((done) => {
    let down = false;
    const step = () => {
      const f = document.querySelector('[data-field]'), t = f?.querySelector('[data-target]');
      if (!f || !t) return done();
      const r = t.getBoundingClientRect(), o = { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, bubbles: true, pointerType: 'mouse' };
      if (!down) { f.dispatchEvent(new PointerEvent('pointerdown', o)); down = true; }
      f.dispatchEvent(new PointerEvent('pointermove', o));
      requestAnimationFrame(step);
    };
    step();
  }));
}

/** 피아식별: 적은 누르고 아군은 참는다. */
export async function playIff(page: Page) {
  await expect(page.locator('[data-field]')).toBeVisible();
  await page.evaluate(() => new Promise<void>((done) => {
    let seen: Element | null = null, at = 0, key = '';
    const step = () => {
      const t = document.querySelector<HTMLElement>('[data-field] [data-target]');
      if (!t) return done();
      const k = t.hidden ? '' : t.style.left + t.style.top + t.dataset.kind;
      if (k && k !== key) { key = k; seen = t; at = performance.now(); }
      if (!k) key = '';
      if (seen && key && t.dataset.kind === 'enemy' && performance.now() - at > 180) { seen = null; t.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }
      requestAnimationFrame(step);
    };
    step();
  }));
}

/** 미니맵 기억: 시드로 정답 칸을 알고 누른다. */
export async function playMinimap(page: Page, seed: number) {
  for (const cells of mapRounds(seed)) {
    await expect(page.locator('[data-grid][data-phase="pick"]')).toBeVisible({ timeout: 10_000 });
    for (const c of cells) await page.locator(`[data-cell="${c}"]`).dispatchEvent('pointerdown');
    await expect(page.locator('[data-grid][data-phase="pick"]')).toHaveCount(0);
  }
}

/** 칼타이밍: 바늘이 표시에 겹칠 때 누른다. */
export async function playTiming(page: Page) {
  await expect(page.locator('[data-pad][data-round]')).toBeVisible();
  await page.evaluate(() => new Promise<void>((done) => {
    let liveAt = 0;
    const step = () => {
      const pad = document.querySelector<HTMLElement>('[data-pad][data-round]');
      if (!pad) return done();
      if (pad.dataset.state !== 'live') liveAt = 0; else if (!liveAt) liveAt = performance.now();
      if (liveAt && performance.now() - liveAt > 350) { // 출발 0.3초 안에 누르면 무효
        const n = parseFloat(pad.querySelector<HTMLElement>('[data-needle]')!.style.left), z = parseFloat(pad.querySelector<HTMLElement>('.tm-zone')!.style.left);
        if (Math.abs(n - z) < 3 && n > 1) pad.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      }
      requestAnimationFrame(step);
    };
    step();
  }));
}
