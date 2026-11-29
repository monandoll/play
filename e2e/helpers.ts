import { expect, type Page } from '@playwright/test';
import { makeRounds as saplRounds } from '../src/tests/sapl/score';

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
