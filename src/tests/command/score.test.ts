import { describe, it, expect } from 'vitest';
import { makeCommands, scoreCommand, summarize, TOKENS, COMMANDS, HIDE_FROM, STRIKES, MAX_SCORE } from './score';

describe('커맨드 입력 점수', () => {
  it('커맨드 12개, 길이는 4에서 9로 늘어난다', () => {
    const c = makeCommands(3);
    expect(c).toHaveLength(COMMANDS);
    expect(c[0].seq).toHaveLength(4); expect(c[COMMANDS - 1].seq).toHaveLength(9);
    for (let i = 1; i < c.length; i++) expect(c[i].seq.length).toBeGreaterThanOrEqual(c[i - 1].seq.length);
    c.forEach((x) => x.seq.forEach((t) => expect(TOKENS).toContain(t)));
  });
  it('같은 입력이 세 번 연속 나오지 않고, 방향과 버튼이 둘 다 들어간다', () => {
    for (let s = 1; s < 30; s++) for (const c of makeCommands(s)) {
      for (let i = 2; i < c.seq.length; i++) expect(c.seq[i] === c.seq[i - 1] && c.seq[i] === c.seq[i - 2]).toBe(false);
      expect(c.seq.some((t) => 'LURD'.includes(t))).toBe(true);
      expect(c.seq.some((t) => 'JKX'.includes(t))).toBe(true);
    }
  });
  it('제한 시간은 길이에 비례하고 뒤로 갈수록 빡빡해진다', () => {
    const c = makeCommands(5);
    expect(c[0].limitMs).toBe(Math.round(300 + 260 * 4));
    expect(c[11].limitMs).toBeLessThan(2000); // 9개를 2초 안에
    expect(c[11].limitMs).toBeGreaterThan(1500);
  });
  it('같은 시드는 같은 커맨드', () => expect(makeCommands(2)).toEqual(makeCommands(2)));
  it('성공하면 70% + 남은 시간 30%', () => {
    const full = MAX_SCORE / COMMANDS;
    expect(scoreCommand(true, 0, 2000)).toBeCloseTo(full);
    expect(scoreCommand(true, 2000, 2000)).toBeCloseTo(full * 0.7);
    expect(scoreCommand(true, 1000, 2000)).toBeCloseTo(full * 0.85);
    expect(scoreCommand(false, 500, 2000)).toBe(0);
  });
  it('합산', () => {
    expect(summarize({ points: Array(12).fill(MAX_SCORE / COMMANDS), left: false })).toMatchObject({ score: 1000, valid: true, success: 12 });
    expect(summarize({ points: [0, 0, 50], left: false })).toMatchObject({ score: 50, success: 1 });
  });
  it('5번째부터는 가려지고, 3번 실패하면 끝난다', () => { expect(HIDE_FROM).toBe(4); expect(STRIKES).toBe(3); });
  it('탭 이탈은 무효', () => expect(summarize({ points: [10], left: true }).valid).toBe(false));
});
