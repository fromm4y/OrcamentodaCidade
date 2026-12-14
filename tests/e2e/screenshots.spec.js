// Gera as imagens de cada tela em 1366×768 (docs/screenshots). Rodar: npm run screenshots
const { test, expect } = require('@playwright/test');
const path = require('path');
const { prepararCinco, investir } = require('./ajuda');

const PASTA = path.join(__dirname, '..', '..', 'docs', 'screenshots');
const foto = (page, nome) => page.screenshot({ path: path.join(PASTA, nome + '.png') });

test.describe('@screenshots', () => {
  test.describe.configure({ mode: 'serial' });

  test('propostas e Câmara Mirim', async ({ page }) => {
    await page.clock.install();
    await prepararCinco(page, { irPara: null });
    await page.getByRole('button', { name: '🏫 Turmas' }).click();
    await page.getByRole('button', { name: 'Renomear Turma 1' }).click();
    await page.getByLabel('Novo nome').fill('9º A manhã');
    await page.getByRole('button', { name: 'Salvar' }).click();
    await page.getByRole('button', { name: 'Fechar' }).click();
    await foto(page, '01-propostas');

    await page.getByRole('button', { name: /Começar a Câmara Mirim/ }).click();
    await page.getByRole('button', { name: 'Iniciar cronômetro' }).click();
    await page.clock.runFor(18000);
    await foto(page, '02-camara-cronometro');
    await page.clock.runFor(42500);
    await expect(page.locator('#camCard')).toHaveClass(/fim/);
    await foto(page, '03-camara-tempo-esgotado');
  });

  test('votação, desfazer, revelação e resultado', async ({ page }) => {
    await prepararCinco(page);
    await investir(page, 'Mobilidade', { 'Meio Ambiente': 4, 'Saúde': 3, 'Segurança': 2, 'Educação': 1 });
    await investir(page, 'Meio Ambiente', { 'Mobilidade': 2, 'Saúde': 6, 'Educação': 2 });
    await investir(page, 'Saúde', { 'Meio Ambiente': 5, 'Educação': 5 });
    await investir(page, 'Segurança', { 'Saúde': 4, 'Educação': 1 }, { confirmar: false });
    await page.waitForTimeout(800);
    await foto(page, '04-votacao-distribuindo');
    await page.getByRole('button', { name: 'Dar 1 moeda para Educação', exact: true }).click({ clickCount: 5 });
    await page.getByRole('button', { name: '✔ Confirmar investimento' }).click();
    await page.getByRole('button', { name: '↶ Desfazer: Segurança' }).click();
    await page.waitForTimeout(800);
    await foto(page, '05-votacao-depois-do-desfazer');
    await investir(page, 'Segurança', { 'Saúde': 7, 'Educação': 3 });
    await investir(page, 'Educação', { 'Saúde': 4, 'Meio Ambiente': 6 });
    await page.getByRole('button', { name: '🎉 Revelar resultado' }).click();
    await page.waitForTimeout(1300);
    await foto(page, '06-revelacao-suspense');
    await expect(page.getByRole('dialog', { name: 'Saúde' })).toBeVisible({ timeout: 6000 });
    await page.waitForTimeout(900);
    await foto(page, '07-revelacao-vencedor');
    await page.getByRole('button', { name: 'Ver resultado completo' }).click();
    await page.waitForTimeout(300);
    await foto(page, '08-resultado-transparencia');
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: '🖼️ Baixar imagem (PNG)' }).click()]);
    await download.saveAs(path.join(PASTA, '10-imagem-exportada.png'));
  });

  test('empate e turmas', async ({ page }) => {
    await prepararCinco(page);
    await investir(page, 'Mobilidade', { 'Saúde': 5, 'Meio Ambiente': 5 });
    await investir(page, 'Meio Ambiente', { 'Saúde': 5, 'Educação': 5 });
    await investir(page, 'Saúde', { 'Meio Ambiente': 5, 'Segurança': 5 });
    await investir(page, 'Segurança', { 'Saúde': 5, 'Meio Ambiente': 5 });
    await investir(page, 'Educação', { 'Mobilidade': 10 });
    await page.getByRole('button', { name: '🎉 Revelar resultado' }).click();
    await expect(page.getByRole('dialog', { name: 'Empate! 🤝' })).toBeVisible({ timeout: 6000 });
    await page.waitForTimeout(900);
    await foto(page, '09-empate-compartilhado');
    await page.getByRole('button', { name: 'Ver resultado completo' }).click();

    for (const nome of ['9º B tarde', '9º C manhã', '9º D tarde']) {
      await page.getByRole('button', { name: '🏫 Turmas' }).click();
      await page.getByLabel('Nova turma', { exact: true }).fill(nome);
      await page.getByRole('button', { name: 'Criar' }).click();
    }
    await page.getByRole('button', { name: '🏫 Turmas' }).click();
    await foto(page, '11-turmas');
  });
});
