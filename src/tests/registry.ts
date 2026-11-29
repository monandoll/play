import type { TestConfig } from '../lib/types';

// 폴더에 config.ts를 두면 자동으로 잡힌다. 순서는 config.order.
const mods = import.meta.glob<{ default: TestConfig }>('./*/config.ts', { eager: true });

export const TESTS: TestConfig[] = Object.values(mods).map((m) => m.default).sort((a, b) => a.order - b.order);

export function getTest(slug: string): TestConfig | undefined {
  return TESTS.find((t) => t.slug === slug);
}
export function nextTest(slug: string): TestConfig | undefined {
  if (TESTS.length < 2) return undefined;
  const i = TESTS.findIndex((t) => t.slug === slug);
  return TESTS[(i + 1) % TESTS.length];
}
