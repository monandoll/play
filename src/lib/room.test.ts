import { describe, it, expect } from 'vitest';
import { cleanRoom, roomSeed, buildRoomLink } from './room';
import { resolveSource, type Source } from './source';
import { parseChallenge, ROOM_RE } from './challenge';

describe('방 이름', () => {
  it('영문 소문자·숫자 3~16자만. 대문자와 공백은 정리해 준다', () => {
    expect(cleanRoom('dolssam')).toBe('dolssam');
    expect(cleanRoom('  DolSsam  ')).toBe('dolssam');
    expect(cleanRoom('dol ssam 01')).toBe('dolssam01');
  });
  it('한글, 기호, 너무 짧거나 긴 이름은 쓸 수 없다', () => {
    expect(cleanRoom('돌쌤')).toBeNull();
    expect(cleanRoom('a!')).toBeNull();
    expect(cleanRoom('ab')).toBeNull();
    expect(cleanRoom('a'.repeat(17))).toBeNull();
    expect(cleanRoom('')).toBeNull();
  });
  it('정리한 이름은 서버가 받는 형식과 같다', () => expect(ROOM_RE.test(cleanRoom('My Room 7')!)).toBe(true));
});

describe('방 링크', () => {
  it('같은 방·같은 게임이면 누구에게나 같은 문제 번호', () => {
    expect(roomSeed('dolssam', 'sapl')).toBe(roomSeed('dolssam', 'sapl'));
    expect(roomSeed('dolssam', 'sapl')).not.toBe(roomSeed('dolssam', 'flick'));
    expect(roomSeed('dolssam', 'sapl')).not.toBe(roomSeed('other', 'sapl'));
    const s = roomSeed('dolssam', 'sapl');
    expect(Number.isInteger(s) && s >= 1 && s <= 2147483647).toBe(true);
  });
  it('링크에는 방 이름과 문제 번호만 들어가고, 게임 화면이 그대로 읽는다', () => {
    const link = buildRoomLink('https://x.io/play/t/sapl/', 'dolssam', 'sapl');
    expect(link).toBe(`https://x.io/play/t/sapl/?r=dolssam&s=${roomSeed('dolssam', 'sapl')}`);
    expect(parseChallenge(new URL(link).searchParams, 1000, 'sapl')).toEqual({ seed: roomSeed('dolssam', 'sapl'), room: 'dolssam' });
  });
});

describe('유입 이어 붙이기(같은 탭에서 다른 페이지로 넘어갈 때)', () => {
  const room: Source = { kind: 'room', detail: 'dolssam' }, direct: Source = { kind: 'direct', detail: '' }, utm: Source = { kind: 'utm', detail: 's07' };
  it('사이트 안에서 넘어온 방문(direct)은 처음 들어온 경로를 이어받는다', () => {
    expect(resolveSource(direct, room)).toEqual(room);
    expect(resolveSource(direct, utm)).toEqual(utm);
  });
  it('새 경로로 들어오면 그쪽이 이긴다', () => {
    expect(resolveSource(utm, room)).toEqual(utm);
    expect(resolveSource({ kind: 'search', detail: 'google' }, utm)).toEqual({ kind: 'search', detail: 'google' });
  });
  it('방으로 들어온 사람이 도전 링크를 누르면 방은 그대로 남는다', () => {
    expect(resolveSource({ kind: 'challenge', detail: '' }, room)).toEqual(room);
    expect(resolveSource({ kind: 'challenge', detail: '' }, null)).toEqual({ kind: 'challenge', detail: '' });
  });
  it('저장된 것이 없거나 깨졌으면 지금 것 그대로', () => {
    expect(resolveSource(direct, null)).toEqual(direct);
    expect(resolveSource(direct, { kind: 'nope', detail: 'x' } as unknown as Source)).toEqual(direct);
    expect(resolveSource(direct, { kind: 'room', detail: 'BAD ROOM!' })).toEqual(direct);
  });
});
