/**
 * 순위 API (Cloudflare Workers + D1). 지금은 배포하지 않는다: 오너 승인 뒤 `docs/leaderboard-server.md` 절차로 켠다.
 * POST /rank  등록(검증 + 횟수 제한)   GET /rank?id=sapl&input=mouse&room=abc&period=week  조회
 */
import { validateSubmission, allowByRate, RATE } from './validate';

interface Env { DB: D1Database; ALLOW_ORIGIN: string; SALT: string; }
// 최소한의 D1 타입(빌드 의존성 없이)
interface D1Database { prepare(q: string): { bind(...v: unknown[]): { all<T>(): Promise<{ results: T[] }>; run(): Promise<unknown> } } }

const json = (data: unknown, status: number, origin: string) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': origin, 'access-control-allow-headers': 'content-type', vary: 'origin' } });

/** IP는 저장하지 않는다. 날짜와 소금을 섞은 해시만 하루 동안 횟수 제한에 쓴다. */
async function dayKey(ip: string, salt: string): Promise<string> {
  const day = new Date().toISOString().slice(0, 10);
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}|${day}|${ip}`));
  return [...new Uint8Array(buf)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const origin = env.ALLOW_ORIGIN;
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return json({}, 204, origin);
    if (url.pathname !== '/rank') return json({ error: 'not_found' }, 404, origin);

    if (req.method === 'POST') {
      if (req.headers.get('origin') !== origin) return json({ error: 'origin' }, 403, origin);
      const v = validateSubmission(await req.json().catch(() => null));
      if (!v.ok) return json({ error: v.reason }, 400, origin);
      const who = await dayKey(req.headers.get('cf-connecting-ip') ?? '', env.SALT);
      const now = Date.now();
      const recent = await env.DB.prepare('SELECT at FROM ranks WHERE who = ? AND at > ?').bind(who, now - RATE.windowMs).all<{ at: number }>();
      if (!allowByRate(recent.results.map((r) => r.at), now)) return json({ error: 'rate' }, 429, origin);
      const s = v.value;
      await env.DB.prepare('INSERT INTO ranks (id, score, duration_ms, nick, input, seed, room, who, at) VALUES (?,?,?,?,?,?,?,?,?)').bind(s.id, s.score, Math.round(s.durationMs), s.nick, s.input, s.seed, s.room, who, now).run();
      return json({ ok: true }, 201, origin);
    }

    if (req.method === 'GET') {
      const id = url.searchParams.get('id') ?? '', input = url.searchParams.get('input') === 'touch' ? 'touch' : 'mouse';
      const room = url.searchParams.get('room'), since = url.searchParams.get('period') === 'week' ? Date.now() - 7 * 86_400_000 : 0;
      const q = room
        ? env.DB.prepare('SELECT nick, score, at FROM ranks WHERE id = ? AND input = ? AND room = ? AND at > ? ORDER BY score DESC, at ASC LIMIT 50').bind(id, input, room, since)
        : env.DB.prepare('SELECT nick, score, at FROM ranks WHERE id = ? AND input = ? AND at > ? ORDER BY score DESC, at ASC LIMIT 50').bind(id, input, since);
      return json({ rows: (await q.all()).results }, 200, origin);
    }
    return json({ error: 'method' }, 405, origin);
  },
};
