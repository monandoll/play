import { ROOM_RE } from './challenge';

export type SourceKind = 'room' | 'utm' | 'challenge' | 'stream' | 'search' | 'referral' | 'direct';
export interface Source { kind: SourceKind; detail: string; }

/** 방송 플랫폼. 치지직은 naver.com 아래에 있으므로 검색보다 먼저 본다. */
const STREAM: [RegExp, string][] = [[/(^|\.)chzzk\.naver\.com$/, 'chzzk'], [/(^|\.)sooplive\.(com|co\.kr)$|(^|\.)afreecatv\.com$/, 'soop'], [/(^|\.)youtube\.com$|(^|\.)youtu\.be$/, 'youtube'], [/(^|\.)twitch\.tv$/, 'twitch']];
const SEARCH: [RegExp, string][] = [[/(^|\.)google\./, 'google'], [/(^|\.)naver\.com$/, 'naver'], [/(^|\.)daum\.net$/, 'daum'], [/(^|\.)bing\.com$/, 'bing']];

/** 유입 경로 분류. 검색어·경로·쿼리는 남기지 않는다(호스트나 코드만). */
export function classifySource(href: string, referrer: string): Source {
  let u: URL | null = null;
  try { u = new URL(href); } catch { /* 깨진 주소 */ }
  if (u) {
    const r = u.searchParams.get('r');
    if (r && ROOM_RE.test(r)) return { kind: 'room', detail: r };
    const utm = u.searchParams.get('utm_source');
    if (utm && /^[\w-]{1,40}$/.test(utm)) return { kind: 'utm', detail: utm };
    if (u.searchParams.has('s') && u.searchParams.has('p')) return { kind: 'challenge', detail: '' };
  }
  try {
    const host = new URL(referrer).hostname.toLowerCase();
    if (u && host === u.hostname) return { kind: 'direct', detail: '' };
    for (const [re, name] of STREAM) if (re.test(host)) return { kind: 'stream', detail: name };
    for (const [re, name] of SEARCH) if (re.test(host)) return { kind: 'search', detail: name };
    return { kind: 'referral', detail: host };
  } catch { return { kind: 'direct', detail: '' }; }
}

const KINDS: SourceKind[] = ['room', 'utm', 'challenge', 'stream', 'search', 'referral', 'direct'];
const KEY = 'mnd_src';

/**
 * 같은 탭에서 다른 페이지로 넘어가면 리퍼러가 우리 사이트라 direct가 된다.
 * 그때는 처음 들어온 경로(stored)를 이어받는다. 새 경로로 들어오면 그쪽이 이긴다.
 * 방으로 들어온 사람이 도전 링크를 눌러도 방은 그대로 둔다.
 */
export function resolveSource(current: Source, stored: Source | null): Source {
  const ok = !!stored && KINDS.includes(stored.kind) && typeof stored.detail === 'string' && /^[\w.-]{0,40}$/.test(stored.detail) && (stored.kind !== 'room' || ROOM_RE.test(stored.detail));
  if (!ok) return current;
  if (current.kind === 'direct' || (current.kind === 'challenge' && stored!.kind === 'room')) return stored!;
  return current;
}

/** 브라우저용: 지금 유입을 분류하고 탭 저장소(sessionStorage)의 값과 이어 붙인다. 탭을 닫으면 사라진다. */
export function currentSource(): Source {
  const now = classifySource(location.href, document.referrer);
  let stored: Source | null = null;
  try { stored = JSON.parse(sessionStorage.getItem(KEY) ?? 'null'); } catch { /* 저장소가 막혀 있거나 값이 깨졌다 */ }
  const s = resolveSource(now, stored);
  try { if (s.kind !== 'direct') sessionStorage.setItem(KEY, JSON.stringify(s)); } catch { /* 무시 */ }
  return s;
}
