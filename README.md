# Orçamento da Cidade 🏛️🪙

Votação de orçamento participativo para a aula de problemas sociais da cidade (BNCC **EF09CO06**), feita para rodar **num único computador projetado na TV**.

Cada grupo é uma **secretaria** da cidade, defende um projeto na **Câmara Mirim** e depois distribui suas moedas entre as propostas **das outras** secretarias. O ranking cresce ao vivo e, no fim, o site revela o projeto vencedor.

- Site estático: `index.html` + `css/` + `js/` + `fonts/`. Sem build, sem backend, sem login.
- Tudo fica salvo **só neste navegador** (localStorage), separado por turma.
- **Nenhum dado de aluno**: só nomes de turmas, secretarias e projetos.

![Votação ao vivo](docs/screenshots/04-votacao-distribuindo.png)

---

## Roteiro de aula

| Etapa | O que fazer | Dica |
|---|---|---|
| **Antes da aula** | Abra o site, clique em **🏫 Turmas** e crie a turma (ex.: `9º A manhã`). Use “Copiar só as secretarias” para reaproveitar os nomes de outra turma. | Dá para cadastrar as 18 turmas de uma vez, antes da semana começar. |
| **1. Propostas** | Digite as secretarias e os projetos, ou clique em **📋 Colar lista** e cole uma por linha: `Saúde - Campanha de vacinação`. | Ícone e cor aparecem sozinhos para Mobilidade, Saúde, Meio Ambiente, Segurança, Educação e outras. |
| **2. Câmara Mirim** | Clique em **⛶ Tela cheia**. Cada secretaria tem **1 minuto** (dá para mudar). Use **▶ Iniciar**, **＋15 s** e **Próxima ▶**. | **🎲 Sortear ordem** evita a briga por quem fala primeiro. Aos 10 s o relógio fica amarelo; no fim, vermelho. |
| **3. Votação** | Clique na secretaria que vai investir, distribua as moedas com **+** e **−** e confirme. | Errou? **↶ Desfazer** devolve as moedas do último investimento. **🙈 Esconder placar** guarda a surpresa para o final. |
| **4. Resultado** | **🎉 Revelar resultado**: contagem 3, 2, 1, vencedor e confete. Depois, **Ver resultado completo**. | A tabela **Quem investiu em quem** abre a conversa sobre os critérios de voto. |
| **Registro** | **🖼️ Baixar imagem (PNG)** ou **🖨️ Imprimir** (dá para “Salvar como PDF”). | A imagem sai com a turma e a data. |

### Regra de desempate

1. Vence quem recebeu **mais moedas**.
2. Se empatar, vence quem recebeu investimento de **mais secretarias** (apoio mais espalhado).
3. Se ainda empatar: **vitória compartilhada**, com uma tela própria. Sugestão: uma rodada rápida de braço erguido, ou unir os projetos.

O site sempre explica, em linguagem simples, como o resultado foi decidido.

### Som

Começa **desligado**. O botão **🔇 / 🔊** no topo liga moedas, bipe do cronômetro e fanfarra. O som é gerado pelo navegador, sem arquivos para baixar.

### Se algo der errado

- **Fechou a aba sem querer?** Abra de novo: tudo continua salvo.
- **Faixa vermelha “não está deixando salvar”?** O navegador está em modo anônimo ou bloqueando o armazenamento. A votação funciona, mas some se fechar a aba.
- **Recomeçar a turma:** 🏫 Turmas → **Limpar votos** (mantém secretarias e projetos).
- **Trocar de computador:** os dados ficam no computador onde foram criados. Baixe o PNG antes de trocar.

---

## Acessibilidade e desempenho

- Contraste **WCAG AA** verificado com axe em todas as etapas; foco do teclado bem visível; botões principais grandes (44 a 56 px de altura).
- Respeita **prefers-reduced-motion**: sem confete, sem contagem e sem animações.
- Layout pensado para **1366×768**, já que a votação cabe inteira na tela mesmo com a barra do navegador visível.
- Fontes hospedadas no próprio site (funcionam mesmo se a rede da escola bloquear o Google Fonts). Sem bibliotecas externas.

## Testes (para quem mexe no código)

```bash
cd tests
npm install
npm test               # votação completa, desfazer, empates, turmas, cronômetro, teclado e axe
npm run screenshots    # gera docs/screenshots em 1366x768
```

A pasta `tests/` e as imagens em `docs/` não vão para a Vercel (`.vercelignore`).

## Estrutura

```
index.html        marcação das 4 etapas e diálogos
css/style.css     visual, modo projetor e impressão
js/util.js        atalhos de DOM, diálogos e avisos
js/store.js       dados por turma, contagem e regra de desempate
js/temas.js       ícone e cor por secretaria
js/som.js         efeitos sonoros (Web Audio)
js/propostas.js   etapa 1      js/camara.js     etapa 2
js/votacao.js     etapa 3      js/resultado.js  etapa 4
js/exportar.js    imagem PNG   js/app.js        navegação e turmas
```
