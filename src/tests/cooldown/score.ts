import { createRng } from '../../lib/rng';

export const MAX_SCORE = 1000;
export const SKILLS = 4;
export const DURATION_MS = 75000;
/** 이 시간까지는 게이지가 보인다. 그 뒤로는 감으로 센다. */
export const VISIBLE_MS = 20000;
export const EARLY_PENALTY = 15;
export const EARLY_LOCK_MS = 1000;
const ON_TIME_MS = 250, LATE_MS = 1500, LATE_VALUE = 0.3;
const RANGES: [number, number][] = [[1800, 2500], [3400, 4300], [5200, 6300], [7200, 9000]];

/** 스킬별 쿨타임(ms, 0.1초 단위). 짧은 것부터. */
export function makeSkills(seed: number): number[] {
  const r = createRng(seed);
  return RANGES.map(([lo, hi]) => Math.round((lo + r.next() * (hi - lo)) / 100) * 100);
}

/** 시작하자마자 쓰고 쿨타임이 돌 때마다 바로 쓴 경우의 횟수 */
export function idealCasts(cooldowns: readonly number[], durationMs: number): number {
  return cooldowns.reduce((a, cd) => a + Math.ceil(durationMs / cd), 0);
}

/** 쓸 수 있게 된 뒤 얼마나 늦게 썼는지에 따른 값(1.0 ~ 0.3) */
export function castValue(delayMs: number): number {
  if (delayMs <= ON_TIME_MS) return 1;
  if (delayMs >= LATE_MS) return LATE_VALUE;
  return 1 - (1 - LATE_VALUE) * ((delayMs - ON_TIME_MS) / (LATE_MS - ON_TIME_MS));
}

export interface Raw { values: number[]; early: number; ideal: number; left: boolean; }
export interface Summary { score: number; valid: boolean; casts: number; early: number; onTime: number; invalidReason?: string; }

export function summarize(raw: Raw): Summary {
  const sum = raw.values.reduce((a, b) => a + b, 0);
  const base = raw.ideal > 0 ? Math.round((sum / raw.ideal) * MAX_SCORE) : 0;
  const s: Summary = { score: Math.max(0, Math.min(MAX_SCORE, base) - raw.early * EARLY_PENALTY), valid: true, casts: raw.values.length, early: raw.early, onTime: raw.values.filter((v) => v === 1).length };
  if (raw.left) { s.valid = false; s.invalidReason = '중간에 다른 창을 보고 오셨네요. 쿨타임을 셀 수 없어서 이번 판은 기록하지 않았어요.'; }
  else if (raw.values.length === 0) { s.valid = false; s.invalidReason = '스킬을 한 번도 쓰지 않았어요. Q W E R을 누르거나 버튼을 눌러 주세요.'; }
  return s;
}
