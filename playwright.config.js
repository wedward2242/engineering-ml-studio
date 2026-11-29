// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 UK Research and Innovation (UKRI)
// Playwright configuration for Engineering ML Studio baseline tests.
// The application is a static site; we serve it with Python's built-in HTTP
// server (already required for local development) and drive it in Chromium.
const { defineConfig, devices } = require('@playwright/test');

const PORT = process.env.EMS_TEST_PORT || 8000;
const BASE_URL = `http://127.0.0.1:${PORT}`;

module.exports = defineConfig({
  testDir: './tests',
  // Baseline model training runs in the browser and can take a few seconds.
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    // The app always uses its bundled libraries. Most tests still navigate to '/?localOnly=1', which is
    // accepted and changes nothing; tests/trust.spec.js uses the default address.
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command: `python3 -m http.server ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
