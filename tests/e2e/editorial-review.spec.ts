import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
const api = 'http://127.0.0.1:3301';
const headers = { authorization: 'Bearer phase7-e2e-access-token' };
async function login(page: Page) {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/entrar');
  await page.getByLabel('E-mail').fill('trabalho@forgelex.test');
  await page.getByRole('textbox', { name: 'Senha', exact: true }).fill('senha-sintetica');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.waitForURL(/\/app(\/trabalho)?$/);
  await page.goto('/app/trabalho');
}
async function ask(page: Page, message: string) {
  const before = new URL(page.url()).searchParams.get('executionId');
  const input = page.getByLabel('O que você precisa fazer?', { exact: true });
  await expect(input).toHaveCount(1);
  await input.fill(message);
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect.poll(() => new URL(page.url()).searchParams.get('executionId')).not.toBe(before);
  const id = new URL(page.url()).searchParams.get('executionId');
  let run: any;
  await expect
    .poll(
      async () => {
        run = await (await page.request.get(`${api}/api/agentic/executions/${id}`, { headers })).json();
        return run.status;
      },
      { timeout: 30000 },
    )
    .toBe('COMPLETED');
  await expect(input).toBeVisible();
  return run;
}
async function delivery(page: Page, run: any) {
  return (
    await page.request.get(`${api}/api/agentic/deliveries/${encodeURIComponent(run.deliveryIds[0])}`, { headers })
  ).json();
}
test('reabre a revisão editorial salva com seus achados e sem nova cobrança', async ({ page }) => {
  await login(page);
  const matter = await (
    await page.request.post(`${api}/api/v2/matters`, {
      headers,
      data: { title: 'Caso sintético com título extenso para conferir a leitura e os controles da mesa' },
    })
  ).json();
  await page.goto(`/app/trabalho?matterId=${encodeURIComponent(matter.id)}`);
  await ask(page, 'Redigir um relato sintético FLUXO_MESA com três parcelas e total');
  await expect(page.getByLabel('Texto da seção 1', { exact: true })).toHaveValue(/200,00/);
  const originalText = readFileSync('tests/fixtures/editorial/desk-piece.txt', 'utf8').trim();
  await page.getByLabel('Texto da seção 1', { exact: true }).fill(originalText);
  const run = await ask(page, 'Revisar a peça aberta, incluindo a soma, sem alterar o texto');
  const envelope = await delivery(page, run);
  const fixture = JSON.parse(readFileSync('tests/fixtures/editorial/desk-review.json', 'utf8'));
  await page.route(`**/api/agentic/deliveries/${encodeURIComponent(envelope.id)}`, (route) =>
    route.fulfill({ json: { ...envelope, delivery: fixture } }),
  );
  await page.route('**/api/agentic/actions', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ json: { ...(await response.json()), commercial: true, closedPilot: false } });
  });
  await page.route('**/api/agentic/commercial/quote', (route) =>
    route.fulfill({
      json: {
        currency: 'BRL',
        policyVersion: 'local-replay',
        minCostCents: 50,
        maxCostCents: 500,
        availableCents: 1376,
        dailyLimitCents: 2000,
        monthlyLimitCents: 10000,
      },
    }),
  );
  await page.route('**/api/agentic/commercial/executions/*/receipt', (route) =>
    route.fulfill({
      json: {
        currency: 'BRL',
        reservedCents: 500,
        chargedCents: 90,
        releasedCents: 410,
        status: 'COMPLETED',
      },
    }),
  );
  let paidRequests = 0;
  await page.route('**/api/agentic/commercial/executions', (route) => {
    paidRequests++;
    return route.abort();
  });
  await page.setViewportSize({ width: 1528, height: 732 });
  await page.reload();
  const result = page.getByRole('article', { name: 'Resultado do trabalho' });
  await expect(result).toContainText('300,00');
  await expect(result).not.toContainText('EDITORIAL:');
  await expect(result).not.toContainText('Afirmações');
  await expect(result).not.toContainText('possível divergência');
  await expect(result).toContainText(/CobradoR\$\s*0,90/);
  const composer = page.getByRole('region', { name: 'Novo pedido', exact: true });
  await expect(composer.getByRole('link', { name: 'Privacidade' })).toBeVisible();
  await expect(composer).toContainText(/5,00/);
  await expect(page.getByLabel('O que você precisa fazer?', { exact: true })).toHaveCount(1);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByLabel('Texto da seção 1', { exact: true })).toHaveValue(originalText);
  const axe = await new AxeBuilder({ page }).include('[data-writing-desk]').analyze();
  expect(axe.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))).toEqual([]);
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    const conversation = page.getByRole('button', { name: 'Conversa', exact: true });
    if (await conversation.isVisible()) await conversation.click();
    await expect(page.getByLabel('O que você precisa fazer?', { exact: true })).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  }
  expect(paidRequests).toBe(0);
});
test('um chat cria, revisa sem alterar e muda a mesma peça ao lado', async ({ page }) => {
  await login(page);
  let editorialCalls = 0;
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith('/api/agentic/') && path.includes('/editorial-')) editorialCalls++;
  });
  const matter = await (
    await page.request.post(`${api}/api/v2/matters`, { headers, data: { title: 'Caso do chat único' } })
  ).json();
  const started = await page.request.post(`${api}/api/agentic/executions`, {
    headers: { ...headers, 'Idempotency-Key': randomUUID() },
    data: {
      matterId: matter.id,
      objective: 'Redigir um relato sintético FLUXO_MESA com três parcelas e total',
      context: {
        text: 'Redigir um relato sintético FLUXO_MESA com três parcelas e total',
        origin: 'USER',
        documents: [],
      },
    },
  });
  expect(started.status()).toBe(202);
  let first: any = await started.json();
  await page.goto(`/app/trabalho?executionId=${encodeURIComponent(first.id)}`);
  await expect
    .poll(
      async () => {
        first = await (await page.request.get(`${api}/api/agentic/executions/${first.id}`, { headers })).json();
        return first.status;
      },
      { timeout: 30000 },
    )
    .toBe('COMPLETED');
  const original = await delivery(page, first);
  const desk = page.getByRole('region', { name: 'Mesa da peça' });
  const text = desk.getByLabel('Texto da seção 1', { exact: true });
  await expect(text).toHaveValue(/200,00/);
  await expect(page.getByRole('button', { name: /Revisar peça|Revisar na mesa|Pedir ajuste/ })).toHaveCount(0);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const review = await ask(page, 'Revisar a peça aberta, incluindo a soma, sem alterar o texto');
  expect(review.conversationId).toBe(first.conversationId);
  const reviewed = await delivery(page, review);
  expect(reviewed.delivery.document).toBeUndefined();
  expect(reviewed.delivery.findings.some((f: any) => f.code === 'EDITORIAL_ARITHMETIC_MISMATCH')).toBe(true);
  await expect(page.getByRole('article', { name: 'Resultado do trabalho' })).toContainText('300,00');
  await expect(text).toHaveValue(/200,00/);
  const before = await (
    await page.request.get(`${api}/api/v2/matters/${matter.id}/drafts/${original.draftId}`, { headers })
  ).json();
  expect(before.currentVersion.version.id).toBe(original.versionId);
  const edited = await ask(page, 'Corrigir o total para R$ 300,00 na peça aberta');
  expect(edited.conversationId).toBe(first.conversationId);
  const updated = await delivery(page, edited);
  expect(updated.draftId).toBe(original.draftId);
  expect(updated.versionId).not.toBe(original.versionId);
  await expect(text).toHaveValue(/300,00/);
  await expect(
    page.getByRole('article', { name: 'Resposta anterior' }).filter({ hasText: 'possível divergência' }),
  ).toBeVisible();
  const list = await (await page.request.get(`${api}/api/v2/matters/${matter.id}/drafts`, { headers })).json();
  expect(list.items).toHaveLength(1);
  const after = await (
    await page.request.get(`${api}/api/v2/matters/${matter.id}/drafts/${original.draftId}`, { headers })
  ).json();
  expect(after.versions).toHaveLength(2);
  expect(editorialCalls).toBe(0);
  const issues = await new AxeBuilder({ page }).include('[data-writing-desk]').analyze();
  expect(issues.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))).toEqual([]);
  await page.screenshot({ path: 'test-results/writing-desk/single-chat-desktop.png', fullPage: true });
  await page.reload();
  await expect(
    page.getByRole('article', { name: 'Resposta anterior' }).filter({ hasText: 'possível divergência' }),
  ).toBeVisible();
  await expect(text).toHaveValue(/300,00/);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Conversa', exact: true }).click();
  await expect(page.getByLabel('O que você precisa fazer?', { exact: true })).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await page.screenshot({ path: 'test-results/writing-desk/single-chat-mobile.png', fullPage: true });
});
test('enviar revisão guarda a edição manual e usa essa versão sem etapa adicional', async ({ page }) => {
  await login(page);
  const matter = await (
    await page.request.post(`${api}/api/v2/matters`, { headers, data: { title: 'Peça manual' } })
  ).json();
  let releaseContext!: () => void;
  const pendingContext = new Promise<void>((resolve) => {
    releaseContext = resolve;
  });
  await page.route(`**/api/v2/matters/${matter.id}/drafts`, async (route) => {
    if (route.request().method() !== 'GET') return route.continue();
    await pendingContext;
    await route.continue();
  });
  const draftsRequested = page.waitForRequest(`**/api/v2/matters/${matter.id}/drafts`);
  await page.goto(`/app/trabalho?matterId=${encodeURIComponent(matter.id)}`);
  try {
    await draftsRequested;
    await page.getByLabel('O que você precisa fazer?', { exact: true }).fill('Revisar o texto aberto sem alterar');
    await expect(page.getByRole('button', { name: 'Enviar', exact: true })).toBeDisabled();
  } finally {
    releaseContext();
  }
  const desk = page.getByRole('region', { name: 'Mesa da peça' });
  await desk.getByLabel('Título da peça').fill('Texto manual');
  await desk
    .getByLabel('Texto da seção 1', { exact: true })
    .fill('Três parcelas de R$ 100,00 cada. O total é R$ 200,00.');
  const run = await ask(page, 'Revisar o texto aberto sem alterar');
  expect(run.matterId).toBe(matter.id);
  expect(run.context.draft?.versionId).toBeTruthy();
  const result = await delivery(page, run);
  expect(result.delivery.findings.some((f: any) => f.code === 'EDITORIAL_ARITHMETIC_MISMATCH')).toBe(true);
  await expect(desk.getByLabel('Texto da seção 1', { exact: true })).toHaveValue(/200,00/);
});

test('peça local também é revisada e alterada pelo mesmo chat sem escolher caso', async ({ page }) => {
  await login(page);
  await page.getByRole('button', { name: 'Nova peça', exact: true }).click();
  const desk = page.getByRole('region', { name: 'Mesa da peça' });
  await desk.getByLabel('Título da peça').fill('Peça local');
  await desk
    .getByLabel('Texto da seção 1', { exact: true })
    .fill('Três parcelas de R$ 100,00 cada. O total é R$ 200,00.');
  const review = await ask(page, 'Revisar o texto aberto sem alterar');
  expect(review.matterId).toBeNull();
  const result = await delivery(page, review);
  expect(result.delivery.findings.some((f: any) => f.code === 'EDITORIAL_ARITHMETIC_MISMATCH')).toBe(true);
  await expect(desk.getByLabel('Texto da seção 1', { exact: true })).toHaveValue(/200,00/);
  let dialogs = 0;
  page.on('dialog', (dialog) => {
    dialogs++;
    void dialog.dismiss();
  });
  const edit = await ask(page, 'Corrigir o total para R$ 300,00');
  expect(edit.conversationId).toBe(review.conversationId);
  await expect(desk.getByLabel('Texto da seção 1', { exact: true })).toHaveValue(/300,00/);
  expect(dialogs).toBe(0);
});
