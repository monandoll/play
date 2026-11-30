/** 세션 서명. 서버만 아는 비밀값으로 만들기 때문에 브라우저에서 지어낼 수 없다. */
async function hmac(secret: string, msg: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const buf = await crypto.subtle.sign('HMAC', key, enc.encode(msg));
  return [...new Uint8Array(buf)].slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function signSession(secret: string, id: string, seed: number, t: number): Promise<string> {
  return hmac(secret, `rank|${id}|${seed}|${t}`);
}

export async function verifySession(secret: string, id: string, seed: number, t: number, sig: string): Promise<boolean> {
  const want = await signSession(secret, id, seed, t);
  if (sig.length !== want.length) return false;
  let d = 0; for (let i = 0; i < want.length; i++) d |= want.charCodeAt(i) ^ sig.charCodeAt(i);
  return d === 0;
}
