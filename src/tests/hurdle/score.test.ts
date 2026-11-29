import { describe, it, expect } from 'vitest';
import { makeCourse, distanceAt, jumpY, clears, summarize, DURATION_MS, JUMP_MS, HURDLE_H, LIVES, MAX_SCORE } from './score';

describe('허들 달리기 점수', () => {
  it('같은 시드는 같은 코스', () => expect(makeCourse(4)).toEqual(makeCourse(4)));
  it('허들 사이 시간은 점프 한 번 + 반응할 틈보다 길다', () => {
    const c = makeCourse(6);
    expect(c[0].t).toBeGreaterThanOrEqual(1500);
    for (let i = 1; i < c.length; i++) expect(c[i].t - c[i - 1].t).toBeGreaterThanOrEqual(JUMP_MS + 220);
    expect(c[c.length - 1].t).toBeLessThan(DURATION_MS - 500);
    expect(c.length).toBeGreaterThanOrEqual(55); expect(LIVES).toBe(2);
    expect(distanceAt(1000)).toBeGreaterThan(400);
  });
  it('뒤로 갈수록 간격이 좁아진다', () => {
    const c = makeCourse(7), gaps = c.slice(1).map((h, i) => h.t - c[i].t);
    const head = gaps.slice(0, 10).reduce((a, b) => a + b) / 10, tail = gaps.slice(-10).reduce((a, b) => a + b) / 10;
    expect(tail).toBeLessThan(head);
  });
  it('달린 거리는 계속 늘고 점점 빨라진다', () => {
    expect(distanceAt(0)).toBe(0);
    const a = distanceAt(10000) - distanceAt(0), b = distanceAt(60000) - distanceAt(50000);
    expect(b).toBeGreaterThan(a);
  });
  it('점프는 포물선: 처음과 끝은 바닥, 가운데가 꼭대기', () => {
    expect(jumpY(0)).toBe(0); expect(jumpY(JUMP_MS)).toBe(0); expect(jumpY(JUMP_MS + 100)).toBe(0); expect(jumpY(-5)).toBe(0);
    expect(jumpY(JUMP_MS / 2)).toBeGreaterThan(HURDLE_H * 2);
    expect(jumpY(JUMP_MS / 4)).toBeCloseTo(jumpY((JUMP_MS * 3) / 4));
  });
  it('허들 높이보다 높이 떠 있으면 넘는다', () => {
    expect(clears(HURDLE_H + 1)).toBe(true); expect(clears(HURDLE_H - 1)).toBe(false); expect(clears(0)).toBe(false);
  });
  it('넘은 허들 ÷ 전체 × 1000', () => {
    expect(summarize({ cleared: 25, total: 50, left: false })).toMatchObject({ score: 500, valid: true });
    expect(summarize({ cleared: 50, total: 50, left: false }).score).toBe(MAX_SCORE);
    expect(summarize({ cleared: 0, total: 50, left: false }).score).toBe(0);
  });
  it('탭 이탈은 무효', () => expect(summarize({ cleared: 10, total: 50, left: true }).valid).toBe(false));
});
