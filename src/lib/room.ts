/** 스트리머 방. 방 이름을 아는 사람은 누구나 들어온다(로그인·비밀번호 없음). */
import { ROOM_RE } from './challenge';
import { seedFromString } from './rng';

/** 대문자와 공백은 정리해 준다. 형식에 안 맞으면 null. */
export function cleanRoom(input: string): string | null {
  const v = input.trim().toLowerCase().replace(/\s+/g, '');
  return ROOM_RE.test(v) ? v : null;
}

/** 방 이름과 게임으로 문제 번호를 정한다: 그 방에 들어온 사람은 모두 같은 문제를 푼다. */
export function roomSeed(room: string, slug: string): number {
  return seedFromString(`room|${room}|${slug}`);
}

export function buildRoomLink(pageUrl: string, room: string, slug: string): string {
  return `${pageUrl}?r=${room}&s=${roomSeed(room, slug)}`;
}
