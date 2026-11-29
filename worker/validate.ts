import { cleanNickname } from '../src/lib/nickname';
import { ROOM_RE } from '../src/lib/challenge';
import { LIMITS } from '../src/lib/limits';
export { LIMITS };

export interface Submission { id: string; score: number; durationMs: number; nick: string; input: 'mouse' | 'touch'; seed: number; room: string | null; }
export type Verdict = { ok: true; value: Submission } | { ok: false; reason: 'shape' | 'unknown_test' | 'score_range' | 'duration' | 'nick' | 'input' | 'seed' | 'room' };

/** 순위 등록 검증. 점수 범위, 소요 시간, 닉네임, 입력 방식, 시드, 방 코드. */
export function validateSubmission(body: unknown): Verdict {
  if (!body || typeof body !== 'object') return { ok: false, reason: 'shape' };
  const b = body as Record<string, unknown>;
  const lim = typeof b.id === 'string' ? LIMITS[b.id] : undefined;
  if (!lim) return { ok: false, reason: 'unknown_test' };
  if (!Number.isInteger(b.score) || (b.score as number) < 0 || (b.score as number) > lim.maxScore) return { ok: false, reason: 'score_range' };
  if (typeof b.durationMs !== 'number' || b.durationMs < lim.minDurationMs || b.durationMs > lim.maxDurationMs) return { ok: false, reason: 'duration' };
  const nick = cleanNickname(typeof b.nick === 'string' ? b.nick : '');
  if (!nick.ok) return { ok: false, reason: 'nick' };
  if (b.input !== 'mouse' && b.input !== 'touch') return { ok: false, reason: 'input' };
  if (!Number.isInteger(b.seed) || (b.seed as number) < 1 || (b.seed as number) > 2147483647) return { ok: false, reason: 'seed' };
  let room: string | null = null;
  if (typeof b.room === 'string' && b.room !== '') { if (!ROOM_RE.test(b.room)) return { ok: false, reason: 'room' }; room = b.room; }
  return { ok: true, value: { id: b.id as string, score: b.score as number, durationMs: b.durationMs, nick: nick.value, input: b.input, seed: b.seed as number, room } };
}

export const RATE = { windowMs: 600_000, max: 5 };
/** 같은 사람(하루짜리 해시)의 최근 등록 시각 목록으로 허용 여부를 정한다. */
export function allowByRate(recent: number[], now: number): boolean {
  return recent.filter((t) => now - t < RATE.windowMs).length < RATE.max;
}
