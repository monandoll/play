/** 테스트별 점수·소요 시간 한계. 화면 설정과 순위 서버 검증이 같이 쓴다. */
export const LIMITS: Record<string, { maxScore: number; minDurationMs: number; maxDurationMs: number }> = {
  sapl: { maxScore: 1000, minDurationMs: 8000, maxDurationMs: 90000 },
  reaction: { maxScore: 1000, minDurationMs: 8000, maxDurationMs: 60000 },
  flick: { maxScore: 1000, minDurationMs: 3000, maxDurationMs: 40000 },
  track: { maxScore: 1000, minDurationMs: 14000, maxDurationMs: 30000 },
  iff: { maxScore: 1000, minDurationMs: 12000, maxDurationMs: 45000 },
  minimap: { maxScore: 1000, minDurationMs: 6000, maxDurationMs: 180000 },
  timing: { maxScore: 1000, minDurationMs: 1500, maxDurationMs: 45000 },
  blackout: { maxScore: 1000, minDurationMs: 3000, maxDurationMs: 240000 },
  cooldown: { maxScore: 1000, minDurationMs: 74000, maxDurationMs: 95000 },
  teamfight: { maxScore: 1000, minDurationMs: 4000, maxDurationMs: 300000 },
  dodge: { maxScore: 1000, minDurationMs: 800, maxDurationMs: 90000 },
  hurdle: { maxScore: 1000, minDurationMs: 1800, maxDurationMs: 90000 },
  stack: { maxScore: 1000, minDurationMs: 300, maxDurationMs: 300000 },
  bonus: { maxScore: 1000, minDurationMs: 81000, maxDurationMs: 1200000 },
  all: { maxScore: 1000, minDurationMs: 60000, maxDurationMs: 1200000 },
  fps: { maxScore: 1000, minDurationMs: 19000, maxDurationMs: 600000 },
};
