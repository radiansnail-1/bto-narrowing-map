import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  workers: process.env.CI ? 4 : undefined,
  use: {
    baseURL: 'http://127.0.0.1:3000',
    channel: 'chromium',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: process.env.CI ? 'npm run start' : 'npm run dev',
    url: 'http://127.0.0.1:3000',
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    {
      name: 'content',
      testMatch: ['languages.spec.ts', 'roadmap.spec.ts', 'runtime-packaging.spec.ts'],
      fullyParallel: true,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'webgl',
      testMatch: ['explorer.spec.ts', 'map-rendering.spec.ts', 'mobile.spec.ts', 'oa-reserve.spec.ts'],
      fullyParallel: false,
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
