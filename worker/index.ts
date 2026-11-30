/**
 * 모난돌 플레이 서버 (Cloudflare Workers + D1).
 *   POST /e                접속 이벤트 받기(방문·시작·완료·공유)
 *   GET  /admin/summary    관리자 대시보드용 집계 (Authorization: Bearer <ADMIN_TOKEN>)
 *   POST /session          게임을 시작할 때 서명된 세션을 내준다
 *   POST /rank             순위 등록. 점수는 받지 않고 입력 기록으로 서버가 다시 계산한다
 *   GET  /rank             순위표(같은 이름은 최고 기록 한 줄)
 *   POST /admin/rank/delete 순위 기록 삭제(관리자)
 * IP 주소는 저장하지 않는다. 하루짜리 해시만 방문자 수 세기와 횟수 제한에 쓴다.
 */
import { validateSubmission, validateSessionRequest, checkElapsed, allowByRate, RATE } from './validate';
import { rescoreAny } from './rescore';
import { signSession, verifySession } from './session';
import { validateEvent, deviceOf, isStreamerSignal, kstDay } from './events';

interface Env { DB: D1Database; ALLOW_ORIGIN: string; SALT: string; ADMIN_TOKEN: string; }
interface Stmt { bind(...v: unknown[]): Stmt; all<T>(): Promise<{ results: T[] }>; run(): Promise<unknown>; first<T>(): Promise<T | null>; }
interface D1Database { prepare(q: string): Stmt; }

const json = (data: unknown, status: number, origin: string) =>
  new Response(status === 204 ? null : JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': origin, 'access-control-allow-headers': 'content-type, authorization', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'cache-control': 'no-store', vary: 'origin' } });

/** 날짜와 소금을 섞은 해시. 다음 날이면 같은 사람도 다른 값이 된다. */
async function dayKey(ip: string, ua: string, day: string, salt: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}|${day}|${ip}|${ua}`));
  return [...new Uint8Array(buf)].slice(0, 9).map((b) => b.toString(16).padStart(2, '0')).join('');
}
function sameToken(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const origin = env.ALLOW_ORIGIN, url = new URL(req.url), now = Date.now(), today = kstDay(now);
    if (req.method === 'OPTIONS') return json({}, 204, origin);
    const ip = req.headers.get('cf-connecting-ip') ?? '', ua = req.headers.get('user-agent') ?? '';

    if (url.pathname === '/e' && req.method === 'POST') {
      const from = req.headers.get('origin');
      if (from && from !== origin) return json({ error: 'origin' }, 403, origin);
      const text = await req.text();
      if (text.length > 1000) return json({ error: 'size' }, 413, origin);
      let body: unknown = null; try { body = JSON.parse(text); } catch { /* 아래에서 거부 */ }
      const v = validateEvent(body);
      if (!v.ok) return json({ error: v.reason }, 400, origin);
      const who = await dayKey(ip, ua, today, env.SALT), e = v.value;
      // 한 사람이 하루에 보낼 수 있는 이벤트 수를 막아 둔다(장난으로 채우는 것 방지)
      const cnt = await env.DB.prepare('SELECT COUNT(*) AS n FROM events WHERE day = ? AND who = ?').bind(today, who).first<{ n: number }>();
      if ((cnt?.n ?? 0) >= 600) return json({ error: 'rate' }, 429, origin);
      await env.DB.prepare('INSERT INTO events (at, day, who, name, slug, source, detail, input, score, valid, via, duration_ms, nick, country, device, streamer) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
        .bind(now, today, who, e.name, e.slug, e.source, e.sourceDetail, e.input, e.score, e.valid, e.via, e.durationMs, e.nick, (req.headers.get('cf-ipcountry') ?? '').slice(0, 2), deviceOf(ua), isStreamerSignal(e.source, e.sourceDetail) ? 1 : 0).run();
      return json({ ok: true }, 201, origin);
    }

    if (url.pathname === '/admin/summary' && req.method === 'GET') {
      const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
      if (!sameToken(token, env.ADMIN_TOKEN ?? '')) return json({ error: 'auth' }, 401, origin);
      const days = Math.min(90, Math.max(1, Number(url.searchParams.get('days')) || 14));
      const since = kstDay(now - (days - 1) * 86_400_000);
      const q = <T>(sql: string, ...b: unknown[]) => env.DB.prepare(sql).bind(...b).all<T>().then((r) => r.results);
      const [byDay, byGame, bySource, byCountry, byDevice, streamers, nicks, recent, live, ranks, byCode, rankByRoom] = await Promise.all([
        q(`SELECT day, COUNT(DISTINCT who) AS visitors, SUM(name='visit') AS visits, SUM(name='start') AS starts, SUM(name='complete') AS completes, SUM(name='share') AS shares, COUNT(DISTINCT CASE WHEN streamer=1 THEN who END) AS streamer_visitors FROM events WHERE day >= ? GROUP BY day ORDER BY day DESC`, since),
        q(`SELECT slug, COUNT(DISTINCT who) AS visitors, SUM(name='start') AS starts, SUM(name='complete' AND valid=1) AS completes, SUM(name='share') AS shares, ROUND(AVG(CASE WHEN name='complete' AND valid=1 THEN score END)) AS avg_score, MAX(CASE WHEN name='complete' AND valid=1 THEN score END) AS top_score FROM events WHERE day >= ? GROUP BY slug ORDER BY starts DESC`, since),
        q(`SELECT source, detail, COUNT(DISTINCT who) AS visitors, COUNT(*) AS events FROM events WHERE day >= ? AND name='visit' GROUP BY source, detail ORDER BY visitors DESC LIMIT 40`, since),
        q(`SELECT country, COUNT(DISTINCT who) AS visitors FROM events WHERE day >= ? GROUP BY country ORDER BY visitors DESC LIMIT 15`, since),
        q(`SELECT device, COUNT(DISTINCT who) AS visitors FROM events WHERE day >= ? GROUP BY device ORDER BY visitors DESC`, since),
        q(`SELECT who, MIN(at) AS first_at, MAX(at) AS last_at, source, detail, country, device, COUNT(*) AS events, SUM(name='complete') AS completes, MAX(score) AS top_score, GROUP_CONCAT(DISTINCT CASE WHEN slug NOT IN ('home','page') THEN slug END) AS games, MAX(nick) AS nick FROM events WHERE day >= ? AND streamer=1 GROUP BY who, day ORDER BY last_at DESC LIMIT 60`, since),
        q(`SELECT nick, MAX(at) AS last_at, COUNT(*) AS shares, GROUP_CONCAT(DISTINCT slug) AS games, MAX(score) AS top_score FROM events WHERE day >= ? AND nick <> '' GROUP BY nick ORDER BY last_at DESC LIMIT 60`, since),
        q(`SELECT at, who, name, slug, source, detail, input, score, valid, via, nick, country, device, streamer FROM events ORDER BY at DESC LIMIT 150`),
        q(`SELECT COUNT(DISTINCT who) AS visitors FROM events WHERE at > ?`, now - 5 * 60_000),
        q(`SELECT n, id, nick, score, input, room, who, at FROM ranks ORDER BY at DESC LIMIT 100`),
        q(`SELECT source, detail, COUNT(DISTINCT who) AS visitors, SUM(name='start') AS starts, SUM(name='complete' AND valid=1) AS completes, SUM(name='share') AS shares, MAX(CASE WHEN name='complete' AND valid=1 THEN score END) AS top_score, MAX(at) AS last_at FROM events WHERE day >= ? AND source IN ('room','utm') GROUP BY source, detail ORDER BY last_at DESC LIMIT 80`, since),
        q(`SELECT room, COUNT(*) AS ranks, COUNT(DISTINCT nick) AS names, MAX(score) AS top_score FROM ranks WHERE room IS NOT NULL AND at > ? GROUP BY room`, now - days * 86_400_000),
      ]);
      return json({ now, today, days, live: (live[0] as { visitors: number } | undefined)?.visitors ?? 0, byDay, byGame, bySource, byCountry, byDevice, streamers, nicks, recent, ranks, byCode, rankByRoom }, 200, origin);
    }

    if (url.pathname === '/admin/rank/delete' && req.method === 'POST') {
      const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
      if (!sameToken(token, env.ADMIN_TOKEN ?? '')) return json({ error: 'auth' }, 401, origin);
      const body = await req.json().catch(() => null) as { n?: unknown } | null;
      if (!Number.isInteger(body?.n)) return json({ error: 'shape' }, 400, origin);
      await env.DB.prepare('DELETE FROM ranks WHERE n = ?').bind(body!.n).run();
      return json({ ok: true }, 200, origin);
    }

    if (url.pathname === '/session' && req.method === 'POST') {
      if (req.headers.get('origin') !== origin) return json({ error: 'origin' }, 403, origin);
      const text = await req.text();
      let body: unknown = null; try { body = text.length <= 200 ? JSON.parse(text) : null; } catch { /* 아래에서 거부 */ }
      const s = validateSessionRequest(body);
      if (!s) return json({ error: 'shape' }, 400, origin);
      return json({ t: now, sig: await signSession(env.SALT, s.id, s.seed, now) }, 200, origin);
    }

    if (url.pathname === '/rank' && req.method === 'POST') {
      if (req.headers.get('origin') !== origin) return json({ error: 'origin' }, 403, origin);
      const text = await req.text();
      if (text.length > 12_000) return json({ error: 'size' }, 413, origin);
      let body: unknown = null; try { body = JSON.parse(text); } catch { /* 아래에서 거부 */ }
      const v = validateSubmission(body);
      if (!v.ok) return json({ error: v.reason }, 400, origin);
      const s = v.value, elapsed = now - s.t;
      if (!(await verifySession(env.SALT, s.id, s.seed, s.t, s.sig))) return json({ error: 'session' }, 400, origin);
      const time = checkElapsed(s.id, elapsed);
      if (time !== 'ok') return json({ error: time }, 400, origin);
      // 점수는 서버가 입력 기록으로 다시 계산한다
      const score = rescoreAny(s.id, s.seed, s.steps, elapsed);
      if (score === null) return json({ error: 'record' }, 400, origin);
      const who = await dayKey(ip, ua, today, env.SALT);
      const recent = await env.DB.prepare('SELECT at FROM ranks WHERE who = ? AND at > ?').bind(who, now - RATE.windowMs).all<{ at: number }>();
      if (!allowByRate(recent.results.map((r) => r.at), now)) return json({ error: 'rate' }, 429, origin);
      // 세션 하나로는 한 번만 올릴 수 있다(sig에 고유 색인)
      const used = await env.DB.prepare('SELECT n FROM ranks WHERE sig = ?').bind(s.sig).first<{ n: number }>();
      if (used) return json({ error: 'used' }, 409, origin);
      try {
        await env.DB.prepare('INSERT INTO ranks (id, score, duration_ms, nick, input, seed, room, who, at, sig, raw) VALUES (?,?,?,?,?,?,?,?,?,?,?)').bind(s.id, score, elapsed, s.nick, s.input, s.seed, s.room, who, now, s.sig, JSON.stringify(s.steps).slice(0, 12_000)).run();
      } catch { return json({ error: 'used' }, 409, origin); }
      const above = await env.DB.prepare('SELECT COUNT(*) AS n FROM (SELECT nick FROM ranks WHERE id = ? AND input = ? AND nick <> ? GROUP BY nick HAVING MAX(score) > ?)').bind(s.id, s.input, s.nick, score).first<{ n: number }>();
      return json({ ok: true, score, place: (above?.n ?? 0) + 1 }, 201, origin);
    }
    if (url.pathname === '/rank' && req.method === 'GET') {
      const id = url.searchParams.get('id') ?? '', want = url.searchParams.get('input');
      // input=all: 마우스·터치를 합쳐 본다(방 순위 오버레이). '%'는 LIKE로 둘 다 잡는다
      const input = want === 'touch' ? 'touch' : want === 'all' ? '%' : 'mouse';
      const room = url.searchParams.get('room'), since = url.searchParams.get('period') === 'week' ? now - 7 * 86_400_000 : 0;
      const cols = 'SELECT nick, MAX(score) AS score, MIN(at) AS at FROM ranks WHERE id = ? AND input LIKE ? AND at > ?', tail = ' GROUP BY nick ORDER BY score DESC, at ASC LIMIT 50';
      const st = room ? env.DB.prepare(cols + ' AND room = ?' + tail).bind(id, input, since, room) : env.DB.prepare(cols + tail).bind(id, input, since);
      return json({ rows: (await st.all()).results }, 200, origin);
    }
    return json({ error: 'not_found' }, 404, origin);
  },
};
