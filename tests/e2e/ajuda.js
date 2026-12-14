// Funções de apoio para os testes: conduzem a aula como a professora faria, pelos botões.
const { expect } = require('@playwright/test');

const CINCO = ['Mobilidade', 'Meio Ambiente', 'Saúde', 'Segurança', 'Educação'];

/** Abre o site limpo, cola a lista de 5 secretarias e vai direto para a votação. */
async function prepararCinco(page, { irPara = 'vote' } = {}) {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('button', { name: '📋 Colar lista' }).click();
  await page.getByLabel(/Cole a lista/).fill([
    'Mobilidade - Aplicativo com horário real dos ônibus',
    'Meio Ambiente - Mapa colaborativo de descarte de lixo',
    'Saúde: Campanha nas redes sobre vacinação',
    'Segurança - Iluminação nas ruas perto da escola',
    'Educação\tBiblioteca comunitária com Wi-Fi'
  ].join('\n'));
  await page.getByRole('button', { name: 'Substituir a lista' }).click();
  await expect(page.locator('#rows .linha')).toHaveCount(5);
  if (irPara === 'vote') await page.getByRole('button', { name: 'Pular direto para a votação' }).click();
  if (irPara === 'camara') await page.getByRole('button', { name: /Começar a Câmara Mirim/ }).click();
}

/** Uma secretaria distribui as moedas: investir(page, 'Saúde', { 'Educação': 6, 'Mobilidade': 4 }). */
async function investir(page, quem, mapa, { confirmar = true } = {}) {
  await page.getByRole('button', { name: quem + ', investir agora' }).click();
  for (const [para, n] of Object.entries(mapa)) {
    const mais = page.getByRole('button', { name: 'Dar 1 moeda para ' + para, exact: true });
    for (let i = 0; i < n; i++) await mais.click();
  }
  if (confirmar) {
    await page.getByRole('button', { name: '✔ Confirmar investimento' }).click();
    await expect(page.getByRole('button', { name: quem + ', já investiu' })).toBeVisible();
  }
}

/** Lê o ranking ao vivo como { nome: moedas }. */
async function placar(page) {
  return page.locator('#bars .bar').evaluateAll(bars => Object.fromEntries(bars.map(b => [
    b.querySelector('.nm b').textContent.replace(' 👑', ''), Number(b.querySelector('.val b').textContent)
  ])));
}

module.exports = { CINCO, prepararCinco, investir, placar };
