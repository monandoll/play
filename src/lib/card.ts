import type { GameStat } from './types';

export interface CardData { site: string; siteUrl: string; title: string; score: number; maxScore: number; grade: string; rank: string; age: string; line: string; stats: GameStat[]; nick?: string; attempt: number; versus?: string; }

const BG = '#eceef2', FG = '#16181f', DIM = '#5a5f6d', YELLOW = '#2447f0', CYAN = '#2447f0', RED = '#d92d20', LINE = '#c7ccd6', GOLD = '#2447f0';
const PX = 'Galmuri11,"Malgun Gothic",monospace';

/** 결과 이미지(1200x630). 화면의 결과 화면과 같은 구성. 사이트 주소를 항상 넣는다. */
export async function drawCard(c: CardData): Promise<HTMLCanvasElement> {
  const sample = c.title + c.grade + c.age + c.line + (c.nick ?? '') + (c.versus ?? '') + '0123456789게임나이대등급첫판기록번째재미용점수같은문제로도전';
  try { await Promise.all([document.fonts.load(`40px Galmuri11`, sample), document.fonts.load(`700 40px Galmuri11`, sample)]); } catch { /* 글꼴이 없으면 기본 글꼴로 */ }
  const W = 1200, H = 630, L = 64, R = W - 64;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d')!;
  const f = (size: number, bold = false) => `${bold ? 700 : 400} ${size}px ${PX}`;
  const bar = (y: number, col = FG, h = 4) => { g.fillStyle = col; g.fillRect(L, y, R - L, h); };
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  g.textBaseline = 'alphabetic';
  // 상단 줄
  g.font = f(24, true); g.fillStyle = RED; g.fillText('1UP', L, 62); g.fillStyle = GOLD; g.textAlign = 'center'; g.fillText('RESULT', W / 2, 62);
  g.textAlign = 'right'; g.fillStyle = DIM; g.fillText(c.attempt === 1 ? '첫 판 기록' : `${c.attempt}번째 판`, R, 62);
  g.textAlign = 'left'; g.font = f(26); g.fillStyle = CYAN; g.fillText(c.nick ?? '이름 없음', L, 98);
  g.textAlign = 'center'; g.fillStyle = FG; g.fillText(c.title, W / 2, 98, 560); g.textAlign = 'left';
  bar(118);
  // 등급 글자
  g.fillStyle = YELLOW; g.fillRect(70, 150, 240, 300); g.fillStyle = '#fff'; g.font = f(250, true); g.textAlign = 'center'; g.fillText(c.rank, 190, 388);
  g.font = f(24); g.fillStyle = '#fff'; g.fillText('RANK', 190, 432); g.textAlign = 'left';
  // 점수
  g.font = f(26, true); g.fillStyle = RED; g.fillText('SCORE', 360, 186);
  g.font = f(150, true); g.fillStyle = FG; g.fillText(String(c.score).padStart(4, '0'), 352, 330);
  g.font = f(28); g.fillStyle = DIM; g.fillText(`/ ${c.maxScore}`, 800, 330);
  g.font = f(26); g.fillStyle = DIM; g.fillText('게임 나이대', 360, 386);
  g.font = f(48, true); g.fillStyle = CYAN; g.fillText(c.age, 360, 440);
  g.font = f(26); g.fillStyle = DIM; g.fillText('등급', 720, 386);
  g.font = f(40, true); g.fillStyle = CYAN; g.fillText(c.grade, 720, 438, R - 720);
  // 한 줄
  bar(470, LINE, 3);
  g.font = f(30); g.fillStyle = c.versus ? RED : FG; g.fillText(c.versus ?? c.line, L, 520, R - L);
  g.font = f(22); g.fillStyle = DIM; g.fillText(c.stats.slice(0, 3).map((s) => `${s.label} ${s.value}`).join('   '), L, 556, R - L);
  // 바닥
  bar(574, FG, 3);
  g.font = f(26, true); g.fillStyle = FG; g.fillText(c.siteUrl, L, 610);
  g.textAlign = 'right'; g.font = f(20); g.fillStyle = DIM; g.fillText('재미용 점수 · 같은 문제로 도전 가능', R, 610);
  return cv;
}
