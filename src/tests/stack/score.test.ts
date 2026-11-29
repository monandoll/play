import { describe, it, expect } from 'vitest';
import { makeFloors, blockX, drop, summarize, FLOORS, BASE_W, SPAN, PERFECT, MAX_SCORE } from './score';

describe('탑 쌓기 점수', () => {
  it('25층, 층이 올라갈수록 빨라진다', () => {
    const f = makeFloors(3);
    expect(f).toHaveLength(FLOORS);
    expect(f[FLOORS - 1].periodMs).toBeLessThan(f[0].periodMs);
    f.forEach((x) => { expect(x.periodMs).toBeGreaterThanOrEqual(600); expect(x.periodMs).toBeLessThanOrEqual(1800); });
    expect(PERFECT).toBe(3); expect(BASE_W).toBe(170);
  });
  it('같은 시드는 같은 층', () => expect(makeFloors(2)).toEqual(makeFloors(2)));
  it('블록은 판 안에서 왕복한다', () => {
    const f = { periodMs: 2000, fromLeft: true };
    expect(blockX(f, 0, 100)).toBeCloseTo(0); expect(blockX(f, 1000, 100)).toBeCloseTo(SPAN - 100); expect(blockX(f, 2000, 100)).toBeCloseTo(0);
    expect(blockX({ periodMs: 2000, fromLeft: false }, 0, 100)).toBeCloseTo(SPAN - 100);
  });
  it('겹친 만큼만 남는다', () => {
    expect(drop(100, 200, 150, 200)).toEqual({ x: 150, w: 150, ratio: 0.75, perfect: false });
    expect(drop(100, 200, 50, 200)).toEqual({ x: 100, w: 150, ratio: 0.75, perfect: false });
  });
  it('거의 정확하면 폭이 줄지 않는다', () => {
    expect(drop(100, 200, 100 + PERFECT, 200)).toEqual({ x: 100, w: 200, ratio: 1, perfect: true });
    expect(drop(100, 200, 100 - PERFECT, 200)).toEqual({ x: 100, w: 200, ratio: 1, perfect: true });
  });
  it('완전히 빗나가면 폭 0', () => expect(drop(100, 200, 320, 200)).toMatchObject({ w: 0, ratio: 0 }));
  it('층마다 겹친 비율 × 40점', () => {
    expect(summarize({ ratios: Array(25).fill(1), left: false })).toMatchObject({ score: MAX_SCORE, valid: true, floors: 25, perfects: 25 });
    expect(summarize({ ratios: [1, 0.5, 0.75, 0], left: false })).toMatchObject({ score: 90, floors: 3 });
  });
  it('탭 이탈은 무효', () => expect(summarize({ ratios: [1], left: true }).valid).toBe(false));
  it('바닥 폭과 판 폭', () => { expect(BASE_W).toBeLessThan(SPAN); expect(BASE_W).toBeGreaterThan(SPAN / 4); });
});
