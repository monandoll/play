import { cleanNickname } from '../src/lib/nickname';
import { ROOM_RE } from '../src/lib/challenge';
import { LIMITS } from '../src/lib/limits';
export { LIMITS };

/** 순위 등록. 점수는 받지 않는다: 서버가 steps(입력 기록)로 다시 계산한다. */
export interface Submission { id: string; seed: number; t: number; sig: string; nick: string; input: 'mouse' | 'touch'; room: string | null; steps: unknown[]; }
export type Verdict = { ok: true; value: Submission } | { ok: false; reason: 'shape' | 'unknown_test' | 'nick' | 'input' | 'seed' | 'room' | 'session' | 'steps' };

const seedOk = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= 2147483647;

export function validateSubmission(body: unknown): Verdict {
  if (!body || typeof body !== 'object') return { ok: false, reason: 'shape' };
  const b = body as Record<string, unknown>;
  if (typeof b.id !== 'string' || !LIMITS[b.id]) return { ok: false, reason: 'unknown_test' };
  const nick = cleanNickname(typeof b.nick === 'string' ? b.nick : '');
  if (!nick.ok) return { ok: false, reason: 'nick' };
  if (b.input !== 'mouse' && b.input !== 'touch') return { ok: false, reason: 'input' };
  if (!seedOk(b.seed)) return { ok: false, reason: 'seed' };
  if (!Number.isInteger(b.t) || typeof b.sig !== 'string' || !/^[0-9a-f]{32}$/.test(b.sig)) return { ok: false, reason: 'session' };
  if (!Array.isArray(b.steps) || b.steps.length < 1 || b.steps.length > 8) return { ok: false, reason: 'steps' };
  let room: string | null = null;
  if (typeof b.room === 'string' && b.room !== '') { if (!ROOM_RE.test(b.room)) return { ok: false, reason: 'room' }; room = b.room; }
  return { ok: true, value: { id: b.id, seed: b.seed, t: b.t as number, sig: b.sig, nick: nick.value, input: b.input, room, steps: b.steps } };
}

export function validateSessionRequest(body: unknown): { id: string; seed: number } | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  return typeof b.id === 'string' && LIMITS[b.id] && seedOk(b.seed) ? { id: b.id, seed: b.seed } : null;
}

/** 세션 요청이 서버에 닿기까지의 지연만큼은 봐준다 */
export const GRACE_MS = 3000;
/** 결과 화면에서 이름을 적고 머무를 수 있는 시간 */
export const RESULT_WAIT_MS = 30 * 60_000;

/** elapsedMs: 서버가 세션을 내준 뒤 등록 요청을 받을 때까지 지난 시간(서버 시계) */
export function checkElapsed(id: string, elapsedMs: number): 'ok' | 'too_fast' | 'expired' {
  const lim = LIMITS[id];
  if (!lim || elapsedMs < 0 || elapsedMs + GRACE_MS < lim.minDurationMs) return 'too_fast';
  return elapsedMs > lim.maxDurationMs + RESULT_WAIT_MS ? 'expired' : 'ok';
}

export const RATE = { windowMs: 600_000, max: 5 };
/** 같은 사람(하루짜리 해시)의 최근 등록 시각 목록으로 허용 여부를 정한다. */
export function allowByRate(recent: number[], now: number): boolean {
  return recent.filter((t) => now - t < RATE.windowMs).length < RATE.max;
}
