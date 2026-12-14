/* Estado salvo no navegador (localStorage), por turma, e as regras de contagem e desempate.
   Não guarda nenhum dado de aluno: só nomes de turmas, secretarias e projetos. */
(function (OC) {
  'use strict';

  const CHAVE = 'orcamento-cidade-v2';
  const CHAVE_ANTIGA = 'orcamento-cidade-v1';

  const EXEMPLO = [
    ['Mobilidade', 'Aplicativo com horário real dos ônibus'],
    ['Meio Ambiente', 'Mapa colaborativo de descarte de lixo'],
    ['Saúde', 'Campanha nas redes sobre vacinação'],
    ['Segurança', 'Iluminação nas ruas perto da escola'],
    ['Educação', 'Biblioteca comunitária com Wi-Fi']
  ];

  const LIMITES = { moedasMin: 3, moedasMax: 30, tempoMin: 15, tempoMax: 600 };

  const novaProp = (s = '', p = '') => ({ id: OC.uid(), s, p });

  function novaTurma(nome, props) {
    return {
      id: OC.uid(),
      nome,
      props: props || EXEMPLO.map(([s, p]) => novaProp(s, p)),
      moedas: 10,
      tempo: 60,          // segundos de fala na Câmara Mirim
      votos: {},          // votos[idQuemInveste][idQuemRecebe] = moedas
      hist: [],           // ordem das confirmações (ids), usada pelo "Desfazer"
      fase: 'setup',      // setup | camara | vote | result
      ordem: [],          // ordem de fala na Câmara Mirim (ids)
      falou: [],          // ids que já se apresentaram
      oculto: false,      // placar escondido até a revelação
      criada: Date.now()
    };
  }

  let salvarOk = true;
  function ler(chave) {
    try { return JSON.parse(localStorage.getItem(chave)); } catch (e) { return null; }
  }

  /** Corrige dados incompletos ou de versões antigas, sem quebrar. */
  function sanear(t) {
    const base = novaTurma(t.nome || 'Turma');
    t = Object.assign(base, t);
    t.props = (Array.isArray(t.props) ? t.props : []).filter(p => p && typeof p === 'object')
      .map(p => ({ id: p.id || OC.uid(), s: String(p.s || ''), p: String(p.p || '') }));
    const ids = new Set(t.props.map(p => p.id));
    const votos = {};
    for (const [de, alvo] of Object.entries(t.votos || {})) {
      if (!ids.has(de) || !alvo || typeof alvo !== 'object') continue;
      votos[de] = {};
      for (const [para, n] of Object.entries(alvo)) if (ids.has(para) && para !== de && n > 0) votos[de][para] = Math.floor(n);
    }
    t.votos = votos;
    t.hist = (t.hist || []).filter(id => votos[id]);
    for (const id of Object.keys(votos)) if (!t.hist.includes(id)) t.hist.push(id);
    t.ordem = (t.ordem || []).filter(id => ids.has(id));
    t.falou = (t.falou || []).filter(id => ids.has(id));
    t.moedas = Math.min(LIMITES.moedasMax, Math.max(LIMITES.moedasMin, Math.round(+t.moedas) || 10));
    t.tempo = Math.min(LIMITES.tempoMax, Math.max(LIMITES.tempoMin, Math.round(+t.tempo) || 60));
    if (!['setup', 'camara', 'vote', 'result'].includes(t.fase)) t.fase = 'setup';
    return t;
  }

  function carregar() {
    const d = ler(CHAVE);
    if (d && d.turmas && Object.keys(d.turmas).length) {
      for (const id of Object.keys(d.turmas)) d.turmas[id] = sanear(d.turmas[id]);
      if (!d.turmas[d.atual]) d.atual = Object.keys(d.turmas)[0];
      d.prefs = Object.assign({ som: false }, d.prefs);
      return d;
    }
    // Primeira vez (ou vindo da versão antiga): aproveita as propostas que já estavam salvas.
    const antiga = ler(CHAVE_ANTIGA);
    let t;
    if (antiga && Array.isArray(antiga.props) && antiga.props.length) {
      t = novaTurma('Minha turma', antiga.props.map(p => novaProp(p.s, p.p)));
      t.moedas = antiga.coins || 10;
      t = sanear(t);
    } else t = novaTurma('Turma 1');
    return { v: 2, atual: t.id, turmas: { [t.id]: t }, prefs: { som: false } };
  }

  const DB = carregar();

  function salvar() {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(DB));
      if (!salvarOk) { salvarOk = true; OC.aoMudarSalvamento && OC.aoMudarSalvamento(true); }
    } catch (e) {
      if (salvarOk) { salvarOk = false; OC.aoMudarSalvamento && OC.aoMudarSalvamento(false); }
    }
  }

  const turma = () => DB.turmas[DB.atual];

  /* ---------- Contagem ---------- */
  const valida = t => (t || turma()).props.filter(p => p.s.trim());
  const nomeDe = (id, t) => { const p = (t || turma()).props.find(p => p.id === id); return p ? p.s : '?'; };

  function totais(t) {
    t = t || turma();
    const r = {};
    for (const p of t.props) r[p.id] = { moedas: 0, apoios: 0 };
    for (const alvo of Object.values(t.votos)) {
      for (const [para, n] of Object.entries(alvo)) {
        if (!r[para] || !(n > 0)) continue;
        r[para].moedas += n;
        r[para].apoios += 1;
      }
    }
    return r;
  }

  /** Ranking: mais moedas; empate em moedas → mais secretarias que investiram; depois nome (só para exibição). */
  function ranking(t) {
    t = t || turma();
    const tot = totais(t);
    return valida(t)
      .map((p, i) => Object.assign({}, p, tot[p.id], { tema: OC.temaDe(p.s, i) }))
      .sort((a, b) => b.moedas - a.moedas || b.apoios - a.apoios || a.s.localeCompare(b.s, 'pt-BR'));
  }

  /**
   * Regra oficial de resultado:
   *  1º) mais moedas;  2º) se empatar, quem recebeu investimento de mais secretarias;
   *  3º) se ainda empatar, vitória compartilhada.
   * Retorna { tipo: 'vitoria' | 'desempate' | 'compartilhada' | 'vazio', vencedores, empatados }.
   */
  function resultado(t) {
    const r = ranking(t);
    if (!r.length || r[0].moedas === 0) return { tipo: 'vazio', vencedores: [], empatados: [], ranking: r };
    const max = r[0].moedas;
    const empatados = r.filter(p => p.moedas === max);
    if (empatados.length === 1) return { tipo: 'vitoria', vencedores: empatados, empatados, ranking: r };
    const maxApoios = Math.max(...empatados.map(p => p.apoios));
    const vencedores = empatados.filter(p => p.apoios === maxApoios);
    return { tipo: vencedores.length === 1 ? 'desempate' : 'compartilhada', vencedores, empatados, ranking: r };
  }

  /* ---------- Ações sobre a turma atual ---------- */
  function registrarVoto(de, alocacao) {
    const t = turma();
    const limpo = {};
    for (const [para, n] of Object.entries(alocacao)) if (n > 0 && para !== de) limpo[para] = n;
    t.votos[de] = limpo;
    t.hist = t.hist.filter(id => id !== de).concat(de);
    salvar();
  }

  /** Desfaz o último investimento confirmado. Retorna o id de quem teve o voto desfeito. */
  function desfazer() {
    const t = turma();
    const id = t.hist.pop();
    if (id) delete t.votos[id];
    salvar();
    return id;
  }

  function limparVotos(t) {
    t = t || turma();
    t.votos = {}; t.hist = []; t.falou = [];
    t.fase = 'setup';
    salvar();
  }

  /** Remove uma secretaria e todos os investimentos feitos por ela ou para ela. */
  function removerProp(id) {
    const t = turma();
    t.props = t.props.filter(p => p.id !== id);
    delete t.votos[id];
    for (const alvo of Object.values(t.votos)) delete alvo[id];
    t.hist = t.hist.filter(x => x !== id);
    t.ordem = t.ordem.filter(x => x !== id);
    t.falou = t.falou.filter(x => x !== id);
    salvar();
  }

  const temVotos = t => Object.keys((t || turma()).votos).length > 0;
  const envolvido = id => { const t = turma(); return !!t.votos[id] || Object.values(t.votos).some(a => a[id] > 0); };

  /* ---------- Turmas ---------- */
  function criarTurma(nome, modo) {
    const atual = turma();
    let props;
    if (modo === 'nomes') props = valida(atual).map(p => novaProp(p.s, ''));
    else if (modo === 'tudo') props = valida(atual).map(p => novaProp(p.s, p.p));
    else if (modo === 'vazia') props = [novaProp(), novaProp()];
    const t = novaTurma(nome, props);
    if (modo === 'nomes' || modo === 'tudo') { t.moedas = atual.moedas; t.tempo = atual.tempo; }
    DB.turmas[t.id] = t;
    DB.atual = t.id;
    salvar();
    return t;
  }

  function apagarTurma(id) {
    delete DB.turmas[id];
    if (!Object.keys(DB.turmas).length) {
      const t = novaTurma('Turma 1');
      DB.turmas[t.id] = t;
    }
    if (!DB.turmas[DB.atual]) DB.atual = listaTurmas()[0].id;
    salvar();
  }

  const listaTurmas = () => Object.values(DB.turmas)
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true }));

  function apagarTudo() {
    try { localStorage.removeItem(CHAVE); localStorage.removeItem(CHAVE_ANTIGA); } catch (e) { /* segue */ }
    const t = novaTurma('Turma 1');
    DB.turmas = { [t.id]: t };
    DB.atual = t.id;
    salvar();
  }

  Object.assign(OC, {
    DB, LIMITES, EXEMPLO, novaProp, turma, salvar, valida, nomeDe, totais, ranking, resultado,
    registrarVoto, desfazer, limparVotos, removerProp, temVotos, envolvido,
    criarTurma, apagarTurma, listaTurmas, apagarTudo, salvamentoOk: () => salvarOk
  });
})(window.OC);
