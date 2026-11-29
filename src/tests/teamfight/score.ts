import { createRng } from '../../lib/rng';

export const MAX_SCORE = 1000;
export const ROUNDS = 30;
export const STRIKES = 3;
export const TIMEOUT_MS = 4000;
const FAST_MS = 700, SLOW_MS = 2500;

export interface Dot { x: number; y: number; ally: boolean; }
export interface Round { ally: number; enemy: number; showMs: number; dots: Dot[]; }

export function makeRounds(seed: number): Round[] {
  const r = createRng(seed);
  // 싸울 판과 뺄 판을 반반으로 두고 순서만 섞는다
  const fight = Array.from({ length: ROUNDS }, (_, i) => i < ROUNDS / 2);
  for (let i = fight.length - 1; i > 0; i--) { const j = r.int(0, i); [fight[i], fight[j]] = [fight[j], fight[i]]; }
  return fight.map((allyWins, k) => {
    const diff = k < 10 ? 3 : k < 20 ? 2 : 1;
    let total = 6 + Math.round((k * 14) / (ROUNDS - 1));
    if ((total - diff) % 2) total++;
    const big = (total + diff) / 2, small = (total - diff) / 2;
    const ally = allyWins ? big : small, enemy = allyWins ? small : big;
    const dots: Dot[] = [];
    while (dots.length < total) {
      const d = { x: 0.06 + r.next() * 0.88, y: 0.08 + r.next() * 0.84, ally: dots.length < ally };
      if (dots.every((o) => Math.hypot(d.x - o.x, d.y - o.y) >= 0.07)) dots.push(d);
    }
    return { ally, enemy, showMs: 1500 - Math.round((k * 1000) / (ROUNDS - 1)), dots };
  });
}

/** 한 판 점수. ms는 점이 사라진 뒤 답할 때까지 걸린 시간. */
export function roundPoints(correct: boolean, ms: number): number {
  if (!correct) return 0;
  const speed = Math.min(1, Math.max(0, (SLOW_MS - ms) / (SLOW_MS - FAST_MS)));
  return (MAX_SCORE / ROUNDS) * (0.75 + 0.25 * speed);
}

export interface Raw { points: number[]; strikes: number; left: boolean; }
export interface Summary { score: number; valid: boolean; rounds: number; correct: number; strikes: number; invalidReason?: string; }

export function summarize(raw: Raw): Summary {
  const s: Summary = { score: Math.min(MAX_SCORE, Math.round(raw.points.reduce((a, b) => a + b, 0))), valid: true, rounds: raw.points.length, correct: raw.points.filter((p) => p > 0).length, strikes: raw.strikes };
  if (raw.left) { s.valid = false; s.invalidReason = '중간에 다른 창을 보고 오셨네요. 이번 판은 기록하지 않았어요.'; }
  return s;
}
