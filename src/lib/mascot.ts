/** 돌쌤 확인 도장. 한 가지 색(도장 빨강) 선으로만 그린다. */
export type Mood = 'hi' | 'wow' | 'meh' | 'dizzy';

const FACE: Record<Mood, string> = {
  hi: '<circle cx="42" cy="51" r="2.6" fill="currentColor"/><circle cx="58" cy="51" r="2.6" fill="currentColor"/><path d="M44 59q6 5 12 0"/>',
  wow: '<path d="M40 51l7-3M60 51l-7-3"/><circle cx="50" cy="60" r="3.4"/>',
  meh: '<path d="M40 51h6M54 51h6M45 60h10"/>',
  dizzy: '<path d="M40 48l5 5M45 48l-5 5M55 48l5 5M60 48l-5 5M44 61q3-3.5 6 0t6 0"/>',
};

export const STAMP_TEXT: Record<Mood, string> = { wow: '참 잘했어요', hi: '잘했어요', meh: '노력 요함', dizzy: '재측정 권장' };

/** 둥근 도장: 위에 문구, 가운데 돌쌤 얼굴. */
export function stampSvg(mood: Mood = 'hi', size = 120, text = STAMP_TEXT[mood]): string {
  return `<svg class="stamp-svg" viewBox="0 0 100 100" width="${size}" height="${size}" role="img" aria-label="돌쌤 도장: ${text}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
<circle cx="50" cy="50" r="46" stroke-width="3.4"/><circle cx="50" cy="50" r="40" stroke-width="1.2"/>
<path d="M38 40l13-5 11 7 2.5 13-6 11-15 2-9.5-8-1.5-12z"/>${FACE[mood]}
<path id="arc" d="M17 50a33 33 0 0 1 66 0" stroke="none"/>
<text font-size="11" font-weight="800" fill="currentColor" stroke="none" letter-spacing="1" text-anchor="middle" font-family="'Nanum Myeongjo','Noto Serif KR',serif"><textPath href="#arc" startOffset="50%">${text}</textPath></text>
<text x="50" y="84" font-size="8" font-weight="800" fill="currentColor" stroke="none" text-anchor="middle" letter-spacing="2" font-family="'Nanum Myeongjo','Noto Serif KR',serif">돌쌤 확인</text>
</svg>`;
}

export function moodFor(score: number, max: number): Mood {
  const r = max ? score / max : 0;
  return r >= 0.8 ? 'wow' : r >= 0.55 ? 'hi' : r >= 0.3 ? 'meh' : 'dizzy';
}
