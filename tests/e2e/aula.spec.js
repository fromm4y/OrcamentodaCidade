// Câmara Mirim, várias turmas, configuração rápida e acessibilidade básica.
const { test, expect } = require('@playwright/test');
const { prepararCinco, investir } = require('./ajuda');

test('cronômetro da Câmara Mirim: conta, avisa no fim e passa para a próxima', async ({ page }) => {
  await page.clock.install();
  await prepararCinco(page, { irPara: 'camara' });
  await expect(page.locator('#camNome')).toHaveText('Mobilidade');
  await expect(page.getByRole('timer')).toHaveText('1:00');

  await page.getByRole('button', { name: 'Iniciar cronômetro' }).click();
  await page.clock.runFor(20000);
  await expect(page.getByRole('timer')).toHaveText('0:40');
  await page.getByRole('button', { name: 'Pausar cronômetro' }).click();
  await page.clock.runFor(10000);
  await expect(page.getByRole('timer')).toHaveText('0:40');
  await page.getByRole('button', { name: '＋15 s' }).click();
  await expect(page.getByRole('timer')).toHaveText('0:55');

  await page.getByRole('button', { name: 'Iniciar cronômetro' }).click();
  await page.clock.runFor(46000);
  await expect(page.locator('#camMsg')).toHaveText('Faltam 10 segundos.');
  await expect(page.locator('#camCard')).toHaveClass(/quase/);
  await page.clock.runFor(10000);
  await expect(page.getByRole('timer')).toHaveText('0:00');
  await expect(page.locator('#camMsg')).toHaveText('⏰ Tempo esgotado! Obrigado, Mobilidade.');
  await expect(page.locator('#camCard')).toHaveClass(/fim/);
  await expect(page.getByRole('button', { name: 'Mobilidade, já falou' })).toBeVisible();

  await page.getByRole('button', { name: 'Próxima ▶' }).click();
  await expect(page.locator('#camNome')).toHaveText('Meio Ambiente');
  await expect(page.getByRole('timer')).toHaveText('1:00');

  // Sortear mantém quem já falou no começo
  await page.getByRole('button', { name: '🎲 Sortear ordem' }).click();
  await expect(page.locator('#camOrdem li').first()).toContainText('Mobilidade');
  await expect(page.locator('#camOrdem li')).toHaveCount(5);
});

test('cada turma guarda seus próprios resultados', async ({ page }) => {
  await prepararCinco(page);
  await investir(page, 'Saúde', { 'Educação': 10 });

  await page.getByRole('button', { name: '🏫 Turmas' }).click();
  const dlg = page.getByRole('dialog', { name: 'Turmas' });
  await dlg.getByLabel('Nova turma', { exact: true }).fill('9º B tarde');
  await dlg.getByLabel('Como começar a nova turma').selectOption('nomes');
  await dlg.getByRole('button', { name: 'Criar' }).click();

  // Nova turma: mesmas secretarias, projetos em branco, sem votos.
  await expect(page.getByLabel('Turma atual')).toHaveValue(/.+/);
  await expect(page.locator('#turmaSel option:checked')).toHaveText('9º B tarde');
  await expect(page.locator('#rows .linha')).toHaveCount(5);
  await expect(page.getByLabel('Projeto da secretaria 1')).toHaveValue('');
  await page.getByRole('button', { name: 'Pular direto para a votação' }).click();
  await expect(page.getByText('0 de 5 já investiram')).toBeVisible();

  // Volta para a Turma 1: o voto continua lá, inclusive depois de recarregar.
  await page.getByLabel('Turma atual').selectOption({ label: 'Turma 1' });
  await expect(page.getByText('1 de 5 já investiram')).toBeVisible();
  await page.reload();
  await expect(page.getByText('1 de 5 já investiram')).toBeVisible();

  // Limpar votos pede confirmação.
  await page.getByRole('button', { name: '🏫 Turmas' }).click();
  await page.getByRole('button', { name: 'Limpar votos de Turma 1' }).click();
  await page.getByRole('dialog', { name: 'Limpar votos de Turma 1?' }).getByRole('button', { name: 'Limpar votos' }).click();
  await expect(page.getByRole('dialog', { name: 'Turmas' })).toContainText('5 secretarias · sem votos');
  await page.getByRole('button', { name: 'Fechar' }).click();
  await expect(page.locator('#setup')).toBeVisible();
  await page.getByRole('button', { name: 'Pular direto para a votação' }).click();
  await expect(page.getByText('0 de 5 já investiram')).toBeVisible();

  // Apagar turma
  await page.getByRole('button', { name: '🏫 Turmas' }).click();
  await page.getByRole('button', { name: 'Apagar turma 9º B tarde' }).click();
  await page.getByRole('dialog', { name: /Apagar a turma 9º B tarde/ }).getByRole('button', { name: 'Apagar turma' }).click();
  await expect(page.locator('#turmaSel option')).toHaveCount(1);
});

test('colar lista entende vários separadores e dá ícones automáticos', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '📋 Colar lista' }).click();
  await page.getByLabel(/Cole a lista/).fill('1. Saúde – Posto: atendimento à noite\n• Cultura | Sarau na praça\n\nObras; Calçadas acessíveis');
  await page.getByRole('button', { name: 'Substituir a lista' }).click();
  await expect(page.locator('#rows .linha')).toHaveCount(3);
  await expect(page.getByLabel('Nome da secretaria 1')).toHaveValue('Saúde');
  await expect(page.getByLabel('Projeto da secretaria 1')).toHaveValue('Posto: atendimento à noite');
  await expect(page.getByLabel('Nome da secretaria 2')).toHaveValue('Cultura');
  await expect(page.getByLabel('Projeto da secretaria 3')).toHaveValue('Calçadas acessíveis');
  await expect(page.locator('#rows .ico')).toHaveText(['🏥', '🎭', '🏗️']);
});

test('moedas configuráveis e travadas depois que a votação começa', async ({ page }) => {
  await prepararCinco(page, { irPara: null });
  await page.getByLabel('Moedas por secretaria').fill('6');
  await page.getByLabel('Moedas por secretaria').blur();
  await page.getByRole('button', { name: 'Pular direto para a votação' }).click();
  await investir(page, 'Saúde', { 'Educação': 6 });
  await page.getByRole('button', { name: /Propostas/ }).click();
  await expect(page.getByLabel('Moedas por secretaria')).toBeDisabled();
  await expect(page.getByText('Para mudar, limpe os votos da turma.')).toBeVisible();
});

test('som começa desligado e pode ser ligado', async ({ page }) => {
  await page.goto('/');
  const som = page.getByRole('button', { name: /Som/ });
  await expect(som).toHaveAttribute('aria-pressed', 'false');
  await som.click();
  await expect(som).toHaveAttribute('aria-pressed', 'true');
  await expect(som).toHaveText('🔊 Som ligado');
});

test('dá para votar só com o teclado', async ({ page }) => {
  await prepararCinco(page);
  await page.getByRole('button', { name: 'Mobilidade, investir agora' }).focus();
  await page.keyboard.press('Enter');
  // Foco vai direto para o primeiro "+"
  await expect(page.getByRole('button', { name: 'Dar 1 moeda para Meio Ambiente', exact: true })).toBeFocused();
  for (let i = 0; i < 10; i++) await page.keyboard.press('Enter');
  // Ao acabar as moedas o "+" desabilita e o foco não se perde
  await expect(page.locator(':focus')).toBeVisible();
  await page.getByRole('button', { name: '✔ Confirmar investimento' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Mobilidade, já investiu' })).toBeVisible();
});
