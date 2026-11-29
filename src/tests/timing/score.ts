import { createRng } from '../../lib/rng';

export const MAX_SCORE = 1000;
export const ROUNDS = 8;
export const MIN_MS = 300;
export const TIMEOUT_MS = 6000;
const PERFECT = 0.01, ZERO = 0.12;
export const TOP = MAX_SCORE / ROUNDS;

export interface Round { periodMs: number; center: number; }

export function makeRounds(seed: number): Round[] {
  const r = createRng(seed);
  return Array.from({ length: ROUNDS }, () => ({ periodMs: r.int(600, 1100), center: 0.15 + r.next() * 0.7 }));
}

/** 바늘 위치(0~1). 한 주기에 왼쪽 → 오른쪽 → 왼쪽으로 왕복한다. */
export function markerAt(round: Round, tMs: number): number {
  const p = (((tMs % round.periodMs) + round.periodMs) % round.periodMs) / round.periodMs;
  return p < 0.5 ? p * 2 : 2 - p * 2;
}

export function pointsForError(err: number): number {
  const t = Math.min(1, Math.max(0, (ZERO - err) / (ZERO - PERFECT)));
  return Math.round(TOP * t);
}

/** errors: 판마다 목표와의 거리(막대 길이 대비). 못 눌렀으면 null. */
export interface Raw { errors: (number | null)[]; voids: number; left: boolean; }
export interface Summary { score: number; valid: boolean; perfect: number; avgErrorPct: number; invalidReason?: string; }

export function summarize(raw: Raw): Summary {
  const done = raw.errors.filter((e): e is number => e !== null);
  const s: Summary = {
    score: done.reduce((a, e) => a + pointsForError(e), 0), valid: true,
    perfect: done.filter((e) => e <= PERFECT).length,
    avgErrorPct: done.length ? Math.round((done.reduce((a, b) => a + b, 0) / done.length) * 100) : 0,
  };
  if (raw.left) { s.valid = false; s.invalidReason = '중간에 다른 창을 보고 오셨네요. 이번 판은 기록하지 않았어요.'; }
  else if (raw.voids >= 3) { s.valid = false; s.invalidReason = '바늘이 움직이자마자 누른 판이 많았어요. 보고 눌러 주세요.'; }
  return s;
}
