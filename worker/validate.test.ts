import { describe, it, expect } from 'vitest';
import { validateSubmission, allowByRate, LIMITS } from './validate';

const ok = { id: 'sapl', score: 640, durationMs: 42000, nick: '모난돌팬', input: 'mouse', seed: 1234, room: '' };

describe('순위 등록 검증', () => {
  it('정상 제출은 통과', () => expect(validateSubmission(ok)).toEqual({ ok: true, value: { ...ok, room: null } }));
  it('모르는 테스트는 거부', () => expect(validateSubmission({ ...ok, id: 'nope' })).toMatchObject({ ok: false, reason: 'unknown_test' }));
  it('점수 범위 밖은 거부', () => {
    expect(validateSubmission({ ...ok, score: 1001 })).toMatchObject({ ok: false, reason: 'score_range' });
    expect(validateSubmission({ ...ok, score: -1 })).toMatchObject({ ok: false, reason: 'score_range' });
    expect(validateSubmission({ ...ok, score: 12.5 })).toMatchObject({ ok: false, reason: 'score_range' });
  });
  it('너무 짧거나 긴 소요 시간은 거부', () => {
    expect(validateSubmission({ ...ok, durationMs: LIMITS.sapl.minDurationMs - 1 })).toMatchObject({ ok: false, reason: 'duration' });
    expect(validateSubmission({ ...ok, durationMs: LIMITS.sapl.maxDurationMs + 1 })).toMatchObject({ ok: false, reason: 'duration' });
  });
  it('닉네임 필터', () => {
    expect(validateSubmission({ ...ok, nick: '씨발' })).toMatchObject({ ok: false, reason: 'nick' });
    expect(validateSubmission({ ...ok, nick: '' })).toMatchObject({ ok: false, reason: 'nick' });
  });
  it('입력 방식과 시드', () => {
    expect(validateSubmission({ ...ok, input: 'pad' })).toMatchObject({ ok: false, reason: 'input' });
    expect(validateSubmission({ ...ok, seed: 0 })).toMatchObject({ ok: false, reason: 'seed' });
  });
  it('방 코드는 형식이 맞을 때만', () => {
    expect(validateSubmission({ ...ok, room: 'room1' })).toMatchObject({ ok: true, value: { room: 'room1' } });
    expect(validateSubmission({ ...ok, room: 'BAD!' })).toMatchObject({ ok: false, reason: 'room' });
  });
  it('객체가 아니면 거부', () => expect(validateSubmission(null)).toMatchObject({ ok: false, reason: 'shape' }));
});

describe('등록 횟수 제한', () => {
  it('10분에 5번까지', () => {
    const now = 1_000_000;
    expect(allowByRate([now - 1000, now - 2000, now - 3000, now - 4000], now)).toBe(true);
    expect(allowByRate([now - 1000, now - 2000, now - 3000, now - 4000, now - 5000], now)).toBe(false);
    expect(allowByRate([now - 700_000, now - 800_000, now - 900_000, now - 950_000, now - 999_000], now)).toBe(true);
  });
});
