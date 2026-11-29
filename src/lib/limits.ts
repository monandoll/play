/** 테스트별 점수·소요 시간 한계. 화면 설정과 순위 서버 검증이 같이 쓴다. */
export const LIMITS: Record<string, { maxScore: number; minDurationMs: number; maxDurationMs: number }> = {
  sapl: { maxScore: 1000, minDurationMs: 8000, maxDurationMs: 90000 },
  reaction: { maxScore: 1000, minDurationMs: 8000, maxDurationMs: 60000 },
  flick: { maxScore: 1000, minDurationMs: 3000, maxDurationMs: 40000 },
  fps: { maxScore: 1000, minDurationMs: 19000, maxDurationMs: 600000 },
};
