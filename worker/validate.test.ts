import { describe, it, expect } from 'vitest';
import { validateSubmission, validateSessionRequest, checkElapsed, allowByRate, LIMITS, GRACE_MS, RESULT_WAIT_MS } from './validate';

const ok = { id: 'sapl', seed: 1234, t: 1_700_000_000_000, sig: 'a'.repeat(32), nick: '모난돌팬', input: 'mouse', room: '', steps: [{ answers: [] }] };

describe('순위 등록 검증(모양)', () => {
  it('정상 제출은 통과', () => expect(validateSubmission(ok)).toEqual({ ok: true, value: { ...ok, room: null } }));
  it('브라우저가 보낸 점수는 받지 않는다(있어도 버린다)', () => {
    const v = validateSubmission({ ...ok, score: 1000 });
    expect(v.ok && 'score' in v.value).toBe(false);
  });
  it('모르는 테스트는 거부', () => expect(validateSubmission({ ...ok, id: 'nope' })).toMatchObject({ ok: false, reason: 'unknown_test' }));
  it('닉네임 필터', () => {
    expect(validateSubmission({ ...ok, nick: '씨발' })).toMatchObject({ ok: false, reason: 'nick' });
    expect(validateSubmission({ ...ok, nick: '' })).toMatchObject({ ok: false, reason: 'nick' });
  });
  it('입력 방식과 시드', () => {
    expect(validateSubmission({ ...ok, input: 'pad' })).toMatchObject({ ok: false, reason: 'input' });
    expect(validateSubmission({ ...ok, seed: 0 })).toMatchObject({ ok: false, reason: 'seed' });
  });
  it('세션 값과 입력 기록이 없으면 거부', () => {
    expect(validateSubmission({ ...ok, sig: 'zz' })).toMatchObject({ ok: false, reason: 'session' });
    expect(validateSubmission({ ...ok, t: 'x' })).toMatchObject({ ok: false, reason: 'session' });
    expect(validateSubmission({ ...ok, steps: [] })).toMatchObject({ ok: false, reason: 'steps' });
    expect(validateSubmission({ ...ok, steps: Array(9).fill({}) })).toMatchObject({ ok: false, reason: 'steps' });
    expect(validateSubmission({ ...ok, steps: 'x' })).toMatchObject({ ok: false, reason: 'steps' });
  });
  it('방 코드는 형식이 맞을 때만', () => {
    expect(validateSubmission({ ...ok, room: 'room1' })).toMatchObject({ ok: true, value: { room: 'room1' } });
    expect(validateSubmission({ ...ok, room: 'BAD!' })).toMatchObject({ ok: false, reason: 'room' });
  });
  it('객체가 아니면 거부', () => expect(validateSubmission(null)).toMatchObject({ ok: false, reason: 'shape' }));
});

describe('세션 요청 검증', () => {
  it('게임과 문제 번호만 받는다', () => {
    expect(validateSessionRequest({ id: 'sapl', seed: 5 })).toEqual({ id: 'sapl', seed: 5 });
    expect(validateSessionRequest({ id: 'nope', seed: 5 })).toBeNull();
    expect(validateSessionRequest({ id: 'sapl', seed: 1.5 })).toBeNull();
    expect(validateSessionRequest(null)).toBeNull();
  });
});

describe('서버가 본 경과 시간', () => {
  const lim = LIMITS.cooldown; // 최소 74초
  it('최소 소요 시간보다 일찍 올리면 거부(통신 지연만큼은 봐준다)', () => {
    expect(checkElapsed('cooldown', lim.minDurationMs)).toBe('ok');
    expect(checkElapsed('cooldown', lim.minDurationMs - GRACE_MS)).toBe('ok');
    expect(checkElapsed('cooldown', lim.minDurationMs - GRACE_MS - 1)).toBe('too_fast');
    expect(checkElapsed('cooldown', 5000)).toBe('too_fast');
  });
  it('너무 오래된 세션은 거부, 시각이 미래여도 거부', () => {
    expect(checkElapsed('cooldown', lim.maxDurationMs + RESULT_WAIT_MS)).toBe('ok');
    expect(checkElapsed('cooldown', lim.maxDurationMs + RESULT_WAIT_MS + 1)).toBe('expired');
    expect(checkElapsed('cooldown', -1)).toBe('too_fast');
  });
});

describe('등록 횟수 제한', () => {
  it('10분에 5번까지', () => {
    const now = 1_000_000;
    expect(allowByRate([now - 1000, now - 2000, now - 3000, now - 4000], now)).toBe(true);
    expect(allowByRate([now - 1000, now - 2000, now - 3000, now - 4000, now - 5000], now)).toBe(false);
    expect(allowByRate([now - 700_000, now - 800_000, now - 900_000, now - 950_000, now - 999_000], now)).toBe(true);
  });
});
