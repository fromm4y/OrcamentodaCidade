/* Navegação entre etapas, topo (turma, som, tela cheia) e gerenciamento de turmas. */
(function (OC) {
  'use strict';
  const { $, $$, el } = OC;
  OC.telas = OC.telas || {};
  const FASES = ['setup', 'camara', 'vote', 'result'];

  /* ---------- Etapas ---------- */
  async function ir(fase, opts = {}) {
    const t = OC.turma();
    if (fase !== 'setup' && OC.valida().length < 2) {
      await OC.avisar('Faltam secretarias', 'Cadastre pelo menos 2 secretarias com nome antes de continuar.');
      return mostrar('setup');
    }
    if (fase === 'result' && !OC.temVotos()) {
      await OC.avisar('Ainda sem investimentos', 'Nenhuma secretaria investiu ainda. Faça a votação primeiro!');
      return;
    }
    if (t.fase === 'setup' && fase !== 'setup') OC.telas.setup.limparVazias();
    t.fase = fase;
    OC.salvar();
    mostrar(fase, opts);
  }

  let faseVisivel = null;
  function mostrar(fase, opts = {}) {
    if (faseVisivel && faseVisivel !== fase && OC.telas[faseVisivel] && OC.telas[faseVisivel].sair) OC.telas[faseVisivel].sair();
    faseVisivel = fase;
    for (const f of FASES) $('#' + f).classList.toggle('hide', f !== fase);
    $$('.passos button').forEach(b => {
      const ativo = b.dataset.fase === fase;
      b.classList.toggle('ativo', ativo);
      if (ativo) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    OC.telas[fase].render(opts);
    if (!opts.semFoco) {
      const h = $('#' + fase + ' h2');
      if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    }
    window.scrollTo(0, 0);
  }

  $$('.passos button').forEach(b => b.addEventListener('click', () => ir(b.dataset.fase)));

  /* ---------- Topo ---------- */
  function renderTurmaSel() {
    const s = $('#turmaSel');
    s.replaceChildren(...OC.listaTurmas().map(t => el('option', { value: t.id, text: t.nome })));
    s.value = OC.DB.atual;
  }
  $('#turmaSel').addEventListener('change', e => trocarTurma(e.target.value));

  function trocarTurma(id) {
    if (!OC.DB.turmas[id]) return;
    const tela = OC.telas[faseVisivel];
    if (tela && tela.sair) tela.sair();
    faseVisivel = null;
    OC.DB.atual = id;
    OC.salvar();
    renderTurmaSel();
    mostrar(OC.turma().fase);
    OC.toast(OC.rotuloTurma(OC.turma().nome, true) + ' aberta.');
  }

  function renderSom() {
    const on = !!OC.DB.prefs.som;
    const b = $('#btnSom');
    b.textContent = on ? '🔊 Som ligado' : '🔇 Som desligado';
    b.setAttribute('aria-pressed', String(on));
  }
  $('#btnSom').addEventListener('click', () => {
    OC.DB.prefs.som = !OC.DB.prefs.som;
    OC.salvar();
    renderSom();
    OC.som('confirmar');
  });

  const telaCheia = () => document.fullscreenElement || document.webkitFullscreenElement;
  function renderTela() {
    $('#btnTela').textContent = telaCheia() ? '⛶ Sair da tela cheia' : '⛶ Tela cheia';
    document.documentElement.classList.toggle('projetor', !!telaCheia());
  }
  $('#btnTela').addEventListener('click', () => {
    const d = document.documentElement;
    try {
      if (telaCheia()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else (d.requestFullscreen || d.webkitRequestFullscreen).call(d);
    } catch (e) { OC.toast('Use a tecla F11 para tela cheia.'); }
  });
  document.addEventListener('fullscreenchange', renderTela);
  document.addEventListener('webkitfullscreenchange', renderTela);

  OC.aoMudarSalvamento = ok => $('#avisoSalvar').classList.toggle('hide', ok);

  /* ---------- Turmas ---------- */
  const dlgT = $('#dlgTurmas');
  function resumoTurma(t) {
    const nVot = Object.keys(t.votos).length;
    const nSec = OC.valida(t).length;
    if (t.fase === 'result') return 'Resultado revelado';
    if (nVot) return nVot + ' de ' + nSec + ' secretarias já investiram';
    return OC.plural(nSec, 'secretaria', 'secretarias') + ' · sem votos';
  }

  function renderTurmas() {
    const ul = $('#listaTurmas');
    ul.replaceChildren(...OC.listaTurmas().map(t => {
      const atual = t.id === OC.DB.atual;
      return el('li', { class: atual ? 'atual' : '' },
        el('div', { class: 'turma-info' },
          el('b', { text: t.nome + (atual ? ' (aberta)' : '') }),
          el('small', { class: 'muted', text: resumoTurma(t) })),
        el('div', { class: 'turma-acoes' },
          atual ? null : el('button', { class: 'btn mini main', type: 'button', text: 'Abrir', onclick: () => { dlgT.close(); trocarTurma(t.id); } }),
          el('button', { class: 'btn mini', type: 'button', text: 'Renomear', 'aria-label': 'Renomear ' + t.nome, onclick: async () => {
            const n = await OC.perguntar('Renomear turma', 'Novo nome', t.nome);
            if (n) { t.nome = n.slice(0, 40); OC.salvar(); renderTurmas(); renderTurmaSel(); if (atual) OC.telas[faseVisivel].render({}); }
          } }),
          el('button', { class: 'btn mini', type: 'button', text: 'Limpar votos', 'aria-label': 'Limpar votos de ' + t.nome, disabled: !Object.keys(t.votos).length && t.fase === 'setup', onclick: async () => {
            const ok = await OC.confirmar({ titulo: 'Limpar votos de ' + t.nome + '?', texto: 'Os investimentos e o resultado somem. As secretarias e os projetos continuam.', ok: 'Limpar votos', perigo: true });
            if (ok) { OC.limparVotos(t); renderTurmas(); if (atual) mostrar('setup', { semFoco: true }); OC.toast('Votos de ' + t.nome + ' apagados.'); }
          } }),
          el('button', { class: 'btn mini perigo', type: 'button', text: 'Apagar', 'aria-label': 'Apagar turma ' + t.nome, onclick: async () => {
            const ok = await OC.confirmar({ titulo: 'Apagar a turma ' + t.nome + '?', texto: 'Secretarias, projetos e resultados desta turma serão apagados deste computador. Não dá para desfazer.', ok: 'Apagar turma', perigo: true });
            if (ok) { OC.apagarTurma(t.id); renderTurmas(); renderTurmaSel(); mostrar(OC.turma().fase, { semFoco: true }); }
          } })
        ));
    }));
  }

  $('#btnTurmas').addEventListener('click', () => { renderTurmas(); $('#novaNome').value = ''; dlgT.showModal(); });
  $('#fecharTurmas').addEventListener('click', () => dlgT.close());
  $('#criarTurma').addEventListener('click', () => {
    const inp = $('#novaNome');
    const nome = inp.value.trim().slice(0, 40);
    if (!nome) { inp.focus(); OC.toast('Escreva o nome da turma.'); return; }
    if (OC.listaTurmas().some(t => OC.norm(t.nome) === OC.norm(nome))) { inp.focus(); OC.toast('Já existe uma turma com esse nome.'); return; }
    OC.criarTurma(nome, $('#novaModo').value);
    dlgT.close();
    renderTurmaSel();
    mostrar('setup');
    OC.toast(OC.rotuloTurma(nome, true) + ' criada.');
  });
  $('#novaNome').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#criarTurma').click(); } });
  $('#apagarTudo').addEventListener('click', async () => {
    dlgT.close();
    const ok = await OC.confirmar({ titulo: 'Apagar TODAS as turmas?', texto: 'Tudo o que foi salvo neste computador some: turmas, secretarias, projetos e resultados. Baixe as imagens dos resultados antes, se quiser guardar.', ok: 'Apagar tudo', perigo: true });
    if (ok) { OC.apagarTudo(); renderTurmaSel(); mostrar('setup'); OC.toast('Tudo apagado. Começando do zero.'); }
  });

  /* ---------- Início ---------- */
  OC.ir = ir;
  OC.mostrar = mostrar;
  OC.renderTurmaSel = renderTurmaSel;
  renderTurmaSel();
  renderSom();
  renderTela();
  OC.salvar();
  mostrar(OC.turma().fase, { semFoco: true });
})(window.OC);
