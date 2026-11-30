import { test as base, expect, type Page, type BrowserContext } from '@playwright/test';
import { validateSubmission } from '../worker/validate';
import { rescoreAny } from '../worker/rescore';
import { makeRounds as saplRounds } from '../src/tests/sapl/score';
import { makeRounds as mapRounds } from '../src/tests/minimap/score';
import { makeWaves } from '../src/tests/blackout/score';
import { makeSkills } from '../src/tests/cooldown/score';
import { makeRounds as fightRounds } from '../src/tests/teamfight/score';
import { makeCommands } from '../src/tests/command/score';

export const SEED = 4242;

/**
 * 가짜 순위 서버. 주소만 가로채고, 점수는 실제 서버와 같은 함수(worker/rescore.ts)로 다시 계산한다.
 * 그래서 E2E가 게임을 끝낼 때마다 "화면 점수 = 서버가 입력 기록으로 계산한 점수"인지 확인된다.
 */
const cors = { 'access-control-allow-origin': '*' };
async function installRankServer(context: BrowserContext) {
  const rows: { id: string; input: string; nick: string; score: number; at: number; room: string | null }[] = [];
  await context.route(/workers\.dev\/e$/,(route) => route.fulfill({ status: 201, headers: cors, json: { ok: true } }));
  await context.route(/workers\.dev\/session$/,(route) => route.fulfill({ status: 200, headers: cors, json: { t: Date.now() - 20 * 60_000, sig: 'a'.repeat(32) } }));
  await context.route(/workers\.dev\/rank(\?.*)?$/,async (route) => {
    const req = route.request();
    if (req.method() === 'GET') {
      const q = new URL(req.url()).searchParams;
      return route.fulfill({ status: 200, headers: cors, json: { rows: rows.filter((x) => x.id === q.get('id') && (q.get('input') === 'all' || x.input === q.get('input')) && (!q.get('room') || x.room === q.get('room'))).sort((a, b) => b.score - a.score) } });
    }
    const v = validateSubmission(JSON.parse(req.postData() ?? 'null'));
    if (!v.ok) return route.fulfill({ status: 400, headers: cors, json: { error: v.reason } });
    const score = rescoreAny(v.value.id, v.value.seed, v.value.steps, Date.now() - v.value.t);
    if (score === null) { console.log('[rank] 서버 재계산 거부', v.value.id, JSON.stringify(v.value.steps).slice(0, 400)); return route.fulfill({ status: 400, headers: cors, json: { error: 'record' } }); }
    rows.push({ id: v.value.id, input: v.value.input, nick: v.value.nick, score, at: Date.now(), room: v.value.room });
    return route.fulfill({ status: 201, headers: cors, json: { ok: true, score, place: 1 } });
  });
}
export const test = base.extend<{ rankServer: void }>({
  rankServer: [async ({ context }, use) => { await installRankServer(context); await use(); }, { auto: true }],
});
export { expect };

export async function start(page: Page) {
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  page.on('console', (m) => { if (m.type() === 'error') console.log('[console]', m.text()); });
  const btn = page.locator('[data-start]');
  await expect(btn).toBeEnabled({ timeout: 20_000 });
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
  await expectServerAgrees(page, score);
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

/**
 * 암전 서바이벌: 적은 정확히 막고 아군은 지나가게 둔다.
 * 누르는 일은 페이지 안에서 한다: 테스트 프로세스에서 하나씩 보내면, 여러 테스트가 같이 돌 때
 * 늦게 도착해 0.7초 창을 놓친다.
 */
export async function playBlackout(page: Page, seed: number) {
  await page.locator('[data-go]').click();
  await page.evaluate((waves) => new Promise<void>((done) => {
    let seen = -1, openAt = 0;
    const step = () => {
      const bo = document.querySelector<HTMLElement>('.bo');
      if (!bo) return done();
      const k = Number(bo.dataset.wave ?? -1);
      if (bo.dataset.open === '1') {
        if (k !== seen) { seen = k; openAt = performance.now(); }
        else if (openAt && !waves[k].friendly && performance.now() - openAt > 220) { // 0.15초 안에 누르면 무효
          openAt = 0; bo.querySelector(`.bo-dir[data-dir="${waves[k].dir}"]`)!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
        }
      }
      requestAnimationFrame(step);
    };
    step();
  }), makeWaves(seed).map((w) => ({ dir: w.dir, friendly: w.friendly })));
}

/** 쿨타임 테스트: 자기 시계로 쿨타임이 돌 때마다 누른다(화면의 게이지를 읽지 않는다). */
export async function playCooldown(page: Page, seed: number) {
  await expect(page.locator('[data-skill="0"]')).toBeVisible();
  await page.evaluate((cds) => new Promise<void>((done) => {
    const next = cds.map(() => 0);
    const step = () => {
      const b0 = document.querySelector('[data-skill="0"]');
      if (!b0) return done();
      const now = performance.now();
      cds.forEach((cd, i) => { if (now >= next[i]) { document.querySelector(`[data-skill="${i}"]`)!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); next[i] = performance.now() + cd + 90; } });
      requestAnimationFrame(step);
    };
    setTimeout(step, 120);
  }), makeSkills(seed));
}

/** 한타 각: 시드로 정답을 알고 고른다. */
export async function playTeamfight(page: Page, seed: number) {
  const rounds = fightRounds(seed);
  for (let k = 0; k < rounds.length; k++) {
    await expect(page.locator(`.tf[data-round="${k}"]:is([data-phase="show"],[data-phase="ask"])`)).toBeVisible({ timeout: 10_000 });
    await page.locator(`[data-answer="${rounds[k].ally > rounds[k].enemy ? 'fight' : 'retreat'}"]`).dispatchEvent('pointerdown');
  }
}

/** 커맨드 입력: 시드로 커맨드를 알고 키보드로 넣는다. */
export async function playCommand(page: Page, seed: number) {
  const KEY: Record<string, string> = { L: 'ArrowLeft', U: 'ArrowUp', R: 'ArrowRight', D: 'ArrowDown', J: 'KeyJ', K: 'KeyK', X: 'KeyL' };
  const cmds = makeCommands(seed);
  for (let k = 0; k < cmds.length; k++) {
    await expect(page.locator(`.cm[data-cmd="${k}"][data-phase="input"]`)).toBeVisible({ timeout: 10_000 });
    // 터치 프로젝트에서도 같은 길로: 화면 패드를 누른다
    for (const t of cmds[k].seq) await page.locator(`.cm-key[data-token="${t}"]`).dispatchEvent('pointerdown');
    void KEY;
  }
}

/** 순위 등록을 눌러, 서버가 입력 기록으로 다시 계산한 점수가 화면 점수와 같은지 본다. 이름 칸은 원래대로 돌려놓는다. */
export async function expectServerAgrees(page: Page, score: number) {
  const btn = page.locator('[data-submit-rank]'), nick = page.locator('#nick');
  await expect(btn).toBeVisible({ timeout: 10_000 });
  const before = await nick.inputValue(), stored = await page.evaluate(() => localStorage.getItem('mnd_nick'));
  await nick.fill('검증봇');
  await btn.click();
  await expect(page.locator('#stage')).toHaveAttribute('data-rank-score', String(score), { timeout: 10_000 });
  await expect(btn).toHaveText('순위 등록 완료');
  await nick.fill(before);
  await page.evaluate((v) => { if (v === null) localStorage.removeItem('mnd_nick'); else localStorage.setItem('mnd_nick', v); }, stored);
}
