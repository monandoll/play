import { createRng } from '../../lib/rng';
import { makeBullets as dodgeBullets, type Bullet } from '../dodge/score';

export { W, H } from '../dodge/score';
import { W, H } from '../dodge/score';
export const MAX_SCORE = 1000;
export const DURATION_MS = 45000;
export const TARGETS = 40;
export const TARGET_R = 15;
export const MISS_PENALTY = 10;
export const LIVES = 3;

export interface Target { t: number; x: number; y: number; lifeMs: number; }

export function makeTargets(seed: number): Target[] {
  const r = createRng(seed);
  const out: Target[] = [];
  while (out.length < TARGETS) {
    const p = { x: 60 + r.next() * (W - 120), y: 50 + r.next() * (H - 100) }, prev = out[out.length - 1];
    if (prev && Math.hypot(p.x - prev.x, p.y - prev.y) < 180) continue;
    out.push({ t: 1000 + out.length * 1050, x: Math.round(p.x), y: Math.round(p.y), lifeMs: 1200 });
  }
  return out;
}

/** 탄막 피하기 60초 분량을 45초에 몰아넣는다. 쏘면서 피해야 하는데 탄은 오히려 더 촘촘하다. */
export function makeBullets(seed: number): Bullet[] {
  return dodgeBullets(seed + 7).map((b) => ({ ...b, t: Math.round(b.t * 0.75) })).filter((b) => b.t < DURATION_MS);
}

export function hitTarget(t: { x: number; y: number }, x: number, y: number): boolean {
  return Math.hypot(t.x - x, t.y - y) <= TARGET_R;
}

export interface Raw { kills: number; misses: number; left: boolean; }
export interface Summary { score: number; valid: boolean; kills: number; misses: number; invalidReason?: string; }

export function summarize(raw: Raw): Summary {
  const s: Summary = { score: Math.max(0, Math.round((raw.kills / TARGETS) * MAX_SCORE) - raw.misses * MISS_PENALTY), valid: true, kills: raw.kills, misses: raw.misses };
  if (raw.left) { s.valid = false; s.invalidReason = '중간에 다른 창을 보고 오셨네요. 이번 판은 기록하지 않았어요.'; }
  return s;
}
