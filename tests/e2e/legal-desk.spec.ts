import AxeBuilder from '@axe-core/playwright';
import { textPdf } from './fixtures/text-pdf';
import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const dialog = (page: Page) => page.getByRole('dialog');
const field = (page: Page) => page.locator('#mesa-section-0');
async function login(page: Page) {
  await page.goto('/entrar');
  await page.getByLabel('E-mail').fill('mesa@forgelex.test');
  await page.getByRole('textbox', { name: 'Senha', exact: true }).fill('senha-sintetica');
  await button(page, 'Entrar').click();
  await page.waitForURL(/\/app\/trabalho$/);
  await expect(page.getByLabel('Pedido ao agente')).toBeVisible();
}

async function createPiece(page: Page) {
  await button(page, 'Novo trabalho').click();
  await button(page, 'Nova peça').click();
  await page.getByLabel('Nome da peça').fill('Petição inicial');
  await button(page, 'Criar').click();
  await field(page).fill('O autor juntou o comprovante.');
}

test('salva a peça em novo caso, compara e recupera sem sobrescrever o histórico', async ({ page }) => {
  await login(page);
  await createPiece(page);
  await button(page, 'Salvar').click();
  await button(page, 'Novo caso').click();
  await page.getByLabel('Nome do novo caso').fill('Contrato ' + Date.now());
  await button(page, 'Salvar v1').click();
  await expect(button(page, 'v1')).toBeVisible();
  await field(page).fill('O autor juntou os recibos.');
  await button(page, 'Novo trabalho').click();
  await button(page, 'Novo caso').click();
  await button(page, 'Fechar').click();
  await page.keyboard.press('Control+s');
  await expect(button(page, 'v2')).toBeVisible();
  await button(page, 'Versões').click();
  await page.getByRole('region', { name: 'Versões da peça' }).getByRole('button', { name: /v1/ }).click();
  await button(page, 'Comparar com a peça aberta').click();
  await expect(dialog(page).locator('del')).toContainText('comprovante');
  await expect(dialog(page).locator('ins')).toContainText('recibos');
  await button(page, 'Recuperar para edição').click();
  await expect(field(page)).toHaveValue('O autor juntou o comprovante.');
  await button(page, 'Salvar').click();
  await expect(button(page, 'v3')).toBeVisible();
  await page.reload();
  await expect(field(page)).toHaveValue('O autor juntou o comprovante.');
  await page.getByRole('button', { name: /Documentos 0/ }).click();
  await button(page, 'Guardar texto').click();
  await page.getByLabel('Título do documento').fill('Recibo');
  await page.getByLabel('Texto do documento').fill('Recibo sintético de pagamento.');
  await button(page, 'Guardar no caso').click();
  await expect(page.getByRole('status').filter({ hasText: 'Documento guardado em' })).toBeVisible();
  await button(page, 'Recibo').click();
  await expect(page.getByRole('heading', { name: 'Recibo' })).toBeVisible();
});

test('um único controle de materiais reúne anexos, revisão e remoção antes do envio', async ({ page }) => {
  await login(page);
  const materials = button(page, 'Materiais do pedido');
  await materials.click();
  await expect(page.getByLabel('Escolher arquivos para anexar', { exact: true })).toHaveCount(1);
  const picker = page.waitForEvent('filechooser');
  await button(page, 'Anexar arquivo').click();
  await (
    await picker
  ).setFiles({
    name: 'recibo.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('Comprovante de pagamento sintético.'),
  });
  await button(page, 'Abrir o texto do anexo: recibo.txt').click();
  await expect(dialog(page)).toContainText('Comprovante de pagamento sintético.');
  await button(page, 'Concluir').click();
  await expect(materials).toContainText('+ 1');
  await materials.click();
  await button(page, 'Remover anexo: recibo.txt').click();
  await button(page, 'Concluir').click();
  await expect(materials).not.toContainText('+ 1');
});

test('envio exige confirmação e mantém a conversa ao trocar de painel', async ({ page }) => {
  await login(page);
  const input = page.getByLabel('Pedido ao agente');
  const composer = page.locator('.bottom .compose');
  const initialBorder = await composer.evaluate((el) => getComputedStyle(el).borderColor);
  await button(page, 'Pedir ajuste').click();
  await expect(input).toBeFocused();
  await expect(input).toHaveCSS('outline-style', 'none');
  await expect(composer).not.toHaveCSS('border-color', initialBorder);
  await input.press('Tab');
  await expect(button(page, 'Materiais do pedido')).toBeFocused();
  await expect(button(page, 'Materiais do pedido')).toHaveCSS('outline-style', 'solid');
  await input.fill('Pesquisar precedentes sobre restituição do preço');
  await button(page, 'Enviar pedido').click();
  await expect(dialog(page)).toContainText('Pesquisar precedentes');
  await page.keyboard.press('Escape');
  await button(page, 'Versões').click();
  await button(page, 'Agente').click();
  await expect(input).toHaveValue('Pesquisar precedentes sobre restituição do preço');
  await button(page, 'Enviar pedido').click();
  await button(page, 'Confirmar e enviar').click();
  await expect(page).toHaveURL(/executionId=/);
  await expect(page.getByText(/Trabalho concluído/).first()).toBeVisible({ timeout: 30000 });
});

test('opções do agente mantêm o seletor compacto à esquerda e a linha clicável', async ({ page }, info) => {
  await login(page);
  await page.getByLabel('Pedido ao agente').fill('Preciso de uma minuta. PERGUNTA_MATERIAL');
  await button(page, 'Enviar pedido').click();
  await button(page, 'Confirmar e enviar').click();
  const question = page.getByRole('group', { name: 'Qual a finalidade concreta?' });
  const option = question.getByRole('radio', { name: 'Organizar informações' });
  await expect(option).toBeVisible({ timeout: 30000 });
  for (const width of [1440, 360]) {
    await page.setViewportSize({ width, height: 850 });
    await option.scrollIntoViewIfNeeded();
    await question.screenshot({ path: info.outputPath(`opcoes-${width}.png`) });
    const bounds = await option.evaluate((radio) => {
      const mark = radio.getBoundingClientRect();
      const row = radio.closest('label')!.getBoundingClientRect();
      const text = radio.nextElementSibling!.getBoundingClientRect();
      return {
        size: Math.max(mark.width, mark.height),
        inset: mark.left - row.left,
        gap: text.left - mark.right,
        height: row.height,
      };
    });
    expect(bounds.size).toBeLessThanOrEqual(24);
    expect(bounds.inset).toBeLessThanOrEqual(20);
    expect(bounds.gap).toBeGreaterThan(0);
    expect(bounds.gap).toBeLessThanOrEqual(16);
    expect(bounds.height).toBeGreaterThanOrEqual(44);
    const freeText = question.getByRole('textbox', { name: 'Complemento ou outra resposta' });
    await expect(freeText).toHaveCSS('border-top-style', 'solid');
    expect(await freeText.evaluate((field) => field.clientWidth / field.closest('label')!.clientWidth)).toBeGreaterThan(
      0.95,
    );
    await question.getByText('Organizar informações', { exact: true }).click();
    await expect(option).toBeChecked();
    await option.press('ArrowDown');
    await expect(question.getByRole('radio', { name: 'Identificar lacunas' })).toBeChecked();
  }
});

test('confere anexos extensos até o final e bloqueia excesso em bytes antes de confirmar', async ({ page }) => {
  await login(page);
  await page.getByLabel('Pedido ao agente').fill('Analise os comprovantes.');
  await button(page, 'Materiais do pedido').click();
  const file = page.getByLabel('Escolher arquivos para anexar', { exact: true });
  await file.setInputFiles({
    name: 'autos.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('á'.repeat(60000) + 'Fim dos autos'),
  });
  await button(page, 'Abrir o texto do anexo: autos.txt').click();
  await expect(dialog(page)).toContainText('Fim dos autos');
  await expect(dialog(page)).toContainText('não cria um documento');
  await expect(dialog(page).getByRole('alert')).toContainText('112.000 bytes');
  await button(page, 'Concluir').click();
  await expect(button(page, 'Enviar pedido')).toBeDisabled();
  await button(page, 'Materiais do pedido').click();
  await button(page, 'Remover anexo: autos.txt').click();
  await file.setInputFiles({
    name: 'volume.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('Prova. '.repeat(12000) + 'Última folha'),
  });
  await button(page, 'Concluir').click();
  await button(page, 'Enviar pedido').click();
  const sent = page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/executions'));
  await button(page, 'Confirmar e enviar').click();
  expect((await sent).postDataJSON().context.text).toMatch(/Última folha$/);
});

test('PDF extenso permite escolher páginas sem cortar texto ou omitir páginas ilegíveis em silêncio', async ({
  page,
}) => {
  await login(page);
  const pedido = page.getByLabel('Pedido ao agente');
  await pedido.fill('Trecho extenso '.repeat(1100) + 'fim do pedido');
  await expect(pedido).toHaveValue(/fim do pedido$/);
  await expect(button(page, 'Enviar pedido')).toBeDisabled();
  await pedido.fill('Confira os registros do segundo volume.');
  await button(page, 'Materiais do pedido').click();
  const pages = Array.from({ length: 100 }, (_, i) =>
    i === 70
      ? []
      : Array.from({ length: 25 }, (_, j) => `Registro da folha ${i + 1} item ${j + 1} com comprovante detalhado.`),
  );
  await page
    .getByLabel('Escolher arquivos para anexar', { exact: true })
    .setInputFiles({ name: 'volume.pdf', mimeType: 'application/pdf', buffer: textPdf(pages) });
  await expect(dialog(page).getByRole('alert')).toContainText('100.000', { timeout: 20000 });
  await expect(dialog(page)).toContainText('Sem texto extraível na página 71');
  await page.getByLabel('Da página de volume.pdf').fill('71');
  await page.getByLabel('Até a página de volume.pdf').fill('71');
  await expect(dialog(page).getByRole('alert')).toContainText('Nenhuma página selecionada');
  await page.getByLabel('Até a página de volume.pdf').fill('70');
  await expect(dialog(page).getByRole('alert')).toContainText('intervalo de páginas');
  await page.getByLabel('Da página de volume.pdf').fill('61');
  await page.getByLabel('Até a página de volume.pdf').fill('100');
  await button(page, 'Concluir').click();
  await button(page, 'Enviar pedido').click();
  await expect(dialog(page)).toContainText('Páginas 61 a 100 de 100');
  await dialog(page).screenshot({ path: test.info().outputPath('volume.png') });
  await page.setViewportSize({ width: 360, height: 800 });
  expect(await dialog(page).evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  const sent = page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/executions'));
  await button(page, 'Confirmar e enviar').click();
  const text = (await sent).postDataJSON().context.text;
  expect(text).not.toContain('Registro da folha 60 ');
  expect(text).toContain('Registro da folha 61 item 1');
  expect(text).toContain('Página 71\n[Sem texto extraível nesta página]');
  expect(text).toContain('Registro da folha 100 item 25');
});

test('uma pergunta longa abre no início e preserva a leitura entre os painéis', async ({ page }) => {
  await login(page);
  const id = '940ee124-3f9b-4179-90d0-c88578c0a929';
  const path = '**/api/agentic/executions/' + id;
  const prompt = 'Qual documento deve ser usado na análise?';
  const question = {
    id: 'choice',
    prompt,
    reason: 'Documentos disponíveis',
    version: 1,
    contextRevision: 1,
    selection: 'single',
    options: Array.from({ length: 24 }, (_, i) => ({ id: String(i), label: 'Documento ' + (i + 1) })),
  };
  await page.route(path, (route) =>
    route.fulfill({
      json: {
        id,
        conversationId: id,
        contextRevision: 1,
        objective: 'Análise',
        status: 'WAITING_USER',
        messages: [{ id: 'a', text: 'Relato extenso. '.repeat(500), createdAt: '2026-01-01' }],
        question,
        deliveryIds: [],
        context: { text: 'Texto', documents: [] },
        matterId: null,
      },
    }),
  );
  await page.route(path + '/events?*', (route) =>
    route.fulfill({
      contentType: 'text/event-stream',
      body:
        'data: ' +
        JSON.stringify({ executionId: id, sequence: 1, type: 'STATUS', payload: { status: 'WAITING_USER' } }) +
        '\n\n',
    }),
  );
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/app/trabalho?executionId=' + id);
  const chat = page.getByRole('region', { name: 'Histórico do agente' });
  await expect(chat.getByText(prompt, { exact: true })).toBeInViewport();
  await expect(chat.getByRole('radio', { name: 'Documento 24' })).not.toBeInViewport();
  await button(page, 'Ir à última atualização').click();
  await expect(chat.getByRole('radio', { name: 'Documento 24' })).toBeInViewport();
  expect(await chat.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test('falha mantém histórico, recibo e novo pedido sem reenviar', async ({ page }, info) => {
  await login(page);
  const id = '61e91254-b985-4c73-b7f6-231e91f4c523';
  const path = '**/api/agentic/executions/' + id;
  const objective = 'Preparar recurso com os documentos selecionados';
  const posts: string[] = [];
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url().includes('/api/agentic/')) posts.push(request.url());
  });
  await page.route('**/api/agentic/actions', (route) =>
    route.fulfill({ json: { available: true, commercial: true, actions: [] } }),
  );
  await page.route('**/api/agentic/commercial/quote', (route) =>
    route.fulfill({ json: { policyVersion: 'test', availableCents: 2000, maxCostCents: 1150 } }),
  );
  await page.route('**/api/agentic/commercial/executions/*/receipt', (route) =>
    route.fulfill({ json: { status: 'FAILED', reservedCents: 1150, chargedCents: 0, releasedCents: 1150 } }),
  );
  const messages = Array.from({ length: 48 }, (_, i) => ({
    id: String(i),
    role: 'USER',
    text: i === 47 ? objective : 'Pedido anterior ' + i,
    createdAt: new Date(i * 1000).toISOString(),
  }));
  await page.route(path, (route) =>
    route.fulfill({
      json: {
        id,
        conversationId: id,
        contextRevision: 1,
        objective,
        status: 'FAILED',
        messages,
        deliveryIds: [],
        context: { text: 'Material anterior', documents: [] },
        matterId: null,
      },
    }),
  );
  const frame = (sequence: number, type: string, payload: object) =>
    'data: ' + JSON.stringify({ executionId: id, sequence, type, payload }) + '\n\n';
  await page.route(path + '/events?*', (route) =>
    route.fulfill({
      contentType: 'text/event-stream',
      body:
        frame(1, 'ERROR', { code: 'RECONCILIATION_REQUIRED', reason: 'TURN_LIMIT_EXCEEDED' }) +
        frame(2, 'STATUS', { status: 'FAILED' }),
    }),
  );
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/app/trabalho?executionId=' + id);
  const chat = page.getByRole('region', { name: 'Histórico do agente' });
  await expect(chat.getByRole('alert')).toContainText('limite de etapas');
  await expect(chat.getByRole('alert')).toBeInViewport();
  await expect(chat).not.toContainText('serviço está indisponível');
  await expect(chat).toContainText(objective);
  await expect(button(page, 'Continuar trabalho')).toHaveCount(0);
  await expect(page.getByLabel('Pedido ao agente')).toBeVisible();
  expect(await chat.evaluate((el) => el.clientWidth / el.parentElement!.clientWidth)).toBeGreaterThan(0.85);
  await page.getByText('Custo deste trabalho', { exact: true }).click();
  await expect(chat).toContainText('Liberado');
  await expect(chat.getByText('Liberado')).toBeInViewport();
  await page.screenshot({ path: info.outputPath('recuperacao.png') });
  await chat.evaluate((el) => {
    el.scrollTop = 150;
  });
  await expect(button(page, 'Ir à última atualização')).toBeVisible();
  await button(page, 'Versões').click();
  await button(page, 'Agente').click();
  expect(await chat.evaluate((el) => el.scrollTop)).toBeCloseTo(150, 0);
  await button(page, 'Ir à última atualização').click();
  await expect(chat.getByRole('alert')).toBeInViewport();
  await page.reload();
  await expect(chat.getByRole('alert')).toContainText('limite de etapas');
  await page.getByLabel('Pedido ao agente').fill('Outro pedido');
  await button(page, 'Enviar pedido').click();
  await expect(dialog(page)).toContainText('novo pedido');
  expect(posts).toEqual([]);
  await page.route('**/api/agentic/commercial/executions', (route) =>
    route.fulfill({ status: 503, json: { error: 'EXECUTION_UNAVAILABLE' } }),
  );
  const pending = page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/commercial/executions'));
  await button(page, 'Iniciar trabalho').click();
  const body = (await pending).postDataJSON();
  expect(body.conversationId).toBeUndefined();
  expect(body.context.text).toBe('Outro pedido');
  await expect(page.getByLabel('Pedido ao agente')).toHaveValue('Outro pedido');
  expect(posts).toHaveLength(1);
});

test('indisponibilidade inicial permite recarregar a Mesa sem iniciar trabalho', async ({ page }) => {
  await page.route('**/api/agentic/actions', (route) =>
    route.fulfill({ status: 503, json: { error: 'EXECUTION_UNAVAILABLE' } }),
  );
  await page.goto('/entrar');
  await page.getByLabel('E-mail').fill('mesa@forgelex.test');
  await page.getByRole('textbox', { name: 'Senha', exact: true }).fill('senha-sintetica');
  await button(page, 'Entrar').click();
  await expect(button(page, 'Recarregar Mesa')).toBeVisible();
  await page.unroute('**/api/agentic/actions');
  await button(page, 'Recarregar Mesa').click();
  await expect(page.getByLabel('Pedido ao agente')).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('painéis responsivos, teclado e acessibilidade', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page);
  await createPiece(page);
  await button(page, 'Foco na peça').click();
  await expect(page.locator('.support')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.locator('.support')).toBeVisible();
  for (const width of [1440, 960, 768, 360]) {
    await page.setViewportSize({ width, height: 800 });
    if (width < 800) await page.locator('.mobilebar').getByText('Peça').click();
    await expect(field(page)).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    const scan = async () => {
      const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      expect
        .soft(
          result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
          String(width),
        )
        .toEqual([]);
    };
    await scan();
    if (width < 800) {
      for (const name of ['Trabalho', 'Agente']) {
        await page.locator('.mobilebar').getByText(name).click();
        await expect(field(page)).toBeHidden();
        await scan();
      }
    }
  }
});

test('ajuste contextual preserva a peça até a decisão expressa e cria outra versão', async ({ page }) => {
  await login(page);
  const headers = { authorization: 'Bearer phase7-e2e-access-token' };
  const base = 'http://127.0.0.1:3301/api/v2/matters';
  const matter = await (await page.request.post(base, { headers, data: { title: 'Relato do consumidor' } })).json();
  const { draft, version } = await (
    await page.request.post(base + '/' + matter.id + '/drafts', {
      headers,
      data: { title: 'Peça A', sections: [{ ordinal: 0, title: 'Fatos', content: 'Texto salvo de A.' }] },
    })
  ).json();
  const path = base + '/' + matter.id + '/drafts/' + draft.id;
  await page.goto(
    '/app/trabalho?' + new URLSearchParams({ matterId: matter.id, draftId: draft.id, versionId: version.id }),
  );
  await expect(field(page)).toHaveValue('Texto salvo de A.');
  await field(page).press('Home');
  for (let i = 0; i < 6; i++) await field(page).press('ArrowRight');
  for (let i = 0; i < 5; i++) await field(page).press('Shift+ArrowRight');
  await button(page, 'Ajustar trecho').click();
  await page.getByLabel('Pedido ao agente').fill('Corrigir apenas o trecho selecionado.');
  await button(page, 'Enviar pedido').click();
  await expect(dialog(page)).toContainText('salvo');
  const request = page.waitForRequest(
    (r) => r.method() === 'POST' && new URL(r.url()).pathname.endsWith('/executions'),
  );
  await button(page, 'Confirmar e enviar').click();
  expect((await request).postDataJSON().context).toMatchObject({
    proposeChanges: true,
    deskEdit: { versionId: version.id, start: 6, end: 11, before: 'salvo' },
  });
  await expect(button(page, 'Comparar sugestões')).toBeVisible({ timeout: 30000 });
  await button(page, 'Comparar sugestões').click();
  await expect(dialog(page).locator('ins')).toContainText('revisto');
  await button(page, 'Adiar').click();
  await expect(button(page, 'Aplicar e criar versão')).toBeDisabled();
  expect((await (await page.request.get(path, { headers })).json()).draft.currentVersionId).toBe(version.id);
  await button(page, 'Aceitar').click();
  await button(page, 'Aplicar e criar versão').click();
  await expect(button(page, 'v2')).toBeVisible();
  await expect(field(page)).toHaveValue('Texto revisto de A.');
});

test('conflito entre edições preserva o texto local e exige nova confirmação', async ({ page }) => {
  await login(page);
  const headers = { authorization: 'Bearer phase7-e2e-access-token' };
  const base = 'http://127.0.0.1:3301/api/v2/matters';
  const matter = await (await page.request.post(base, { headers, data: { title: 'Revisão simultânea' } })).json();
  const drafts = base + '/' + matter.id + '/drafts';
  const payload = (content: string) => ({ title: 'Contestação', sections: [{ ordinal: 0, title: 'Fatos', content }] });
  const { draft, version } = await (
    await page.request.post(drafts, { headers, data: payload('Texto original.') })
  ).json();
  const url = '/app/trabalho?' + new URLSearchParams({ matterId: matter.id, draftId: draft.id, versionId: version.id });
  await page.goto(url);
  await expect(field(page)).toHaveValue('Texto original.');
  await field(page).fill('Minha edição local.');
  const remote = await page.request.post(drafts + '/' + draft.id + '/versions', {
    headers,
    data: { ...payload('Texto da outra aba.'), baseVersionId: version.id, expectedCurrentVersionId: version.id },
  });
  expect(remote.ok()).toBeTruthy();
  await button(page, 'Salvar').click();
  await expect(button(page, 'Comparar com a versão atual')).toBeVisible();
  await expect(field(page)).toHaveValue('Minha edição local.');
  await button(page, 'Comparar com a versão atual').click();
  await expect(dialog(page).locator('del')).toContainText('Texto da outra aba.');
  await page.keyboard.press('Escape');
  await button(page, 'Salvar').click();
  await button(page, 'Salvar como nova versão').click();
  await expect(button(page, 'v3')).toBeVisible();
  await page.goto(url);
  await expect(field(page)).toHaveValue('Minha edição local.');
  await button(page, 'Usar versão aberta').click();
  await expect(page).not.toHaveURL(new RegExp(version.id));
});
