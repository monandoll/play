import { createRng } from '../../lib/rng';

export const MAX_SCORE = 1000;
export const DURATION_MS = 60000;
export const JUMP_MS = 520;
export const JUMP_H = 120;
export const HURDLE_H = 44;
export const LIVES = 3;

/** 허들이 플레이어 자리에 도착하는 시각(ms) */
export interface Hurdle { t: number; }

export function makeCourse(seed: number): Hurdle[] {
  const r = createRng(seed);
  const out: Hurdle[] = [];
  let t = 1800;
  while (t < DURATION_MS - 700) {
    out.push({ t: Math.round(t) });
    const base = 1500 - 650 * (t / DURATION_MS);
    t += Math.max(JUMP_MS + 240, base * (0.8 + r.next() * 0.4));
  }
  return out;
}

/** 달린 거리. 속도는 초당 340에서 시작해 1초마다 6씩 빨라진다. */
export function distanceAt(tMs: number): number {
  const s = tMs / 1000;
  return 340 * s + 3 * s * s;
}

/** 점프를 시작한 뒤 지난 시간에 따른 높이(포물선) */
export function jumpY(sinceMs: number): number {
  const p = sinceMs / JUMP_MS;
  return p <= 0 || p >= 1 ? 0 : 4 * JUMP_H * p * (1 - p);
}

export function clears(y: number): boolean { return y > HURDLE_H; }

export interface Raw { cleared: number; total: number; left: boolean; }
export interface Summary { score: number; valid: boolean; cleared: number; total: number; invalidReason?: string; }

export function summarize(raw: Raw): Summary {
  const s: Summary = { score: raw.total ? Math.round((raw.cleared / raw.total) * MAX_SCORE) : 0, valid: true, cleared: raw.cleared, total: raw.total };
  if (raw.left) { s.valid = false; s.invalidReason = '중간에 다른 창을 보고 오셨네요. 이번 판은 기록하지 않았어요.'; }
  return s;
}
