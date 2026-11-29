import { createRng } from '../../lib/rng';

export const MAX_SCORE = 1000;
export const GRID = 6;
export const CELLS = GRID * GRID;
export const COUNTS = [4, 5, 6, 7, 8];
export const TOTAL = COUNTS.reduce((a, b) => a + b, 0);
export const SHOW_MS = 900;

export function makeRounds(seed: number): number[][] {
  const r = createRng(seed);
  return COUNTS.map((n) => { const s = new Set<number>(); while (s.size < n) s.add(r.int(0, CELLS - 1)); return [...s]; });
}

export function countCorrect(target: number[], answer: number[]): number {
  const t = new Set(target);
  return new Set(answer.filter((c) => t.has(c))).size;
}

export interface Raw { correct: number[]; left: boolean; }
export interface Summary { score: number; valid: boolean; got: number; total: number; perfectRounds: number; invalidReason?: string; }

export function summarize(raw: Raw): Summary {
  const got = raw.correct.reduce((a, b) => a + b, 0);
  const s: Summary = { score: Math.round((got / TOTAL) * MAX_SCORE), valid: true, got, total: TOTAL, perfectRounds: raw.correct.filter((c, i) => c === COUNTS[i]).length };
  if (raw.left) { s.valid = false; s.invalidReason = '중간에 다른 창을 보고 오셨네요. 이번 판은 기록하지 않았어요.'; }
  return s;
}
