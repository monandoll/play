import { describe, it, expect } from 'vitest';
import { makeRounds, pointsFromMedian, summarize, MAX_SCORE } from './score';

describe('반응속도 대결 점수', () => {
  it('신호 9개 중 속임 3개, 첫 신호는 진짜', () => {
    for (let s = 1; s < 40; s++) {
      const r = makeRounds(s);
      expect(r).toHaveLength(9);
      expect(r.filter((x) => x.fake).length).toBe(3);
      expect(r[0].fake).toBe(false);
      r.forEach((x) => { expect(x.waitMs).toBeGreaterThanOrEqual(1200); expect(x.waitMs).toBeLessThanOrEqual(3500); });
    }
  });
  it('같은 시드는 같은 신호', () => expect(makeRounds(9)).toEqual(makeRounds(9)));
  it('중앙값 → 점수', () => {
    expect(pointsFromMedian(130)).toBe(1000);
    expect(pointsFromMedian(120)).toBe(1000);
    expect(pointsFromMedian(380)).toBe(0);
    expect(pointsFromMedian(700)).toBe(0);
    expect(pointsFromMedian(255)).toBe(500);
    expect(pointsFromMedian(180)).toBe(800);
  });
  it('실수 1번에 120점 감점, 0점 아래로는 안 내려간다', () => {
    const s = summarize({ times: [200, 210, 220, 230, 240], mistakes: 2, voids: 0, left: false });
    expect(s.medianMs).toBe(220); expect(s.score).toBe(640 - 240); expect(s.valid).toBe(true);
    expect(summarize({ times: [480, 490, 495], mistakes: 5, voids: 0, left: false }).score).toBe(0);
  });
  it('유효 기록이 3개 미만이면 무효', () => expect(summarize({ times: [200, 210], mistakes: 0, voids: 0, left: false }).valid).toBe(false));
  it('100ms 미만이 3번 이상이면 무효', () => expect(summarize({ times: [200, 210, 220], mistakes: 0, voids: 3, left: false }).valid).toBe(false));
  it('탭을 떠났으면 무효', () => expect(summarize({ times: [200, 210, 220], mistakes: 0, voids: 0, left: true }).valid).toBe(false));
  it('만점은 1000', () => expect(MAX_SCORE).toBe(1000));
});
