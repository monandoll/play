/** 오락실식 효과음. 전부 네모파로 합성한다(파일 없음). 눌렀는지 알 수 있게 모든 입력에 소리를 붙인다. */
import { getAudio } from './audio';

export type Sfx = 'click' | 'ok' | 'bad' | 'start' | 'clear';
const KEY = 'mnd_sfx';

export function sfxEnabled(): boolean { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } }
export function setSfx(on: boolean): void { try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* 저장소가 막힌 경우 */ } }

/** [주파수(Hz), 시작(초), 길이(초)] */
const NOTES: Record<Sfx, { wave: OscillatorType; vol: number; notes: [number, number, number][] }> = {
  click: { wave: 'square', vol: 0.05, notes: [[1040, 0, 0.035]] },
  ok: { wave: 'square', vol: 0.05, notes: [[784, 0, 0.05], [1175, 0.05, 0.07]] },
  bad: { wave: 'sawtooth', vol: 0.07, notes: [[196, 0, 0.07], [147, 0.07, 0.11]] },
  start: { wave: 'square', vol: 0.05, notes: [[523, 0, 0.06], [659, 0.06, 0.06], [784, 0.12, 0.1]] },
  clear: { wave: 'square', vol: 0.05, notes: [[523, 0, 0.08], [659, 0.08, 0.08], [784, 0.16, 0.08], [1047, 0.24, 0.2]] },
};

export function sfx(kind: Sfx): void {
  if (!sfxEnabled()) return;
  try {
    const ctx = getAudio(), n = NOTES[kind], t0 = ctx.currentTime + 0.005;
    for (const [freq, at, len] of n.notes) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = n.wave; o.frequency.value = freq;
      g.gain.setValueAtTime(n.vol, t0 + at); g.gain.setValueAtTime(n.vol, t0 + at + len * 0.7); g.gain.linearRampToValueAtTime(0, t0 + at + len);
      o.connect(g).connect(ctx.destination); o.start(t0 + at); o.stop(t0 + at + len + 0.01);
    }
  } catch { /* 소리를 낼 수 없는 기기에서는 조용히 넘어간다 */ }
}
