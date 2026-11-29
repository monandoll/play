/**
 * 가벼운 서명. 주소창의 점수나 저장된 기록을 손으로 고치는 것을 막는 용도다.
 * 열쇠가 코드 안에 있으므로 코드를 읽어 내는 사람까지 막지는 못한다(계획 10 참고).
 */
const KEY = ['mnd', 'p1ay', '7f3a', 'c0de'].join(':');

/** cyrb53: 53비트 해시 */
function hash53(str: string): number {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}

export function sign(payload: string): string {
  return hash53(`${KEY}|${payload}|${KEY.length}`).toString(36).padStart(11, '0');
}
export function verify(payload: string, sig: string | null | undefined): boolean {
  return !!sig && sig === sign(payload);
}
