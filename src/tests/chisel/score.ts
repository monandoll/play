import type { Rng } from '../../lib/rng';

export const MAX_SCORE = 1000;
export const DAYS = 8;
export const STONES = 4;
export const START_VALUE = 10;
/** 날마다 채워야 하는 납품 목표 */
export const QUOTAS = [70, 130, 210, 310, 430, 580, 760, 980];

export type Quality = 'perfect' | 'normal' | 'bad';
export type UpgradeId = 'hardChisel' | 'water' | 'bigStone' | 'extraStone' | 'keenEye' | 'shards' | 'polish';
export type Mods = Record<UpgradeId, number>;

export interface Upgrade { id: UpgradeId; name: string; effect: string; price: number; max: number; }
export const UPGRADES: Upgrade[] = [
  { id: 'hardChisel', name: '단단한 정', effect: '깨질 확률 -3%p', price: 45, max: 5 },
  { id: 'water', name: '물 뿌리기', effect: '돌마다 깨짐 1번 무효', price: 90, max: 2 },
  { id: 'bigStone', name: '큰 원석', effect: '시작 값 +10', price: 40, max: 5 },
  { id: 'extraStone', name: '돌 하나 더', effect: '하루 돌 +1개', price: 110, max: 2 },
  { id: 'keenEye', name: '장인의 눈', effect: '정타 구간이 넓어짐', price: 55, max: 2 },
  { id: 'shards', name: '파편 줍기', effect: '깨져도 값의 25% 회수', price: 50, max: 2 },
  { id: 'polish', name: '광택', effect: '납품 값 +15%', price: 70, max: 4 },
];

export function newMods(): Mods {
  return { hardChisel: 0, water: 0, bigStone: 0, extraStone: 0, keenEye: 0, shards: 0, polish: 0 };
}
export function applyUpgrade(m: Mods, id: UpgradeId): Mods {
  return { ...m, [id]: m[id] + 1 };
}

const FACTOR: Record<Quality, number> = { perfect: 0.5, normal: 1, bad: 1.6 };

/** 이미 strikes번 친 돌을 한 번 더 칠 때 깨질 확률 */
export function breakChance(strikes: number, q: Quality, m: Mods): number {
  const p = (0.05 + 0.06 * strikes - 0.03 * m.hardChisel) * FACTOR[q];
  return Math.min(0.95, Math.max(0.01, p));
}

/** 깨지지 않았을 때의 새 값 */
export function strikeValue(value: number, q: Quality): number {
  return Math.round(q === 'perfect' ? value * 1.4 + 8 : value * 1.3 + 6);
}

/** 바늘 위치(0~1)와 목표 지점으로 타이밍을 판정한다 */
export function qualityOf(pos: number, center: number, m: Mods): Quality {
  const d = Math.abs(pos - center);
  if (d <= 0.08 + 0.04 * m.keenEye) return 'perfect';
  return d > 0.3 ? 'bad' : 'normal';
}

export function bankValue(value: number, m: Mods): number {
  return Math.round(value * (1 + 0.15 * m.polish));
}
export function shardValue(value: number, m: Mods): number {
  return Math.round(value * 0.25 * m.shards);
}

export interface Offer { id: UpgradeId; name: string; effect: string; price: number; }

/** 그날 상점: 서로 다른 도구 3개. 값은 날이 갈수록 오른다. */
export function makeShop(rng: Rng, day: number): Offer[] {
  const pool = [...UPGRADES];
  const out: Offer[] = [];
  while (out.length < 3) {
    const u = pool.splice(rng.int(0, pool.length - 1), 1)[0];
    out.push({ id: u.id, name: u.name, effect: u.effect, price: Math.round((u.price * (1 + 0.25 * (day - 1))) / 5) * 5 });
  }
  return out;
}

export function progressScore(daysCleared: number, todayEarned: number, quota: number): number {
  const ratio = daysCleared >= DAYS || quota <= 0 ? 0 : Math.min(1, todayEarned / quota);
  return Math.min(MAX_SCORE, Math.round(((daysCleared + ratio) / DAYS) * MAX_SCORE));
}

export interface Raw { daysCleared: number; todayEarned: number; quota: number; left: boolean; }
export interface Summary { score: number; valid: boolean; daysCleared: number; invalidReason?: string; }

export function summarize(raw: Raw): Summary {
  const s: Summary = { score: progressScore(raw.daysCleared, raw.todayEarned, raw.quota), valid: true, daysCleared: raw.daysCleared };
  if (raw.left) { s.valid = false; s.invalidReason = '중간에 다른 창을 보고 오셨네요. 이번 판은 기록하지 않았어요.'; }
  return s;
}
