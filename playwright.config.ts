import { defineConfig, devices } from '@playwright/test';

const PORT = 4321;
export default defineConfig({
  testDir: 'e2e',
  timeout: 90_000,
  fullyParallel: true,
  // CI 러너는 코어가 적어 기본값이면 하나씩 돈다. 대부분 기다리는 테스트라 4개씩 돌려도 된다.
  workers: process.env.CI ? 4 : undefined,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: { baseURL: `http://localhost:${PORT}/play/`, trace: 'retain-on-failure', permissions: ['clipboard-read', 'clipboard-write'] },
  webServer: { command: `npx astro preview --port ${PORT}`, url: `http://localhost:${PORT}/play/`, reuseExistingServer: !process.env.CI, timeout: 60_000 },
  projects: [
    { name: 'pc', use: { ...devices['Desktop Chrome'] }, testIgnore: /nojs/ },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, testIgnore: /nojs|overlay/ },
    { name: 'nojs', use: { ...devices['Desktop Chrome'], javaScriptEnabled: false }, testMatch: /nojs/ },
  ],
});
