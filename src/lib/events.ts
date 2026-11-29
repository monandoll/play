/** 이벤트 기록. 개인 식별 값은 받지 않는다: 허용한 키만 남긴다. 닉네임은 공유할 때 본인이 적은 것만. */
import { cleanNickname } from './nickname';
export const EVENT_NAMES = ['visit', 'start', 'complete', 'share', 'rank_submit'] as const;
export type EventName = (typeof EVENT_NAMES)[number];

const ALLOWED = ['slug', 'score', 'input', 'source', 'sourceDetail', 'valid', 'via', 'durationMs'] as const;
type Allowed = (typeof ALLOWED)[number];
export type EventProps = Partial<Record<Allowed, string | number | boolean>> & { nick?: string };
export type EventRecord = { name: EventName; t: number } & EventProps;

export function makeEvent(name: EventName, props: EventProps, now: number = Date.now()): EventRecord {
  if (!EVENT_NAMES.includes(name)) throw new Error('unknown event: ' + name);
  const e: EventRecord = { name, t: now };
  for (const k of ALLOWED) {
    const v = (props as Record<string, unknown>)[k];
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') (e as Record<string, unknown>)[k] = v;
  }
  if (name === 'share') { const n = cleanNickname(String((props as Record<string, unknown>).nick ?? '')); if (n.ok) (e as Record<string, unknown>).nick = n.value; }
  return e;
}

const KEY = 'mnd_events';
const CAP = 200;

/** 브라우저 저장소에 쌓고, 수집 주소가 설정돼 있으면 보낸다(쿠키·식별자 없음). */
export function track(name: EventName, props: EventProps, endpoint = ''): void {
  const e = makeEvent(name, props);
  try {
    const xs: EventRecord[] = JSON.parse(localStorage.getItem(KEY) || '[]');
    xs.push(e);
    localStorage.setItem(KEY, JSON.stringify(xs.slice(-CAP)));
  } catch { /* 저장소가 막혀 있어도 게임은 계속 */ }
  if (endpoint) {
    try { navigator.sendBeacon?.(endpoint, new Blob([JSON.stringify(e)], { type: 'text/plain' })); } catch { /* 무시 */ }
  }
}
