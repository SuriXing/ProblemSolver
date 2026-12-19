import { defineConfig, devices } from '@playwright/test';

// Local verification may run beside an existing development server. Accept only
// a port, never a remote URL or shell fragment. CI keeps the existing default.
const port = Number(process.env.ANONCAFE_E2E_PORT || 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid local e2e port');
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    // When PLAYWRIGHT_CHANNEL is set (e.g. "chrome"), drive the system browser
    // instead of the bundled chromium. The pre-push gate sets this so local e2e
    // can run without downloading a Playwright browser build; CI does not set it
    // and uses the official chromium that `playwright install` provides.
    ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}),
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: `npm run dev -- --strictPort --port ${port}`,
    env: { BROWSER: 'none' },
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 30000,
  },
});
