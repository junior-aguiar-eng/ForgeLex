import { defineConfig } from '@playwright/test';
import documents from './playwright.base.config';
export default defineConfig({ ...documents, testMatch: 'draft-review.spec.ts' });
