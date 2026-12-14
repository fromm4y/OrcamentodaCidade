// Regra de desempate: 1º moedas → 2º nº de secretarias que investiram → 3º vitória compartilhada.
const { test, expect } = require('@playwright/test');
const { prepararCinco, investir, placar } = require('./ajuda');

test.use({ reducedMotion: 'reduce' }); // revelação imediata, sem contagem nem confete

test('empate em moedas é decidido por quem recebeu de mais secretarias', async ({ page }) => {
  await prepararCinco(page);
  await investir(page, 'Mobilidade', { 'Saúde': 5, 'Meio Ambiente': 5 });
  await investir(page, 'Meio Ambiente', { 'Saúde': 10 });
  await investir(page, 'Saúde', { 'Meio Ambiente': 5, 'Educação': 5 });
  await investir(page, 'Segurança', { 'Meio Ambiente': 5, 'Educação': 5 });
  await investir(page, 'Educação', { 'Mobilidade': 10 });

  const p = await placar(page);
  expect(p['Saúde']).toBe(15);
  expect(p['Meio Ambiente']).toBe(15);
  // No ranking ao vivo, quem tem mais apoios já aparece na frente.
  await expect(page.locator('#bars .bar').first()).toContainText('Meio Ambiente');

  await page.getByRole('button', { name: '🎉 Revelar resultado' }).click();
  const revela = page.getByRole('dialog', { name: 'Meio Ambiente' });
  await expect(revela).toBeVisible();
  await expect(revela).toContainText('Teve empate em moedas com Saúde');
  await expect(page.locator('#confete i')).toHaveCount(0); // movimento reduzido: sem confete
  await page.getByRole('button', { name: 'Ver resultado completo' }).click();
  await expect(page.locator('#resRegra')).toContainText('Empate em 15 moedas entre Meio Ambiente e Saúde. Pelo desempate, venceu Meio Ambiente, que recebeu investimento de 3 secretarias (Saúde: 2)');
});

test('empate total mostra a tela de vitória compartilhada', async ({ page }) => {
  await prepararCinco(page);
  await investir(page, 'Mobilidade', { 'Saúde': 5, 'Meio Ambiente': 5 });
  await investir(page, 'Meio Ambiente', { 'Saúde': 5, 'Educação': 5 });
  await investir(page, 'Saúde', { 'Meio Ambiente': 5, 'Segurança': 5 });
  await investir(page, 'Segurança', { 'Saúde': 5, 'Meio Ambiente': 5 });
  await investir(page, 'Educação', { 'Mobilidade': 10 });

  await page.getByRole('button', { name: '🎉 Revelar resultado' }).click();
  const revela = page.getByRole('dialog', { name: 'Empate! 🤝' });
  await expect(revela).toBeVisible();
  await expect(revela.locator('.rev-empate li')).toHaveCount(2);
  await expect(revela).toContainText('Saúde');
  await expect(revela).toContainText('Meio Ambiente');
  await expect(revela).toContainText('Cada uma recebeu 15 moedas, vindas de 3 secretarias');
  await expect(revela).toContainText('rodada rápida de braço erguido');
  await page.keyboard.press('Escape');
  await expect(revela).toBeHidden();
  await expect(page.locator('#resRegra')).toContainText('Empate total: Meio Ambiente e Saúde');
  await expect(page.locator('#resRank li.venc')).toHaveCount(2);
  await expect(page.locator('#resRank .r-pos').nth(0)).toHaveText('🥇');
  await expect(page.locator('#resRank .r-pos').nth(1)).toHaveText('🥇');
});
