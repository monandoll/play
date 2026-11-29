import { describe, it, expect } from 'vitest';
import { makeTargets, pointsForHit, summarize, ENEMIES, FRIENDS, MAX_SCORE } from './score';

describe('피아식별 점수', () => {
  it('표적 16개: 적 10, 아군 6, 첫 표적은 적', () => {
    for (let s = 1; s < 40; s++) {
      const t = makeTargets(s);
      expect(t).toHaveLength(ENEMIES + FRIENDS);
      expect(t.filter((x) => x.friend).length).toBe(FRIENDS);
      expect(t[0].friend).toBe(false);
      t.forEach((x) => { expect(x.x).toBeGreaterThanOrEqual(0.1); expect(x.x).toBeLessThanOrEqual(0.9); expect(x.gapMs).toBeGreaterThanOrEqual(500); expect(x.gapMs).toBeLessThanOrEqual(1300); });
    }
  });
  it('같은 시드는 같은 표적', () => expect(makeTargets(6)).toEqual(makeTargets(6)));
  it('적 명중 점수', () => {
    expect(pointsForHit(200)).toBe(100); expect(pointsForHit(230)).toBe(100);
    expect(pointsForHit(650)).toBe(40); expect(pointsForHit(440)).toBe(70);
    expect(ENEMIES + FRIENDS).toBe(16);
  });
  it('아군을 쏘면 150점 감점', () => {
    const s = summarize({ hitTimes: [230, 230, 230], friendlyShots: 1, voids: 0, left: false });
    expect(s.score).toBe(300 - 150); expect(s.hits).toBe(3); expect(s.friendlyShots).toBe(1);
  });
  it('0점 아래로는 안 내려간다', () => expect(summarize({ hitTimes: [900], friendlyShots: 4, voids: 0, left: false }).score).toBe(0));
  it('전부 빠르게 맞히고 아군을 안 쏘면 1000', () => expect(summarize({ hitTimes: Array(10).fill(200), friendlyShots: 0, voids: 0, left: false }).score).toBe(MAX_SCORE));
  it('무효 조건', () => {
    expect(summarize({ hitTimes: [300], friendlyShots: 0, voids: 3, left: false }).valid).toBe(false);
    expect(summarize({ hitTimes: [300], friendlyShots: 0, voids: 0, left: true }).valid).toBe(false);
    expect(summarize({ hitTimes: [], friendlyShots: 0, voids: 0, left: false }).valid).toBe(false);
  });
});
