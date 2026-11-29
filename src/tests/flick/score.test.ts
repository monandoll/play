import { describe, it, expect } from 'vitest';
import { makeTargets, pointsForHit, summarize, TARGETS, MAX_SCORE } from './score';

describe('플릭 에임 점수', () => {
  it('표적 20개, 화면 안쪽, 바로 앞 표적과 충분히 떨어진다', () => {
    const t = makeTargets(3);
    expect(t).toHaveLength(TARGETS);
    t.forEach((p, i) => {
      expect(p.x).toBeGreaterThanOrEqual(0.08); expect(p.x).toBeLessThanOrEqual(0.92);
      expect(p.y).toBeGreaterThanOrEqual(0.12); expect(p.y).toBeLessThanOrEqual(0.88);
      if (i) expect(Math.hypot(p.x - t[i - 1].x, p.y - t[i - 1].y)).toBeGreaterThanOrEqual(0.25);
    });
  });
  it('같은 시드는 같은 표적', () => expect(makeTargets(8)).toEqual(makeTargets(8)));
  it('표적당 점수', () => {
    expect(pointsForHit(300)).toBe(50);
    expect(pointsForHit(350)).toBe(50);
    expect(pointsForHit(1200)).toBe(10);
    expect(pointsForHit(2000)).toBe(10);
    expect(pointsForHit(775)).toBe(30);
  });
  it('빗나간 클릭은 10점 감점', () => {
    const s = summarize({ hitTimes: [350, 350, 350], misses: 2, voids: 0, left: false });
    expect(s.score).toBe(150 - 20); expect(s.hits).toBe(3); expect(s.medianMs).toBe(350);
  });
  it('0점 아래로는 안 내려간다', () => expect(summarize({ hitTimes: [1500], misses: 9, voids: 0, left: false }).score).toBe(0));
  it('80ms 미만이 3번 이상이거나 탭을 떠나면 무효', () => {
    expect(summarize({ hitTimes: [400], misses: 0, voids: 3, left: false }).valid).toBe(false);
    expect(summarize({ hitTimes: [400], misses: 0, voids: 0, left: true }).valid).toBe(false);
  });
  it('하나도 못 맞히면 무효', () => expect(summarize({ hitTimes: [], misses: 0, voids: 0, left: false }).valid).toBe(false));
  it('만점은 1000', () => expect(MAX_SCORE).toBe(1000));
});
