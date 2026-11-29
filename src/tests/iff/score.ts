import { createRng } from '../../lib/rng';
import { median } from '../../lib/stats';

export const MAX_SCORE = 1000;
export const ENEMIES = 10;
export const FRIENDS = 4;
export const SHOW_MS = 1000;
export const MIN_MS = 100;
export const FRIENDLY_PENALTY = 120;
const FAST_MS = 350, TOP = 100, FLOOR = 40;

export interface Target { friend: boolean; x: number; y: number; gapMs: number; }

export function makeTargets(seed: number): Target[] {
  const r = createRng(seed);
  const n = ENEMIES + FRIENDS;
  const friendAt = new Set<number>();
  while (friendAt.size < FRIENDS) friendAt.add(r.int(1, n - 1));
  return Array.from({ length: n }, (_, i) => ({ friend: friendAt.has(i), x: 0.1 + r.next() * 0.8, y: 0.18 + r.next() * 0.64, gapMs: r.int(500, 1300) }));
}

export function pointsForHit(ms: number): number {
  const t = Math.min(1, Math.max(0, (SHOW_MS - ms) / (SHOW_MS - FAST_MS)));
  return Math.round(FLOOR + (TOP - FLOOR) * t);
}

export interface Raw { hitTimes: number[]; friendlyShots: number; voids: number; left: boolean; }
export interface Summary { score: number; valid: boolean; hits: number; friendlyShots: number; medianMs: number; invalidReason?: string; }

export function summarize(raw: Raw): Summary {
  const sum = raw.hitTimes.reduce((a, ms) => a + pointsForHit(ms), 0);
  const s: Summary = { score: Math.max(0, sum - raw.friendlyShots * FRIENDLY_PENALTY), valid: true, hits: raw.hitTimes.length, friendlyShots: raw.friendlyShots, medianMs: raw.hitTimes.length ? Math.round(median(raw.hitTimes)) : 0 };
  if (raw.left) { s.valid = false; s.invalidReason = '중간에 다른 창을 보고 오셨네요. 이번 판은 기록하지 않았어요.'; }
  else if (raw.voids >= 3) { s.valid = false; s.invalidReason = '표적이 뜨기도 전에 누른 판이 많았어요. 보고 눌러 주세요.'; }
  else if (raw.hitTimes.length === 0) { s.valid = false; s.invalidReason = '적을 하나도 못 맞혔어요. 빨간 마름모를 눌러 주세요.'; }
  return s;
}
