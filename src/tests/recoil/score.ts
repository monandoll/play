import { createRng } from '../../lib/rng';

export const MAX_SCORE = 1000;
export const SPRAYS = 5;
export const SHOTS = 30;
export const SHOT_MS = 100;
export const TARGET_R = 26;
export const W = 800, H = 450;

export interface Vec { x: number; y: number; }
/** kick[n]: n번째 발이 조준점에서 얼마나 벗어나 꽂히는지(누적). 위쪽이 음수. */
export interface Spray { tx: number; ty: number; kick: Vec[]; }

/** 어떤 게임의 반동도 아니다. 처음 10발은 위로 오르고 그 뒤는 좌우로 흔들리게 직접 만든다. */
export function makeSprays(seed: number): Spray[] {
  const r = createRng(seed);
  return Array.from({ length: SPRAYS }, () => {
    const kick: Vec[] = [{ x: 0, y: 0 }];
    let x = 0, y = 0, dir = r.next() < 0.5 ? -1 : 1;
    for (let i = 1; i < SHOTS; i++) {
      if (i < 10) { y -= 14 + r.next() * 10; x += (r.next() - 0.5) * 8; }
      else {
        if (i > 14 && (Math.abs(x) > 100 || r.next() < 0.15)) dir = x > 100 ? -1 : x < -100 ? 1 : -dir;
        x += dir * (13 + r.next() * 9); y += (r.next() - 0.5) * 10;
      }
      kick.push({ x: Math.round(x), y: Math.round(y) });
    }
    return { tx: Math.round(150 + r.next() * 500), ty: Math.round(150 + r.next() * 150), kick };
  });
}

export function isHit(dx: number, dy: number): boolean { return Math.hypot(dx, dy) <= TARGET_R; }

export interface Raw { hits: number; fired: number; left: boolean; }
export interface Summary { score: number; valid: boolean; hits: number; total: number; invalidReason?: string; }

export function summarize(raw: Raw): Summary {
  const total = SPRAYS * SHOTS;
  const s: Summary = { score: Math.round((raw.hits / total) * MAX_SCORE), valid: true, hits: raw.hits, total };
  if (raw.left) { s.valid = false; s.invalidReason = '중간에 다른 창을 보고 오셨네요. 이번 판은 기록하지 않았어요.'; }
  else if (raw.fired === 0) { s.valid = false; s.invalidReason = '한 발도 쏘지 않았어요. 과녁 위에서 누른 채로 있으면 연사됩니다.'; }
  return s;
}
