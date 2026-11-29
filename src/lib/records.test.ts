import { describe, it, expect, beforeEach } from 'vitest';
import { packRecord, unpackRecord } from './records';

describe('저장 기록', () => {
  it('서명과 함께 묶고 푼다', () => expect(unpackRecord('sapl', 'best', packRecord('sapl', 'best', 842))).toBe(842));
  it('숫자만 고치면 무효', () => {
    const packed = packRecord('sapl', 'best', 842);
    expect(unpackRecord('sapl', 'best', packed.replace('842', '999'))).toBeNull();
  });
  it('다른 게임이나 다른 칸으로 옮겨 붙이면 무효', () => {
    const packed = packRecord('sapl', 'best', 842);
    expect(unpackRecord('flick', 'best', packed)).toBeNull();
    expect(unpackRecord('sapl', 'first', packed)).toBeNull();
  });
  it('서명 없는 옛 값, 빈 값, 범위 밖은 무효', () => {
    expect(unpackRecord('sapl', 'best', '842')).toBeNull();
    expect(unpackRecord('sapl', 'best', null)).toBeNull();
    expect(unpackRecord('sapl', 'best', packRecord('sapl', 'best', 5000))).toBeNull();
  });
});
