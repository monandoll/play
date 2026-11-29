import { createRng } from '../../lib/rng';

export const MAX_SCORE = 1000;
export const COMMANDS = 12;
/** 이 번호(0부터)의 커맨드부터는 입력이 시작되면 가려진다: 외워서 넣어야 한다 */
export const HIDE_FROM = 4;
/** 이만큼 실패하면 끝난다 */
export const STRIKES = 3;
/** L U R D = 방향, J K X = 공격 버튼(X는 키보드 L 키) */
export const TOKENS = ['L', 'U', 'R', 'D', 'J', 'K', 'X'] as const;
export type Token = (typeof TOKENS)[number];
const DIRS: Token[] = ['L', 'U', 'R', 'D'], BTNS: Token[] = ['J', 'K', 'X'];
const PER = MAX_SCORE / COMMANDS;

export interface Command { seq: Token[]; limitMs: number; }

export function makeCommands(seed: number): Command[] {
  const r = createRng(seed);
  return Array.from({ length: COMMANDS }, (_, k) => {
    const len = 4 + Math.floor((k * 6) / COMMANDS);
    const seq: Token[] = [];
    for (let i = 0; i < len; i++) {
      // 첫 입력은 방향, 마지막은 버튼(기술을 "쓰는" 느낌). 가운데는 섞는다.
      const pool = i === 0 ? DIRS : i === len - 1 ? BTNS : TOKENS;
      let t = r.pick(pool);
      while (i >= 2 && t === seq[i - 1] && t === seq[i - 2]) t = r.pick(pool);
      seq.push(t);
    }
    return { seq, limitMs: Math.round((300 + 260 * len) * (1 - 0.025 * k)) };
  });
}

/** 성공하면 한 커맨드 점수의 70%, 나머지 30%는 남긴 시간 비율 */
export function scoreCommand(ok: boolean, usedMs: number, limitMs: number): number {
  if (!ok) return 0;
  return PER * (0.7 + 0.3 * Math.min(1, Math.max(0, 1 - usedMs / limitMs)));
}

export interface Raw { points: number[]; left: boolean; }
export interface Summary { score: number; valid: boolean; success: number; invalidReason?: string; }

export function summarize(raw: Raw): Summary {
  const s: Summary = { score: Math.min(MAX_SCORE, Math.round(raw.points.reduce((a, b) => a + b, 0))), valid: true, success: raw.points.filter((p) => p > 0).length };
  if (raw.left) { s.valid = false; s.invalidReason = '중간에 다른 창을 보고 오셨네요. 이번 판은 기록하지 않았어요.'; }
  return s;
}
