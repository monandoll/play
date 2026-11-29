import { describe, it, expect } from 'vitest';
import { makeRounds, markerAt, pointsForError, summarize, ROUNDS, MAX_SCORE } from './score';

describe('칼타이밍 점수', () => {
  it('8판, 주기 0.6~1.1초, 목표는 15~85% 사이', () => {
    const r = makeRounds(4);
    expect(r).toHaveLength(ROUNDS);
    r.forEach((x) => { expect(x.periodMs).toBeGreaterThanOrEqual(600); expect(x.periodMs).toBeLessThanOrEqual(1100); expect(x.center).toBeGreaterThanOrEqual(0.15); expect(x.center).toBeLessThanOrEqual(0.85); });
  });
  it('같은 시드는 같은 문제', () => expect(makeRounds(2)).toEqual(makeRounds(2)));
  it('바늘은 0과 1 사이를 왕복한다', () => {
    const r = { periodMs: 1000, center: 0.5 };
    expect(markerAt(r, 0)).toBeCloseTo(0); expect(markerAt(r, 250)).toBeCloseTo(0.5); expect(markerAt(r, 500)).toBeCloseTo(1);
    expect(markerAt(r, 750)).toBeCloseTo(0.5); expect(markerAt(r, 1000)).toBeCloseTo(0); expect(markerAt(r, 1250)).toBeCloseTo(0.5);
  });
  it('오차 → 점수', () => {
    expect(ROUNDS).toBe(8);
    expect(pointsForError(0)).toBe(125); expect(pointsForError(0.01)).toBe(125);
    expect(pointsForError(0.12)).toBe(0); expect(pointsForError(0.6)).toBe(0);
    expect(pointsForError(0.065)).toBe(62); // 125 × 0.055/0.11 = 62.49…
  });
  it('합산과 평균 오차', () => {
    const s = summarize({ errors: [0, 0.01, 0.065, 0.12, null], voids: 0, left: false });
    expect(s.score).toBe(312); expect(s.valid).toBe(true); expect(s.perfect).toBe(2); expect(s.avgErrorPct).toBe(5);
  });
  it('무효 조건', () => {
    expect(summarize({ errors: [0, 0], voids: 3, left: false }).valid).toBe(false);
    expect(summarize({ errors: [0], voids: 0, left: true }).valid).toBe(false);
  });
  it('만점은 1000', () => expect(MAX_SCORE).toBe(1000));
});
