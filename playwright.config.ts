import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  /** One browser at a time: the machine is shared (AGENTS.md). */
  workers: 1,
  use: {
    baseURL: 'http://localhost:4251',
    locale: 'fr-FR',
    /** The README's screenshots are dark: the theme follows the phone by default. */
    colorScheme: 'dark',
    trace: 'on-first-retry',
  },
  /** Mobile first: the game ships as an Android app. */
  projects: [{ name: 'mobile-chromium', use: { ...devices['Pixel 7'] } }],
  /** The production build on a port of its own, never a `make start` left running. */
  webServer: {
    /** The fake user (tests/e2e/support/fakeGoogle.ts) administers the presence workbook; Apps Script is faked too. */
    command:
      'VITE_ADMIN_EMAILS=julien@marmelab.com VITE_APPS_SCRIPT_DEPLOYMENT_ID=fake-script npm run build && npx vite preview --port 4251 --strictPort',
    url: 'http://localhost:4251',
    reuseExistingServer: false,
    timeout: 180_000,
  },
})
