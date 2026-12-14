// Testes de ponta a ponta. Rodar dentro da pasta tests/:  npm install && npm test
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './e2e',
  timeout: 60000,
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4174',
    viewport: { width: 1366, height: 768 }, // projetor comum nas escolas
    locale: 'pt-BR',
    acceptDownloads: true
  },
  webServer: {
    command: 'npx http-server .. -p 4174 -s -c-1',
    url: 'http://127.0.0.1:4174',
    reuseExistingServer: true
  }
});
