/** 접속 이벤트 검증과 서버가 붙이는 값. 순수 함수만 둔다(테스트 대상). */
import { cleanNickname } from '../src/lib/nickname';
import { LIMITS } from '../src/lib/limits';

export const EVENT_NAMES = ['visit', 'start', 'complete', 'share', 'rank_submit'];
export const SOURCE_KINDS = ['room', 'utm', 'challenge', 'stream', 'search', 'referral', 'direct'];
const PAGES = ['home', 'page'];

export interface EventRow { name: string; slug: string; source: string; sourceDetail: string; input: string; score: number | null; valid: number; via: string; durationMs: number; nick: string; }
export type EventVerdict = { ok: true; value: EventRow } | { ok: false; reason: string };

export function validateEvent(body: unknown): EventVerdict {
  if (!body || typeof body !== 'object') return { ok: false, reason: 'shape' };
  const b = body as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === 'string' ? v : '');
  const name = str(b.name), slug = str(b.slug), source = str(b.source) || 'direct', detail = str(b.sourceDetail);
  if (!EVENT_NAMES.includes(name)) return { ok: false, reason: 'name' };
  if (!LIMITS[slug] && !PAGES.includes(slug)) return { ok: false, reason: 'slug' };
  if (!SOURCE_KINDS.includes(source)) return { ok: false, reason: 'source' };
  if (!/^[\w.-]{0,40}$/.test(detail)) return { ok: false, reason: 'detail' };
  const input = b.input === 'mouse' || b.input === 'touch' ? b.input : '';
  const score = Number.isInteger(b.score) && (b.score as number) >= 0 && (b.score as number) <= 1000 ? (b.score as number) : null;
  const via = /^[a-z]{0,12}$/.test(str(b.via)) ? str(b.via) : '';
  const durationMs = typeof b.durationMs === 'number' && b.durationMs >= 0 && b.durationMs < 3_600_000 ? Math.round(b.durationMs) : 0;
  const n = name === 'share' ? cleanNickname(str(b.nick)) : { ok: false, value: '' };
  return { ok: true, value: { name, slug, source, sourceDetail: detail, input, score, valid: b.valid === false ? 0 : 1, via, durationMs, nick: n.ok ? n.value : '' } };
}

export function deviceOf(ua: string): 'mobile' | 'desktop' | 'unknown' {
  if (!ua) return 'unknown';
  return /Android|iPhone|iPad|iPod|Mobile/i.test(ua) ? 'mobile' : 'desktop';
}

/** 스트리머(또는 그 시청자)일 가능성이 있는 접속인지. 신호일 뿐 신원 확인이 아니다. */
export function isStreamerSignal(source: string, detail: string): boolean {
  return source === 'stream' || source === 'room' || (source === 'utm' && /^s\d{2}$/.test(detail));
}

/** 한국 시간 기준 날짜(YYYY-MM-DD) */
export function kstDay(ts: number): string {
  return new Date(ts + 9 * 3_600_000).toISOString().slice(0, 10);
}
