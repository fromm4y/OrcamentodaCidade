/* Etapa 3: cada secretaria distribui suas moedas; ranking ao vivo; desfazer. */
(function (OC) {
  'use strict';
  const { $, el } = OC;
  OC.telas = OC.telas || {};

  let cur = null;      // id de quem está investindo agora (não é salvo até confirmar)
  let alloc = {};      // moedas em distribuição: { idQuemRecebe: n }

  const restante = () => OC.turma().moedas - Object.values(alloc).reduce((a, b) => a + b, 0);

  function render() {
    renderBarras();
    renderQuem();
    renderDar();
    renderRodape();
  }

  /* ---------- Ranking (barras) com animação de troca de posição ---------- */
  function renderBarras() {
    const t = OC.turma();
    const B = $('#bars');
    $('#btnOculto').setAttribute('aria-pressed', String(t.oculto));
    $('#btnOculto').textContent = t.oculto ? '👀 Mostrar placar' : '🙈 Esconder placar';
    $('#ocultoMsg').classList.toggle('hide', !t.oculto);
    B.classList.toggle('hide', t.oculto);
    if (t.oculto) { B.replaceChildren(); return; }

    const r = OC.ranking();
    const topo = r.length ? r[0].moedas : 0;
    const max = Math.max(1, topo);
    const antes = {};
    for (const b of B.children) antes[b.dataset.id] = { y: b.getBoundingClientRect().top, w: b.querySelector('.fill').style.width };
    B.style.setProperty('--n', r.length);
    B.replaceChildren(...r.map((p, i) => {
      const lider = topo > 0 && p.moedas === topo;
      const fill = el('div', { class: 'fill', style: { background: p.tema.cor, width: (antes[p.id] && antes[p.id].w) || '0%' } });
      return el('div', { class: 'bar' + (lider ? ' lead' : ''), 'data-id': p.id },
        el('span', { class: 'pos', text: (i + 1) + 'º', 'aria-hidden': 'true' }),
        el('span', { class: 'ico', style: { background: p.tema.cor }, 'aria-hidden': 'true', text: p.tema.icone }),
        el('div', { class: 'nm' }, el('b', { text: p.s + (lider ? ' 👑' : '') }), el('small', { text: p.p })),
        el('div', { class: 'val' }, el('b', { text: String(p.moedas) }), el('small', { text: p.moedas === 1 ? 'moeda' : 'moedas' })),
        el('div', { class: 'track', role: 'img', 'aria-label': p.s + ': ' + OC.plural(p.moedas, 'moeda', 'moedas') + ', de ' + OC.plural(p.apoios, 'secretaria', 'secretarias') }, fill));
    }));
    const animar = !OC.prefersReducedMotion();
    requestAnimationFrame(() => {
      for (const b of B.children) {
        const p = r.find(x => x.id === b.dataset.id);
        const a = antes[b.dataset.id];
        if (animar && a) {
          const dy = a.y - b.getBoundingClientRect().top;
          if (dy) {
            b.style.transform = 'translateY(' + dy + 'px)';
            b.style.transition = 'none';
            requestAnimationFrame(() => { b.style.transition = ''; b.style.transform = ''; });
          }
        }
        b.querySelector('.fill').style.width = (p.moedas / max * 100) + '%';
      }
    });
  }

  /* ---------- Quem investe ---------- */
  function renderQuem() {
    const t = OC.turma();
    const W = $('#who');
    const props = OC.valida();
    W.replaceChildren(...props.map((p, i) => {
      const feito = !!t.votos[p.id];
      const tema = OC.temaDe(p.s, t.props.indexOf(p));
      return el('button', {
        class: 'btn chip' + (feito ? ' done' : '') + (cur === p.id ? ' cur' : ''),
        type: 'button', disabled: feito, 'data-id': p.id,
        'aria-pressed': String(cur === p.id),
        'aria-label': feito ? p.s + ', já investiu' : p.s + ', investir agora',
        onclick: () => comecar(p.id)
      }, el('span', { 'aria-hidden': 'true', text: feito ? '✓' : tema.icone }), ' ' + p.s);
    }));
    W.classList.toggle('hide', !!cur); // durante a distribuição, o foco é só nas moedas
    const n = Object.keys(t.votos).length;
    $('#progresso').textContent = n + ' de ' + props.length + ' já investiram';
  }

  function comecar(id) {
    cur = id;
    alloc = {};
    OC.valida().forEach(p => { if (p.id !== id) alloc[p.id] = 0; });
    renderQuem();
    renderDar();
    const primeiro = $('#giveRows .mais');
    if (primeiro) primeiro.focus();
  }

  /* ---------- Distribuição de moedas ---------- */
  function renderDar() {
    const t = OC.turma();
    const box = $('#give');
    box.classList.toggle('hide', !cur);
    if (!cur) return;
    const eu = t.props.find(p => p.id === cur);
    if (!eu) { cur = null; box.classList.add('hide'); return; }
    const tema = OC.temaDe(eu.s, t.props.indexOf(eu));
    $('#curIco').textContent = tema.icone;
    $('#curName').textContent = eu.s;
    $('#curMoedas').textContent = OC.plural(t.moedas, 'moeda', 'moedas');
    const resta = restante();

    const w = $('#wallet');
    w.replaceChildren(...Array.from({ length: t.moedas }, (_, k) => el('span', { class: 'c' + (k >= resta ? ' used' : '') })));
    $('#walletTxt').textContent = resta === 0 ? 'Todas as moedas distribuídas.' : 'Restam ' + OC.plural(resta, 'moeda', 'moedas') + '.';

    const G = $('#giveRows');
    const ae = document.activeElement;
    const focoAntes = ae && ae.dataset && ae.dataset.acao ? { acao: ae.dataset.acao, id: ae.dataset.id } : null;
    G.replaceChildren(...OC.valida().filter(p => p.id !== cur).map(p => {
      const tm = OC.temaDe(p.s, t.props.indexOf(p));
      const n = alloc[p.id] || 0;
      return el('div', { class: 'give' + (n ? ' tem' : '') },
        el('span', { class: 'ico', style: { background: tm.cor }, 'aria-hidden': 'true', text: tm.icone }),
        el('span', { class: 'give-nm', text: p.s }),
        el('button', { class: 'btn menos', type: 'button', text: '−', 'data-acao': 'menos', 'data-id': p.id, 'aria-label': 'Tirar 1 moeda de ' + p.s, disabled: n === 0, onclick: () => mudar(p.id, -1) }),
        el('span', { class: 'n', text: String(n), 'aria-label': n + ' para ' + p.s }),
        el('button', { class: 'btn mais', type: 'button', text: '+', 'data-acao': 'mais', 'data-id': p.id, 'aria-label': 'Dar 1 moeda para ' + p.s, disabled: resta === 0, onclick: () => mudar(p.id, 1) }));
    }));
    const c = $('#confirm');
    c.disabled = resta !== 0;
    c.textContent = resta === 0 ? '✔ Confirmar investimento' : 'Faltam ' + OC.plural(resta, 'moeda', 'moedas');
    if (focoAntes) {
      // Mantém o foco do teclado no mesmo botão (ou no vizinho, se ele ficou desabilitado).
      const sel = '[data-id="' + focoAntes.id + '"]';
      const b = G.querySelector('[data-acao="' + focoAntes.acao + '"]' + sel + ':not(:disabled)') || G.querySelector(sel + ':not(:disabled)');
      (b || $('#confirm')).focus();
    }
  }

  function mudar(id, d) {
    const n = (alloc[id] || 0) + d;
    if (n < 0 || (d > 0 && restante() <= 0)) return;
    alloc[id] = n;
    OC.som(d > 0 ? 'moeda' : 'tirar');
    renderDar();
  }

  function confirmar() {
    if (!cur || restante() !== 0) return;
    const nome = OC.nomeDe(cur);
    OC.registrarVoto(cur, alloc);
    cur = null; alloc = {};
    OC.som('confirmar');
    render();
    OC.toast(nome + ' investiu! 🪙', { rotulo: '↶ Desfazer', fn: desfazer });
    const prox = $('#who .btn:not(:disabled)');
    (prox || $('#finish')).focus();
  }

  function desfazer() {
    if (cur) { cur = null; alloc = {}; }
    const id = OC.desfazer();
    if (!id) return;
    OC.som('desfazer');
    render();
    OC.toast('Investimento de ' + OC.nomeDe(id) + ' desfeito. As moedas voltaram e ela pode investir de novo.');
    const b = $('#who [data-id="' + id + '"]');
    if (b) b.focus();
  }

  function renderRodape() {
    const t = OC.turma();
    const u = $('#undo');
    const ult = t.hist[t.hist.length - 1];
    u.disabled = !ult;
    u.textContent = ult ? '↶ Desfazer: ' + OC.nomeDe(ult) : '↶ Desfazer último';
    const faltam = OC.valida().filter(p => !t.votos[p.id]).length;
    $('#finish').classList.toggle('pronto', faltam === 0 && OC.temVotos());
  }

  async function revelar() {
    const t = OC.turma();
    if (!OC.temVotos()) { OC.avisar('Ainda sem investimentos', 'Nenhuma secretaria investiu ainda.'); return; }
    if (cur) {
      const ok = await OC.confirmar({ titulo: 'Há um investimento pela metade', texto: OC.nomeDe(cur) + ' ainda não confirmou. Se revelar agora, essa distribuição será descartada.', ok: 'Descartar e revelar', perigo: true });
      if (!ok) return;
      cur = null; alloc = {};
    }
    const faltam = OC.valida().filter(p => !t.votos[p.id]);
    if (faltam.length) {
      const ok = await OC.confirmar({
        titulo: 'Ainda ' + (faltam.length === 1 ? 'falta 1 secretaria' : 'faltam ' + faltam.length + ' secretarias'),
        texto: faltam.map(p => p.s).join(', ') + ' ainda não ' + (faltam.length === 1 ? 'investiu' : 'investiram') + '. Revelar o resultado mesmo assim?',
        ok: 'Revelar mesmo assim', cancelar: 'Voltar e votar'
      });
      if (!ok) return;
    }
    OC.ir('result', { revelar: true });
  }

  $('#confirm').addEventListener('click', confirmar);
  $('#cancel').addEventListener('click', () => { const id = cur; cur = null; alloc = {}; renderQuem(); renderDar(); const b = $('#who [data-id="' + id + '"]'); if (b) b.focus(); });
  $('#undo').addEventListener('click', desfazer);
  $('#finish').addEventListener('click', revelar);
  $('#btnOculto').addEventListener('click', () => { const t = OC.turma(); t.oculto = !t.oculto; OC.salvar(); renderBarras(); });

  OC.telas.vote = { render, sair: () => { cur = null; alloc = {}; } };
})(window.OC);
