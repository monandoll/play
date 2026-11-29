import { describe, it, expect } from 'vitest';
import { combine } from './combine';

describe('묶음 합산', () => {
  it('평균을 반올림한다', () => expect(combine([{ slug: 'a', score: 700 }, { slug: 'b', score: 801 }, { slug: 'c', score: 600 }]).score).toBe(700));
  it('가장 높은 종목이 유형이 된다', () => expect(combine([{ slug: 'a', score: 700 }, { slug: 'b', score: 801 }, { slug: 'c', score: 600 }]).best).toBe('b'));
  it('동점이면 앞 종목', () => expect(combine([{ slug: 'a', score: 500 }, { slug: 'b', score: 500 }]).best).toBe('a'));
  it('빈 목록은 0점', () => expect(combine([])).toEqual({ score: 0, best: '' }));
});
