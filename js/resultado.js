/* Etapa 4: revelação (com suspense e confete), regra de desempate e transparência dos votos. */
(function (OC) {
  'use strict';
  const { $, el } = OC;
  OC.telas = OC.telas || {};

  const REGRA = 'Regra: 1º mais moedas · 2º se empatar, quem recebeu investimento de mais secretarias · 3º se ainda empatar, vitória compartilhada.';
  const listaNomes = arr => arr.length <= 1 ? arr.join('') : arr.slice(0, -1).join(', ') + ' e ' + arr[arr.length - 1];
  const moedas = n => OC.plural(n, 'moeda', 'moedas');
  const secretarias = n => OC.plural(n, 'secretaria', 'secretarias');

  /** Texto em linguagem simples explicando como saiu o resultado. */
  function explicar(res) {
    const v = res.vencedores, e = res.empatados;
    if (res.tipo === 'vitoria') return '🏆 ' + v[0].s + ' venceu com ' + moedas(v[0].moedas) + ', vindas de ' + secretarias(v[0].apoios) + '.';
    if (res.tipo === 'desempate') {
      const outros = e.filter(p => p !== v[0]);
      return '⚖️ Empate em ' + moedas(v[0].moedas) + ' entre ' + listaNomes(e.map(p => p.s)) + '. Pelo desempate, venceu ' + v[0].s +
        ', que recebeu investimento de ' + secretarias(v[0].apoios) + ' (' + outros.map(p => p.s + ': ' + p.apoios).join(', ') + ').';
    }
    if (res.tipo === 'compartilhada') return '🤝 Empate total: ' + listaNomes(v.map(p => p.s)) + ' tiveram ' + moedas(v[0].moedas) +
      ' e investimento de ' + secretarias(v[0].apoios) + ' cada. Vitória compartilhada!';
    return 'Ainda não há investimentos.';
  }

  /** Posição com empates: quem tem as mesmas moedas e os mesmos apoios fica na mesma posição. */
  function posicoes(r) {
    let pos = 0;
    return r.map((p, i) => {
      if (i === 0 || p.moedas !== r[i - 1].moedas || p.apoios !== r[i - 1].apoios) pos = i + 1;
      return pos;
    });
  }

  function render(opts = {}) {
    const t = OC.turma();
    const res = OC.resultado();
    $('#resTit').textContent = 'Resultado · ' + t.nome;
    const faltam = OC.valida().filter(p => !t.votos[p.id]);
    OC.preencher($('#resRegra'),
      el('b', { text: explicar(res) }),
      el('br'), el('span', { class: 'muted', text: REGRA }),
      faltam.length ? el('span', { class: 'aviso-inline', text: ' ⚠️ Não ' + (faltam.length === 1 ? 'investiu' : 'investiram') + ': ' + listaNomes(faltam.map(p => p.s)) + '.' }) : null);
    renderRanking(res);
    renderMatriz();
    if (opts.revelar) revelar();
  }

  function renderRanking(res) {
    const pos = posicoes(res.ranking);
    const ids = new Set(res.vencedores.map(p => p.id));
    const medalha = { 1: '🥇', 2: '🥈', 3: '🥉' };
    $('#resRank').replaceChildren(...res.ranking.map((p, i) => el('li', { class: ids.has(p.id) ? 'venc' : '' },
      el('span', { class: 'r-pos', 'aria-label': pos[i] + 'º lugar', text: medalha[pos[i]] || pos[i] + 'º' }),
      el('span', { class: 'ico', style: { background: p.tema.cor }, 'aria-hidden': 'true', text: p.tema.icone }),
      el('div', { class: 'r-nm' }, el('b', { text: p.s }), el('small', { text: p.p })),
      el('div', { class: 'r-val' }, el('b', { text: moedas(p.moedas) }), el('small', { text: 'de ' + secretarias(p.apoios) })))));
  }

  function renderMatriz() {
    const t = OC.turma();
    const props = OC.valida();
    const tot = OC.totais();
    let max = 1;
    for (const a of Object.values(t.votos)) for (const n of Object.values(a)) max = Math.max(max, n);
    const cab = p => { const tm = OC.temaDe(p.s, t.props.indexOf(p)); return [el('span', { 'aria-hidden': 'true', text: tm.icone + ' ' }), p.s]; };
    const thead = el('thead', null, el('tr', null,
      el('th', { scope: 'col', class: 'canto' }, el('span', { text: 'Investiu ↓' }), el('br'), el('span', { text: 'Recebeu →' })),
      ...props.map(p => el('th', { scope: 'col' }, ...cab(p)))));
    const tbody = el('tbody', null, ...props.map(de => {
      const v = t.votos[de.id];
      return el('tr', { class: v ? '' : 'nao-votou' },
        el('th', { scope: 'row' }, ...cab(de)),
        ...props.map(para => {
          if (para.id === de.id) return el('td', { class: 'eu', 'aria-label': 'não pode investir em si mesma', text: '—' });
          if (!v) return el('td', { class: 'vazio', text: '·', 'aria-label': 'não investiu' });
          const n = v[para.id] || 0;
          return el('td', { class: n ? 'tem' : 'zero', style: n ? { background: 'rgba(245,183,0,' + (0.18 + 0.82 * n / max).toFixed(2) + ')' } : null, text: String(n) });
        }));
    }));
    const tfoot = el('tfoot', null,
      el('tr', null, el('th', { scope: 'row', text: 'Total recebido' }), ...props.map(p => el('td', { text: String(tot[p.id].moedas) }))),
      el('tr', null, el('th', { scope: 'row', text: 'Secretarias que investiram' }), ...props.map(p => el('td', { text: String(tot[p.id].apoios) }))));
    $('#matriz').replaceChildren(thead, tbody, tfoot);
  }

  /* ---------- Revelação ---------- */
  let timers = [];
  const limparTimers = () => { timers.forEach(clearTimeout); timers = []; };

  function revelar() {
    const res = OC.resultado();
    const box = $('#revConteudo');
    const ov = $('#revela');
    ov.classList.remove('hide');
    $('#toast').classList.remove('on');
    $('header.top').inert = true;
    $('main').inert = true;
    $('#revFechar').classList.add('hide');
    limparTimers();
    if (OC.prefersReducedMotion()) return final(res);
    const cont = el('div', { class: 'contagem', 'aria-live': 'assertive' });
    OC.preencher(box, el('p', { class: 'rev-rot', id: 'revTit', text: 'E o projeto vencedor da ' + OC.rotuloTurma(OC.turma().nome) + ' é…' }), cont);
    OC.som('rufar');
    ['3', '2', '1'].forEach((n, i) => timers.push(setTimeout(() => {
      cont.textContent = n;
      cont.classList.remove('pulo'); void cont.offsetWidth; cont.classList.add('pulo');
      if (i) OC.som('tique');
    }, i * 800)));
    timers.push(setTimeout(() => final(res), 2500));
  }

  function final(res) {
    const box = $('#revConteudo');
    const t = OC.turma();
    if (res.tipo === 'compartilhada') {
      OC.preencher(box,
        el('p', { class: 'rev-rot', text: OC.rotuloTurma(t.nome, true) }),
        el('h2', { id: 'revTit', text: 'Empate! 🤝' }),
        el('ul', { class: 'rev-empate' }, ...res.vencedores.map(p => el('li', null,
          el('span', { class: 'ico grande', style: { background: p.tema.cor }, 'aria-hidden': 'true', text: p.tema.icone }),
          el('div', null, el('b', { text: p.s }), el('span', { text: p.p }))))),
        el('p', { class: 'rev-info', text: 'Cada uma recebeu ' + moedas(res.vencedores[0].moedas) + ', vindas de ' + secretarias(res.vencedores[0].apoios) + '. Nem o desempate separou!' }),
        el('p', { class: 'rev-dica', text: '💡 Sugestão: uma rodada rápida de braço erguido só entre essas propostas, ou unir os projetos em uma proposta só.' }));
      OC.som('empate');
    } else {
      const v = res.vencedores[0];
      OC.preencher(box,
        el('p', { class: 'rev-rot', text: 'Projeto vencedor da ' + OC.rotuloTurma(t.nome) }),
        el('span', { class: 'ico enorme', style: { background: v.tema.cor }, 'aria-hidden': 'true', text: v.tema.icone }),
        el('h2', { id: 'revTit', text: v.s }),
        el('p', { class: 'rev-proj', text: v.p }),
        el('p', { class: 'rev-info', text: moedas(v.moedas) + ' · investimento de ' + secretarias(v.apoios) }),
        res.tipo === 'desempate' ? el('p', { class: 'rev-dica', text: '⚖️ Teve empate em moedas com ' + listaNomes(res.empatados.filter(p => p !== v).map(p => p.s)) + '! Venceu quem recebeu investimento de mais secretarias.' }) : null);
      OC.som('fanfarra');
    }
    $('#revBox').classList.toggle('empate', res.tipo === 'compartilhada');
    $('#revFechar').classList.remove('hide');
    $('#revFechar').focus();
    confete();
  }

  function fechar() {
    limparTimers();
    $('#revela').classList.add('hide');
    $('header.top').inert = false;
    $('main').inert = false;
    $('#confete').replaceChildren();
    $('#btnRever').focus();
  }

  function confete() {
    if (OC.prefersReducedMotion()) return;
    const C = $('#confete');
    const cores = ['#f5b700', '#1f9d63', '#1f3fb4', '#e63946', '#7c3aed', '#ffffff'];
    const pecas = [];
    for (let k = 0; k < 70; k++) {
      pecas.push(el('i', { style: {
        left: (Math.random() * 100) + 'vw',
        background: cores[k % cores.length],
        animationDelay: (Math.random() * 1.2).toFixed(2) + 's',
        animationDuration: (2.6 + Math.random() * 1.6).toFixed(2) + 's',
        borderRadius: k % 3 ? '2px' : '50%'
      } }));
    }
    C.replaceChildren(...pecas);
    timers.push(setTimeout(() => C.replaceChildren(), 5000));
  }

  $('#revFechar').addEventListener('click', fechar);
  $('#revela').addEventListener('keydown', e => { if (e.key === 'Escape') fechar(); });
  $('#btnRever').addEventListener('click', revelar);
  $('#btnVoltarVoto').addEventListener('click', () => OC.ir('vote'));
  $('#btnImprimir').addEventListener('click', () => window.print());

  OC.telas.result = { render, sair: () => { if (!$('#revela').classList.contains('hide')) fechar(); } };
  OC.explicarResultado = explicar;
  OC.REGRA = REGRA;
  OC.posicoes = posicoes;
})(window.OC);
