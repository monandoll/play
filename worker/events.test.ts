import { describe, it, expect } from 'vitest';
import { validateEvent, deviceOf, isStreamerSignal, kstDay } from './events';

const ok = { name: 'complete', slug: 'sapl', source: 'search', sourceDetail: 'google', input: 'mouse', score: 640, valid: true, durationMs: 42000 };

describe('접속 이벤트 검증', () => {
  it('정상 이벤트는 통과하고 허용한 칸만 남는다', () => {
    const v = validateEvent({ ...ok, ip: '1.2.3.4', ua: 'x' });
    expect(v.ok).toBe(true);
    if (v.ok) { expect(v.value).toEqual({ name: 'complete', slug: 'sapl', source: 'search', sourceDetail: 'google', input: 'mouse', score: 640, valid: 1, via: '', durationMs: 42000, nick: '' }); }
  });
  it('모르는 이벤트 이름은 거부', () => expect(validateEvent({ ...ok, name: 'login' })).toMatchObject({ ok: false }));
  it('모르는 게임은 거부하되 일반 페이지 이름은 받는다', () => {
    expect(validateEvent({ ...ok, slug: 'nope' })).toMatchObject({ ok: false });
    expect(validateEvent({ name: 'visit', slug: 'home', source: 'direct', sourceDetail: '' })).toMatchObject({ ok: true });
    expect(validateEvent({ name: 'visit', slug: 'page', source: 'direct', sourceDetail: '' })).toMatchObject({ ok: true });
  });
  it('출처는 짧은 호스트·코드 모양만 받는다(주소 전체나 검색어는 거부)', () => {
    expect(validateEvent({ ...ok, sourceDetail: 'arca.live' })).toMatchObject({ ok: true });
    expect(validateEvent({ ...ok, sourceDetail: 'https://a.b/c?q=secret' })).toMatchObject({ ok: false });
    expect(validateEvent({ ...ok, sourceDetail: 'x'.repeat(80) })).toMatchObject({ ok: false });
    expect(validateEvent({ ...ok, source: 'weird' })).toMatchObject({ ok: false });
  });
  it('점수는 범위 안의 정수만, 아니면 비운다', () => {
    const v = validateEvent({ ...ok, score: 99999 }); expect(v.ok && v.value.score).toBe(null);
  });
  it('닉네임은 공유 이벤트에서만, 필터를 거쳐 남는다', () => {
    const a = validateEvent({ name: 'share', slug: 'sapl', source: 'direct', sourceDetail: '', nick: '돌멩이', via: 'link' }); expect(a.ok && a.value.nick).toBe('돌멩이');
    const b = validateEvent({ ...ok, nick: '돌멩이' }); expect(b.ok && b.value.nick).toBe('');
    const c = validateEvent({ name: 'share', slug: 'sapl', source: 'direct', sourceDetail: '', nick: '씨발' }); expect(c.ok && c.value.nick).toBe('');
  });
  it('객체가 아니면 거부', () => expect(validateEvent('x')).toMatchObject({ ok: false }));
});

describe('서버가 붙이는 값', () => {
  it('기기 종류', () => {
    expect(deviceOf('Mozilla/5.0 (Linux; Android 14; Pixel 7) Mobile Safari')).toBe('mobile');
    expect(deviceOf('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)')).toBe('mobile');
    expect(deviceOf('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130')).toBe('desktop');
    expect(deviceOf('')).toBe('unknown');
  });
  it('스트리머 신호: 방송 플랫폼 유입, 스트리머 코드, 방 코드', () => {
    expect(isStreamerSignal('stream', 'chzzk')).toBe(true);
    expect(isStreamerSignal('room', 'abc12')).toBe(true);
    expect(isStreamerSignal('utm', 's07')).toBe(true);
    expect(isStreamerSignal('utm', 'c_fmk')).toBe(false);
    expect(isStreamerSignal('search', 'google')).toBe(false);
  });
  it('날짜는 한국 시간 기준', () => {
    expect(kstDay(Date.UTC(2026, 10, 29, 14, 59))).toBe('2026-11-29');
    expect(kstDay(Date.UTC(2026, 10, 29, 15, 1))).toBe('2026-11-30');
  });
});
