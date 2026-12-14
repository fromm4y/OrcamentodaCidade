// Verificação automática (axe) de contraste AA, rótulos e estrutura em cada etapa.
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const { prepararCinco, investir } = require('./ajuda');

test.use({ reducedMotion: 'reduce' });

async function semViolacoes(page, tela) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const resumo = r.violations.map(v => `${tela}: ${v.id} (${v.nodes.length}) ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')}`);
  expect(resumo).toEqual([]);
}

test('todas as etapas passam no axe (WCAG 2.1 AA)', async ({ page }) => {
  await prepararCinco(page, { irPara: null });
  await semViolacoes(page, 'propostas');
  await page.getByRole('button', { name: /Começar a Câmara Mirim/ }).click();
  await semViolacoes(page, 'camara');
  await page.getByRole('button', { name: 'Ir para a votação →' }).click();
  await investir(page, 'Mobilidade', { 'Saúde': 6, 'Educação': 4 });
  await investir(page, 'Saúde', { 'Educação': 3 }, { confirmar: false });
  await semViolacoes(page, 'votacao');
  await page.getByRole('button', { name: 'Cancelar' }).click();
  await page.getByRole('button', { name: '🎉 Revelar resultado' }).click();
  await page.getByRole('button', { name: 'Revelar mesmo assim' }).click();
  await expect(page.getByRole('button', { name: 'Ver resultado completo' })).toBeVisible();
  await semViolacoes(page, 'revelacao');
  await page.getByRole('button', { name: 'Ver resultado completo' }).click();
  await semViolacoes(page, 'resultado');
  await page.getByRole('button', { name: '🏫 Turmas' }).click();
  await semViolacoes(page, 'turmas');
});
