/** 소리는 전부 여기서 합성한다(게임 효과음·음원 파일을 쓰지 않는다). */
let shared: AudioContext | null = null;

export function getAudio(): AudioContext {
  if (!shared) {
    const AC: typeof AudioContext = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    shared = new AC();
  }
  if (shared.state === 'suspended') void shared.resume();
  return shared;
}

function noiseBuffer(ctx: AudioContext): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * 0.16);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let x = 22222; // 고정 시드: 누구에게나 같은 소리
  for (let i = 0; i < len; i++) { x = (x * 16807) % 2147483647; d[i] = (x / 2147483647) * 2 - 1; }
  return buf;
}

function panner(ctx: AudioContext, azimuthDeg: number, distance: number): PannerNode {
  const p = ctx.createPanner();
  p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 1; p.rolloffFactor = 0.6;
  const a = (azimuthDeg * Math.PI) / 180;
  p.positionX.value = Math.sin(a) * distance; p.positionY.value = 0; p.positionZ.value = -Math.cos(a) * distance; // 듣는 사람은 -z를 본다
  return p;
}

/** 발소리 비슷한 쿵 소리를 한 방향에서 여러 번 낸다. 걸리는 시간(초)을 돌려준다. */
/** pitch를 올리면 가볍고 높은 발소리가 된다(아군 발소리 구분용). */
export function playSteps(ctx: AudioContext, azimuthDeg: number, steps = 3, gap = 0.27, pitch = 1): number {
  const out = panner(ctx, azimuthDeg, 2);
  out.connect(ctx.destination);
  const buf = noiseBuffer(ctx);
  const t0 = ctx.currentTime + 0.04;
  for (let i = 0; i < steps; i++) {
    const t = t0 + i * gap;
    const src = ctx.createBufferSource(); src.buffer = buf; src.playbackRate.value = (i % 2 ? 0.92 : 1) * pitch;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(7000, t); lp.frequency.exponentialRampToValueAtTime(1400, t + 0.12); // 고음을 남겨야 앞뒤 단서가 산다
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
    src.connect(lp).connect(g).connect(out); src.start(t); src.stop(t + 0.17);
    const thud = ctx.createOscillator(); thud.frequency.setValueAtTime(110 * pitch, t); thud.frequency.exponentialRampToValueAtTime(55 * pitch, t + 0.1);
    const tg = ctx.createGain(); tg.gain.setValueAtTime(0.0001, t); tg.gain.exponentialRampToValueAtTime(0.7, t + 0.008); tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
    thud.connect(tg).connect(out); thud.start(t); thud.stop(t + 0.15);
  }
  const total = 0.04 + (steps - 1) * gap + 0.17;
  setTimeout(() => out.disconnect(), total * 1000 + 300);
  return total;
}
