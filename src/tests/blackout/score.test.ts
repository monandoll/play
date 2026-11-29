import { describe, it, expect } from 'vitest';
import { makeWaves, scoreWave, summarize, WAVES, LIVES, MAX_SCORE } from './score';

describe('암전 서바이벌 점수', () => {
  it('웨이브 40개, 제한 시간은 3.0초에서 줄어 0.9초에서 멈춘다', () => {
    const w = makeWaves(7);
    expect(w).toHaveLength(WAVES);
    expect(w[0].windowMs).toBe(3000); expect(w[1].windowMs).toBe(2930); expect(w[39].windowMs).toBe(900);
    w.forEach((x, i) => { expect(x.dir).toBeGreaterThanOrEqual(0); expect(x.dir).toBeLessThan(8); if (i) expect(x.dir).not.toBe(w[i - 1].dir); });
  });
  it('아군 발소리는 13번째 웨이브부터, 연달아 나오지 않는다', () => {
    for (let s = 1; s < 40; s++) {
      const w = makeWaves(s);
      expect(w.slice(0, 12).some((x) => x.friendly)).toBe(false);
      expect(w.filter((x) => x.friendly).length).toBeGreaterThanOrEqual(3);
      w.forEach((x, i) => { if (i && x.friendly) expect(w[i - 1].friendly).toBe(false); });
    }
  });
  it('같은 시드는 같은 웨이브', () => expect(makeWaves(3)).toEqual(makeWaves(3)));
  it('적: 정확 25, 옆 칸 10(목숨 유지), 그 밖은 목숨 -1', () => {
    expect(scoreWave({ dir: 2, friendly: false }, 2, 800)).toEqual({ points: 25, lifeLost: false, kind: 'block' });
    expect(scoreWave({ dir: 0, friendly: false }, 7, 800)).toEqual({ points: 10, lifeLost: false, kind: 'graze' });
    expect(scoreWave({ dir: 0, friendly: false }, 4, 800)).toEqual({ points: 0, lifeLost: true, kind: 'hit' });
    expect(scoreWave({ dir: 0, friendly: false }, null, 3000)).toEqual({ points: 0, lifeLost: true, kind: 'hit' });
  });
  it('아군: 안 누르면 25, 누르면 목숨 -1', () => {
    expect(scoreWave({ dir: 3, friendly: true }, null, 3000)).toEqual({ points: 25, lifeLost: false, kind: 'pass' });
    expect(scoreWave({ dir: 3, friendly: true }, 3, 700)).toEqual({ points: 0, lifeLost: true, kind: 'teamkill' });
  });
  it('0.15초 안에 누른 것은 점수도 감점도 없다', () => expect(scoreWave({ dir: 2, friendly: false }, 2, 100)).toEqual({ points: 0, lifeLost: false, kind: 'void' }));
  it('합산', () => {
    const r = [{ points: 25, lifeLost: false, kind: 'block' }, { points: 10, lifeLost: false, kind: 'graze' }, { points: 0, lifeLost: true, kind: 'hit' }] as const;
    expect(summarize([...r], false, false)).toMatchObject({ score: 35, valid: true, waves: 3, blocks: 1, livesLeft: LIVES - 1 });
  });
  it('전부 막으면 1000', () => expect(summarize(Array(40).fill({ points: 25, lifeLost: false, kind: 'block' }), false, false).score).toBe(MAX_SCORE));
  it('탭 이탈·소리 실패는 무효', () => {
    expect(summarize([], true, false).valid).toBe(false);
    expect(summarize([], false, true).valid).toBe(false);
  });
});
