/**
 * 순위 등록용 점수 재계산. 브라우저가 보낸 점수는 쓰지 않고, 입력 기록(raw)을 받아
 * 화면과 같은 score.ts 함수로 다시 계산한다. 모양·범위가 틀리거나 무효 판이면 null.
 * 게임을 추가하면 RESCORERS에 한 줄을 넣는다(빠뜨리면 rescore.test.ts가 실패한다).
 */
import { GRACE_MS } from './validate';
import { combine } from '../src/bundles/combine';
import * as sapl from '../src/tests/sapl/score';
import * as reaction from '../src/tests/reaction/score';
import * as flick from '../src/tests/flick/score';
import * as track from '../src/tests/track/score';
import * as iff from '../src/tests/iff/score';
import * as minimap from '../src/tests/minimap/score';
import * as timing from '../src/tests/timing/score';
import * as blackout from '../src/tests/blackout/score';
import * as cooldown from '../src/tests/cooldown/score';
import * as teamfight from '../src/tests/teamfight/score';
import * as dodge from '../src/tests/dodge/score';
import * as hurdle from '../src/tests/hurdle/score';
import * as stack from '../src/tests/stack/score';
import * as recoil from '../src/tests/recoil/score';
import * as command from '../src/tests/command/score';
import * as strafe from '../src/tests/strafe/score';
import * as chisel from '../src/tests/chisel/score';

type R = Record<string, unknown>;
type Rescorer = (seed: number, raw: R, elapsedMs: number) => number | null;

const int = (v: unknown, lo: number, hi: number): v is number => Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;
const num = (v: unknown, lo: number, hi: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const list = <T>(v: unknown, min: number, max: number, ok: (x: unknown, i: number) => boolean): v is T[] => Array.isArray(v) && v.length >= min && v.length <= max && v.every(ok);
/** [누른 방향 또는 null, 걸린 시간] 쌍 */
const answer = (x: unknown) => Array.isArray(x) && x.length === 2 && (x[0] === null || int(x[0], 0, 7)) && num(x[1], 0, 120_000);
/** 그만큼의 시간이 서버 시계로도 지났는지 */
const took = (elapsedMs: number, needMs: number) => elapsedMs + GRACE_MS >= needMs;
const valid = (s: { score: number; valid: boolean }) => (s.valid ? s.score : null);
const VOIDS = 2; // 무효 3번이면 판 자체가 무효
const SLACK = 150; // 화면 주사율만큼의 오차

export const RESCORERS: Record<string, Rescorer> = {
  sapl(seed, raw) {
    const a = raw.answers;
    if (!list<[number | null, number]>(a, sapl.ROUNDS, sapl.ROUNDS, answer)) return null;
    const rounds = sapl.makeRounds(seed);
    return valid(sapl.summarize(a.map(([dir, ms], i) => sapl.scoreRound(rounds[i], dir, ms)), false));
  },
  reaction(_seed, raw) {
    const { times, mistakes, voids } = raw;
    if (!list<number>(times, 0, reaction.SIGNALS - reaction.FAKES, (x) => num(x, reaction.MIN_MS, 10_000))) return null;
    if (!int(mistakes, 0, reaction.SIGNALS) || !int(voids, 0, VOIDS) || times.length + mistakes + voids > reaction.SIGNALS) return null;
    return valid(reaction.summarize({ times, mistakes, voids, left: false }));
  },
  flick(_seed, raw) {
    const { hitTimes, misses, voids } = raw;
    if (!list<number>(hitTimes, 0, flick.TARGETS, (x) => num(x, flick.MIN_MS, flick.LIFE_MS + SLACK))) return null;
    if (!int(misses, 0, 500) || !int(voids, 0, VOIDS)) return null;
    return valid(flick.summarize({ hitTimes, misses, voids, left: false }));
  },
  track(_seed, raw) {
    const { onMs, totalMs } = raw;
    if (!num(totalMs, 0, track.DURATION_MS + 1000) || !num(onMs, 0, totalMs)) return null;
    return valid(track.summarize({ onMs, totalMs, left: false }));
  },
  iff(_seed, raw) {
    const { hitTimes, friendlyShots, voids } = raw;
    if (!list<number>(hitTimes, 0, iff.ENEMIES, (x) => num(x, iff.MIN_MS, iff.SHOW_MS + SLACK))) return null;
    if (!int(friendlyShots, 0, iff.FRIENDS) || !int(voids, 0, VOIDS)) return null;
    return valid(iff.summarize({ hitTimes, friendlyShots, voids, left: false }));
  },
  minimap(seed, raw) {
    const p = raw.picks, n = minimap.COUNTS.length;
    const cells = (x: unknown, i: number) => list<number>(x, 0, minimap.COUNTS[i], (c) => int(c, 0, minimap.CELLS - 1)) && new Set(x).size === x.length;
    if (!list<number[]>(p, n, n, cells)) return null;
    const rounds = minimap.makeRounds(seed);
    return valid(minimap.summarize({ correct: p.map((picks, i) => minimap.countCorrect(rounds[i], picks)), left: false }));
  },
  timing(_seed, raw) {
    const { errors, voids } = raw;
    if (!list<number | null>(errors, 1, timing.ROUNDS, (x) => x === null || num(x, 0, 1)) || !int(voids, 0, VOIDS)) return null;
    return valid(timing.summarize({ errors, voids, left: false }));
  },
  blackout(seed, raw) {
    const a = raw.answers;
    if (!list<[number | null, number]>(a, 1, blackout.WAVES, answer)) return null;
    const waves = blackout.makeWaves(seed), results: blackout.WaveScore[] = [];
    let lives = blackout.LIVES;
    for (let i = 0; i < a.length; i++) {
      if (lives <= 0) return null; // 목숨이 다한 뒤의 기록이 붙어 있다
      const r = blackout.scoreWave(waves[i], a[i][0], a[i][1]);
      results.push(r); if (r.lifeLost) lives--;
    }
    if (lives > 0 && a.length < blackout.WAVES) return null; // 끝나지 않은 판
    return valid(blackout.summarize(results, false, false));
  },
  cooldown(seed, raw) {
    const { values, early } = raw, ideal = cooldown.idealCasts(cooldown.makeSkills(seed), cooldown.DURATION_MS);
    if (!list<number>(values, 1, ideal, (x) => num(x, 0.19, 1)) || !int(early, 0, 1000)) return null;
    return valid(cooldown.summarize({ values, early, ideal, left: false }));
  },
  teamfight(_seed, raw) {
    const { points, strikes } = raw, per = teamfight.MAX_SCORE / teamfight.ROUNDS;
    if (!list<number>(points, 1, teamfight.ROUNDS, (x) => x === 0 || num(x, per * 0.75 - 0.01, per + 0.01)) || !int(strikes, 0, teamfight.STRIKES)) return null;
    if (points.filter((p) => p === 0).length !== strikes) return null;
    if (points.length < teamfight.ROUNDS && strikes < teamfight.STRIKES) return null;
    return valid(teamfight.summarize({ points, strikes, left: false }));
  },
  dodge(_seed, raw, elapsedMs) {
    const { survivedMs } = raw;
    if (!num(survivedMs, 0, dodge.DURATION_MS + 1000) || !took(elapsedMs, survivedMs)) return null;
    return valid(dodge.summarize({ survivedMs, left: false }));
  },
  hurdle(seed, raw, elapsedMs) {
    const course = hurdle.makeCourse(seed), { cleared, total } = raw;
    if (total !== course.length || !int(cleared, 0, course.length)) return null;
    if (cleared > 0 && !took(elapsedMs, course[cleared - 1].t)) return null;
    return valid(hurdle.summarize({ cleared, total: course.length, left: false }));
  },
  stack(_seed, raw) {
    const { ratios } = raw;
    if (!list<number>(ratios, 1, stack.FLOORS, (x) => num(x, 0, 1))) return null;
    return valid(stack.summarize({ ratios, left: false }));
  },
  recoil(_seed, raw, elapsedMs) {
    const { hits, fired } = raw;
    if (!int(fired, 1, recoil.SPRAYS * recoil.SHOTS) || !int(hits, 0, fired) || !took(elapsedMs, fired * recoil.SHOT_MS)) return null;
    return valid(recoil.summarize({ hits, fired, left: false }));
  },
  command(_seed, raw) {
    const { points } = raw, per = command.MAX_SCORE / command.COMMANDS;
    if (!list<number>(points, 1, command.COMMANDS, (x) => x === 0 || num(x, per * 0.7 - 0.01, per + 0.01))) return null;
    const fails = points.filter((p) => p === 0).length;
    if (fails > command.STRIKES || (points.length < command.COMMANDS && fails < command.STRIKES)) return null;
    return valid(command.summarize({ points, left: false }));
  },
  strafe(seed, raw, elapsedMs) {
    const { kills, misses } = raw;
    if (!int(kills, 0, strafe.TARGETS) || !int(misses, 0, 5000)) return null;
    if (kills > 0 && !took(elapsedMs, strafe.makeTargets(seed)[kills - 1].t)) return null;
    return valid(strafe.summarize({ kills, misses, left: false }));
  },
  chisel(_seed, raw, elapsedMs) {
    const { daysCleared, todayEarned } = raw;
    if (!int(daysCleared, 0, chisel.DAYS) || !num(todayEarned, 0, 10_000_000)) return null;
    if (!took(elapsedMs, daysCleared * 4000)) return null; // 하루에 돌 4개: 아무리 빨라도 몇 초는 걸린다
    const quota = chisel.QUOTAS[Math.min(daysCleared, chisel.DAYS - 1)];
    return valid(chisel.summarize({ daysCleared, todayEarned, quota, left: false }));
  },
};

/** 묶음의 종목 순서. src/bundles/*.ts와 같아야 한다(rescore.test.ts가 확인한다). */
export const BUNDLE_STEPS: Record<string, string[]> = {
  all: ['sapl', 'reaction', 'flick', 'track', 'iff', 'minimap', 'timing'],
  bonus: ['blackout', 'cooldown', 'teamfight'],
  fps: ['sapl', 'reaction', 'flick'],
};

export function rescore(slug: string, seed: number, raw: unknown, elapsedMs: number): number | null {
  const fn = Object.hasOwn(RESCORERS, slug) ? RESCORERS[slug] : undefined;
  if (!fn || !raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  try { const s = fn(seed, raw as R, elapsedMs); return s !== null && Number.isInteger(s) && s >= 0 && s <= 1000 ? s : null; } catch { return null; }
}

/** 게임 하나 또는 묶음. steps는 종목 순서대로의 입력 기록. */
export function rescoreAny(id: string, seed: number, steps: unknown[], elapsedMs: number): number | null {
  const slugs = Object.hasOwn(BUNDLE_STEPS, id) ? BUNDLE_STEPS[id] : [id];
  if (steps.length !== slugs.length) return null;
  const scores: { slug: string; score: number }[] = [];
  for (let i = 0; i < slugs.length; i++) {
    const s = rescore(slugs[i], seed + i, steps[i], elapsedMs);
    if (s === null) return null;
    scores.push({ slug: slugs[i], score: s });
  }
  return slugs.length > 1 ? combine(scores).score : scores[0].score;
}
