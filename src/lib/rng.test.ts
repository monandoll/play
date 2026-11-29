import { describe, it, expect } from 'vitest';
import { createRng, seedFromString, randomSeed } from './rng';

describe('rng', () => {
  it('같은 시드는 같은 수열을 낸다', () => {
    const a = createRng(12345), b = createRng(12345);
    const xs = Array.from({ length: 20 }, () => a.next());
    const ys = Array.from({ length: 20 }, () => b.next());
    expect(xs).toEqual(ys);
  });
  it('다른 시드는 다른 수열을 낸다', () => {
    expect(createRng(1).next()).not.toBe(createRng(2).next());
  });
  it('0 이상 1 미만', () => {
    const r = createRng(7);
    for (let i = 0; i < 1000; i++) { const v = r.next(); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(1); }
  });
  it('int는 범위를 지킨다', () => {
    const r = createRng(9);
    for (let i = 0; i < 500; i++) { const v = r.int(3, 6); expect(v).toBeGreaterThanOrEqual(3); expect(v).toBeLessThanOrEqual(6); expect(Number.isInteger(v)).toBe(true); }
  });
  it('문자열 시드는 결정적이다', () => {
    expect(seedFromString('모난돌')).toBe(seedFromString('모난돌'));
    expect(seedFromString('a')).not.toBe(seedFromString('b'));
  });
  it('randomSeed는 1 이상 2^31 미만의 정수', () => {
    const s = randomSeed();
    expect(Number.isInteger(s)).toBe(true); expect(s).toBeGreaterThan(0); expect(s).toBeLessThan(2 ** 31);
  });
});
