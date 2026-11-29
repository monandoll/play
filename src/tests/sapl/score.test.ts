import { describe, it, expect } from 'vitest';
import { makeRounds, scoreRound, summarize, DIRS, ROUNDS, MAX_SCORE } from './score';

describe('사플 테스트 점수', () => {
  it('문제는 8개, 방향은 8가지 중 하나, 바로 앞 문제와 다르다', () => {
    const r = makeRounds(77);
    expect(r).toHaveLength(ROUNDS);
    r.forEach((d, i) => { expect(d).toBeGreaterThanOrEqual(0); expect(d).toBeLessThan(DIRS.length); if (i) expect(d).not.toBe(r[i - 1]); });
  });
  it('같은 시드는 같은 문제', () => expect(makeRounds(5)).toEqual(makeRounds(5)));
  it('뒤쪽 방향이 최소 2문제', () => {
    for (let s = 1; s < 60; s++) expect(makeRounds(s).filter((d) => d >= 3 && d <= 5).length).toBeGreaterThanOrEqual(2);
  });
  it('정답 + 빠른 응답은 125점', () => expect(scoreRound(2, 2, 1200)).toMatchObject({ points: 125, kind: 'hit' }));
  it('정답 + 느린 응답은 100점', () => expect(scoreRound(2, 2, 5000).points).toBe(100));
  it('속도 보너스는 직선으로 줄어든다', () => expect(scoreRound(2, 2, 3250).points).toBe(113));
  it('옆 칸은 50점, 보너스 없음', () => {
    expect(scoreRound(0, 1, 500)).toMatchObject({ points: 50, kind: 'near' });
    expect(scoreRound(0, 7, 500)).toMatchObject({ points: 50, kind: 'near' });
  });
  it('앞뒤 착각을 따로 센다', () => {
    expect(scoreRound(0, 4, 900)).toMatchObject({ points: 0, kind: 'miss', frontBack: true });
    expect(scoreRound(1, 3, 900)).toMatchObject({ points: 0, frontBack: true });
    expect(scoreRound(2, 6, 900)).toMatchObject({ points: 0, frontBack: false });
  });
  it('150ms 미만은 무효', () => expect(scoreRound(2, 2, 120)).toMatchObject({ points: 0, kind: 'void' }));
  it('시간 초과(답 없음)는 0점', () => expect(scoreRound(2, null, 8000)).toMatchObject({ points: 0, kind: 'timeout' }));
  it('합산', () => {
    const rs = [scoreRound(0, 0, 1000), scoreRound(1, 2, 1000), scoreRound(4, 0, 2000), scoreRound(3, 3, 6000)];
    const s = summarize(rs, false);
    expect(s.score).toBe(125 + 50 + 0 + 100);
    expect(s.valid).toBe(true);
    expect(s.hits).toBe(2); expect(s.frontBack).toBe(1); expect(s.medianMs).toBe(1500);
  });
  it('무효 3판 이상이면 전체 무효', () => {
    const v = scoreRound(0, 0, 50);
    expect(summarize([v, v, v, scoreRound(0, 0, 900)], false).valid).toBe(false);
  });
  it('탭을 떠났으면 무효', () => expect(summarize([scoreRound(0, 0, 900)], true).valid).toBe(false));
  it('만점은 1000', () => expect(MAX_SCORE).toBe(1000));
});
