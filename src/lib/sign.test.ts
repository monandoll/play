import { describe, it, expect } from 'vitest';
import { sign, verify } from './sign';

describe('서명', () => {
  it('같은 내용은 같은 서명', () => expect(sign('sapl|42|870|모난돌|mouse')).toBe(sign('sapl|42|870|모난돌|mouse')));
  it('한 글자만 달라도 서명이 달라진다', () => {
    expect(sign('sapl|42|870||mouse')).not.toBe(sign('sapl|42|871||mouse'));
    expect(sign('sapl|42|870||mouse')).not.toBe(sign('flick|42|870||mouse'));
  });
  it('서명은 주소에 넣기 좋은 짧은 글자열', () => expect(sign('x')).toMatch(/^[0-9a-z]{8,13}$/));
  it('검증', () => { expect(verify('a|1', sign('a|1'))).toBe(true); expect(verify('a|2', sign('a|1'))).toBe(false); expect(verify('a|1', '')).toBe(false); expect(verify('a|1', null)).toBe(false); });
});
