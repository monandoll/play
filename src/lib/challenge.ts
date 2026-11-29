import { cleanNickname } from './nickname';
import { sign, verify } from './sign';

export type InputKind = 'mouse' | 'touch';
export interface Challenge { seed: number; score?: number; nick?: string; input?: InputKind; room?: string; /** 서명이 맞지 않아 기록을 버렸다 */ tampered?: boolean; }

const SEED_MAX = 2147483647;
export const ROOM_RE = /^[a-z0-9]{3,16}$/;
const payload = (id: string, seed: number, score: number, nick: string, input: string) => `ch|${id}|${seed}|${score}|${nick}|${input}`;

/** 도전 링크 쿼리: s=시드, p=상대 점수, n=닉네임, i=입력 방식, r=스트리머 방 코드, g=서명(id를 주면 붙는다) */
export function buildChallengeQuery(c: Challenge, id?: string): string {
  const q = new URLSearchParams();
  q.set('s', String(c.seed));
  if (c.score !== undefined) q.set('p', String(c.score));
  if (c.nick) q.set('n', c.nick);
  if (c.input) q.set('i', c.input);
  if (c.room) q.set('r', c.room);
  if (id && c.score !== undefined) q.set('g', sign(payload(id, c.seed, c.score, c.nick ?? '', c.input ?? '')));
  return q.toString();
}

/** id를 주면 서명을 검증한다. 서명이 없거나 틀리면 점수·닉네임을 버리고 tampered를 남긴다. */
export function parseChallenge(q: URLSearchParams, maxScore: number, id?: string): Challenge | null {
  const sRaw = q.get('s');
  if (!sRaw || !/^\d{1,10}$/.test(sRaw)) return null;
  const seed = Number(sRaw);
  if (seed < 1 || seed > SEED_MAX) return null;
  const out: Challenge = { seed };
  const i = q.get('i');
  const input = i === 'mouse' || i === 'touch' ? i : undefined;
  const pRaw = q.get('p');
  if (pRaw !== null) {
    const n = cleanNickname(q.get('n') ?? '');
    const nick = n.ok ? n.value : '';
    const okNumber = /^\d{1,6}$/.test(pRaw) && Number(pRaw) <= maxScore;
    if (id !== undefined && !(okNumber && nick === (q.get('n') ?? '') && verify(payload(id, seed, Number(pRaw), nick, input ?? ''), q.get('g')))) out.tampered = true;
    else if (okNumber) { out.score = Number(pRaw); if (nick) out.nick = nick; }
  }
  if (input) out.input = input;
  const r = q.get('r');
  if (r && ROOM_RE.test(r)) out.room = r;
  // 키 순서를 일정하게: seed, score, nick, input, room, tampered
  const { tampered, ...rest } = out;
  return tampered ? { ...rest, tampered } : rest;
}
