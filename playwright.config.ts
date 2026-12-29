import { defineConfig, devices } from '@playwright/test';

const url = `http://localhost:4321${(process.env.BASE_PATH ?? '/Peeklets').replace(/\/$/, '')}/`;
export default defineConfig({
  testDir: 'e2e',
  forbidOnly: !!process.env.CI,
  use: { baseURL: url },
  webServer: { command: 'npm run preview -- --port 4321 --ignore-lock', url, reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    // By default, Firefox opens the WebP and AVIF images it has just saved, and the test loses the download.
    { name: 'firefox', use: { ...devices['Desktop Firefox'], launchOptions: { firefoxUserPrefs: { 'browser.download.viewableInternally.enabledTypes': '' } } } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] }, grep: /home\.spec|@phone/ },
  ],
});
