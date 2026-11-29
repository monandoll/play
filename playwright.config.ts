import { defineConfig, devices } from '@playwright/test';

const PORT = 4321;
export default defineConfig({
  testDir: 'e2e',
  timeout: 90_000,
  fullyParallel: true,
  reporter: [['list']],
  use: { baseURL: `http://localhost:${PORT}/play/`, trace: 'retain-on-failure', permissions: ['clipboard-read', 'clipboard-write'] },
  webServer: { command: `npx astro preview --port ${PORT}`, url: `http://localhost:${PORT}/play/`, reuseExistingServer: !process.env.CI, timeout: 60_000 },
  projects: [
    { name: 'pc', use: { ...devices['Desktop Chrome'] }, testIgnore: /nojs/ },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, testIgnore: /nojs|overlay/ },
    { name: 'nojs', use: { ...devices['Desktop Chrome'], javaScriptEnabled: false }, testMatch: /nojs/ },
  ],
});
