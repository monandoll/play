import { createRng } from '../../lib/rng';
import { makeBullets as dodgeBullets, type Bullet } from '../dodge/score';

export { W, H } from '../dodge/score';
import { W, H } from '../dodge/score';
export const MAX_SCORE = 1000;
export const DURATION_MS = 45000;
export const TARGETS = 30;
export const TARGET_R = 20;
export const LIVES = 3;

export interface Target { t: number; x: number; y: number; lifeMs: number; }

export function makeTargets(seed: number): Target[] {
  const r = createRng(seed);
  const out: Target[] = [];
  while (out.length < TARGETS) {
    const p = { x: 60 + r.next() * (W - 120), y: 50 + r.next() * (H - 100) }, prev = out[out.length - 1];
    if (prev && Math.hypot(p.x - prev.x, p.y - prev.y) < 180) continue;
    out.push({ t: 1000 + out.length * 1400, x: Math.round(p.x), y: Math.round(p.y), lifeMs: 2000 });
  }
  return out;
}

/** 탄막 피하기와 같은 방식의 탄을 조금 성기게 쓴다(쏘는 일도 해야 하므로). */
export function makeBullets(seed: number): Bullet[] {
  return dodgeBullets(seed + 7).filter((b, i) => b.t < DURATION_MS && i % 3 !== 2);
}

export function hitTarget(t: { x: number; y: number }, x: number, y: number): boolean {
  return Math.hypot(t.x - x, t.y - y) <= TARGET_R;
}

export interface Raw { kills: number; left: boolean; }
export interface Summary { score: number; valid: boolean; kills: number; invalidReason?: string; }

export function summarize(raw: Raw): Summary {
  const s: Summary = { score: Math.round((raw.kills / TARGETS) * MAX_SCORE), valid: true, kills: raw.kills };
  if (raw.left) { s.valid = false; s.invalidReason = '중간에 다른 창을 보고 오셨네요. 이번 판은 기록하지 않았어요.'; }
  return s;
}
