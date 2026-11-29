import type { GameStat } from './types';

export interface CardData { site: string; siteUrl: string; title: string; score: number; maxScore: number; grade: string; age: string; line: string; stats: GameStat[]; nick?: string; attempt: number; versus?: string; }

/** 결과 이미지(1200x630). 사이트 주소를 항상 넣는다. */
export function drawCard(c: CardData): HTMLCanvasElement {
  const W = 1200, H = 630;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d')!;
  const font = (w: number, s: number) => `${w} ${s}px "Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif`;
  g.fillStyle = '#0e0f12'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#d4ff3a'; g.beginPath();
  const sx = 64, sy = 58, k = 0.34; [[18, 8], [78, 0], [100, 46], [82, 96], [26, 100], [0, 52]].forEach(([x, y], i) => (i ? g.lineTo(sx + x * k, sy + y * k) : g.moveTo(sx + x * k, sy + y * k)));
  g.closePath(); g.fill();
  g.fillStyle = '#f2f0ea'; g.font = font(800, 30); g.textBaseline = 'middle'; g.fillText(c.site, 112, 76);
  g.fillStyle = '#a9adb6'; g.font = font(600, 26); g.textAlign = 'right';
  g.fillText(c.attempt === 1 ? '첫 판 기록' : `${c.attempt}번째 판`, W - 64, 76); g.textAlign = 'left';
  g.fillStyle = '#a9adb6'; g.font = font(600, 34); g.fillText((c.nick ? c.nick + ' · ' : '') + c.title, 64, 178);
  g.fillStyle = '#f2f0ea'; g.font = font(800, 210); g.textBaseline = 'alphabetic';
  const s = String(c.score); g.fillText(s, 56, 400);
  const sw = g.measureText(s).width;
  g.fillStyle = '#a9adb6'; g.font = font(600, 44); g.fillText(`/ ${c.maxScore}점`, 56 + sw + 22, 400);
  g.fillStyle = '#d4ff3a'; g.font = font(800, 52); g.fillText('게임 나이대 ' + c.age + ' · ' + c.grade, 64, 478);
  g.fillStyle = '#f2f0ea'; g.font = font(500, 30); g.fillText(c.versus ?? c.line, 64, 528);
  g.textAlign = 'right'; let y = 300;
  for (const st of c.stats.slice(0, 4)) {
    g.fillStyle = '#a9adb6'; g.font = font(500, 24); g.fillText(st.label, W - 64, y);
    g.fillStyle = '#f2f0ea'; g.font = font(700, 36); g.fillText(st.value, W - 64, y + 40); y += 92;
  }
  g.textAlign = 'left';
  g.fillStyle = '#2c3038'; g.fillRect(64, 562, W - 128, 2);
  g.fillStyle = '#d4ff3a'; g.font = font(700, 28); g.fillText(c.siteUrl, 64, 604);
  g.fillStyle = '#a9adb6'; g.font = font(500, 22); g.textAlign = 'right'; g.fillText('재미용 점수 · 같은 문제로 도전 가능', W - 64, 604);
  return cv;
}
