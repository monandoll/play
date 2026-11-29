import { describe, it, expect } from 'vitest';
import { makeRounds, roundPoints, summarize, ROUNDS, STRIKES, MAX_SCORE } from './score';

describe('한타 각 테스트 점수', () => {
  it('30판, 아군과 적 수는 같지 않고, 갈수록 많아지고 짧게 보인다', () => {
    const r = makeRounds(5);
    expect(r).toHaveLength(ROUNDS);
    r.forEach((x) => { expect(x.ally).not.toBe(x.enemy); expect(x.dots).toHaveLength(x.ally + x.enemy); expect(x.dots.filter((d) => d.ally).length).toBe(x.ally); });
    expect(r[0].showMs).toBe(1000); expect(r[29].showMs).toBe(300);
    r.forEach((x) => expect(Math.abs(x.ally - x.enemy)).toBeLessThanOrEqual(2));
    expect(r[0].ally + r[0].enemy).toBeLessThan(r[29].ally + r[29].enemy);
    expect(Math.abs(r[29].ally - r[29].enemy)).toBe(1);
  });
  it('점은 화면 안쪽, 서로 겹치지 않는다', () => {
    for (const x of makeRounds(9)) x.dots.forEach((d, i) => {
      expect(d.x).toBeGreaterThanOrEqual(0.06); expect(d.x).toBeLessThanOrEqual(0.94); expect(d.y).toBeGreaterThanOrEqual(0.08); expect(d.y).toBeLessThanOrEqual(0.92);
      x.dots.slice(0, i).forEach((o) => expect(Math.hypot(d.x - o.x, d.y - o.y)).toBeGreaterThanOrEqual(0.07));
    });
  });
  it('싸워야 하는 판과 빼야 하는 판이 섞여 있다', () => {
    const r = makeRounds(11), fight = r.filter((x) => x.ally > x.enemy).length;
    expect(fight).toBeGreaterThanOrEqual(9); expect(fight).toBeLessThanOrEqual(21);
  });
  it('같은 시드는 같은 문제', () => expect(makeRounds(2)).toEqual(makeRounds(2)));
  it('한 판 점수: 맞히면 75% + 속도 25%', () => {
    const full = MAX_SCORE / ROUNDS;
    expect(roundPoints(true, 300)).toBeCloseTo(full); expect(roundPoints(true, 500)).toBeCloseTo(full);
    expect(roundPoints(true, 1800)).toBeCloseTo(full * 0.75); expect(roundPoints(true, 1150)).toBeCloseTo(full * 0.875);
    expect(roundPoints(false, 500)).toBe(0);
  });
  it('합산', () => {
    const s = summarize({ points: Array(30).fill(MAX_SCORE / ROUNDS), strikes: 0, left: false });
    expect(s).toMatchObject({ score: 1000, valid: true, rounds: 30, correct: 30 });
    expect(summarize({ points: [0, 0, 0], strikes: STRIKES, left: false })).toMatchObject({ score: 0, valid: true, rounds: 3, correct: 0 });
  });
  it('탭 이탈은 무효', () => expect(summarize({ points: [10], strikes: 0, left: true }).valid).toBe(false));
});
