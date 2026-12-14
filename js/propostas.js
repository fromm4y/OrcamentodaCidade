/* Etapa 1: cadastro das secretarias e projetos (com colar lista e ícones automáticos). */
(function (OC) {
  'use strict';
  const { $, el } = OC;
  OC.telas = OC.telas || {};

  function render() {
    const t = OC.turma();
    $('#setupTit').textContent = 'Propostas das secretarias · ' + t.nome;
    const votos = OC.temVotos();
    $('#avisoVotos').classList.toggle('hide', !votos);
    const m = $('#moedas');
    m.value = t.moedas;
    m.disabled = votos;
    $('#moedasTrava').classList.toggle('hide', !votos);
    $('#tempo').value = String(t.tempo);
    if (!$('#tempo').value) $('#tempo').value = '60';
    renderLinhas();
  }

  function renderLinhas(focarUltima) {
    const t = OC.turma();
    const R = $('#rows');
    R.replaceChildren(...t.props.map((p, i) => {
      const tema = OC.temaDe(p.s, i);
      const ico = el('span', { class: 'ico', style: { background: tema.cor }, 'aria-hidden': 'true', text: p.s.trim() ? tema.icone : '·' });
      const a = el('input', { value: p.s, placeholder: 'Secretaria (ex.: Saúde)', maxlength: '40', 'aria-label': 'Nome da secretaria ' + (i + 1), autocomplete: 'off' });
      a.addEventListener('input', () => {
        p.s = a.value;
        const tm = OC.temaDe(p.s, i);
        ico.style.background = tm.cor;
        ico.textContent = p.s.trim() ? tm.icone : '·';
        OC.salvar();
      });
      const b = el('input', { value: p.p, placeholder: 'Projeto proposto', maxlength: '90', 'aria-label': 'Projeto da secretaria ' + (i + 1), autocomplete: 'off' });
      b.addEventListener('input', () => { p.p = b.value; OC.salvar(); });
      const x = el('button', { class: 'x', type: 'button', text: '✕', 'aria-label': 'Remover secretaria ' + (p.s || (i + 1)), onclick: () => remover(p) });
      return el('div', { class: 'linha' }, ico, a, b, x);
    }));
    if (focarUltima) { const ins = R.querySelectorAll('.linha:last-child input'); if (ins[0]) ins[0].focus(); }
  }

  async function remover(p) {
    const t = OC.turma();
    if (OC.envolvido(p.id)) {
      const ok = await OC.confirmar({ titulo: 'Remover ' + (p.s || 'esta secretaria') + '?', texto: 'Ela já tem investimentos registrados. Os investimentos feitos por ela e para ela serão apagados.', ok: 'Remover', perigo: true });
      if (!ok) return;
    }
    OC.removerProp(p.id);
    if (t.props.length === 0) t.props.push(OC.novaProp());
    OC.salvar();
    render();
  }

  /** Remove linhas vazias (sem nome de secretaria). */
  function limparVazias() {
    const t = OC.turma();
    for (const p of t.props.slice()) if (!p.s.trim() && !OC.envolvido(p.id)) t.props = t.props.filter(x => x !== p);
    t.props.forEach(p => { p.s = p.s.trim(); p.p = p.p.trim(); });
    OC.salvar();
  }

  /** Lê uma lista colada: "Secretaria - Projeto" (ou : ; | tab), uma por linha. */
  function lerLista(txt) {
    return txt.split(/\r?\n/)
      .map(l => l.replace(/^\s*(?:[-*•·]|\d+[.)º°-]?)\s+/, '').trim())
      .filter(Boolean)
      .map(l => {
        // Separa só no primeiro separador: o resto (mesmo com ":" ou "-") é o nome do projeto.
        const m = l.match(/^(.*?)(?:\t|\s+[-–—]\s+|\s*[:;|]\s*)(.*)$/);
        const s = (m ? m[1] : l).trim();
        return [s.slice(0, 40), (m ? m[2] : '').trim().slice(0, 90)];
      })
      .filter(([s]) => s);
  }

  async function aplicarColagem(substituir) {
    const itens = lerLista($('#colarTxt').value);
    if (!itens.length) { OC.toast('Nada para colar: escreva uma secretaria por linha.'); $('#colarTxt').focus(); return; }
    const t = OC.turma();
    if (substituir) {
      if (OC.temVotos()) {
        const ok = await OC.confirmar({ titulo: 'Substituir a lista?', texto: 'Esta turma já tem investimentos, e eles serão apagados.', ok: 'Substituir e apagar votos', perigo: true });
        if (!ok) return;
        OC.limparVotos();
      }
      t.props = itens.map(([s, p]) => OC.novaProp(s, p));
      t.ordem = []; t.falou = [];
    } else {
      t.props = t.props.filter(p => p.s.trim()).concat(itens.map(([s, p]) => OC.novaProp(s, p)));
    }
    OC.salvar();
    $('#colarTxt').value = '';
    fecharColar();
    render();
    OC.toast(OC.plural(itens.length, 'secretaria adicionada', 'secretarias adicionadas') + '.');
  }

  function fecharColar() { $('#colar').classList.add('hide'); $('#btnColar').setAttribute('aria-expanded', 'false'); }

  $('#add').addEventListener('click', () => { OC.turma().props.push(OC.novaProp()); OC.salvar(); renderLinhas(true); });
  $('#btnColar').addEventListener('click', () => {
    const abrir = $('#colar').classList.contains('hide');
    $('#colar').classList.toggle('hide', !abrir);
    $('#btnColar').setAttribute('aria-expanded', String(abrir));
    if (abrir) $('#colarTxt').focus();
  });
  $('#colarSub').addEventListener('click', () => aplicarColagem(true));
  $('#colarAdd').addEventListener('click', () => aplicarColagem(false));
  $('#colarFechar').addEventListener('click', fecharColar);
  $('#btnExemplo').addEventListener('click', async () => {
    const ok = await OC.confirmar({ titulo: 'Usar a lista de exemplo?', texto: 'As secretarias desta turma serão trocadas pelas 5 do exemplo' + (OC.temVotos() ? ', e os investimentos serão apagados.' : '.'), ok: 'Usar exemplo', perigo: OC.temVotos() });
    if (!ok) return;
    if (OC.temVotos()) OC.limparVotos();
    const t = OC.turma();
    t.props = OC.EXEMPLO.map(([s, p]) => OC.novaProp(s, p));
    t.ordem = []; t.falou = [];
    OC.salvar();
    render();
  });
  $('#moedas').addEventListener('change', e => {
    const L = OC.LIMITES;
    const v = Math.min(L.moedasMax, Math.max(L.moedasMin, Math.round(+e.target.value) || 10));
    OC.turma().moedas = v;
    e.target.value = v;
    OC.salvar();
  });
  $('#tempo').addEventListener('change', e => { OC.turma().tempo = +e.target.value || 60; OC.salvar(); });
  $('#irCamara').addEventListener('click', () => OC.ir('camara'));
  $('#irVotacao').addEventListener('click', () => OC.ir('vote'));

  OC.telas.setup = { render, limparVazias };
  OC.lerLista = lerLista;
})(window.OC);
