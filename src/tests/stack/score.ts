import { createRng } from '../../lib/rng';

export const MAX_SCORE = 1000;
export const FLOORS = 25;
/** 판의 폭과 바닥 블록의 폭(논리 단위) */
export const SPAN = 600, BASE_W = 170;
/** 이만큼 안쪽으로 맞추면 폭이 줄지 않는다 */
export const PERFECT = 3;
export const MIN_W = 8;
const PER_FLOOR = MAX_SCORE / FLOORS;

export interface Floor { periodMs: number; fromLeft: boolean; }

export function makeFloors(seed: number): Floor[] {
  const r = createRng(seed);
  const start = r.next() < 0.5;
  return Array.from({ length: FLOORS }, (_, k) => ({ periodMs: Math.round(1700 - 38 * k - r.next() * 120), fromLeft: k % 2 ? !start : start }));
}

/** 움직이는 블록의 왼쪽 끝 위치. 한 주기에 판을 왕복한다. */
export function blockX(f: Floor, tMs: number, w: number): number {
  const p = (((tMs % f.periodMs) + f.periodMs) % f.periodMs) / f.periodMs, tri = p < 0.5 ? p * 2 : 2 - p * 2;
  return (f.fromLeft ? tri : 1 - tri) * (SPAN - w);
}

export interface DropResult { x: number; w: number; ratio: number; perfect: boolean; }

/** 아래 블록(prevX, prevW) 위에 블록(x, w)을 떨어뜨린 결과 */
export function drop(prevX: number, prevW: number, x: number, w: number): DropResult {
  if (Math.abs(x - prevX) <= PERFECT) return { x: prevX, w, ratio: 1, perfect: true };
  const left = Math.max(prevX, x), right = Math.min(prevX + prevW, x + w), nw = Math.max(0, right - left);
  return { x: left, w: nw, ratio: nw / w, perfect: false };
}

export interface Raw { ratios: number[]; left: boolean; }
export interface Summary { score: number; valid: boolean; floors: number; perfects: number; invalidReason?: string; }

export function summarize(raw: Raw): Summary {
  const s: Summary = { score: Math.min(MAX_SCORE, Math.round(raw.ratios.reduce((a, b) => a + b * PER_FLOOR, 0))), valid: true, floors: raw.ratios.filter((x) => x > 0).length, perfects: raw.ratios.filter((x) => x === 1).length };
  if (raw.left) { s.valid = false; s.invalidReason = '중간에 다른 창을 보고 오셨네요. 이번 판은 기록하지 않았어요.'; }
  return s;
}
