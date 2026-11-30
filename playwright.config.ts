import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  use: {
    baseURL: 'http://localhost:4322',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
    browserName: 'chromium',
    launchOptions: {
      // Only point Playwright at a specific browser binary when one is
      // named. Setting executablePath unconditionally - as this used to,
      // with a hardcoded /usr/bin/chromium - means the tests can only
      // run on a Linux box that happens to have Chromium at that exact
      // path. Left unset, Playwright uses the browser it downloaded,
      // which is the same one on every platform.
      ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
      args: ['--no-sandbox', '--disable-dev-shm-usage'],
    },
  },
  webServer: {
    // `--ignore-lock` keeps `astro dev` in the foreground on every
    // platform. Without it Astro starts the server as a detached
    // background process when it detects an AI-agent environment
    // (OPENCODE, CLAUDECODE, GEMINI_CLI, ...), and the command returns
    // immediately. Playwright then tears the web server down as "exited
    // early" and every test fails with a connection error. Astro 7.2.4
    // backgrounded unconditionally, so the suite could never pass on
    // Windows at all.
    command: 'pnpm dev --ignore-lock --port 4322',
    url: 'http://localhost:4322',
    // Reuse a server that is already running locally, but always start a
    // fresh one in CI so the suite can never accidentally test a stale
    // build that happens to be listening on the port.
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
