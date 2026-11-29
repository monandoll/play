import { describe, it, expect } from 'vitest';
import { cleanNickname } from './nickname';

describe('nickname', () => {
  it('평범한 닉네임은 통과', () => {
    expect(cleanNickname('모난돌')).toEqual({ ok: true, value: '모난돌' });
    expect(cleanNickname('  player_01 ')).toEqual({ ok: true, value: 'player_01' });
  });
  it('특수문자는 지운다', () => expect(cleanNickname('<b>hi</b>')).toEqual({ ok: true, value: 'bhib' }));
  it('12자를 넘으면 자른다', () => expect(cleanNickname('가나다라마바사아자차카타파하').value).toBe('가나다라마바사아자차카타'));
  it('비면 거부', () => { expect(cleanNickname('').ok).toBe(false); expect(cleanNickname('   ').ok).toBe(false); expect(cleanNickname('!!!').ok).toBe(false); });
  it('주소·연락처 모양은 거부', () => {
    expect(cleanNickname('http://x.com').ok).toBe(false);
    expect(cleanNickname('www.site.kr').ok).toBe(false);
    expect(cleanNickname('01012345678').ok).toBe(false);
    expect(cleanNickname('a@b.com').ok).toBe(false);
  });
  it('금칙어는 거부(띄어쓰기·기호로 쪼개도)', () => {
    expect(cleanNickname('씨발').ok).toBe(false);
    expect(cleanNickname('씨 발').ok).toBe(false);
    expect(cleanNickname('fuck').ok).toBe(false);
    expect(cleanNickname('F.U.C.K').ok).toBe(false);
    expect(cleanNickname('운영자').ok).toBe(false);
  });
});
