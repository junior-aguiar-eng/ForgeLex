import { expect, test } from '@playwright/test';
const api = process.env.FORGELEX_E2E_API_URL ?? 'http://127.0.0.1:3001';

test('Fase 7: login, pesquisa, verificação, billing e revisão operam com fixtures locais', async ({ page }) => {
  const bootstrap = page.waitForResponse((response) => response.url().endsWith('/api/v2/auth/bootstrap') && response.request().method() === 'POST');
  await page.goto('/entrar');
  await page.getByLabel('E-mail').fill('fase7@forgelex.test');
  await page.getByRole('textbox', { name: 'Senha', exact: true }).fill('senha-controlada-fase-7');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  const bootstrapResponse = await bootstrap;
  expect(bootstrapResponse.status()).toBe(200);
  await page.waitForURL('**/app');
  await expect(page.getByText('Operação Fase 7')).toBeVisible();
  await expect(page.locator('select').first().locator('option')).toHaveText(['STJ']);
  const tribunalRequest = page.waitForResponse((response) => response.url().includes('/api/v2/tribunals'));
  await page.reload();
  const tribunalResponse = await tribunalRequest;
  expect(tribunalResponse.status()).toBe(200);
  await expect(page.getByText('Operação Fase 7')).toBeVisible();
  await expect(page.locator('select').first().locator('option')).toHaveText(['STJ']);

  await page.getByRole('button', { name: 'Jurisprudência', exact: true }).click();
  const courts = page.locator('select').first();
  await expect(courts.locator('option')).toHaveCount(1);
  await expect(courts.locator('option')).toHaveText(['STJ']);

  await page.getByPlaceholder('Tema, tese ou número do processo').fill('vazamento');
  await page.getByRole('button', { name: 'Consultar' }).click();
  await expect(page.getByText('REsp 1.823.450/SP')).toBeVisible();
  await expect(page.getByText(/cobrança de R\$ 0,20/i)).toBeVisible();

  await page.getByPlaceholder('Tema, tese ou número do processo').fill('expressão inexistente');
  await page.getByRole('button', { name: 'Consultar' }).click();
  await expect(page.getByText(/não localizou resultados/i)).toBeVisible();

  await page.getByLabel('Número do processo').fill('REsp 1.823.450/SP');
  await page.getByRole('button', { name: 'Conferir decisão gratuitamente', exact: true }).click();
  await expect(page.getByText('Verificado na fonte oficial')).toBeVisible();

  const purchase = await page.evaluate(async (api) => {
    const sessionRaw = Object.entries(localStorage).find(([key]) => key.includes('auth-token'))?.[1];
    const accessToken = sessionRaw ? JSON.parse(sessionRaw).access_token : '';
    const response = await fetch(`${api}/api/v2/billing/checkout`, {
      method: 'POST', headers: { authorization: `Bearer ${accessToken}`, 'content-type': 'application/json', 'idempotency-key': crypto.randomUUID() },
      body: JSON.stringify({ packageId: 'credits_25' }),
    });
    return response.json();
  }, api);
  expect(purchase.status).toBe('PENDING');
  const readPaidBalance = () => page.evaluate(async (api) => {
    const sessionRaw = Object.entries(localStorage).find(([key]) => key.includes('auth-token'))?.[1];
    const accessToken = sessionRaw ? JSON.parse(sessionRaw).access_token : '';
    const response = await fetch(`${api}/api/v2/billing/account`, {
      headers: { authorization: `Bearer ${accessToken}` },
    });
    if (!response.ok) throw new Error(`Billing account request failed: ${response.status}`);
    return (await response.json()).paidBalanceCents as number;
  }, api);
  const balanceBefore = await readPaidBalance();
  const confirmation = await page.request.post(`${api}/e2e/confirm-purchase/${purchase.purchaseId}`);
  expect(confirmation.ok()).toBeTruthy();
  const confirmed = await page.evaluate(async ({ purchaseId, api }) => {
    const sessionRaw = Object.entries(localStorage).find(([key]) => key.includes('auth-token'))?.[1];
    const accessToken = sessionRaw ? JSON.parse(sessionRaw).access_token : '';
    return fetch(`${api}/api/v2/billing/purchases/${purchaseId}`, { headers: { authorization: `Bearer ${accessToken}` } }).then((response) => response.json());
  }, { purchaseId: purchase.purchaseId, api });
  expect(confirmed.status).toBe('PAID');
  expect(await readPaidBalance()).toBe(balanceBefore + purchase.amountCents);
  const replay = await page.request.post(`${api}/e2e/confirm-purchase/${purchase.purchaseId}`);
  expect(replay.ok()).toBeTruthy();
  expect(await readPaidBalance()).toBe(balanceBefore + purchase.amountCents);

  await page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('button', { name: 'Mesa' }).click();
  await page.getByRole('button', { name: 'Pendências de revisão', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Memo prescricional' })).toBeVisible();
  await page.getByRole('button', { name: 'Aprovar' }).click();
  await expect(page.getByText('Revisão aprovada no fluxo interno.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Memo prescricional' })).toHaveCount(0);
});
