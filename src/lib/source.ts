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
