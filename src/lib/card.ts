import type { GameStat } from './types';

export interface CardData { site: string; siteUrl: string; title: string; score: number; maxScore: number; grade: string; age: string; line: string; stats: GameStat[]; nick?: string; attempt: number; versus?: string; }

const INK = '#1c1b19', INK2 = '#6a655b', HAIR = '#d3ccbc', PEN = '#1d3fa6', RED = '#cf3527';
const SERIF = '"Nanum Myeongjo","Noto Serif KR",Batang,serif', HAND = '"Nanum Pen Script","Nanum Myeongjo",cursive';
const SANS = '"Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif';

/** 기록표 이미지(1200x630). 화면의 결과표와 같은 서식. 사이트 주소를 항상 넣는다. */
export async function drawCard(c: CardData): Promise<HTMLCanvasElement> {
  const sample = c.title + c.grade + c.age + c.line + (c.nick ?? '') + (c.versus ?? '') + '0123456789';
  try { await Promise.all([document.fonts.load(`40px "Nanum Pen Script"`, sample), document.fonts.load(`800 40px "Nanum Myeongjo"`, sample + '게이머체력장기록표점수게임나이대등급돌쌤의견확인첫판기록번째')]); } catch { /* 글꼴이 없으면 기본 글꼴로 */ }
  const W = 1200, H = 630, L = 70, R = W - 70;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d')!;
  const line = (x1: number, y1: number, x2: number, y2: number, w = 1, col = INK) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  g.fillStyle = '#efe9dc'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fbf8f1'; g.fillRect(34, 30, W - 68, H - 60); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(34, 30, W - 68, H - 60);
  // 머리
  g.textBaseline = 'alphabetic'; g.fillStyle = INK2; g.font = `700 20px ${SERIF}`; g.fillText('서식 제7호', L, 76);
  g.textAlign = 'right'; g.fillText(`${c.attempt === 1 ? '첫 판 기록' : c.attempt + '번째 판'}`, R, 76); g.textAlign = 'left';
  g.fillStyle = INK; g.font = `800 40px ${SERIF}`; g.fillText(`게이머 체력장 기록표 — ${c.title}`, L, 128, R - L);
  line(L, 146, R, 146, 3); line(L, 152, R, 152, 1);
  // 점수 칸
  g.fillStyle = INK2; g.font = `700 20px ${SERIF}`; g.fillText('점수', L, 190);
  g.fillStyle = PEN; g.font = `230px ${HAND}`; g.fillText(String(c.score), L - 6, 368);
  g.fillStyle = INK2; g.font = `500 20px ${SANS}`; g.fillText(`${c.maxScore}점 만점`, L, 404);
  line(430, 168, 430, 414, 1, HAIR);
  // 오른쪽 표
  const rows: [string, string, boolean][] = [['이름', c.nick ?? '', true], ['게임 나이대', c.age, true], ['등급', c.grade, true], ...c.stats.slice(0, 2).map((s): [string, string, boolean] => [s.label, s.value, false])];
  let y = 168;
  for (const [k, v, pen] of rows) {
    g.fillStyle = INK2; g.font = `700 20px ${SERIF}`; g.fillText(k, 462, y + 32, 150);
    if (pen) { g.fillStyle = PEN; g.font = `46px ${HAND}`; g.fillText(v, 630, y + 37, 330); }
    else { g.fillStyle = INK; g.font = `500 24px ${SANS}`; g.fillText(v, 630, y + 33, 330); }
    y += 49; line(462, y, R, y, 1, HAIR);
  }
  // 의견
  line(L, 432, R, 432, 1.5);
  g.fillStyle = INK2; g.font = `700 20px ${SERIF}`; g.fillText('돌쌤 의견', L, 476);
  g.fillStyle = PEN; g.font = `44px ${HAND}`; g.fillText(c.versus ?? c.line, L + 130, 480, R - L - 300);
  line(L, 502, R, 502, 1.5);
  // 도장
  g.save(); g.translate(1010, 300); g.rotate(-0.14); g.globalAlpha = 0.88; g.strokeStyle = RED; g.fillStyle = RED;
  g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 96, 0, 7); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 84, 0, 7); g.stroke();
  g.textAlign = 'center'; g.font = `800 24px ${SERIF}`; g.fillText('돌쌤 확인', 0, -26);
  const ratio = c.maxScore ? c.score / c.maxScore : 0;
  g.font = `800 ${ratio >= 0.8 ? 30 : 32}px ${SERIF}`; g.fillText(ratio >= 0.8 ? '참 잘했어요' : ratio >= 0.55 ? '잘했어요' : ratio >= 0.3 ? '노력 요함' : '재측정 권장', 0, 22, 150);
  g.font = `700 18px ${SERIF}`; const d = new Date(); g.fillText(`${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`, 0, 56); g.restore();
  // 바닥
  g.textAlign = 'left'; g.fillStyle = INK; g.font = `800 24px ${SERIF}`; g.fillText(c.siteUrl, L, 556);
  g.textAlign = 'right'; g.fillStyle = INK2; g.font = `500 19px ${SANS}`; g.fillText('※ 재미용 점수입니다. 같은 문제로 도전할 수 있습니다.', R, 556);
  return cv;
}
