import { describe, it, expect } from 'vitest';
import { median, clamp, mean } from './stats';

describe('stats', () => {
  it('홀수 개 중앙값', () => expect(median([5, 1, 3])).toBe(3));
  it('짝수 개 중앙값은 가운데 둘의 평균', () => expect(median([4, 1, 3, 2])).toBe(2.5));
  it('빈 배열은 NaN', () => expect(Number.isNaN(median([]))).toBe(true));
  it('원본을 바꾸지 않는다', () => { const a = [3, 1, 2]; median(a); expect(a).toEqual([3, 1, 2]); });
  it('clamp', () => { expect(clamp(5, 0, 3)).toBe(3); expect(clamp(-1, 0, 3)).toBe(0); expect(clamp(2, 0, 3)).toBe(2); });
  it('mean', () => { expect(mean([1, 2, 3])).toBe(2); expect(Number.isNaN(mean([]))).toBe(true); });
});
