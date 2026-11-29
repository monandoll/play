import { describe, it, expect } from 'vitest';
import { makeRounds, countCorrect, summarize, COUNTS, CELLS, TOTAL, MAX_SCORE } from './score';

describe('미니맵 기억 점수', () => {
  it('5판: 점 4, 5, 6, 7, 8개, 칸은 겹치지 않는다', () => {
    const r = makeRounds(5);
    expect(r.map((x) => x.length)).toEqual(COUNTS);
    r.forEach((cells) => { expect(new Set(cells).size).toBe(cells.length); cells.forEach((c) => { expect(c).toBeGreaterThanOrEqual(0); expect(c).toBeLessThan(CELLS); }); });
    expect(TOTAL).toBe(30); expect(COUNTS).toEqual([4, 5, 6, 7, 8]);
  });
  it('같은 시드는 같은 문제', () => expect(makeRounds(8)).toEqual(makeRounds(8)));
  it('맞힌 칸 세기(중복 답은 한 번만)', () => {
    expect(countCorrect([1, 5, 9], [9, 1, 30])).toBe(2);
    expect(countCorrect([1, 5, 9], [1, 1, 1])).toBe(1);
    expect(countCorrect([1, 5, 9], [])).toBe(0);
  });
  it('점수 = 맞힌 칸 ÷ 30 × 1000', () => {
    expect(summarize({ correct: [4, 5, 6, 7, 8], left: false })).toMatchObject({ score: 1000, valid: true, total: 30 });
    expect(summarize({ correct: [4, 4, 4, 2, 1], left: false }).score).toBe(500);
    expect(summarize({ correct: [0, 0, 0, 0, 0], left: false }).score).toBe(0);
  });
  it('탭을 떠나면 무효', () => expect(summarize({ correct: [4, 5, 6, 7, 8], left: true }).valid).toBe(false));
  it('만점은 1000', () => expect(MAX_SCORE).toBe(1000));
});
