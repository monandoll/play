import { createRng } from '../../lib/rng';
import { median } from '../../lib/stats';

export const MAX_SCORE = 1000;
export const TARGETS = 20;
export const MIN_MS = 80;
export const TIME_CAP_MS = 30000;
export const MISS_PENALTY = 20;
/** 표적이 떠 있는 시간. 지나면 사라지고 0점. */
export const LIFE_MS = 850;
const FAST_MS = 260, SLOW_MS = 750, TOP = 50, FLOOR = 10;

export interface Point { x: number; y: number; }

/** 표적 위치(0~1 비율). 바로 앞 표적과 화면의 1/4 이상 떨어뜨려 매번 손을 움직이게 한다. */
export function makeTargets(seed: number): Point[] {
  const rng = createRng(seed);
  const out: Point[] = [];
  while (out.length < TARGETS) {
    const p = { x: 0.08 + rng.next() * 0.84, y: 0.12 + rng.next() * 0.76 };
    const prev = out[out.length - 1];
    if (prev && Math.hypot(p.x - prev.x, p.y - prev.y) < 0.25) continue;
    out.push(p);
  }
  return out;
}

export function pointsForHit(ms: number): number {
  const t = Math.min(1, Math.max(0, (SLOW_MS - ms) / (SLOW_MS - FAST_MS)));
  return Math.round(FLOOR + (TOP - FLOOR) * t);
}

export interface Raw { hitTimes: number[]; misses: number; voids: number; left: boolean; }
export interface Summary { score: number; valid: boolean; hits: number; misses: number; medianMs: number; invalidReason?: string; }

export function summarize(raw: Raw): Summary {
  const sum = raw.hitTimes.reduce((a, ms) => a + pointsForHit(ms), 0);
  const s: Summary = {
    score: Math.max(0, sum - raw.misses * MISS_PENALTY), valid: true, hits: raw.hitTimes.length, misses: raw.misses,
    medianMs: raw.hitTimes.length ? Math.round(median(raw.hitTimes)) : 0,
  };
  if (raw.left) { s.valid = false; s.invalidReason = '중간에 다른 창을 보고 오셨네요. 이번 판은 기록하지 않았어요.'; }
  else if (raw.voids >= 3) { s.valid = false; s.invalidReason = '표적이 뜨기도 전에 누른 판이 많았어요. 보고 눌러 주세요.'; }
  else if (raw.hitTimes.length === 0) { s.valid = false; s.invalidReason = '표적을 하나도 못 맞혔어요. 동그라미를 눌러 주세요.'; }
  return s;
}
