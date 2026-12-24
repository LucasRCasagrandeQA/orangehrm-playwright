import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // A demo é pública e compartilhada. Poucos workers evitam sobrecarga, e a nova tentativa absorve lentidão.
  workers: 3,
  retries: process.env.CI ? 2 : 1,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'https://opensource-demo.orangehrmlive.com',
    locale: 'en-US',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'api', testDir: './tests/api' },
    { name: 'ui', testDir: './tests/ui', use: { ...devices['Desktop Chrome'] } },
    { name: 'security', testDir: './tests/security', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', testDir: './tests/mobile', use: { ...devices['Pixel 7'] } },
  ],
});
