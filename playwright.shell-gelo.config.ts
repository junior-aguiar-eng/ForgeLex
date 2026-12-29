import { defineConfig } from '@playwright/test';
import desk from './playwright.writing-desk.config';

process.env.FORGELEX_E2E_DESK_SHELL = 'true';
export default defineConfig({
  ...desk,
  outputDir: 'test-results/shell-gelo',
  testMatch: ['shell-gelo.spec.ts'],
  webServer: (desk.webServer as any[]).map((server, index) => ({
    ...server,
    env: { ...server.env, ...(index === 0 ? {} : { VITE_FORGELEX_DESK_SHELL: 'true' }) },
  })),
});
