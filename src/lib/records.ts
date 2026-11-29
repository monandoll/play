/** 브라우저에 남기는 기록(최고·첫 판·시도 횟수). 서명과 함께 저장해서 손으로 고친 값은 버린다. */
import { sign, verify } from './sign';

export type RecordKind = 'best' | 'first' | 'n';
const MAX: Record<RecordKind, number> = { best: 1000, first: 1000, n: 1_000_000 };

export function packRecord(id: string, kind: RecordKind, value: number): string {
  return `${value}.${sign(`rec|${id}|${kind}|${value}`)}`;
}
export function unpackRecord(id: string, kind: RecordKind, raw: string | null): number | null {
  if (!raw) return null;
  const dot = raw.indexOf('.');
  if (dot < 1) return null;
  const num = raw.slice(0, dot), value = Number(num);
  if (!/^\d{1,7}$/.test(num) || value > MAX[kind]) return null;
  return verify(`rec|${id}|${kind}|${value}`, raw.slice(dot + 1)) ? value : null;
}

const key = (id: string, kind: RecordKind) => `mnd_${kind}_${id}`;
export function readRecord(id: string, kind: RecordKind): number | null {
  try { return unpackRecord(id, kind, localStorage.getItem(key(id, kind))); } catch { return null; }
}
export function writeRecord(id: string, kind: RecordKind, value: number): void {
  try { localStorage.setItem(key(id, kind), packRecord(id, kind, value)); } catch { /* 저장소가 막혀 있어도 계속 */ }
}
/** 이 브라우저의 최고 점수(모든 게임 중) */
export function readHiScore(): number {
  let best = 0;
  try { for (const k of Object.keys(localStorage)) if (k.startsWith('mnd_best_')) best = Math.max(best, unpackRecord(k.slice(9), 'best', localStorage.getItem(k)) ?? 0); } catch { /* 무시 */ }
  return best;
}
