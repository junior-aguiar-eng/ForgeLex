import { defineConfig } from '@playwright/test';
import ice from './playwright.shell-gelo.config';

const servers = Array.isArray(ice.webServer) ? ice.webServer : [];

export default defineConfig({
  ...ice,
  outputDir: 'test-results/mesa-juridica',
  testMatch: ['legal-desk.spec.ts'],
  webServer: servers.map((server, index) =>
    index === 0
      ? server
      : {
          ...server,
          env: { ...server.env, VITE_FORGELEX_LEGAL_DESK: 'true', VITE_FORGELEX_ATTACHMENTS_ENABLED: 'true' },
        },
  ),
});
