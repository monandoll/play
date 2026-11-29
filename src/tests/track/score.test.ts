import { describe, it, expect } from 'vitest';
import { makePath, positionAt, summarize, DURATION_MS, MAX_SCORE } from './score';

describe('트래킹 점수', () => {
  it('같은 시드는 같은 경로', () => expect(positionAt(makePath(3), 4000)).toEqual(positionAt(makePath(3), 4000)));
  it('다른 시드는 다른 경로', () => expect(positionAt(makePath(3), 4000)).not.toEqual(positionAt(makePath(4), 4000)));
  it('표적은 항상 화면 안쪽', () => {
    const p = makePath(11);
    for (let t = 0; t <= DURATION_MS; t += 50) { const { x, y } = positionAt(p, t); expect(x).toBeGreaterThanOrEqual(0.1); expect(x).toBeLessThanOrEqual(0.9); expect(y).toBeGreaterThanOrEqual(0.15); expect(y).toBeLessThanOrEqual(0.85); }
  });
  it('순간이동하지 않는다(16ms에 화면의 3% 미만)', () => {
    const p = makePath(21);
    for (let t = 0; t < DURATION_MS; t += 16) { const a = positionAt(p, t), b = positionAt(p, t + 16); expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(0.03); }
  });
  it('올려 둔 시간 비율이 점수', () => {
    expect(summarize({ onMs: 7500, totalMs: 15000, left: false })).toMatchObject({ score: 500, valid: true, percent: 50 });
    expect(summarize({ onMs: 15000, totalMs: 15000, left: false }).score).toBe(1000);
    expect(summarize({ onMs: 0, totalMs: 15000, left: false }).score).toBe(0);
  });
  it('측정이 14초 미만이거나 탭을 떠나면 무효', () => {
    expect(summarize({ onMs: 5000, totalMs: 9000, left: false }).valid).toBe(false);
    expect(summarize({ onMs: 5000, totalMs: 15000, left: true }).valid).toBe(false);
  });
  it('만점은 1000', () => expect(MAX_SCORE).toBe(1000));
});
