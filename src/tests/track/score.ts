import { createRng } from '../../lib/rng';

export const MAX_SCORE = 1000;
export const DURATION_MS = 15000;
const MIN_TOTAL_MS = 14000;

export interface Path { wx1: number; wx2: number; px1: number; px2: number; wy1: number; wy2: number; py1: number; py2: number; }
export interface Point { x: number; y: number; }

/** 느린 흔들림 + 빠른 흔들림을 섞은 경로. 방향이 자주 바뀌지만 순간이동은 없다. */
export function makePath(seed: number): Path {
  const r = createRng(seed);
  const slow = () => 0.0013 + r.next() * 0.001, fast = () => 0.0029 + r.next() * 0.0008, phase = () => r.next() * Math.PI * 2;
  return { wx1: slow(), wx2: fast(), px1: phase(), px2: phase(), wy1: slow(), wy2: fast(), py1: phase(), py2: phase() };
}

export function positionAt(p: Path, tMs: number): Point {
  const mix = (w1: number, p1: number, w2: number, p2: number) => 0.65 * Math.sin(w1 * tMs + p1) + 0.35 * Math.sin(w2 * tMs + p2);
  return { x: 0.5 + 0.4 * mix(p.wx1, p.px1, p.wx2, p.px2), y: 0.5 + 0.35 * mix(p.wy1, p.py1, p.wy2, p.py2) };
}

export interface Raw { onMs: number; totalMs: number; left: boolean; }
export interface Summary { score: number; valid: boolean; percent: number; invalidReason?: string; }

export function summarize(raw: Raw): Summary {
  const ratio = raw.totalMs > 0 ? Math.min(1, raw.onMs / raw.totalMs) : 0;
  const s: Summary = { score: Math.round(ratio * MAX_SCORE), valid: true, percent: Math.round(ratio * 100) };
  if (raw.left) { s.valid = false; s.invalidReason = '중간에 다른 창을 보고 오셨네요. 이번 판은 기록하지 않았어요.'; }
  else if (raw.totalMs < MIN_TOTAL_MS) { s.valid = false; s.invalidReason = '화면이 멈춘 시간이 길어서 15초를 다 재지 못했어요. 다시 해 주세요.'; }
  return s;
}
