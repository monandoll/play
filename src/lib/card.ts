import type { GameStat } from './types';

export interface CardData { site: string; siteUrl: string; title: string; score: number; maxScore: number; grade: string; age: string; line: string; stats: GameStat[]; nick?: string; attempt: number; versus?: string; }

const INK = '#1b1b1f', DISPLAY = '"Bagel Fat One"';
const BODY = '"Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif';

function box(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string, shadow = 0) {
  if (shadow) { g.fillStyle = INK; g.beginPath(); g.roundRect(x + shadow, y + shadow, w, h, r); g.fill(); }
  g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill();
  g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
}

/** 기록표 이미지(1200x630). 사이트 주소를 항상 넣는다. */
export async function drawCard(c: CardData): Promise<HTMLCanvasElement> {
  try { await document.fonts.load(`80px ${DISPLAY}`, c.title + c.grade + c.age + '0123456789게임나이대'); } catch { /* 글꼴이 없으면 기본 글꼴로 */ }
  const W = 1200, H = 630;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d')!;
  const disp = (s: number) => `${s}px ${DISPLAY},${BODY}`, body = (w: number, s: number) => `${w} ${s}px ${BODY}`;
  g.fillStyle = '#fff4dc'; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(27,27,31,.1)'; for (let y = 14; y < H; y += 26) for (let x = 14; x < W; x += 26) { g.beginPath(); g.arc(x, y, 1.8, 0, 7); g.fill(); }
  box(g, 40, 36, W - 88, H - 80, 28, '#ffffff', 10);
  // 머리줄
  g.textBaseline = 'middle'; g.fillStyle = INK; g.font = disp(34); g.fillText(c.site + ' 기록표', 84, 92);
  g.font = body(800, 22); const tag = c.attempt === 1 ? '첫 판 기록' : `${c.attempt}번째 판`;
  const tw = g.measureText(tag).width + 32; box(g, W - 84 - tw - 8, 70, tw, 44, 22, '#4fdcb0'); g.fillStyle = INK; g.fillText(tag, W - 84 - tw + 8, 93);
  g.fillStyle = INK; g.fillRect(84, 128, W - 176, 4);
  // 종목과 점수
  g.font = body(800, 30); g.fillStyle = '#5d574c'; g.fillText((c.nick ? c.nick + ' · ' : '') + c.title, 84, 176);
  g.textBaseline = 'alphabetic'; g.fillStyle = INK; g.font = disp(220); const s = String(c.score); g.fillText(s, 76, 366);
  const sw = g.measureText(s).width; g.font = disp(44); g.fillStyle = '#5d574c'; g.fillText(`/ ${c.maxScore}`, 76 + sw + 18, 366);
  // 등급 딱지
  g.font = disp(46); const gw = Math.min(620, g.measureText(c.grade).width + 44);
  g.save(); g.translate(84, 384); g.rotate(-0.02); box(g, 0, 0, gw, 70, 16, '#ffd93b', 5); g.fillStyle = INK; g.textBaseline = 'middle'; g.fillText(c.grade, 22, 37, gw - 44); g.restore();
  g.textBaseline = 'alphabetic'; g.font = body(700, 26); g.fillStyle = INK; g.fillText(c.versus ?? c.line, 84, 494, 640);
  // 도장: 게임 나이대
  g.save(); g.translate(940, 290); g.rotate(0.2);
  g.strokeStyle = '#ff5a4e'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 122, 0, 7); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 106, 0, 7); g.stroke();
  g.fillStyle = '#ff5a4e'; g.textAlign = 'center'; g.font = body(800, 24); g.fillText('게임 나이대', 0, -34);
  g.font = disp(c.age.length > 4 ? 48 : 62); g.fillText(c.age, 0, 34); g.restore();
  // 세부 기록
  g.textAlign = 'right'; g.font = body(700, 22); g.fillStyle = '#5d574c';
  g.fillText(c.stats.slice(0, 3).map((x) => `${x.label} ${x.value}`).join('  ·  '), W - 84, 494, 380);
  // 바닥줄
  g.textAlign = 'left'; g.fillStyle = INK; g.fillRect(84, 516, W - 176, 4);
  g.font = body(800, 26); g.fillText(c.siteUrl, 84, 556);
  g.textAlign = 'right'; g.font = body(600, 20); g.fillStyle = '#5d574c'; g.fillText('재미용 점수 · 같은 문제로 도전 가능', W - 84, 556);
  return cv;
}
