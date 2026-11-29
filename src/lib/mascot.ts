/** 돌쌤: 모난돌 체력장의 돌 선생님. 직접 그린 SVG. */
export type Mood = 'hi' | 'wow' | 'meh' | 'dizzy';

const FACE: Record<Mood, string> = {
  hi: '<circle cx="78" cy="96" r="7"/><circle cx="122" cy="96" r="7"/><path d="M84 122q16 16 32 0" fill="none" stroke="#1b1b1f" stroke-width="6" stroke-linecap="round"/>',
  wow: '<path d="M78 86l3.5 7.5 8 1-6 5.5 1.6 8-7.1-4-7.1 4 1.6-8-6-5.5 8-1z" fill="#ffd93b" stroke="#1b1b1f" stroke-width="3" stroke-linejoin="round"/><path d="M122 86l3.5 7.5 8 1-6 5.5 1.6 8-7.1-4-7.1 4 1.6-8-6-5.5 8-1z" fill="#ffd93b" stroke="#1b1b1f" stroke-width="3" stroke-linejoin="round"/><ellipse cx="100" cy="128" rx="11" ry="13" fill="#ff5a4e" stroke="#1b1b1f" stroke-width="5"/>',
  meh: '<path d="M70 96h16M114 96h16" stroke="#1b1b1f" stroke-width="6" stroke-linecap="round"/><path d="M86 126h28" stroke="#1b1b1f" stroke-width="6" stroke-linecap="round"/>',
  dizzy: '<path d="M70 88l16 16M86 88l-16 16M114 88l16 16M130 88l-16 16" stroke="#1b1b1f" stroke-width="6" stroke-linecap="round"/><path d="M84 130q8-10 16 0t16 0" fill="none" stroke="#1b1b1f" stroke-width="6" stroke-linecap="round"/>',
};

export function mascotSvg(mood: Mood = 'hi', size = 160): string {
  return `<svg class="mascot" viewBox="0 0 200 200" width="${size}" height="${size}" role="img" aria-label="돌쌤">
<ellipse cx="100" cy="186" rx="58" ry="8" fill="#1b1b1f" opacity=".15"/>
<path d="M52 44l62-22 50 34 14 60-26 54-74 10-48-40-6-58z" fill="#d9d2c3" stroke="#1b1b1f" stroke-width="7" stroke-linejoin="round"/>
<path d="M58 52l52-18 22 14-60 12z" fill="#f1ece0" opacity=".9"/>
<path d="M33 66l134-18 6 20-136 20z" fill="#ff5a4e" stroke="#1b1b1f" stroke-width="6" stroke-linejoin="round"/>
<path d="M168 60l22-10-4 22z" fill="#ff5a4e" stroke="#1b1b1f" stroke-width="6" stroke-linejoin="round"/>
<g fill="#1b1b1f">${FACE[mood]}</g>
<circle cx="64" cy="114" r="8" fill="#ff8fb8" opacity=".7"/><circle cx="136" cy="114" r="8" fill="#ff8fb8" opacity=".7"/>
<path d="M150 136q14 8 12 26" fill="none" stroke="#1b1b1f" stroke-width="4"/><rect x="152" y="158" width="24" height="16" rx="5" fill="#ffd93b" stroke="#1b1b1f" stroke-width="5"/>
</svg>`;
}

export function moodFor(score: number, max: number): Mood {
  const r = max ? score / max : 0;
  return r >= 0.8 ? 'wow' : r >= 0.55 ? 'hi' : r >= 0.3 ? 'meh' : 'dizzy';
}
