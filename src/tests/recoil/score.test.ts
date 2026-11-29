import { describe, it, expect } from 'vitest';
import { makeSprays, targetAt, isHit, summarize, SPRAYS, SHOTS, TARGET_R, W, MAX_SCORE } from './score';

describe('반동 제어 점수', () => {
  it('연사 5번, 한 번에 30발', () => { const s = makeSprays(3); expect(s).toHaveLength(SPRAYS); s.forEach((x) => expect(x.kick).toHaveLength(SHOTS)); });
  it('같은 시드는 같은 반동', () => expect(makeSprays(4)).toEqual(makeSprays(4)));
  it('첫 발은 튀지 않고, 처음 10발 동안 위로 올라간다', () => {
    for (const sp of makeSprays(5)) {
      expect(sp.kick[0]).toEqual({ x: 0, y: 0 });
      expect(sp.kick[9].y).toBeLessThan(-170); expect(sp.kick[9].y).toBeGreaterThan(-260);
      for (let i = 1; i < 10; i++) expect(sp.kick[i].y).toBeLessThan(sp.kick[i - 1].y);
    }
  });
  it('10발 뒤로는 좌우로 흔들린다', () => {
    for (const sp of makeSprays(6)) {
      const xs = sp.kick.slice(10).map((k) => k.x);
      expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(60);
      xs.forEach((x) => expect(Math.abs(x)).toBeLessThanOrEqual(130));
    }
  });
  it('한 발 사이에 너무 크게 튀지 않는다', () => {
    for (const sp of makeSprays(7)) for (let i = 1; i < SHOTS; i++) expect(Math.hypot(sp.kick[i].x - sp.kick[i - 1].x, sp.kick[i].y - sp.kick[i - 1].y)).toBeLessThanOrEqual(36);
  });
  it('과녁은 좌우로 움직이고 화면 밖으로 나가지 않는다', () => {
    for (const sp of makeSprays(8)) {
      const xs = Array.from({ length: 60 }, (_, i) => targetAt(sp, i * 60).x);
      expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(150);
      xs.forEach((x) => { expect(x).toBeGreaterThanOrEqual(40); expect(x).toBeLessThanOrEqual(W - 40); });
      expect(Math.abs(targetAt(sp, 16).x - targetAt(sp, 0).x)).toBeLessThan(8);
      expect(targetAt(sp, 500).y).toBe(sp.ty);
    }
  });
  it('과녁은 작다', () => expect(TARGET_R).toBeLessThanOrEqual(18));
  it('과녁은 화면 안쪽 아래에 있다(위로 튈 공간)', () => {
    for (const sp of makeSprays(8)) { expect(sp.tx).toBeGreaterThanOrEqual(200); expect(sp.tx).toBeLessThanOrEqual(600); expect(sp.ty).toBeGreaterThanOrEqual(150); expect(sp.ty).toBeLessThanOrEqual(300); }
  });
  it('과녁 반지름 안이면 명중', () => { expect(isHit(TARGET_R, 0)).toBe(true); expect(isHit(TARGET_R + 1, 0)).toBe(false); expect(isHit(10, 10)).toBe(true); });
  it('맞힌 발 ÷ 150 × 1000', () => {
    expect(summarize({ hits: 75, fired: 150, left: false })).toMatchObject({ score: 500, valid: true });
    expect(summarize({ hits: 150, fired: 150, left: false }).score).toBe(MAX_SCORE);
  });
  it('한 발도 안 쏘면 무효, 탭 이탈도 무효', () => {
    expect(summarize({ hits: 0, fired: 0, left: false }).valid).toBe(false);
    expect(summarize({ hits: 10, fired: 150, left: true }).valid).toBe(false);
  });
});
