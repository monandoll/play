import { createRng } from '../../lib/rng';

export const MAX_SCORE = 1000;
export const DURATION_MS = 60000;
/** 논리 화면 크기. 실제 화면은 이 비율로 늘이거나 줄인다. */
export const W = 800, H = 450;
export const LIVES = 3;
export const PLAYER_R = 9;

export interface Bullet { t: number; x: number; y: number; vx: number; vy: number; r: number; }

/** 탄은 전부 미리 정해져 있다(플레이어 위치를 따라오지 않는다). 그래서 같은 번호면 누구에게나 같은 탄막이다. */
export function makeBullets(seed: number): Bullet[] {
  const r = createRng(seed);
  const out: Bullet[] = [];
  let t = 800 + r.next() * 300;
  while (t < DURATION_MS) {
    const k = t / DURATION_MS, edge = r.int(0, 3), m = 20;
    const x = edge === 0 ? -m : edge === 1 ? W + m : r.next() * W;
    const y = edge === 2 ? -m : edge === 3 ? H + m : r.next() * H;
    const tx = W * (0.15 + r.next() * 0.7), ty = H * (0.15 + r.next() * 0.7);
    const speed = 150 + 240 * k + r.next() * 40, d = Math.hypot(tx - x, ty - y);
    out.push({ t: Math.round(t), x, y, vx: ((tx - x) / d) * speed, vy: ((ty - y) / d) * speed, r: 7 + r.next() * 4 });
    t += (900 - 600 * k) * (0.7 + r.next() * 0.6);
  }
  return out;
}

export function bulletAt(b: Bullet, tMs: number): { x: number; y: number } {
  const s = (tMs - b.t) / 1000;
  return { x: b.x + b.vx * s, y: b.y + b.vy * s };
}

export function hits(b: Bullet, tMs: number, px: number, py: number, pr: number): boolean {
  const p = bulletAt(b, tMs);
  return Math.hypot(p.x - px, p.y - py) <= b.r + pr;
}

export interface Raw { survivedMs: number; left: boolean; }
export interface Summary { score: number; valid: boolean; seconds: number; invalidReason?: string; }

export function summarize(raw: Raw): Summary {
  const ms = Math.min(DURATION_MS, raw.survivedMs);
  const s: Summary = { score: Math.round((ms / DURATION_MS) * MAX_SCORE), valid: true, seconds: Math.round(ms / 100) / 10 };
  if (raw.left) { s.valid = false; s.invalidReason = '중간에 다른 창을 보고 오셨네요. 이번 판은 기록하지 않았어요.'; }
  return s;
}
