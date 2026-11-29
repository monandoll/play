import { describe, it, expect } from 'vitest';
import { QUOTAS, DAYS, STONES, START_VALUE, breakChance, strikeValue, qualityOf, bankValue, makeShop, UPGRADES, newMods, applyUpgrade, progressScore, summarize, MAX_SCORE } from './score';
import { createRng } from '../../lib/rng';

describe('돌 깎기 규칙', () => {
  it('8일, 하루 돌 4개, 목표는 날마다 오른다', () => {
    expect(DAYS).toBe(8); expect(STONES).toBe(4); expect(QUOTAS).toHaveLength(DAYS);
    for (let i = 1; i < DAYS; i++) expect(QUOTAS[i]).toBeGreaterThan(QUOTAS[i - 1]);
    expect(QUOTAS[0]).toBe(70);
  });
  it('칠수록 깨질 확률이 오른다: 5% + 친 횟수 × 6%', () => {
    const m = newMods();
    expect(breakChance(0, 'normal', m)).toBeCloseTo(0.05);
    expect(breakChance(3, 'normal', m)).toBeCloseTo(0.23);
    expect(breakChance(5, 'normal', m)).toBeGreaterThan(breakChance(4, 'normal', m));
  });
  it('정타면 절반, 빗맞으면 1.6배', () => {
    const m = newMods();
    expect(breakChance(3, 'perfect', m)).toBeCloseTo(0.115);
    expect(breakChance(3, 'bad', m)).toBeCloseTo(0.368);
  });
  it('확률은 1%~95% 사이에 머문다', () => {
    const m = newMods(); m.hardChisel = 9;
    expect(breakChance(0, 'perfect', m)).toBe(0.01);
    expect(breakChance(40, 'bad', newMods())).toBe(0.95);
  });
  it('칠 때마다 값이 오른다. 정타는 더 오른다', () => {
    expect(strikeValue(10, 'normal')).toBe(19);
    expect(strikeValue(10, 'perfect')).toBe(22);
    expect(strikeValue(10, 'bad')).toBe(19);
    expect(strikeValue(100, 'normal')).toBe(136);
  });
  it('타이밍 판정: 가운데서 8% 안이면 정타, 30% 밖이면 빗맞음', () => {
    const m = newMods();
    expect(qualityOf(0.5, 0.5, m)).toBe('perfect'); expect(qualityOf(0.57, 0.5, m)).toBe('perfect');
    expect(qualityOf(0.7, 0.5, m)).toBe('normal'); expect(qualityOf(0.85, 0.5, m)).toBe('bad');
    m.keenEye = 1; expect(qualityOf(0.61, 0.5, m)).toBe('perfect');
  });
  it('납품 값: 광택이 있으면 15%씩 더', () => {
    const m = newMods(); expect(bankValue(100, m)).toBe(100);
    m.polish = 2; expect(bankValue(100, m)).toBe(130);
  });
  it('도구 7종, 사면 효과가 쌓인다', () => {
    expect(UPGRADES).toHaveLength(7);
    let m = newMods();
    m = applyUpgrade(m, 'hardChisel'); m = applyUpgrade(m, 'hardChisel');
    expect(m.hardChisel).toBe(2);
    expect(breakChance(3, 'normal', m)).toBeCloseTo(0.23 - 0.06);
    m = applyUpgrade(m, 'extraStone'); expect(m.extraStone).toBe(1);
    m = applyUpgrade(m, 'bigStone'); expect(START_VALUE + m.bigStone * 10).toBe(20);
  });
  it('상점은 서로 다른 도구 3개, 같은 난수면 같은 목록', () => {
    const a = makeShop(createRng(5), 1), b = makeShop(createRng(5), 1);
    expect(a).toEqual(b); expect(a).toHaveLength(3);
    expect(new Set(a.map((x) => x.id)).size).toBe(3);
    a.forEach((x) => expect(x.price).toBeGreaterThan(0));
    expect(makeShop(createRng(5), 6)[0].price).toBeGreaterThan(makeShop(createRng(5), 1)[0].price);
  });
  it('점수 = (넘긴 날 + 오늘 달성 비율) ÷ 8 × 1000', () => {
    expect(progressScore(0, 35, 70)).toBe(63);
    expect(progressScore(4, 0, 430)).toBe(500);
    expect(progressScore(8, 0, 0)).toBe(MAX_SCORE);
    expect(progressScore(2, 999, 210)).toBe(375); // 비율은 1을 넘지 않는다
  });
  it('탭 이탈은 무효', () => {
    expect(summarize({ daysCleared: 3, todayEarned: 0, quota: 310, left: true }).valid).toBe(false);
    expect(summarize({ daysCleared: 3, todayEarned: 0, quota: 310, left: false })).toMatchObject({ valid: true, score: 375 });
  });
});
