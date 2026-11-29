import { describe, it, expect } from 'vitest';
import { makeBullets, bulletAt, hits, summarize, DURATION_MS, W, H, MAX_SCORE } from './score';

describe('탄막 피하기 점수', () => {
  it('같은 시드는 같은 탄막', () => expect(makeBullets(3)).toEqual(makeBullets(3)));
  it('탄은 화면 밖에서 시작해 안쪽으로 날아온다', () => {
    for (const b of makeBullets(5)) {
      const p = bulletAt(b, b.t);
      expect(p.x < 0 || p.x > W || p.y < 0 || p.y > H).toBe(true);
      const q = bulletAt(b, b.t + 1500);
      expect(q.x).toBeGreaterThan(-200); expect(q.x).toBeLessThan(W + 200);
    }
  });
  it('뒤로 갈수록 탄이 많아진다', () => {
    const b = makeBullets(8);
    const first = b.filter((x) => x.t < 15000).length, last = b.filter((x) => x.t >= 45000 && x.t < 60000).length;
    expect(last).toBeGreaterThan(first * 1.8);
    expect(b.length).toBeGreaterThan(150); // 60초에 150발 넘게
    expect(b[0].t).toBeGreaterThanOrEqual(800);
  });
  it('속도는 뒤로 갈수록 빨라지되 한계가 있다', () => {
    for (const b of makeBullets(9)) { const v = Math.hypot(b.vx, b.vy); expect(v).toBeGreaterThanOrEqual(185); expect(v).toBeLessThanOrEqual(520); }
  });
  it('충돌 판정은 원과 원', () => {
    const b = { t: 0, x: 100, y: 100, vx: 0, vy: 0, r: 8 };
    expect(hits(b, 0, 110, 100, 10)).toBe(true);
    expect(hits(b, 0, 119, 100, 10)).toBe(false);
  });
  it('버틴 시간이 점수', () => {
    expect(summarize({ survivedMs: 30000, left: false })).toMatchObject({ score: 500, valid: true });
    expect(summarize({ survivedMs: DURATION_MS, left: false }).score).toBe(MAX_SCORE);
    expect(summarize({ survivedMs: 70000, left: false }).score).toBe(1000);
  });
  it('탭 이탈은 무효', () => expect(summarize({ survivedMs: 30000, left: true }).valid).toBe(false));
});
