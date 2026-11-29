import type { InputKind } from './challenge';

export type CategoryId = 'sound' | 'reaction' | 'aim' | 'timing' | 'memory' | 'judgment';

export interface Grade { min: number; name: string; line: string; }
export interface Faq { q: string; a: string; }

/** 테스트 한 개의 문구와 기준. 전부 빌드 때 HTML로 나간다. */
export interface TestConfig {
  slug: string;
  order: number;
  category: CategoryId;
  /** 이 페이지의 주요 검색 키워드(1페이지 1키워드) */
  keyword: string;
  /** h1 */
  title: string;
  /** 카드와 제목 옆에 붙는 그림 문자 */
  emoji: string;
  seoTitle: string;
  description: string;
  /** 카드에 쓰는 한 줄 */
  tagline: string;
  duration: string;
  needs?: string;
  maxScore: number;
  /** 서버 검증용: 정상 플레이의 최소·최대 소요 시간(ms) */
  minDurationMs: number;
  maxDurationMs: number;
  lede: string[];
  rules: string[];
  scoring: string[];
  tips: string[];
  devices: string[];
  faq: Faq[];
  /** 높은 점수부터 */
  grades: Grade[];
  updated: string;
}

export interface GameStat { label: string; value: string; }
export interface GameResult {
  score: number;
  valid: boolean;
  invalidReason?: string;
  durationMs: number;
  stats: GameStat[];
}
export interface GameContext {
  seed: number;
  input: InputKind;
  onDone(result: GameResult): void;
}
export interface GameModule {
  mount(stage: HTMLElement, ctx: GameContext): { destroy(): void };
}

export function gradeFor(config: Pick<TestConfig, 'grades'>, score: number): Grade {
  return config.grades.find((g) => score >= g.min) ?? config.grades[config.grades.length - 1];
}

/** 묶음 진단: 테스트 여러 개를 이어서 하고 평균을 낸다. */
export interface BundleConfig extends Omit<TestConfig, 'category' | 'order'> {
  tests: string[];
  /** 가장 높은 종목에 따라 붙는 유형 이름 */
  types: Record<string, { name: string; line: string }>;
}
