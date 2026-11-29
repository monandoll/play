import { describe, it, expect } from 'vitest';
import { classifySource } from './source';

describe('source', () => {
  it('스트리머 방이 가장 먼저', () => expect(classifySource('https://x.io/t/a/?r=room1&utm_source=mail', 'https://google.com/')).toEqual({ kind: 'room', detail: 'room1' }));
  it('utm', () => expect(classifySource('https://x.io/?utm_source=chzzk_abc&utm_medium=dm', '')).toEqual({ kind: 'utm', detail: 'chzzk_abc' }));
  it('도전 링크', () => expect(classifySource('https://x.io/t/a/?s=1&p=10', '')).toEqual({ kind: 'challenge', detail: '' }));
  it('검색', () => {
    expect(classifySource('https://x.io/', 'https://www.google.com/')).toEqual({ kind: 'search', detail: 'google' });
    expect(classifySource('https://x.io/', 'https://search.naver.com/search.naver?query=비밀')).toEqual({ kind: 'search', detail: 'naver' });
    expect(classifySource('https://x.io/', 'https://m.search.daum.net/')).toEqual({ kind: 'search', detail: 'daum' });
  });
  it('검색어는 남기지 않는다', () => expect(JSON.stringify(classifySource('https://x.io/', 'https://search.naver.com/search.naver?query=비밀'))).not.toContain('비밀'));
  it('그 밖의 리퍼러는 호스트만', () => expect(classifySource('https://x.io/', 'https://arca.live/b/x/123?p=2')).toEqual({ kind: 'referral', detail: 'arca.live' }));
  it('없으면 direct', () => expect(classifySource('https://x.io/', '')).toEqual({ kind: 'direct', detail: '' }));
  it('깨진 값도 터지지 않는다', () => expect(classifySource('nope', '::::')).toEqual({ kind: 'direct', detail: '' }));
});
