import { describe, it, expect } from 'vitest';
import { ageBand, AGE_BANDS } from './age';

describe('age band', () => {
  it('경계값', () => {
    expect(ageBand(1000, 1000)).toBe('10대');
    expect(ageBand(900, 1000)).toBe('10대');
    expect(ageBand(899, 1000)).toBe('20대 초반');
    expect(ageBand(700, 1000)).toBe('20대 후반');
    expect(ageBand(650, 1000)).toBe('30대 초반');
    expect(ageBand(500, 1000)).toBe('30대 후반');
    expect(ageBand(400, 1000)).toBe('40대');
    expect(ageBand(300, 1000)).toBe('50대');
    expect(ageBand(299, 1000)).toBe('60대 이상');
    expect(ageBand(0, 1000)).toBe('60대 이상');
  });
  it('최고점이 달라도 비율로 본다', () => expect(ageBand(45, 50)).toBe('10대'));
  it('표는 높은 비율부터 정렬', () => {
    for (let i = 1; i < AGE_BANDS.length; i++) expect(AGE_BANDS[i].min).toBeLessThan(AGE_BANDS[i - 1].min);
  });
});
