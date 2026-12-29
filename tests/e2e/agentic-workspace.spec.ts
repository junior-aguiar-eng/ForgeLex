import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { randomUUID } from 'node:crypto';

const api = 'http://127.0.0.1:3301',
  headers = { authorization: 'Bearer phase7-e2e-access-token' };

async function leaveDesk(page: Page, target: 'Conta e créditos' | 'Conectar IA' = 'Conta e créditos') {
  const sidebar = page.locator('#forgelex-sidebar');
  await sidebar.getByRole('button', { name: /^Conta de / }).click();
  await sidebar.getByRole('button', { name: target, exact: true }).click();
}

async function returnToDesk(page: Page) {
  await page.locator('#forgelex-sidebar').getByRole('button', { name: 'ForgeLex, ir para o início' }).click();
}

async function signOut(page: Page) {
  const sidebar = page.locator('#forgelex-sidebar');
  await sidebar.getByRole('button', { name: /^Conta de / }).click();
  await sidebar.getByRole('button', { name: 'Sair', exact: true }).click();
}

test('piloto fechado mostra USD e exige novo consentimento ao mudar caso ou limite; retry mantém chave', async ({
  page,
}) => {
  const posted: { body: any; key?: string }[] = [];
  await page.route('**/api/agentic/actions', (route) =>
    route.fulfill({ json: { available: true, closedPilot: true, actions: [] } }),
  );
  await page.route('**/api/agentic/pilot/budget*', (route) =>
    route.fulfill({
      json: {
        currency: 'USD',
        model: 'gpt-6.1-sol',
        ceilingCents: 500,
        availableCents: 441,
        settledCents: 55,
        provisionedCents: 4,
        escrowCents: 0,
        reconciliationRequired: false,
        invoiceReconciled: false,
        execution: null,
        examples: [
          { id: 'T6-MIN', objective: 'Responda apenas OK.' },
          { id: 'T6-CONTEXT', objective: 'Compare relatos sintéticos.' },
        ],
      },
    }),
  );
  await page.route('**/api/agentic/pilot/executions', async (route) => {
    posted.push({ body: route.request().postDataJSON(), key: route.request().headers()['idempotency-key'] });
    await route.fulfill({ status: 503, json: { error: 'CLOSED_PILOT_UNAVAILABLE', message: 'Falha simulada local.' } });
  });
  await login(page);
  await page.setViewportSize({ width: 320, height: 900 });
  const panel = page.getByRole('region', { name: 'Piloto fechado e consumo' });
  await expect(panel).toContainText('Teto cumulativo');
  await expect(panel).toContainText('5,00');
  await expect(panel).toContainText('4,41');
  await expect(panel).toContainText('0,04');
  await expect(panel).toContainText('não são uma fatura');
  await expect(page.getByLabel('O que você precisa fazer?', { exact: true })).toHaveCount(0);
  const consent = panel.getByRole('checkbox', { name: /Autorizo o envio/ });
  const start = panel.getByRole('button', { name: 'Executar exemplo sintético' });
  await expect(consent).not.toBeChecked();
  await expect(start).toBeDisabled();
  await consent.check();
  await panel.getByLabel('Limite desta execução (centavos de dólar)').fill('60');
  await expect(consent).not.toBeChecked();
  await consent.check();
  await panel.getByLabel('Exemplo sintético aprovado').selectOption('T6-CONTEXT');
  await expect(consent).not.toBeChecked();
  await consent.check();
  await start.click();
  await expect(panel.getByRole('alert')).toContainText('Não foi possível autorizar o exemplo');
  await start.click();
  await expect.poll(() => posted.length).toBe(2);
  expect(posted[0].body).toEqual({ caseId: 'T6-CONTEXT', maxCostCents: 60, confirmed: true });
  expect(posted[0].key).toBeTruthy();
  expect(posted[1]).toEqual(posted[0]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test('regressão final: voltar pela navegação mantém ID e recuperação após recarga', async ({ page }) => {
  await login(page);
  await prepare(page, 'Entender contexto na navegação');
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(page.getByRole('article', { name: 'Resultado do trabalho' })).toBeVisible();
  const original = page.url();
  await leaveDesk(page);
  await expect(page).toHaveURL(/\/app\/conta$/);
  await returnToDesk(page);
  await expect(page).toHaveURL(original);
  await page.reload();
  await expect(page.getByRole('article', { name: 'Resultado do trabalho' })).toHaveCount(1);
});

test('regressão final: entrega corrigida não oculta artefato histórico invalidado', async ({ page }) => {
  await login(page);
  await prepare(page, 'Analisar PERGUNTA_MULTIPLA');
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  await page.getByLabel('Complemento ou outra resposta').fill('Resposta original');
  await page.getByRole('button', { name: 'Enviar resposta' }).click();
  await expect(page.getByRole('article', { name: 'Resultado do trabalho' })).toBeVisible();
  const original = page.url(),
    originalId = new URL(original).searchParams.get('executionId');
  const before = await (await page.request.get(`${api}/api/agentic/executions/${originalId}`, { headers })).json();
  await page.getByRole('button', { name: 'Corrigir esta resposta' }).last().click();
  await page.getByLabel('Complemento ou outra resposta').fill('Resposta corrigida');
  await page.getByRole('button', { name: 'Enviar resposta' }).click();
  await page.waitForURL((url) => url.href !== original);
  await expect(page.getByRole('article', { name: 'Resultado do trabalho' })).toBeVisible();
  await page.goto(original);
  await expect(page.getByRole('article', { name: 'Resultado do trabalho' })).toBeVisible();
  await expect(page).toHaveURL(original);
  await expect(page.getByRole('article', { name: 'Resultado do trabalho' })).toHaveAttribute(
    'data-delivery-id',
    before.deliveryIds[0],
  );
  await expect(page.getByRole('status', { name: 'Reavaliação necessária' })).toContainText('versão anterior');
});

test('regressão final: resposta tardia não troca URL de outra superfície ou sessão', async ({ page }) => {
  await login(page);
  let release!: () => void, accepted!: () => void;
  const hold = new Promise<void>((r) => {
      release = r;
    }),
    reached = new Promise<void>((r) => {
      accepted = r;
    });
  await page.route('**/api/agentic/executions', async (route) => {
    const response = await route.fetch();
    accepted();
    await hold;
    await route.fulfill({ response });
  });
  await prepare(page, 'Meu comando pendente');
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  await reached;
  await leaveDesk(page);
  release();
  await expect(page.locator('[data-agentic-workspace] article')).toHaveCount(1);
  await expect(page).toHaveURL(/\/app\/conta(?:\?|$)/);
  await returnToDesk(page);
  await expect(page).toHaveURL(/\/app\/trabalho\?executionId=/);
  await expect(page.getByRole('article', { name: 'Resultado do trabalho' })).toBeVisible();
});

test('regressão final: EOF em pergunta reconecta e observa perda de acesso', async ({ page }) => {
  await login(page);
  await prepare(page, 'Investigar PERGUNTA_MATERIAL');
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(page.getByRole('radio', { name: 'Organizar informações', exact: true })).toBeVisible();
  const id = new URL(page.url()).searchParams.get('executionId'),
    snapshot = await (await page.request.get(`${api}/api/agentic/executions/${id}`, { headers })).json();
  let connections = 0;
  await page.route('**/api/agentic/executions/*/events?*', async (route) => {
    connections++;
    if (connections === 1)
      await route.fulfill({
        contentType: 'text/event-stream',
        body: `id: 2\nevent: status\ndata: ${JSON.stringify({ executionId: id, sequence: 2, type: 'STATUS', payload: { status: 'WAITING_USER' } })}\n\nid: 3\nevent: question\ndata: ${JSON.stringify({ executionId: id, sequence: 3, type: 'QUESTION', payload: { question: snapshot.question } })}\n\n`,
      });
    else
      await route.fulfill({
        status: 403,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'ACCESS_REVOKED' }),
      });
  });
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('acesso');
  expect(connections).toBeGreaterThanOrEqual(2);
});

test('regressão final: erro de acesso no meio do stream reconecta sem declarar acesso revogado', async ({ page }) => {
  await login(page);
  await prepare(page, 'Investigar PERGUNTA_MATERIAL');
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(page.getByRole('radio', { name: 'Organizar informações', exact: true })).toBeVisible();
  const id = new URL(page.url()).searchParams.get('executionId'),
    snapshot = await (await page.request.get(`${api}/api/agentic/executions/${id}`, { headers })).json();
  const frames = `id: 2\nevent: status\ndata: ${JSON.stringify({ executionId: id, sequence: 2, type: 'STATUS', payload: { status: 'WAITING_USER' } })}\n\nid: 3\nevent: question\ndata: ${JSON.stringify({ executionId: id, sequence: 3, type: 'QUESTION', payload: { question: snapshot.question } })}\n\n`;
  let connections = 0;
  await page.route('**/api/agentic/executions/*/events?*', async (route) => {
    connections++;
    await route.fulfill({
      contentType: 'text/event-stream',
      body: connections === 1 ? `${frames}event: error\ndata: {"code":"ACCESS_REVOKED"}\n\n` : frames,
    });
  });
  await page.reload();
  await expect.poll(() => connections).toBeGreaterThanOrEqual(2);
  await expect(page.getByRole('radio', { name: 'Organizar informações', exact: true })).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('regressão final: comando de sessão encerrada não publica ID na navegação atual', async ({ page }) => {
  await login(page);
  const before = page.url();
  let release!: () => void, accepted!: () => void, fulfilled!: () => void;
  const hold = new Promise<void>((r) => {
      release = r;
    }),
    reached = new Promise<void>((r) => {
      accepted = r;
    }),
    done = new Promise<void>((r) => {
      fulfilled = r;
    });
  await page.route('**/api/agentic/executions', async (route) => {
    const response = await route.fetch();
    accepted();
    await hold;
    await route.fulfill({ response });
    fulfilled();
  });
  await prepare(page, 'Solicitação da sessão anterior');
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  await reached;
  await signOut(page);
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible();
  release();
  await done;
  await page.evaluate(
    () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
  );
  await expect(page).toHaveURL(before);
});

test('regressão final: afirmações mantêm suas fontes e versões disponíveis para conferir', async ({ page }) => {
  await login(page);
  const matter = await (
    await page.request.post(api + '/api/v2/matters', { headers, data: { title: 'Fontes por afirmação' } })
  ).json();
  const source = await (
    await page.request.post(`${api}/api/v2/matters/${matter.id}/documents`, {
      headers,
      data: {
        title: 'Fonte vinculada',
        originalFilename: 'fonte.txt',
        mimeType: 'text/plain',
        content: 'A parte relata que o serviço não foi entregue.',
      },
    })
  ).json();
  const started = await page.request.post(`${api}/api/agentic/executions`, {
    headers: { ...headers, 'Idempotency-Key': randomUUID() },
    data: {
      matterId: matter.id,
      objective: 'Analisar o documento',
      context: {
        text: 'Analisar o documento',
        origin: 'MIXED',
        documents: [{ documentId: source.document.id, versionId: source.version.id }],
      },
    },
  });
  expect(started.status()).toBe(202);
  const run = await started.json();
  await page.goto(`/app/trabalho?executionId=${encodeURIComponent(run.id)}`);
  await expect(page.getByRole('article', { name: 'Resultado do trabalho' })).toBeVisible();
  await page.getByRole('button', { name: 'Fonte 1', exact: true }).first().click();
  const refs = page.getByRole('complementary', { name: 'Mesa lateral' });
  await expect(refs).toContainText('Fonte vinculada');
  await expect(refs).not.toContainText(source.version.id);
  await refs.getByRole('button', { name: 'Abrir documento', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Leitura do documento' })).toContainText(
    'A parte relata que o serviço não foi entregue.',
  );
});

test('regressão final: falha em outra área preserva trabalho e edição não salva', async ({ page }) => {
  await login(page);
  const matter = await (
    await page.request.post(api + '/api/v2/matters', { headers, data: { title: 'Preservar durante falha de página' } })
  ).json();
  await page.goto(`/app/trabalho?matterId=${encodeURIComponent(matter.id)}`);
  await prepare(page, 'Preciso de uma minuta para conferir');
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(page.getByRole('article', { name: 'Resultado do trabalho' })).toBeVisible();
  const input = page.getByRole('textbox', { name: 'Texto da seção 1', exact: true });
  await openPiece(page);
  await input.fill('Edição preservada durante falha de outra página.');
  let failedScreenLoads = 0;
  await page.route('**/src/screens/CreditsScreen.tsx*', (route) => {
    failedScreenLoads++;
    return route.abort('failed');
  });
  await leaveDesk(page, 'Conta e créditos');
  await expect(page.getByRole('heading', { name: 'Não foi possível abrir esta página', exact: true })).toBeVisible();
  expect(failedScreenLoads).toBeGreaterThan(0);
  await returnToDesk(page);
  await expect(page.getByRole('article', { name: 'Resultado do trabalho' })).toBeVisible();
  await openPiece(page);
  await expect(input).toHaveValue('Edição preservada durante falha de outra página.');
  await leaveDesk(page, 'Conectar IA');
  await expect(page).toHaveURL(/\/app\/conectar$/);
  await returnToDesk(page);
  await expect(input).toHaveValue('Edição preservada durante falha de outra página.');
});

test('revisão seleciona versão da minuta existente e mantém conflito de edição visível', async ({ page }) => {
  await login(page);
  const matter = await (
    await page.request.post(api + '/api/v2/matters', { headers, data: { title: 'Revisão versionada' } })
  ).json();
  const draft = await (
    await page.request.post(`${api}/api/v2/matters/${matter.id}/drafts`, {
      headers,
      data: {
        title: 'Texto humano selecionável',
        sections: [{ ordinal: 0, title: 'Relato', content: 'Versão humana para revisão específica.' }],
      },
    })
  ).json();
  await page.goto(
    `/app/trabalho?${new URLSearchParams({ matterId: matter.id, draftId: draft.draft.id, versionId: draft.version.id })}`,
  );
  const input = page.getByRole('textbox', { name: 'Texto da seção 1', exact: true });
  await expect(input).toHaveValue('Versão humana para revisão específica.');
  await prepare(page, 'Revisar a versão humana selecionada');
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(page.getByRole('article', { name: 'Resultado do trabalho' })).toBeVisible();
  await page
    .getByRole('button', { name: /^Fontes \(\d+\)$|pontos? a conferir/ })
    .first()
    .click();
  await page.getByRole('button', { name: 'Contexto', exact: true }).click();
  await page.getByRole('link', { name: 'Abrir minuta selecionada', exact: true }).click();
  await expect(input).toHaveValue('Versão humana para revisão específica.');
  await input.fill('Minha edição ainda não salva.');
  const concurrent = await page.request.post(`${api}/api/v2/matters/${matter.id}/drafts/${draft.draft.id}/versions`, {
    headers,
    data: {
      baseVersionId: draft.version.id,
      title: 'Texto humano selecionável',
      sections: [{ ordinal: 0, title: 'Relato', content: 'Outra versão humana já salva.' }],
    },
  });
  expect(concurrent.ok()).toBe(true);
  const denied = page.waitForResponse(
    (r) => r.url().endsWith(`/drafts/${draft.draft.id}/versions`) && r.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Salvar', exact: true }).click();
  expect((await denied).status()).toBe(409);
  await expect(input).toHaveValue('Minha edição ainda não salva.');
});

async function openPiece(page: Page) {
  const supporting = page.getByRole('dialog', { name: 'Fontes e conferência' });
  if (await supporting.isVisible()) await supporting.press('Escape');
  const desk = page.getByRole('region', { name: 'Mesa da peça' });
  if (!(await desk.isVisible())) await page.getByRole('button', { name: 'Abrir peça', exact: true }).click();
  await expect(desk).toBeVisible();
}

async function expectPieceText(page: Page, text: string) {
  await expect
    .poll(() =>
      page
        .getByRole('article', { name: 'Documento em edição' })
        .locator('textarea')
        .evaluateAll((nodes) => nodes.map((n) => (n as HTMLTextAreaElement).value).join('\n')),
    )
    .toContain(text);
}

async function login(page: Page) {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/entrar');
  await page.getByLabel('E-mail').fill('trabalho@forgelex.test');
  await page.getByRole('textbox', { name: 'Senha', exact: true }).fill('senha-sintetica');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.waitForURL(/\/app(\/trabalho)?$/);
  await page.goto('/app/trabalho');
}

async function prepare(page: Page, text: string) {
  await page.getByLabel('O que você precisa fazer?', { exact: true }).fill(text);
}

test('objetivo, escopo, pergunta, entrega redigida, fonte e edição no editor real', async ({ page }, info) => {
  await login(page);
  const matter = await (
    await page.request.post(api + '/api/v2/matters', { headers, data: { title: 'Trabalho integrado' } })
  ).json();
  const doc = await (
    await page.request.post(`${api}/api/v2/matters/${matter.id}/documents`, {
      headers,
      data: {
        title: 'Contrato para leitura',
        originalFilename: 'contrato.txt',
        mimeType: 'text/plain',
        content: 'A parte informa que o serviço não foi entregue.',
      },
    })
  ).json();
  const started = await page.request.post(`${api}/api/agentic/executions`, {
    headers: { ...headers, 'Idempotency-Key': randomUUID() },
    data: {
      matterId: matter.id,
      actionId: 'create_document',
      objective: 'Preciso de uma minuta. PERGUNTA_MATERIAL',
      context: {
        text: 'Alegação: serviço não entregue. Não confirmar como fato.',
        origin: 'MIXED',
        documents: [{ documentId: doc.document.id, versionId: doc.version.id }],
      },
    },
  });
  expect(started.status()).toBe(202);
  const run = await started.json();
  await page.goto(`/app/trabalho?executionId=${encodeURIComponent(run.id)}`);
  await expect(page.getByRole('group', { name: 'Qual a finalidade concreta?' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Enviar resposta' })).toBeDisabled();
  await page
    .getByLabel('Complemento ou outra resposta')
    .fill('Texto livre fora das opções: preparar requerimento preliminar');
  await page.getByRole('button', { name: 'Enviar resposta' }).click();
  await expectPieceText(page, 'Requer-se a apreciação do pedido');
  await expectPieceText(page, '[DESTINATÁRIO A CONFERIR]');
  await page.reload();
  await expect(page.getByRole('article', { name: 'Resultado do trabalho' })).toHaveCount(1);
  await expect(page.getByRole('region', { name: 'Conversa do trabalho' })).toContainText('Texto livre fora das opções');
  await page.getByRole('button', { name: /^Fontes \(\d+\)$/ }).click();
  await page.getByRole('button', { name: 'Abrir documento', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Leitura do documento' })).toContainText(
    'A parte informa que o serviço não foi entregue.',
  );
  await page.getByRole('dialog', { name: 'Leitura do documento' }).press('Escape');
  await page.setViewportSize({ width: 320, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).include('[data-agentic-workspace]').analyze()).violations).toEqual([]);
  await page.screenshot({ path: info.outputPath('trabalho-320.png'), fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await openPiece(page);
  const content = page.getByRole('textbox', { name: 'Texto da seção 1', exact: true });
  await expect(content).toHaveValue('[DESTINATÁRIO A CONFERIR]');
  await content.fill('Edição humana ainda não salva');
  await page.getByRole('button', { name: 'Recolher peça', exact: true }).click();
  await expect(page.getByRole('article', { name: 'Resultado do trabalho' })).toBeVisible();
  await openPiece(page);
  await expect(content).toHaveValue('Edição humana ainda não salva');
  await page.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(page.getByText('Há alterações não salvas.', { exact: true })).toHaveCount(0);
  expect(doc.document.id).toBeTruthy();
});

test('recupera execução, preserva contexto na continuação e reavalia resposta corrigida', async ({ page }) => {
  await login(page);
  await prepare(page, 'Analisar o relato PERGUNTA_MULTIPLA\n\nContexto que deve continuar vinculado.');
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  await page.waitForURL(/executionId=/);
  const firstUrl = page.url();
  await page.reload();
  await page.getByLabel('Organizar informações', { exact: true }).check();
  await page.getByLabel('Identificar lacunas', { exact: true }).check();
  await expect(page.getByRole('checkbox', { name: 'Organizar informações', exact: true })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'Identificar lacunas', exact: true })).toBeChecked();
  await page.getByRole('button', { name: 'Enviar resposta' }).click();
  await expect(page.getByRole('article', { name: 'Resultado do trabalho' })).toBeVisible();
  expect(page.url()).not.toBe(firstUrl);
  await page.getByRole('button', { name: 'Corrigir esta resposta' }).last().click();
  await page.getByLabel('Complemento ou outra resposta').fill('Resposta corrigida que exige reavaliação');
  const beforeCorrection = page.url();
  await page.getByRole('button', { name: 'Enviar resposta' }).click();
  await page.waitForURL((url) => url.href !== beforeCorrection);
  const correctedDelivery = page.getByRole('article', { name: 'Resultado do trabalho' });
  await expect(correctedDelivery).toBeVisible();
  await page.getByLabel('O que você precisa fazer?', { exact: true }).fill('Redigir a partir da análise anterior');
  await expect(page.getByLabel('Contexto escrito')).toHaveCount(0);
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expectPieceText(page, 'Requer-se a apreciação do pedido');
});

test('falta de orçamento e indisponibilidade preservam o texto e mostram motivo', async ({ page }) => {
  await login(page);
  await prepare(page, 'Pesquisar SEM_ORCAMENTO\n\nTexto a preservar');
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(page.getByRole('status', { name: 'Andamento' })).toContainText('orçamento');
  await page.getByRole('button', { name: 'Ver contexto preservado' }).click();
  await expect(page.getByRole('region', { name: 'Contexto do trabalho' })).toContainText('Texto a preservar');
});

test('teclado, resposta desconhecida e documento revogado mantêm pedido e limites', async ({ page }) => {
  await login(page);
  await prepare(page, 'Investigar PERGUNTA_MATERIAL\n\nRelato próprio a preservar');
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  const option = page.getByRole('radio', { name: 'Organizar informações', exact: true });
  await option.focus();
  await page.keyboard.press('Space');
  await expect(option).toBeChecked();
  await page.getByLabel('Ainda não sei', { exact: true }).focus();
  await page.keyboard.press('Space');
  await page.getByRole('button', { name: 'Enviar resposta' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('article', { name: 'Resultado do trabalho' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Conversa do trabalho' })).toContainText('Ainda não sei');
  // A second independent task uses the same authenticated local API, with no browser mocks.
  const matter = await (
    await page.request.post(api + '/api/v2/matters', { headers, data: { title: 'Escopo revogável' } })
  ).json();
  const source = await (
    await page.request.post(`${api}/api/v2/matters/${matter.id}/documents`, {
      headers,
      data: {
        title: 'Documento revogável',
        originalFilename: 'fonte.txt',
        mimeType: 'text/plain',
        content: 'Fonte temporária para teste de revogação.',
      },
    })
  ).json();
  const started = await page.request.post(`${api}/api/agentic/executions`, {
    headers: { ...headers, 'Idempotency-Key': randomUUID() },
    data: {
      matterId: matter.id,
      objective: 'Investigar PERGUNTA_MATERIAL',
      context: {
        text: 'Meu relato permanece',
        origin: 'MIXED',
        documents: [{ documentId: source.document.id, versionId: source.version.id }],
      },
    },
  });
  expect(started.status()).toBe(202);
  const run = await started.json();
  await page.goto(`/app/trabalho?executionId=${encodeURIComponent(run.id)}`);
  await expect(page.getByRole('radio', { name: 'Organizar informações', exact: true })).toBeVisible();
  const current = await (
    await page.request.get(`${api}/api/v2/matters/${matter.id}/documents/${source.document.id}`, { headers })
  ).json();
  const revoked = await page.request.post(
    `${api}/api/v2/matters/${matter.id}/documents/${source.document.id}/archive`,
    { headers, data: { expectedLifecycleRevision: current.document.lifecycleRevision } },
  );
  expect(revoked.ok()).toBe(true);
  await expect(page.getByRole('alert')).toContainText('acesso');
  await page.getByRole('button', { name: 'Ver contexto preservado' }).click();
  await expect(page.getByRole('region', { name: 'Contexto do trabalho' })).toContainText('Meu relato permanece');
});

test('texto produzido sem caso entra no editor e salva criando caso nos bastidores', async ({ page }) => {
  await login(page);
  await prepare(page, 'Preciso de uma minuta preliminar sem caso cadastrado\n\nContexto sintético da solicitação');
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  await openPiece(page);
  await expect(page.getByRole('textbox', { name: 'Texto da seção 1', exact: true })).toHaveValue(
    '[DESTINATÁRIO A CONFERIR]',
  );
  await page.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Mesa da peça' }).getByText('Salvo', { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/matterId=.*draftId=/);
});

test('suporte insuficiente entrega lacunas sem apresentar outline como minuta', async ({ page }) => {
  await login(page);
  await prepare(page, 'Preciso de uma minuta SEM_SUPORTE');
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(page.getByRole('article', { name: 'Resultado do trabalho' })).toContainText(
    'Análise de lacunas e limites',
  );
  await expect(page.getByRole('link', { name: 'Editar minuta', exact: true })).toHaveCount(0);
});

test('compara conferir fonte e editar a mesma minuta no percurso da Mesa com fontes reais da fixture', async ({
  page,
}, info) => {
  await login(page);
  const caseTitle = `Comparação verificável ${randomUUID()}`;
  const matter = await (
    await page.request.post(api + '/api/v2/matters', { headers, data: { title: caseTitle } })
  ).json();
  const source = await (
    await page.request.post(`${api}/api/v2/matters/${matter.id}/documents`, {
      headers,
      data: {
        title: 'Fonte comparável',
        originalFilename: 'comparacao.txt',
        mimeType: 'text/plain',
        content: 'Fonte sintética comum aos dois percursos.',
      },
    })
  ).json();
  const started = await page.request.post(`${api}/api/agentic/executions`, {
    headers: { ...headers, 'Idempotency-Key': randomUUID() },
    data: {
      matterId: matter.id,
      actionId: 'create_document',
      objective: 'Preciso de uma minuta para comparação',
      context: {
        text: 'Comparar conferência e edição',
        origin: 'MIXED',
        documents: [{ documentId: source.document.id, versionId: source.version.id }],
      },
    },
  });
  expect(started.status()).toBe(202);
  const startedRun = await started.json();
  await page.goto(`/app/trabalho?executionId=${encodeURIComponent(startedRun.id)}`);
  await expect(page.getByRole('article', { name: 'Resultado do trabalho' })).toBeVisible();
  const workUrl = page.url();
  const execution = await (
    await page.request.get(`${api}/api/agentic/executions/${new URL(workUrl).searchParams.get('executionId')}`, {
      headers,
    })
  ).json();
  const delivery = await (
    await page.request.get(`${api}/api/agentic/deliveries/${encodeURIComponent(execution.deliveryIds[0])}`, { headers })
  ).json();
  const clone = await (
    await page.request.post(`${api}/api/v2/matters/${matter.id}/drafts`, {
      headers,
      data: {
        title: 'Minuta comparável anterior',
        sections: delivery.delivery.document.sections.map((s: any, ordinal: number) => ({
          ordinal,
          title: s.title,
          content: s.content,
        })),
      },
    })
  ).json();
  const benchmark: Record<string, unknown> = {
    task: 'Conferir a mesma fonte e salvar a mesma revisão em minutas com texto inicial idêntico',
    sourceDocumentId: source.document.id,
    sourceVersionId: source.version.id,
    priorDraftId: clone.draft.id,
    nativeDraftId: delivery.draftId,
    limitations:
      'Fixture determinística; mede somente o subpercurso documental, sem avaliação de qualidade jurídica ou redução de tempo humano.',
  };
  await page.goto(workUrl);
  let interventions = 0,
    screens = 0;
  const start = Date.now();
  const step = async (fn: () => Promise<unknown>) => {
    const before = new URL(page.url()).pathname;
    await fn();
    interventions++;
    if (before !== new URL(page.url()).pathname) screens++;
  };
  await step(() => page.getByRole('button', { name: /^Fontes \(\d+\)$/ }).click());
  await step(() => page.getByRole('button', { name: 'Abrir documento', exact: true }).click());
  await expect(page.getByRole('dialog', { name: 'Leitura do documento' })).toContainText(
    'Fonte sintética comum aos dois percursos.',
  );
  await step(() => page.getByRole('dialog', { name: 'Leitura do documento' }).press('Escape'));
  await step(() => openPiece(page));
  await expect(page.getByRole('textbox', { name: 'Texto da seção 1', exact: true })).toHaveValue(
    '[DESTINATÁRIO A CONFERIR]',
  );
  await step(() =>
    page
      .getByRole('textbox', { name: 'Texto da seção 1', exact: true })
      .fill('Revisão humana idêntica nos dois percursos.'),
  );
  const saved = page.waitForResponse((r) => /\/versions$/.test(r.url()) && r.request().method() === 'POST');
  await step(() => page.getByRole('button', { name: 'Salvar', exact: true }).click());
  expect((await saved).ok()).toBe(true);
  benchmark.trabalho = {
    interventions,
    screenChanges: screens,
    elapsedMs: Date.now() - start,
    sourceRead: true,
    saved: true,
  };
  await info.attach('comparacao-documental.json', {
    body: JSON.stringify(benchmark, null, 2),
    contentType: 'application/json',
  });
  const { writeFile } = await import('node:fs/promises');
  await writeFile(info.outputPath('comparacao-documental.json'), JSON.stringify(benchmark, null, 2));
});

test('conversas recentes: começa outra conversa e reabre a anterior pela lista', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await login(page);
  const objective = `Pedido para reabrir pela lista RECENTE ${randomUUID()}`;
  await prepare(page, objective);
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(page.getByRole('article', { name: 'Resultado do trabalho' })).toBeVisible();
  const original = page.url();
  const recent = page.getByRole('navigation', { name: 'Conversas recentes' });
  await recent.getByRole('button', { name: 'Nova conversa' }).click();
  await expect(page).not.toHaveURL(/executionId=/);
  await expect(page.getByLabel('O que você precisa fazer?', { exact: true })).toBeVisible();
  await expect(page.getByRole('article', { name: 'Resultado do trabalho' })).toHaveCount(0);
  await recent
    .getByRole('button')
    .filter({ has: page.getByText(objective, { exact: true }) })
    .click();
  await expect(page).toHaveURL(original);
  await expect(page.getByRole('article', { name: 'Resultado do trabalho' })).toBeVisible();
});
