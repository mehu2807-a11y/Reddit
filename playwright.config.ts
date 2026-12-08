import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:3001',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'mobile-360-light',
      use: { ...devices['Desktop Chrome'], viewport: { width: 360, height: 640 }, colorScheme: 'light' },
    },
    {
      name: 'mobile-390-dark',
      use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, colorScheme: 'dark' },
    },
    {
      name: 'tablet-768-light',
      use: { ...devices['Desktop Chrome'], viewport: { width: 768, height: 1024 }, colorScheme: 'light' },
    },
    {
      name: 'desktop-1280-dark',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 }, colorScheme: 'dark' },
    },
    {
      name: 'reduced-motion',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
        colorScheme: 'light',
        reducedMotion: 'reduce',
      },
    },
  ],
  webServer: {
    command: 'npm run build && npx tsx harness/server.ts',
    url: 'http://127.0.0.1:3001/game.html',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
