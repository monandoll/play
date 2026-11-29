import { createRng } from '../../lib/rng';
import { median } from '../../lib/stats';

export const MAX_SCORE = 1000;
export const SIGNALS = 9;
export const FAKES = 3;
export const MIN_MS = 100;
export const MISTAKE_PENALTY = 120;
const BEST_MS = 130, WORST_MS = 380;

export interface Signal { waitMs: number; fake: boolean; }

export function makeRounds(seed: number): Signal[] {
  const rng = createRng(seed);
  const fakeAt = new Set<number>();
  while (fakeAt.size < FAKES) fakeAt.add(rng.int(1, SIGNALS - 1));
  return Array.from({ length: SIGNALS }, (_, i) => ({ waitMs: rng.int(1200, 3500), fake: fakeAt.has(i) }));
}

export function pointsFromMedian(ms: number): number {
  const t = Math.min(1, Math.max(0, (WORST_MS - ms) / (WORST_MS - BEST_MS)));
  return Math.round(t * MAX_SCORE);
}

export interface Raw { times: number[]; mistakes: number; voids: number; left: boolean; }
export interface Summary { score: number; valid: boolean; medianMs: number; bestMs: number; mistakes: number; invalidReason?: string; }

export function summarize(raw: Raw): Summary {
  const med = raw.times.length ? Math.round(median(raw.times)) : 0;
  const s: Summary = {
    score: raw.times.length ? Math.max(0, pointsFromMedian(med) - raw.mistakes * MISTAKE_PENALTY) : 0,
    valid: true, medianMs: med, bestMs: raw.times.length ? Math.round(Math.min(...raw.times)) : 0, mistakes: raw.mistakes,
  };
  if (raw.left) { s.valid = false; s.invalidReason = '중간에 다른 창을 보고 오셨네요. 신호를 놓쳤을 수 있어서 이번 판은 기록하지 않았어요.'; }
  else if (raw.voids >= 3) { s.valid = false; s.invalidReason = '신호보다 먼저 누른 걸로 보이는 기록이 많았어요. 찍지 말고 보고 눌러 주세요.'; }
  else if (raw.times.length < 3) { s.valid = false; s.invalidReason = '제대로 잰 기록이 3개가 안 돼요. 신호가 바뀐 뒤에 눌러 주세요.'; }
  return s;
}
