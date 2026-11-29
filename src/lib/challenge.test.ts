import { describe, it, expect } from 'vitest';
import { buildChallengeQuery, parseChallenge } from './challenge';

describe('challenge', () => {
  it('왕복한다', () => {
    const q = buildChallengeQuery({ seed: 123456, score: 870, nick: '모난돌', input: 'mouse', room: 'abc12' });
    const c = parseChallenge(new URLSearchParams(q), 1000);
    expect(c).toEqual({ seed: 123456, score: 870, nick: '모난돌', input: 'mouse', room: 'abc12' });
  });
  it('상대 기록 없이 시드만 있어도 된다', () => {
    const c = parseChallenge(new URLSearchParams('s=42'), 1000);
    expect(c).toEqual({ seed: 42 });
  });
  it('시드가 없거나 깨졌으면 null', () => {
    expect(parseChallenge(new URLSearchParams(''), 1000)).toBeNull();
    expect(parseChallenge(new URLSearchParams('s=abc'), 1000)).toBeNull();
    expect(parseChallenge(new URLSearchParams('s=-3'), 1000)).toBeNull();
    expect(parseChallenge(new URLSearchParams('s=99999999999'), 1000)).toBeNull();
  });
  it('범위 밖 점수는 버린다', () => {
    expect(parseChallenge(new URLSearchParams('s=1&p=5000'), 1000)).toEqual({ seed: 1 });
    expect(parseChallenge(new URLSearchParams('s=1&p=-1'), 1000)).toEqual({ seed: 1 });
    expect(parseChallenge(new URLSearchParams('s=1&p=12.5'), 1000)).toEqual({ seed: 1 });
  });
  it('닉네임은 필터를 거친다', () => {
    const c = parseChallenge(new URLSearchParams('s=1&p=10&n=' + encodeURIComponent('<b>hi</b>')), 1000);
    expect(c?.nick).toBe('bhib');
    const bad = parseChallenge(new URLSearchParams('s=1&p=10&n=' + encodeURIComponent('http://x.com')), 1000);
    expect(bad?.nick).toBeUndefined();
  });
  it('입력 방식은 mouse, touch만', () => {
    expect(parseChallenge(new URLSearchParams('s=1&i=pad'), 1000)).toEqual({ seed: 1 });
    expect(parseChallenge(new URLSearchParams('s=1&i=touch'), 1000)).toEqual({ seed: 1, input: 'touch' });
  });
  it('방 코드는 영문 소문자·숫자 3~16자만', () => {
    expect(parseChallenge(new URLSearchParams('s=1&r=AB'), 1000)).toEqual({ seed: 1 });
    expect(parseChallenge(new URLSearchParams('s=1&r=room_1'), 1000)).toEqual({ seed: 1 });
    expect(parseChallenge(new URLSearchParams('s=1&r=room1'), 1000)).toEqual({ seed: 1, room: 'room1' });
  });
});
