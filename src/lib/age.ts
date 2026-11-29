/** 게임 나이대: 점수 비율에 붙이는 재미용 이름표. 실제 나이와 관계없다. 표는 페이지에 공개한다. */
export const AGE_BANDS = [
  { min: 0.9, name: '10대' },
  { min: 0.8, name: '20대 초반' },
  { min: 0.7, name: '20대 후반' },
  { min: 0.6, name: '30대 초반' },
  { min: 0.5, name: '30대 후반' },
  { min: 0.4, name: '40대' },
  { min: 0.3, name: '50대' },
  { min: 0, name: '60대 이상' },
] as const;

export function ageBand(score: number, maxScore: number): string {
  const r = maxScore > 0 ? score / maxScore : 0;
  return (AGE_BANDS.find((b) => r >= b.min) ?? AGE_BANDS[AGE_BANDS.length - 1]).name;
}
