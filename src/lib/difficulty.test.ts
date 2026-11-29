/** 난이도 산술 점검: "사람이 물리적으로 할 수 없는 구간"이 없는지 본다. 사람 수치는 가정이다(주석 참고). */
import { describe, it, expect } from 'vitest';
import { makeCourse, JUMP_MS } from '../tests/hurdle/score';
import { makeCommands } from '../tests/command/score';
import { makeFloors, SPAN, BASE_W, PERFECT } from '../tests/stack/score';
import { makeRounds as timingRounds, pointsForError } from '../tests/timing/score';
import { makeBullets, W, H } from '../tests/dodge/score';
import { makeWaves } from '../tests/blackout/score';
import { makeSkills, idealCasts, DURATION_MS as CD_MS } from '../tests/cooldown/score';
import { pointsFromMedian } from '../tests/reaction/score';
import { pointsForHit as flickPoints, LIFE_MS } from '../tests/flick/score';

const seeds = [1, 7, 42, 4242, 99999];

describe('난이도 산술 점검', () => {
  it('허들: 착지 후 다음 점프까지 최소 0.18초는 있다(그보다 짧으면 넘을 수 없다)', () => {
    for (const s of seeds) { const c = makeCourse(s); for (let i = 1; i < c.length; i++) expect(c[i].t - c[i - 1].t - JUMP_MS).toBeGreaterThanOrEqual(180); }
  });
  it('커맨드: 가장 빡빡한 것도 입력 하나에 0.19초 이상(숙련자의 연타 간격 약 0.12~0.15초보다 길다)', () => {
    for (const s of seeds) for (const c of makeCommands(s)) expect(c.limitMs / c.seq.length).toBeGreaterThanOrEqual(190);
  });
  it('탑 쌓기: 마지막 층에서도 바닥 폭을 지나가는 데 0.08초 이상 걸린다', () => {
    for (const s of seeds) { const f = makeFloors(s).at(-1)!; const pxPerMs = ((SPAN - BASE_W) * 2) / f.periodMs; expect(BASE_W / pxPerMs).toBeGreaterThanOrEqual(80); expect(PERFECT).toBeGreaterThan(0); }
  });
  it('칼타이밍: 타이밍 오차 ±30ms인 사람도 가장 빠른 판에서 0점은 아니다', () => {
    for (const s of seeds) for (const r of timingRounds(s)) { const errAt30ms = 30 / (r.periodMs / 2); expect(pointsForError(errAt30ms)).toBeGreaterThan(0); }
  });
  it('탄막: 화면에 동시에 떠 있는 탄이 30개를 넘지 않는다(피할 틈이 남는다)', () => {
    for (const s of seeds) {
      const b = makeBullets(s);
      for (let t = 0; t <= 60000; t += 500) {
        const live = b.filter((x) => x.t <= t).filter((x) => { const dt = (t - x.t) / 1000, px = x.x + x.vx * dt, py = x.y + x.vy * dt; return px > -20 && px < W + 20 && py > -20 && py < H + 20; }).length;
        expect(live).toBeLessThanOrEqual(30);
      }
    }
  });
  it('암전: 가장 짧은 제한 시간도 단순 반응 한계(약 0.25초)의 두 배 이상이다', () => {
    for (const s of seeds) for (const w of makeWaves(s)) expect(w.windowMs).toBeGreaterThanOrEqual(500);
  });
  it('쿨타임: 이론상 최대 사용 횟수가 1초에 1.3번을 넘지 않는다', () => {
    for (const s of seeds) expect(idealCasts(makeSkills(s), CD_MS) / (CD_MS / 1000)).toBeLessThanOrEqual(1.3);
  });
  it('반응속도: 평범한 반응(250ms)도 500점은 넘는다', () => expect(pointsFromMedian(250)).toBeGreaterThan(500));
  it('플릭: 표적이 떠 있는 동안(0.85초) 맞히면 최소 점수는 받는다', () => expect(flickPoints(LIFE_MS)).toBeGreaterThanOrEqual(10));
});
