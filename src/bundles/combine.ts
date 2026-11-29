export interface StepScore { slug: string; score: number; }
/** 묶음 점수 = 종목 평균(반올림). 가장 높은 종목이 유형이 된다(동점이면 앞 종목). */
export function combine(steps: StepScore[]): { score: number; best: string } {
  if (!steps.length) return { score: 0, best: '' };
  let best = steps[0];
  for (const s of steps) if (s.score > best.score) best = s;
  return { score: Math.round(steps.reduce((a, s) => a + s.score, 0) / steps.length), best: best.slug };
}
