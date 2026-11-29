import { describe, it, expect } from 'vitest';
import { makeTargets, makeBullets, hitTarget, summarize, TARGETS, DURATION_MS, TARGET_R, MISS_PENALTY, W, H, MAX_SCORE } from './score';

describe('무빙샷 점수', () => {
  it('표적 40개가 1.05초마다, 1.2초 동안 떠 있다', () => {
    const t = makeTargets(3);
    expect(t).toHaveLength(TARGETS);
    t.forEach((x, i) => { expect(x.t).toBe(1000 + i * 1050); expect(x.lifeMs).toBe(1200); expect(x.x).toBeGreaterThanOrEqual(60); expect(x.x).toBeLessThanOrEqual(W - 60); expect(x.y).toBeGreaterThanOrEqual(50); expect(x.y).toBeLessThanOrEqual(H - 50); });
    expect(TARGETS).toBe(40); expect(TARGET_R).toBeLessThanOrEqual(15);
    expect(t[TARGETS - 1].t + 1200).toBeLessThanOrEqual(DURATION_MS);
  });
  it('연달아 뜨는 표적은 서로 멀다', () => {
    const t = makeTargets(4);
    for (let i = 1; i < t.length; i++) expect(Math.hypot(t[i].x - t[i - 1].x, t[i].y - t[i - 1].y)).toBeGreaterThanOrEqual(180);
  });
  it('탄막은 45초 안에만 나온다', () => {
    const b = makeBullets(5);
    expect(b.length).toBeGreaterThan(80); // 탄막 피하기 60초 분량을 45초에 몰아넣는다
    b.forEach((x) => expect(x.t).toBeLessThan(DURATION_MS));
  });
  it('같은 시드는 같은 판', () => { expect(makeTargets(6)).toEqual(makeTargets(6)); expect(makeBullets(6)).toEqual(makeBullets(6)); });
  it('표적 반지름 안을 쏘면 명중', () => {
    expect(hitTarget({ x: 100, y: 100 }, 100 + TARGET_R, 100)).toBe(true);
    expect(hitTarget({ x: 100, y: 100 }, 100 + TARGET_R + 2, 100)).toBe(false);
  });
  it('잡은 표적 ÷ 40 × 1000, 빗나간 사격은 10점씩 감점', () => {
    expect(summarize({ kills: 20, misses: 0, left: false })).toMatchObject({ score: 500, valid: true });
    expect(summarize({ kills: 40, misses: 0, left: false }).score).toBe(MAX_SCORE);
    expect(summarize({ kills: 20, misses: 7, left: false }).score).toBe(500 - 7 * MISS_PENALTY);
    expect(summarize({ kills: 1, misses: 30, left: false }).score).toBe(0);
  });
  it('탭 이탈은 무효', () => expect(summarize({ kills: 3, misses: 0, left: true }).valid).toBe(false));
});
