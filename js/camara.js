/* Etapa 2: Câmara Mirim. Chama cada secretaria para defender a proposta, com cronômetro. */
(function (OC) {
  'use strict';
  const { $, el } = OC;
  OC.telas = OC.telas || {};

  let idx = null;        // posição na ordem de fala
  let restanteMs = 0;
  let fimEm = 0;
  let rodando = false;
  let encerrado = false;
  let ultimoSeg = null;
  let intervalo = null;
  let turmaId = null;

  /** Garante que a ordem salva tem todas as secretarias válidas (e só elas). */
  function ordem() {
    const t = OC.turma();
    const ids = OC.valida().map(p => p.id);
    t.ordem = t.ordem.filter(id => ids.includes(id)).concat(ids.filter(id => !t.ordem.includes(id)));
    return t.ordem;
  }

  const totalMs = () => OC.turma().tempo * 1000;
  const fmt = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  function render() {
    const o = ordem();
    const t = OC.turma();
    OC.salvar();
    if (idx == null || idx >= o.length || turmaId !== t.id) {
      turmaId = t.id;
      idx = o.findIndex(id => !t.falou.includes(id));
      if (idx < 0) idx = 0;
    }
    zerar(); // ao (re)entrar na tela o relógio começa cheio, já com o tempo configurado
    renderOrdem();
    renderOrador();
    renderRelogio();
  }

  function renderOrdem() {
    const t = OC.turma();
    const o = ordem();
    $('#camOrdem').replaceChildren(...o.map((id, i) => {
      const p = t.props.find(x => x.id === id);
      const tema = OC.temaDe(p.s, t.props.indexOf(p));
      const falou = t.falou.includes(id);
      const atual = i === idx;
      return el('li', { class: (atual ? 'atual ' : '') + (falou ? 'falou' : '') },
        el('button', { type: 'button', 'aria-current': atual ? 'true' : null, 'aria-label': p.s + (falou ? ', já falou' : '') + (atual ? ', falando agora' : ''), onclick: () => irPara(i) },
          el('span', { class: 'ico', style: { background: tema.cor }, 'aria-hidden': 'true', text: tema.icone }),
          el('span', { class: 'cam-o-nm', text: p.s }),
          el('span', { class: 'cam-o-st', 'aria-hidden': 'true', text: falou ? '✓' : (atual ? '🎤' : '') })));
    }));
  }

  function renderOrador() {
    const t = OC.turma();
    const o = ordem();
    const p = t.props.find(x => x.id === o[idx]);
    if (!p) return;
    const tema = OC.temaDe(p.s, t.props.indexOf(p));
    $('#camRot').textContent = 'Secretaria ' + (idx + 1) + ' de ' + o.length + ' · agora defende sua proposta';
    $('#camIco').textContent = tema.icone;
    $('#camIco').style.background = tema.cor;
    $('#camNome').textContent = p.s;
    $('#camProj').textContent = p.p || 'Projeto ainda sem nome';
    $('#camCard').style.setProperty('--cor', tema.cor);
    $('#camAnt').disabled = idx === 0;
    const ultimo = idx === o.length - 1;
    $('#camProx').textContent = ultimo ? 'Concluir ✔' : 'Próxima ▶';
  }

  function renderRelogio() {
    $('#relogio').textContent = fmt(restanteMs);
    $('#camBarra').style.width = Math.max(0, Math.min(100, restanteMs / totalMs() * 100)) + '%';
    const card = $('#camCard');
    card.classList.toggle('quase', !encerrado && restanteMs <= 10000 && restanteMs > 0 && (rodando || restanteMs < totalMs()));
    card.classList.toggle('fim', encerrado);
    card.classList.toggle('rodando', rodando);
    const b = $('#camPlay');
    b.textContent = rodando ? '⏸ Pausar' : (encerrado ? '▶ De novo' : (restanteMs < totalMs() ? '▶ Continuar' : '▶ Iniciar'));
    b.setAttribute('aria-label', rodando ? 'Pausar cronômetro' : 'Iniciar cronômetro');
  }

  function zerar() {
    parar();
    restanteMs = totalMs();
    encerrado = false;
    ultimoSeg = null;
    $('#camMsg').textContent = '';
  }

  function iniciar() {
    if (encerrado) zerar();
    rodando = true;
    fimEm = Date.now() + restanteMs;
    clearInterval(intervalo);
    intervalo = setInterval(tique, 200);
    renderRelogio();
  }

  function parar() {
    if (rodando) restanteMs = Math.max(0, fimEm - Date.now());
    rodando = false;
    clearInterval(intervalo);
    intervalo = null;
  }

  function tique() {
    restanteMs = Math.max(0, fimEm - Date.now());
    const seg = Math.ceil(restanteMs / 1000);
    if (seg !== ultimoSeg) {
      if (seg === 10) { OC.som('aviso'); $('#camMsg').textContent = 'Faltam 10 segundos.'; }
      else if (seg > 0 && seg <= 5) OC.som('tique');
      ultimoSeg = seg;
    }
    if (restanteMs <= 0) {
      parar();
      encerrado = true;
      const t = OC.turma();
      const id = ordem()[idx];
      if (!t.falou.includes(id)) { t.falou.push(id); OC.salvar(); }
      OC.som('fim');
      $('#camMsg').textContent = '⏰ Tempo esgotado! Obrigado, ' + OC.nomeDe(id) + '.';
      renderOrdem();
    }
    renderRelogio();
  }

  function irPara(i) {
    idx = i;
    zerar();
    renderOrdem();
    renderOrador();
    renderRelogio();
  }

  function proxima() {
    const t = OC.turma();
    const o = ordem();
    const id = o[idx];
    if (!t.falou.includes(id)) { t.falou.push(id); OC.salvar(); }
    if (idx >= o.length - 1) { parar(); renderRelogio(); renderOrdem(); OC.ir('vote'); return; }
    irPara(idx + 1);
    $('#camPlay').focus();
  }

  async function sortear() {
    const t = OC.turma();
    const o = ordem();
    const ja = o.filter(id => t.falou.includes(id));
    const resto = o.filter(id => !t.falou.includes(id));
    for (let i = resto.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [resto[i], resto[j]] = [resto[j], resto[i]]; }
    t.ordem = ja.concat(resto);
    OC.salvar();
    OC.som('rufar');
    irPara(ja.length < t.ordem.length ? ja.length : 0);
    OC.toast(ja.length ? 'Ordem sorteada para quem ainda não falou.' : 'Ordem de fala sorteada! 🎲');
  }

  $('#camPlay').addEventListener('click', () => { if (rodando) { parar(); renderRelogio(); } else iniciar(); });
  $('#camReiniciar').addEventListener('click', () => { zerar(); renderRelogio(); });
  $('#camMais').addEventListener('click', () => {
    if (encerrado) { encerrado = false; restanteMs = 0; $('#camMsg').textContent = ''; }
    restanteMs += 15000;
    if (rodando) fimEm += 15000;
    ultimoSeg = null;
    renderRelogio();
  });
  $('#camAnt').addEventListener('click', () => { if (idx > 0) irPara(idx - 1); });
  $('#camProx').addEventListener('click', proxima);
  $('#camSortear').addEventListener('click', sortear);
  $('#camVotar').addEventListener('click', () => OC.ir('vote'));

  OC.telas.camara = { render, sair: () => { parar(); renderRelogio(); } };
})(window.OC);
