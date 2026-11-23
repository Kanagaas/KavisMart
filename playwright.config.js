import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/security',
  timeout: 30000,
  fullyParallel: false,
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:4173', headless: true },
  webServer: {
    command: 'python3 -m http.server 4173 --directory apps/studio',
    port: 4173,
    reuseExistingServer: !process.env.CI,
    timeout: 10000
  }
});
