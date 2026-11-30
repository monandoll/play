import { describe, it, expect } from 'vitest';
import { rescore, rescoreAny, RESCORERS, BUNDLE_STEPS } from './rescore';
import { signSession, verifySession } from './session';
import { TESTS } from '../src/tests/registry';
import { BUNDLES } from '../src/bundles/registry';
import { makeRounds as saplRounds } from '../src/tests/sapl/score';
import { makeWaves } from '../src/tests/blackout/score';
import { makeRounds as mapRounds } from '../src/tests/minimap/score';
import { makeCourse } from '../src/tests/hurdle/score';
import { makeSkills, idealCasts, DURATION_MS as CD_MS } from '../src/tests/cooldown/score';

const SEED = 4242, LONG = 600_000;

describe('서버 재계산: 등록', () => {
  it('게임마다 재계산 함수가 있다(게임을 추가하고 빠뜨리면 여기서 걸린다)', () => {
    for (const t of TESTS) expect(RESCORERS[t.slug], t.slug).toBeTypeOf('function');
  });
  it('묶음 종목 목록이 화면 쪽 정의와 같다', () => {
    for (const b of BUNDLES) expect(BUNDLE_STEPS[b.slug], b.slug).toEqual(b.tests);
  });
});

describe('서버 재계산: 문제를 다시 만들어 채점하는 게임', () => {
  it('사플: 전부 맞히면 높은 점수, 답을 안 보내면 0점이 아니라 서버가 채점한 값', () => {
    const right = saplRounds(SEED).map((d) => [d, 1000]);
    expect(rescore('sapl', SEED, { answers: right }, LONG)).toBeGreaterThan(800);
    const wrong = saplRounds(SEED).map((d) => [(d + 4) % 8, 1000]);
    expect(rescore('sapl', SEED, { answers: wrong }, LONG)).toBe(0);
  });
  it('사플: 판 수가 다르거나 방향이 범위를 벗어나면 거부', () => {
    expect(rescore('sapl', SEED, { answers: [[0, 1000]] }, LONG)).toBeNull();
    expect(rescore('sapl', SEED, { answers: saplRounds(SEED).map(() => [9, 1000]) }, LONG)).toBeNull();
    expect(rescore('sapl', SEED, { score: 1000 }, LONG)).toBeNull();
  });
  it('사플: 사람이 낼 수 없는 속도가 많으면 무효라 거부', () => {
    expect(rescore('sapl', SEED, { answers: saplRounds(SEED).map((d) => [d, 10]) }, LONG)).toBeNull();
  });
  it('암전 서바이벌: 다 막으면 1000점, 목숨이 다한 뒤의 기록이 붙어 있으면 거부', () => {
    const waves = makeWaves(SEED);
    const perfect = waves.map((w) => [w.friendly ? null : w.dir, 400]);
    expect(rescore('blackout', SEED, { answers: perfect }, LONG)).toBe(1000);
    const dead = waves.map((w) => [w.friendly ? 0 : null, 400]); // 전부 틀림 → 3번째에서 끝나야 한다
    expect(rescore('blackout', SEED, { answers: dead }, LONG)).toBeNull();
    expect(rescore('blackout', SEED, { answers: dead.slice(0, 3) }, LONG)).toBe(0);
    // 목숨이 남았는데 중간에서 끊긴 기록도 거부
    expect(rescore('blackout', SEED, { answers: perfect.slice(0, 10) }, LONG)).toBeNull();
  });
  it('미니맵 기억: 정답 칸이면 1000점, 칸을 더 많이 찍어 보내면 거부', () => {
    const rounds = mapRounds(SEED);
    expect(rescore('minimap', SEED, { picks: rounds }, LONG)).toBe(1000);
    expect(rescore('minimap', SEED, { picks: rounds.map(() => Array.from({ length: 36 }, (_, i) => i)) }, LONG)).toBeNull();
    expect(rescore('minimap', SEED, { picks: rounds.map((r) => r.map(() => r[0])) }, LONG)).toBeNull();
  });
});

describe('서버 재계산: 범위와 시간', () => {
  it('반응속도: 정상 기록은 받고, 100ms보다 빠른 기록·판 수 초과는 거부', () => {
    expect(rescore('reaction', SEED, { times: [200, 210, 220, 230, 240, 250], mistakes: 0, voids: 0 }, LONG)).toBeGreaterThan(500);
    expect(rescore('reaction', SEED, { times: [50, 50, 50, 50, 50, 50], mistakes: 0, voids: 0 }, LONG)).toBeNull();
    expect(rescore('reaction', SEED, { times: Array(20).fill(200), mistakes: 0, voids: 0 }, LONG)).toBeNull();
    expect(rescore('reaction', SEED, { times: [200, 200, 200], mistakes: -3, voids: 0 }, LONG)).toBeNull();
  });
  it('탄막 피하기: 버틴 시간이 서버가 본 시간보다 길면 거부', () => {
    expect(rescore('dodge', SEED, { survivedMs: 60000 }, 70_000)).toBe(1000);
    expect(rescore('dodge', SEED, { survivedMs: 60000 }, 20_000)).toBeNull();
  });
  it('허들: 넘은 수만큼의 시간이 지나야 한다, 전체 수는 서버가 문제에서 센다', () => {
    const n = makeCourse(SEED).length;
    expect(rescore('hurdle', SEED, { cleared: n, total: n }, 70_000)).toBe(1000);
    expect(rescore('hurdle', SEED, { cleared: n, total: n }, 10_000)).toBeNull();
    expect(rescore('hurdle', SEED, { cleared: 5, total: 5 }, 70_000)).toBeNull();
  });
  it('반동 제어: 쏜 발 수만큼의 시간, 명중은 쏜 발 이하', () => {
    expect(rescore('recoil', SEED, { hits: 150, fired: 150 }, 60_000)).toBe(1000);
    expect(rescore('recoil', SEED, { hits: 150, fired: 150 }, 5_000)).toBeNull();
    expect(rescore('recoil', SEED, { hits: 151, fired: 150 }, 60_000)).toBeNull();
  });
  it('쿨타임: 이상적인 횟수는 서버가 문제에서 계산한다', () => {
    const ideal = idealCasts(makeSkills(SEED), CD_MS);
    expect(rescore('cooldown', SEED, { values: Array(ideal).fill(1), early: 0 }, LONG)).toBe(1000);
    expect(rescore('cooldown', SEED, { values: Array(ideal + 5).fill(1), early: 0 }, LONG)).toBeNull();
    expect(rescore('cooldown', SEED, { values: Array(ideal).fill(3), early: 0 }, LONG)).toBeNull();
  });
  it('한 판 점수가 범위를 넘는 기록은 거부(한타 각, 커맨드, 탑 쌓기)', () => {
    expect(rescore('teamfight', SEED, { points: Array(30).fill(500), strikes: 0 }, LONG)).toBeNull();
    expect(rescore('command', SEED, { points: Array(12).fill(500) }, LONG)).toBeNull();
    expect(rescore('stack', SEED, { ratios: Array(25).fill(2) }, LONG)).toBeNull();
    expect(rescore('stack', SEED, { ratios: Array(25).fill(1) }, LONG)).toBe(1000);
  });
  it('모르는 게임, 모양이 틀린 기록은 거부', () => {
    expect(rescore('nope', SEED, {}, LONG)).toBeNull();
    for (const t of TESTS) { expect(rescore(t.slug, SEED, null, LONG), t.slug).toBeNull(); expect(rescore(t.slug, SEED, 'x', LONG), t.slug).toBeNull(); expect(rescore(t.slug, SEED, {}, LONG), t.slug).toBeNull(); }
  });
});

describe('서버 재계산: 묶음', () => {
  it('종목별로 다시 계산해 평균한다(문제 번호는 종목마다 +1)', () => {
    const steps = [{ answers: saplRounds(SEED).map((d) => [d, 1000]) }, { times: [200, 210, 220, 230, 240, 250], mistakes: 1, voids: 0 }, { hitTimes: Array(20).fill(300), misses: 2, voids: 0 }];
    const each = [rescore('sapl', SEED, steps[0], LONG)!, rescore('reaction', SEED + 1, steps[1], LONG)!, rescore('flick', SEED + 2, steps[2], LONG)!];
    expect(BUNDLE_STEPS.fps).toEqual(['sapl', 'reaction', 'flick']);
    expect(rescoreAny('fps', SEED, steps, LONG)).toBe(Math.round((each[0] + each[1] + each[2]) / 3));
  });
  it('종목 수가 안 맞거나 한 종목이라도 거부되면 전체 거부', () => {
    expect(rescoreAny('fps', SEED, [{ onMs: 1, totalMs: 15000 }], LONG)).toBeNull();
    expect(rescoreAny('fps', SEED, [{}, {}, {}], LONG)).toBeNull();
    expect(rescoreAny('dodge', SEED, [{ survivedMs: 30000 }], LONG)).toBe(500);
    expect(rescoreAny('dodge', SEED, [{ survivedMs: 30000 }, { survivedMs: 30000 }], LONG)).toBeNull();
  });
});

describe('세션 서명', () => {
  it('같은 값이면 통과, 하나라도 바꾸면 실패', async () => {
    const sig = await signSession('secret', 'sapl', SEED, 1000);
    expect(sig).toMatch(/^[0-9a-f]{32}$/);
    expect(await verifySession('secret', 'sapl', SEED, 1000, sig)).toBe(true);
    expect(await verifySession('secret', 'sapl', SEED + 1, 1000, sig)).toBe(false);
    expect(await verifySession('secret', 'flick', SEED, 1000, sig)).toBe(false);
    expect(await verifySession('secret', 'sapl', SEED, 999, sig)).toBe(false);
    expect(await verifySession('other', 'sapl', SEED, 1000, sig)).toBe(false);
    expect(await verifySession('secret', 'sapl', SEED, 1000, '')).toBe(false);
  });
});
