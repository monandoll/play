import { describe, it, expect } from 'vitest';
import { makeSkills, idealCasts, castValue, summarize, DURATION_MS, VISIBLE_MS, SKILLS, EARLY_PENALTY, MAX_SCORE } from './score';

describe('쿨타임 테스트 점수', () => {
  it('스킬 4개, 쿨타임은 짧은 것부터 긴 것까지 서로 다르다', () => {
    for (let s = 1; s < 30; s++) {
      const k = makeSkills(s);
      expect(k).toHaveLength(SKILLS);
      for (let i = 1; i < k.length; i++) expect(k[i]).toBeGreaterThan(k[i - 1] + 800);
      expect(k[0]).toBeGreaterThanOrEqual(1800); expect(k[3]).toBeLessThanOrEqual(9000);
      k.forEach((c) => expect(c % 100).toBe(0));
    }
  });
  it('같은 시드는 같은 쿨타임', () => expect(makeSkills(4)).toEqual(makeSkills(4)));
  it('이론상 최대 횟수: 시작하자마자 한 번 + 쿨타임마다', () => {
    expect(idealCasts([2000], 10000)).toBe(5);
    expect(idealCasts([3000], 10000)).toBe(4);
    expect(idealCasts([2000, 5000], 10000)).toBe(7);
  });
  it('늦을수록 값이 줄어든다', () => {
    expect(castValue(0)).toBe(1); expect(castValue(150)).toBe(1);
    expect(castValue(900)).toBeCloseTo(0.2); expect(castValue(4000)).toBeCloseTo(0.2);
    expect(castValue(525)).toBeCloseTo(0.6);
    expect(EARLY_PENALTY).toBe(25); expect(VISIBLE_MS).toBe(10000);
  });
  it('합계 ÷ 최대 횟수 × 1000, 헛손질은 25점씩 감점', () => {
    expect(summarize({ values: Array(10).fill(1), early: 0, ideal: 10, left: false })).toMatchObject({ score: MAX_SCORE, valid: true, casts: 10 });
    expect(summarize({ values: Array(5).fill(1), early: 2, ideal: 10, left: false }).score).toBe(500 - 2 * EARLY_PENALTY);
    expect(summarize({ values: [0.2], early: 9, ideal: 10, left: false }).score).toBe(0);
  });
  it('1000점을 넘지 않는다', () => expect(summarize({ values: Array(12).fill(1), early: 0, ideal: 10, left: false }).score).toBe(1000));
  it('탭 이탈은 무효, 한 번도 안 쓰면 무효', () => {
    expect(summarize({ values: [1], early: 0, ideal: 10, left: true }).valid).toBe(false);
    expect(summarize({ values: [], early: 0, ideal: 10, left: false }).valid).toBe(false);
  });
  it('한 판은 75초', () => expect(DURATION_MS).toBe(75000));
});
