import { expect, test } from '@playwright/test';

test('menu em tela baixa permite alcançar e abrir o andamento processual', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 568 });
  await page.goto('/app/conectar');
  await page.getByLabel('E-mail').fill('fase7@forgelex.test');
  await page.getByRole('textbox', { name: 'Senha', exact: true }).fill('senha-controlada-fase-7');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Conectar o ForgeLex ao ChatGPT ou Claude' })).toBeVisible();
  await page.getByRole('button', { name: 'Abrir menu lateral' }).click();
  const sidebar = page.locator('#forgelex-sidebar');
  const consultation = sidebar.getByRole('button', { name: 'Andamento processual', exact: true });
  await consultation.scrollIntoViewIfNeeded();
  const bounds = await consultation.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(568);
  await consultation.click();
  await expect(page).toHaveURL(/\/app\/andamento-processual$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});
