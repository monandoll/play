import { createRng } from '../../lib/rng';

export const MAX_SCORE = 1000;
export const SPRAYS = 5;
export const SHOTS = 30;
export const SHOT_MS = 100;
export const TARGET_R = 17;
export const W = 800, H = 450;

export interface Vec { x: number; y: number; }
/** kick[n]: n번째 발이 조준점에서 얼마나 벗어나 꽂히는지(누적). 위쪽이 음수. 과녁은 tx를 중심으로 좌우로 움직인다. */
export interface Spray { tx: number; ty: number; amp: number; periodMs: number; phase: number; kick: Vec[]; }

/** 어떤 게임의 반동도 아니다. 처음 10발은 위로 크게 오르고 그 뒤는 좌우로 흔들리며, 탄마다 조금씩 튄다. */
export function makeSprays(seed: number): Spray[] {
  const r = createRng(seed);
  return Array.from({ length: SPRAYS }, () => {
    const kick: Vec[] = [{ x: 0, y: 0 }];
    let x = 0, y = 0, dir = r.next() < 0.5 ? -1 : 1;
    for (let i = 1; i < SHOTS; i++) {
      if (i < 10) { y -= 20 + r.next() * 8; x += (r.next() - 0.5) * 12; }
      else {
        if (i > 13 && (Math.abs(x) > 95 || r.next() < 0.25)) dir = x > 95 ? -1 : x < -95 ? 1 : -dir;
        x += dir * (16 + r.next() * 10); y += (r.next() - 0.5) * 12;
      }
      kick.push({ x: Math.round(x), y: Math.round(y) });
    }
    return { tx: Math.round(200 + r.next() * 400), ty: Math.round(150 + r.next() * 150), amp: Math.round(90 + r.next() * 40), periodMs: Math.round(1800 + r.next() * 800), phase: r.next() * Math.PI * 2, kick };
  });
}

/** 과녁 위치. 연사 화면이 뜬 뒤 지난 시간 기준으로 좌우로 왕복한다. */
export function targetAt(sp: Spray, tMs: number): Vec {
  return { x: sp.tx + sp.amp * Math.sin((2 * Math.PI * tMs) / sp.periodMs + sp.phase), y: sp.ty };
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
