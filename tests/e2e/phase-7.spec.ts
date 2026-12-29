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
  await page.waitForURL(/\/app(\/trabalho)?$/);
  await expect(page.getByRole('heading', { name: 'O que você precisa fazer hoje?' })).toBeVisible();
  const tribunalRequest = page.waitForResponse((response) => response.url().includes('/api/v2/tribunals'));
  await page.reload();
  const tribunalResponse = await tribunalRequest;
  expect(tribunalResponse.status()).toBe(200);
  const tribunals = await tribunalResponse.json();
  expect(tribunals.tribunals.filter((item: { searchable: boolean }) => item.searchable).map((item: { code: string }) => item.code)).toEqual(['STJ']);

  const token = await page.evaluate(() => {
    const sessionRaw = Object.entries(localStorage).find(([key]) => key.includes('auth-token'))?.[1];
    return sessionRaw ? (JSON.parse(sessionRaw).access_token as string) : '';
  });
  expect(token).toBeTruthy();
  const headers = { authorization: `Bearer ${token}` };

  const search = await page.request.post(`${api}/api/v2/research/search-case-law`, {
    headers: { ...headers, 'idempotency-key': crypto.randomUUID() },
    data: { court: 'STJ', query: 'vazamento', limit: 5 },
  });
  expect(search.status()).toBe(200);
  const found = await search.json();
  expect(found.results.some((item: { processNumber: string }) => item.processNumber === 'REsp 1.823.450/SP')).toBe(true);
  expect(Number(search.headers()['x-credits-charged'])).toBeCloseTo(0.2, 2);

  const empty = await page.request.post(`${api}/api/v2/research/search-case-law`, {
    headers: { ...headers, 'idempotency-key': crypto.randomUUID() },
    data: { court: 'STJ', query: 'expressão inexistente', limit: 5 },
  });
  expect(empty.status()).toBe(200);
  expect((await empty.json()).results).toHaveLength(0);

  const verify = await page.request.post(`${api}/api/v2/research/verify-authority`, {
    headers: { ...headers, 'idempotency-key': crypto.randomUUID() },
    data: { court: 'STJ', processNumber: 'REsp 1.823.450/SP' },
  });
  expect(verify.status()).toBe(200);
  expect((await verify.json()).status).toBe('VERIFIED_OFFICIAL');

  const purchase = await (
    await page.request.post(`${api}/api/v2/billing/checkout`, {
      headers: { ...headers, 'idempotency-key': crypto.randomUUID() },
      data: { packageId: 'credits_25' },
    })
  ).json();
  expect(purchase.status).toBe('PENDING');
  const readPaidBalance = async () => {
    const response = await page.request.get(`${api}/api/v2/billing/account`, { headers });
    expect(response.ok()).toBe(true);
    return (await response.json()).paidBalanceCents as number;
  };
  const balanceBefore = await readPaidBalance();
  const confirmation = await page.request.post(`${api}/e2e/confirm-purchase/${purchase.purchaseId}`);
  expect(confirmation.ok()).toBeTruthy();
  const confirmed = await (
    await page.request.get(`${api}/api/v2/billing/purchases/${purchase.purchaseId}`, { headers })
  ).json();
  expect(confirmed.status).toBe('PAID');
  expect(await readPaidBalance()).toBe(balanceBefore + purchase.amountCents);
  const replay = await page.request.post(`${api}/e2e/confirm-purchase/${purchase.purchaseId}`);
  expect(replay.ok()).toBeTruthy();
  expect(await readPaidBalance()).toBe(balanceBefore + purchase.amountCents);

  const queue = await (await page.request.get(`${api}/api/v2/review-queue`, { headers })).json();
  const memo = queue.items.find((item: { title: string }) => item.title === 'Memo prescricional');
  expect(memo).toBeTruthy();
  const approval = await page.request.post(`${api}/api/v2/matters/${memo.matterId}/research-memos/${memo.targetId}/review`, {
    headers,
    data: { decision: 'APPROVED', reason: 'Aprovado no fluxo E2E.' },
  });
  expect(approval.ok()).toBe(true);
  const after = await (await page.request.get(`${api}/api/v2/review-queue`, { headers })).json();
  expect(after.items.some((item: { title: string }) => item.title === 'Memo prescricional')).toBe(false);
});
