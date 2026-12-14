// Fluxo principal da aula: 5 secretarias votam, uma corrige o voto com "Desfazer" e o vencedor é revelado.
const { test, expect } = require('@playwright/test');
const { prepararCinco, investir, placar } = require('./ajuda');

test('votação completa com 5 secretarias, um desfazer e a revelação', async ({ page }) => {
  const erros = [];
  page.on('pageerror', e => erros.push(e.message));
  await prepararCinco(page);

  await expect(page.getByText('0 de 5 já investiram')).toBeVisible();

  await investir(page, 'Mobilidade', { 'Meio Ambiente': 4, 'Saúde': 3, 'Segurança': 2, 'Educação': 1 });
  await investir(page, 'Meio Ambiente', { 'Mobilidade': 2, 'Saúde': 6, 'Educação': 2 });

  // Não dá para investir em si mesma nem confirmar com moedas sobrando.
  await page.getByRole('button', { name: 'Saúde, investir agora' }).click();
  await expect(page.getByRole('button', { name: 'Dar 1 moeda para Saúde' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Dar 1 moeda para Educação', exact: true }).click();
  await expect(page.locator('#confirm')).toBeDisabled();
  await expect(page.locator('#confirm')).toHaveText('Faltam 9 moedas');
  await page.getByRole('button', { name: 'Cancelar' }).click();

  await investir(page, 'Saúde', { 'Meio Ambiente': 5, 'Educação': 5 });

  // Erro de clique: Segurança deu tudo para Educação sem querer…
  await investir(page, 'Segurança', { 'Educação': 10 });
  expect((await placar(page))['Educação']).toBe(1 + 2 + 5 + 10);
  // …e a professora desfaz.
  await page.getByRole('button', { name: '↶ Desfazer: Segurança' }).click();
  await expect(page.getByRole('status')).toContainText('Investimento de Segurança desfeito');
  await expect(page.getByRole('button', { name: 'Segurança, investir agora' })).toBeEnabled();
  expect((await placar(page))['Educação']).toBe(1 + 2 + 5);
  await expect(page.getByText('3 de 5 já investiram')).toBeVisible();

  // Agora o voto certo.
  await investir(page, 'Segurança', { 'Saúde': 7, 'Educação': 3 });
  await investir(page, 'Educação', { 'Saúde': 4, 'Meio Ambiente': 6 });

  expect(await placar(page)).toEqual({ 'Saúde': 20, 'Meio Ambiente': 15, 'Educação': 11, 'Mobilidade': 2, 'Segurança': 2 });
  await expect(page.getByText('5 de 5 já investiram')).toBeVisible();

  // O estado sobrevive a um recarregamento (ex.: alguém fechou a aba sem querer).
  await page.reload();
  expect(await placar(page)).toEqual({ 'Saúde': 20, 'Meio Ambiente': 15, 'Educação': 11, 'Mobilidade': 2, 'Segurança': 2 });

  // Revelação
  await page.getByRole('button', { name: '🎉 Revelar resultado' }).click();
  const revela = page.getByRole('dialog', { name: 'Saúde' });
  await expect(revela).toBeVisible({ timeout: 6000 });
  await expect(revela).toContainText('Projeto vencedor da Turma 1');
  await expect(revela).toContainText('Campanha nas redes sobre vacinação');
  await expect(revela).toContainText('20 moedas · investimento de 4 secretarias');
  await expect(page.locator('#confete i').first()).toBeAttached();
  await page.getByRole('button', { name: 'Ver resultado completo' }).click();
  await expect(revela).toBeHidden();

  // Ranking final e transparência
  await expect(page.locator('#resRegra')).toContainText('Saúde venceu com 20 moedas, vindas de 4 secretarias');
  await expect(page.locator('#resRank li').first()).toContainText('Saúde');
  const matriz = page.locator('#matriz');
  const linhaSeg = matriz.locator('tbody tr', { has: page.locator('th', { hasText: 'Segurança' }) });
  await expect(linhaSeg.locator('td')).toHaveText(['0', '0', '7', '—', '3']);
  await expect(matriz.locator('tfoot tr').first().locator('td')).toHaveText(['2', '15', '20', '2', '11']);

  // Exportar PNG
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: '🖼️ Baixar imagem (PNG)' }).click()]);
  expect(download.suggestedFilename()).toMatch(/^orcamento-da-cidade-turma-1-\d{4}-\d{2}-\d{2}\.png$/);

  expect(erros).toEqual([]);
});

test('revelar com secretarias faltando pede confirmação', async ({ page }) => {
  await prepararCinco(page);
  await investir(page, 'Saúde', { 'Educação': 10 });
  await page.getByRole('button', { name: '🎉 Revelar resultado' }).click();
  const dlg = page.getByRole('dialog', { name: 'Ainda faltam 4 secretarias' });
  await expect(dlg).toContainText('Mobilidade, Meio Ambiente, Segurança, Educação ainda não investiram');
  await dlg.getByRole('button', { name: 'Voltar e votar' }).click();
  await expect(page.locator('#vote')).toBeVisible();
});

test('placar escondido mantém o suspense até a revelação', async ({ page }) => {
  await prepararCinco(page);
  await page.getByRole('button', { name: '🙈 Esconder placar' }).click();
  await investir(page, 'Saúde', { 'Educação': 10 });
  await expect(page.locator('#bars')).toBeHidden();
  await expect(page.getByText('Placar escondido')).toBeVisible();
  await page.getByRole('button', { name: '👀 Mostrar placar' }).click();
  await expect(page.locator('#bars .bar')).toHaveCount(5);
});
