import { defineConfig, devices } from '@playwright/test';

// Browser tests live in e2e/. They start the API and the web app
// if they are not already running (run.sh / run.ps1), and reuse them if they are.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'e2e/report' }]],
  use: { baseURL: 'http://localhost:4200', trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    { command: 'dotnet run --project ../Registration.Api', url: 'http://localhost:5080/api/sections', reuseExistingServer: true, timeout: 120_000 },
    { command: 'npm start', url: 'http://localhost:4200', reuseExistingServer: true, timeout: 120_000 },
  ],
});
