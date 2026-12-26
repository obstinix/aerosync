import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e', fullyParallel: true, retries: process.env.CI ? 1 : 0, reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: 'http://127.0.0.1:4196', channel: process.env.PW_CHANNEL },
  webServer: { command: 'npm run build && npx vite preview --host 127.0.0.1 --port 4196', url: 'http://127.0.0.1:4196', timeout: 120_000 },
});
