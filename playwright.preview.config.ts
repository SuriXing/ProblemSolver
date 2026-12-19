import { defineConfig } from '@playwright/test';
import config from './playwright.config';

// A separate server is essential: standard CI runs with a mocked, configured Classic.
const port = Number(process.env.ANONCAFE_E2E_PORT || 3989);
const baseURL = `http://127.0.0.1:${port}`;
export default defineConfig({
  ...config,
  testMatch: '**/classic.preview.ts',
  workers: 1,
  reporter: 'line',
  use: { ...config.use, baseURL, reducedMotion: 'reduce' },
  webServer: {
    command: `npm run dev -- --host 127.0.0.1 --port ${port} --strictPort`,
    env: { BROWSER: 'none', VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '' },
    url: baseURL,
    reuseExistingServer: false,
  },
});
