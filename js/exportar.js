/* Baixar o resultado como imagem PNG, desenhada à mão em <canvas> (sem bibliotecas). */
(function (OC) {
  'use strict';
  const { $ } = OC;

  const COR = { fundo: '#f4f6fb', card: '#ffffff', tinta: '#14204a', mudo: '#4a5478', azul: '#1f3fb4', moeda: '#f5b700', linha: '#dfe4f2' };
  const F_TIT = '"Archivo Black", Impact, sans-serif';
  const F_TXT = 'Inter, system-ui, sans-serif';

  function cortar(ctx, txt, larg) {
    if (ctx.measureText(txt).width <= larg) return txt;
    let s = txt;
    while (s.length > 1 && ctx.measureText(s + '…').width > larg) s = s.slice(0, -1);
    return s + '…';
  }

  function quebrar(ctx, txt, larg) {
    const linhas = [];
    let atual = '';
    for (const p of txt.split(' ')) {
      const teste = atual ? atual + ' ' + p : p;
      if (ctx.measureText(teste).width > larg && atual) { linhas.push(atual); atual = p; } else atual = teste;
    }
    if (atual) linhas.push(atual);
    return linhas;
  }

  function retArred(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  async function gerar() {
    try { await Promise.all([document.fonts.load('32px "Archivo Black"'), document.fonts.load('600 20px Inter')]); } catch (e) { /* usa fontes do sistema */ }
    const t = OC.turma();
    const res = OC.resultado();
    const r = res.ranking;
    const n = r.length;
    const W = 1600, M = 48;
    const linhaR = 74;                          // altura de cada barra do ranking
    const celula = Math.min(64, Math.max(40, 560 / (n + 1)));
    const topoConteudo = 250;
    const altRanking = 60 + n * linhaR;
    const altMatriz = 60 + 90 + (n + 2) * celula;
    const H = topoConteudo + Math.max(altRanking, altMatriz) + 90;

    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    ctx.textBaseline = 'middle';

    // Fundo e faixa
    ctx.fillStyle = COR.fundo; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = COR.azul; ctx.fillRect(0, 0, W, 120);
    ctx.fillStyle = '#fff';
    ctx.font = '44px ' + F_TIT; ctx.fillText('Orçamento da Cidade', M, 52);
    ctx.font = '600 22px ' + F_TXT; ctx.fillText('Câmara Mirim · ' + OC.rotuloTurma(t.nome, true), M, 96);
    const data = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
    ctx.textAlign = 'right'; ctx.fillText(data, W - M, 96); ctx.textAlign = 'left';

    // Resultado em texto
    ctx.fillStyle = COR.tinta; ctx.font = '700 26px ' + F_TXT;
    const expl = quebrar(ctx, OC.explicarResultado(res), W - 2 * M);
    expl.slice(0, 2).forEach((l, i) => ctx.fillText(l, M, 160 + i * 34));
    ctx.fillStyle = COR.mudo; ctx.font = '18px ' + F_TXT;
    ctx.fillText(cortar(ctx, OC.REGRA, W - 2 * M), M, 160 + Math.min(2, expl.length) * 34 + 6);

    // Ranking
    const xR = M, wR = 760, y0 = topoConteudo;
    ctx.fillStyle = COR.card; retArred(ctx, xR, y0, wR, altRanking, 18); ctx.fill();
    ctx.fillStyle = COR.tinta; ctx.font = '26px ' + F_TIT; ctx.fillText('Ranking final', xR + 24, y0 + 34);
    const max = Math.max(1, r.length ? r[0].moedas : 1);
    const pos = OC.posicoes(r);
    const venc = new Set(res.vencedores.map(p => p.id));
    r.forEach((p, i) => {
      const y = y0 + 60 + i * linhaR;
      ctx.font = '22px ' + F_TIT; ctx.fillStyle = COR.tinta; ctx.fillText(pos[i] + 'º', xR + 24, y + 22);
      ctx.font = '24px ' + F_TXT; ctx.fillText(p.tema.icone, xR + 70, y + 22);
      ctx.font = '700 22px ' + F_TXT; ctx.fillText(cortar(ctx, p.s + (venc.has(p.id) ? '  🏆' : ''), 420), xR + 108, y + 20);
      ctx.textAlign = 'right'; ctx.font = '22px ' + F_TIT;
      ctx.fillText(String(p.moedas), xR + wR - 24, y + 20);
      ctx.textAlign = 'left';
      const bx = xR + 108, bw = wR - 108 - 24, by = y + 40, bh = 18;
      ctx.fillStyle = COR.linha; retArred(ctx, bx, by, bw, bh, 9); ctx.fill();
      if (p.moedas) { ctx.fillStyle = p.tema.cor; retArred(ctx, bx, by, Math.max(bh, bw * p.moedas / max), bh, 9); ctx.fill(); }
    });

    // Matriz
    const xM = xR + wR + 32, wM = W - M - xM;
    ctx.fillStyle = COR.card; retArred(ctx, xM, y0, wM, altMatriz, 18); ctx.fill();
    ctx.fillStyle = COR.tinta; ctx.font = '26px ' + F_TIT; ctx.fillText('Quem investiu em quem', xM + 24, y0 + 34);
    ctx.fillStyle = COR.mudo; ctx.font = '16px ' + F_TXT; ctx.fillText('Linha = quem investiu · coluna = quem recebeu', xM + 24, y0 + 66);
    const cabW = 200;
    const colW = Math.min(110, (wM - 48 - cabW) / Math.max(1, n));
    const mx = xM + 24, my = y0 + 90;
    let maxC = 1;
    for (const a of Object.values(t.votos)) for (const v of Object.values(a)) maxC = Math.max(maxC, v);
    ctx.textAlign = 'center';
    r.forEach((p, j) => {
      ctx.font = '22px ' + F_TXT; ctx.fillStyle = COR.tinta;
      ctx.fillText(p.tema.icone, mx + cabW + j * colW + colW / 2, my + 16);
      ctx.font = '600 13px ' + F_TXT;
      ctx.fillText(cortar(ctx, p.s, colW - 6), mx + cabW + j * colW + colW / 2, my + 42);
    });
    const yL = my + 60;
    r.forEach((de, i) => {
      const y = yL + i * celula;
      ctx.textAlign = 'left'; ctx.fillStyle = COR.tinta; ctx.font = '600 17px ' + F_TXT;
      ctx.fillText(cortar(ctx, de.tema.icone + ' ' + de.s, cabW - 10), mx, y + celula / 2);
      ctx.textAlign = 'center';
      const v = t.votos[de.id];
      r.forEach((para, j) => {
        const x = mx + cabW + j * colW;
        const q = v && para.id !== de.id ? (v[para.id] || 0) : 0;
        ctx.fillStyle = para.id === de.id ? '#e8ebf5' : (q ? 'rgba(245,183,0,' + (0.18 + 0.82 * q / maxC).toFixed(2) + ')' : '#fafbfe');
        ctx.fillRect(x + 2, y + 2, colW - 4, celula - 4);
        ctx.fillStyle = q ? COR.tinta : COR.mudo;
        ctx.font = (q ? '700 ' : '') + '20px ' + F_TXT;
        ctx.fillText(para.id === de.id ? '—' : (v ? String(q) : '·'), x + colW / 2, y + celula / 2);
      });
    });
    const yT = yL + n * celula + 6;
    ctx.strokeStyle = COR.tinta; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(mx, yT - 3); ctx.lineTo(mx + cabW + n * colW, yT - 3); ctx.stroke();
    ctx.textAlign = 'left'; ctx.font = '700 17px ' + F_TXT; ctx.fillStyle = COR.tinta;
    ctx.fillText('Total recebido', mx, yT + celula / 2);
    ctx.textAlign = 'center'; ctx.font = '20px ' + F_TIT;
    r.forEach((p, j) => ctx.fillText(String(p.moedas), mx + cabW + j * colW + colW / 2, yT + celula / 2));

    // Rodapé
    ctx.textAlign = 'left'; ctx.fillStyle = COR.mudo; ctx.font = '16px ' + F_TXT;
    ctx.fillText('Cada secretaria distribuiu ' + OC.plural(t.moedas, 'moeda', 'moedas') + ' entre as propostas das outras. BNCC EF09CO06.', M, H - 40);
    return cv;
  }

  async function baixar() {
    const b = $('#btnPng');
    b.disabled = true;
    const txt = b.textContent;
    b.textContent = 'Gerando imagem…';
    try {
      const cv = await gerar();
      const blob = await new Promise(res => cv.toBlob(res, 'image/png'));
      if (!blob) throw new Error('sem imagem');
      const a = document.createElement('a');
      const nome = OC.norm(OC.turma().nome).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'turma';
      a.download = 'orcamento-da-cidade-' + nome + '-' + new Date().toISOString().slice(0, 10) + '.png';
      a.href = URL.createObjectURL(blob);
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      OC.toast('Imagem baixada! Procure na pasta Downloads.');
    } catch (e) {
      OC.avisar('Não deu para gerar a imagem', 'Tente o botão Imprimir e escolha "Salvar como PDF".');
    } finally {
      b.disabled = false;
      b.textContent = txt;
    }
  }

  $('#btnPng').addEventListener('click', baixar);
  OC.gerarImagem = gerar;
})(window.OC);
