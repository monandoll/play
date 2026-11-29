/** 돌쌤 스프라이트. 14×14 픽셀을 손으로 찍었다. s=돌, w=밝은 면, d=그늘, r=머리띠, e=눈·입, .=빈칸 */
export type Mood = 'hi' | 'wow' | 'meh' | 'dizzy';

const BODY_TOP = ['....ssssss....', '..sswwwsssss..', '.sswwsssssssd.', 'rrrrrrrrrrrrrr', '.rrrrrrrrrrrrr', 'ssssssssssssdd'];
const BODY_BOTTOM = ['ssssssssssssdd', '.sssssssssssd.', '.ssssssssssdd.', '..ssssssdddd..', '....sddddd....'];
const FACE: Record<Mood, string[]> = {
  hi: ['sseessssseesdd', 'ssssssssssssdd', 'sssesssssessdd', 'sssseeeeesssdd'],
  wow: ['seeessssseeedd', 'seeessssseeedd', 'ssssssssssssdd', 'ssssseeesssssd'],
  meh: ['ssssssssssssdd', 'seeessssseeedd', 'ssssssssssssdd', 'sssseeeeesssdd'],
  dizzy: ['sesesssssesesd', 'ssesssssssessd', 'sesesssssesesd', 'sssesesesessdd'],
};
const COLOR: Record<string, string> = { s: '#cfc8b6', w: '#f4f0e4', d: '#8f8979', r: '#ff3b30', e: '#0b0b10' };

export function spriteSvg(mood: Mood = 'hi', size = 84): string {
  const rows = [...BODY_TOP, ...FACE[mood].slice(0, 4), ...BODY_BOTTOM].map((r) => r.padEnd(14, '.').slice(0, 14));
  let rects = '';
  rows.forEach((row, y) => { for (let x = 0; x < 14; ) { const c = row[x]; let n = 1; while (x + n < 14 && row[x + n] === c) n++; if (c !== '.') rects += `<rect x="${x}" y="${y}" width="${n}" height="1" fill="${COLOR[c]}"/>`; x += n; } });
  return `<svg class="sprite" viewBox="0 0 14 ${rows.length}" width="${size}" height="${Math.round((size * rows.length) / 14)}" shape-rendering="crispEdges" role="img" aria-label="돌쌤">${rects}</svg>`;
}

export function moodFor(score: number, max: number): Mood {
  const r = max ? score / max : 0;
  return r >= 0.8 ? 'wow' : r >= 0.55 ? 'hi' : r >= 0.3 ? 'meh' : 'dizzy';
}

/** 오락실식 등급 글자. 등급표의 6단계 경계와 같다. */
export function rankLetter(score: number, max: number): string {
  const r = max ? score / max : 0;
  return r >= 0.9 ? 'S' : r >= 0.75 ? 'A' : r >= 0.6 ? 'B' : r >= 0.45 ? 'C' : r >= 0.3 ? 'D' : 'E';
}
