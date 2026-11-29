import { cleanNickname } from './nickname';

export type InputKind = 'mouse' | 'touch';
export interface Challenge { seed: number; score?: number; nick?: string; input?: InputKind; room?: string; }

const SEED_MAX = 2147483647;
export const ROOM_RE = /^[a-z0-9]{3,16}$/;

/** 도전 링크 쿼리: s=시드, p=상대 점수, n=닉네임, i=입력 방식, r=스트리머 방 코드 */
export function buildChallengeQuery(c: Challenge): string {
  const q = new URLSearchParams();
  q.set('s', String(c.seed));
  if (c.score !== undefined) q.set('p', String(c.score));
  if (c.nick) q.set('n', c.nick);
  if (c.input) q.set('i', c.input);
  if (c.room) q.set('r', c.room);
  return q.toString();
}

export function parseChallenge(q: URLSearchParams, maxScore: number): Challenge | null {
  const sRaw = q.get('s');
  if (!sRaw || !/^\d{1,10}$/.test(sRaw)) return null;
  const seed = Number(sRaw);
  if (seed < 1 || seed > SEED_MAX) return null;
  const out: Challenge = { seed };
  const pRaw = q.get('p');
  if (pRaw && /^\d{1,6}$/.test(pRaw) && Number(pRaw) <= maxScore) {
    out.score = Number(pRaw);
    const n = cleanNickname(q.get('n') ?? '');
    if (n.ok) out.nick = n.value;
  }
  const i = q.get('i');
  if (i === 'mouse' || i === 'touch') out.input = i;
  const r = q.get('r');
  if (r && ROOM_RE.test(r)) out.room = r;
  return out;
}
