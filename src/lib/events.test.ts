import { describe, it, expect } from 'vitest';
import { makeEvent, EVENT_NAMES } from './events';

describe('events', () => {
  it('정해진 이름만 받는다', () => {
    expect(EVENT_NAMES).toEqual(['visit', 'start', 'complete', 'share', 'rank_submit']);
    // @ts-expect-error 없는 이름
    expect(() => makeEvent('login', { slug: 'a' })).toThrow();
  });
  it('허용한 키만 남긴다', () => {
    const e = makeEvent('complete', { slug: 'a', score: 10, input: 'mouse', source: 'search', sourceDetail: 'google', nick: '누구', ip: '1.2.3.4', ua: 'x' } as any, 1000);
    expect(e).toEqual({ name: 'complete', t: 1000, slug: 'a', score: 10, input: 'mouse', source: 'search', sourceDetail: 'google' });
  });
  it('닉네임·주소·기기 식별 값은 들어가지 않는다', () => {
    const e = makeEvent('visit', { slug: 'a', nick: '누구', email: 'a@b.c', deviceId: 'zzz' } as any, 1);
    expect(Object.keys(e).sort()).toEqual(['name', 'slug', 't']);
  });
  it('닉네임은 공유할 때만, 필터를 거친 것만 남긴다', () => {
    expect(makeEvent('share', { slug: 'a', nick: '돌멩이' } as any, 1)).toMatchObject({ nick: '돌멩이' });
    expect(makeEvent('share', { slug: 'a', nick: 'http://x.com' } as any, 1)).not.toHaveProperty('nick');
    expect(makeEvent('complete', { slug: 'a', nick: '돌멩이' } as any, 1)).not.toHaveProperty('nick');
  });
});
