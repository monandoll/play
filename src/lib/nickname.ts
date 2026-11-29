/** 닉네임 다듬기와 필터. 서버(worker)와 화면이 같은 함수를 쓴다. */
export const NICK_MAX = 12;

const BANNED = [
  '씨발', '시발', '씨바', 'ㅅㅂ', '병신', 'ㅂㅅ', '좆', '존나', '개새', '새끼', '지랄', '느금', '니애미', '애미', '창녀', '걸레', '섹스', '보지', '자지', '강간', '자살',
  'fuck', 'shit', 'bitch', 'nigger', 'nigga', 'sex', 'porn', 'rape',
  '운영자', '관리자', '모난돌', 'admin', 'monandol',
];

export interface NickResult { ok: boolean; value: string; }

export function cleanNickname(raw: string): NickResult {
  const src = String(raw ?? '').trim();
  if (/https?:|www\.|\.(com|net|kr|io|gg|tv|me)\b/i.test(src) || /@/.test(src) || /\d{8,}/.test(src.replace(/[\s-]/g, ''))) {
    return { ok: false, value: '' };
  }
  const value = [...src.replace(/[^0-9A-Za-z가-힣ㄱ-ㅎㅏ-ㅣ_]/g, '')].slice(0, NICK_MAX).join('');
  if (!value) return { ok: false, value: '' };
  const flat = value.toLowerCase().replace(/_/g, '');
  // '모난돌'은 사칭 방지용 금칙어지만, 사이트가 직접 쓰는 기본 표시는 필터를 거치지 않는다.
  if (BANNED.some((w) => flat.includes(w)) && flat !== '모난돌') return { ok: false, value: '' };
  return { ok: true, value };
}
