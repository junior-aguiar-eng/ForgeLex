import { defineConfig } from '@playwright/test';
import workspace from './playwright.agentic-workspace.config';

const servers = Array.isArray(workspace.webServer) ? workspace.webServer : [];

/** Anexos no compositor da Mesa (V7: tema único). */
export default defineConfig({
  ...workspace,
  outputDir: 'test-results/attachments-gelo',
  testMatch: 'attachments-gelo.spec.ts',
  webServer: servers.map((server, index) =>
    index === 0
      ? server
      : {
          ...server,
          env: { ...server.env, VITE_FORGELEX_ATTACHMENTS_ENABLED: 'true', VITE_FORGELEX_OCR_ENABLED: 'true' },
        },
  ),
});
