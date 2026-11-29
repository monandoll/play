import { createRng } from '../../lib/rng';
import { median } from '../../lib/stats';

/** 방향 8칸. 0=앞, 시계 방향으로 45도씩. */
export const DIRS = ['앞', '앞 오른쪽', '오른쪽', '뒤 오른쪽', '뒤', '뒤 왼쪽', '왼쪽', '앞 왼쪽'] as const;
export const ROUNDS = 8;
export const MAX_SCORE = 1000;
export const MIN_MS = 150;
export const TIMEOUT_MS = 4000;
const FAST_MS = 900, SLOW_MS = 2500, BONUS = 25, NEAR = 30;

const isBack = (d: number) => d >= 3 && d <= 5;
/** 앞뒤로 뒤집은 방향(좌우는 그대로) */
const mirror = (d: number) => (12 - d) % 8;

export function makeRounds(seed: number): number[] {
  const rng = createRng(seed);
  for (;;) {
    const out: number[] = [];
    while (out.length < ROUNDS) {
      const d = rng.int(0, DIRS.length - 1);
      if (out.length && out[out.length - 1] === d) continue;
      out.push(d);
    }
    if (out.filter(isBack).length >= 2) return out;
  }
}

export type RoundKind = 'hit' | 'near' | 'miss' | 'void' | 'timeout';
export interface RoundScore { points: number; kind: RoundKind; frontBack: boolean; ms: number; }

export function scoreRound(target: number, answer: number | null, ms: number): RoundScore {
  if (answer === null) return { points: 0, kind: 'timeout', frontBack: false, ms };
  if (ms < MIN_MS) return { points: 0, kind: 'void', frontBack: false, ms };
  const diff = Math.min((answer - target + 8) % 8, (target - answer + 8) % 8);
  if (diff === 0) {
    const t = Math.min(1, Math.max(0, (SLOW_MS - ms) / (SLOW_MS - FAST_MS)));
    return { points: 100 + Math.round(BONUS * t), kind: 'hit', frontBack: false, ms };
  }
  if (diff === 1) return { points: NEAR, kind: 'near', frontBack: false, ms };
  return { points: 0, kind: 'miss', frontBack: answer === mirror(target), ms };
}

export interface Summary { score: number; valid: boolean; hits: number; nears: number; frontBack: number; medianMs: number; invalidReason?: string; }

export function summarize(rounds: RoundScore[], leftTab: boolean): Summary {
  const voids = rounds.filter((r) => r.kind === 'void').length;
  const answered = rounds.filter((r) => r.kind !== 'void' && r.kind !== 'timeout');
  const s: Summary = {
    score: rounds.reduce((a, r) => a + r.points, 0),
    valid: true,
    hits: rounds.filter((r) => r.kind === 'hit').length,
    nears: rounds.filter((r) => r.kind === 'near').length,
    frontBack: rounds.filter((r) => r.frontBack).length,
    medianMs: answered.length ? Math.round(median(answered.map((r) => r.ms))) : 0,
  };
  if (leftTab) { s.valid = false; s.invalidReason = '중간에 다른 창을 보고 오셨네요. 소리를 놓쳤을 수 있어서 이번 판은 기록하지 않았어요.'; }
  else if (voids >= 3) { s.valid = false; s.invalidReason = '소리가 나기도 전에 누른 판이 많았어요. 듣고 나서 눌러 주세요.'; }
  return s;
}
