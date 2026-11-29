import { createRng } from '../../lib/rng';

export const MAX_SCORE = 1000;
export const WAVES = 40;
export const LIVES = 3;
export const MIN_MS = 150;
const START_WINDOW = 2200, STEP = 45, MIN_WINDOW = 700, FRIENDLY_FROM = 6;

export interface Wave { dir: number; friendly: boolean; windowMs: number; }

export function makeWaves(seed: number): Wave[] {
  const r = createRng(seed);
  const out: Wave[] = [];
  for (let k = 0; k < WAVES; k++) {
    let dir = r.int(0, 7);
    while (k && dir === out[k - 1].dir) dir = r.int(0, 7);
    const friendly = k >= FRIENDLY_FROM && !out[k - 1].friendly && r.next() < 0.3;
    out.push({ dir, friendly, windowMs: Math.max(MIN_WINDOW, START_WINDOW - STEP * k) });
  }
  // 아군 발소리가 너무 적게 뽑힌 시드는 정해진 자리에 채운다(최소 3번)
  for (const k of [8, 14, 20, 26, 32, 37]) {
    if (out.filter((w) => w.friendly).length >= 5) break;
    if (!out[k].friendly && !out[k - 1].friendly && !out[k + 1].friendly) out[k].friendly = true;
  }
  return out;
}

export type WaveKind = 'block' | 'graze' | 'hit' | 'pass' | 'teamkill' | 'void';
export interface WaveScore { points: number; lifeLost: boolean; kind: WaveKind; }

/** answer: 누른 방향(0~7), 안 눌렀으면 null */
export function scoreWave(w: Pick<Wave, 'dir' | 'friendly'>, answer: number | null, ms: number): WaveScore {
  if (answer !== null && ms < MIN_MS) return { points: 0, lifeLost: false, kind: 'void' };
  if (w.friendly) return answer === null ? { points: 25, lifeLost: false, kind: 'pass' } : { points: 0, lifeLost: true, kind: 'teamkill' };
  if (answer === null) return { points: 0, lifeLost: true, kind: 'hit' };
  const diff = Math.min((answer - w.dir + 8) % 8, (w.dir - answer + 8) % 8);
  if (diff === 0) return { points: 25, lifeLost: false, kind: 'block' };
  if (diff === 1) return { points: 5, lifeLost: false, kind: 'graze' };
  return { points: 0, lifeLost: true, kind: 'hit' };
}

export interface Summary { score: number; valid: boolean; waves: number; blocks: number; livesLeft: number; invalidReason?: string; }

export function summarize(results: readonly WaveScore[], leftTab: boolean, audioFailed: boolean): Summary {
  const s: Summary = {
    score: Math.min(MAX_SCORE, results.reduce((a, r) => a + r.points, 0)), valid: true, waves: results.length,
    blocks: results.filter((r) => r.kind === 'block').length, livesLeft: Math.max(0, LIVES - results.filter((r) => r.lifeLost).length),
  };
  if (audioFailed) { s.valid = false; s.invalidReason = '이 기기에서는 소리를 낼 수 없어서 잴 수 없었어요. 다른 브라우저나 기기로 해 보세요.'; }
  else if (leftTab) { s.valid = false; s.invalidReason = '중간에 다른 창을 보고 오셨네요. 소리를 놓쳤을 수 있어서 이번 판은 기록하지 않았어요.'; }
  return s;
}
