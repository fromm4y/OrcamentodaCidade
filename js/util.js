/* Utilidades compartilhadas: atalhos de DOM, diálogos acessíveis e avisos. */
window.OC = window.OC || {};
(function (OC) {
  'use strict';

  const $ = (s, root) => (root || document).querySelector(s);
  const $$ = (s, root) => Array.from((root || document).querySelectorAll(s));

  /** Cria um elemento. attrs aceita class, text, aria-*, data-*, on* (funções) e demais atributos. */
  function el(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v == null || v === false) continue;
        if (k === 'class') e.className = v;
        else if (k === 'text') e.textContent = v;
        else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
        else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
        else e.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const k of kids.flat()) if (k != null && k !== false) e.append(k);
    return e;
  }

  /** Minúsculas e sem acentos, para comparar nomes. */
  const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  const plural = (n, um, varios) => n + ' ' + (n === 1 ? um : varios);

  /** Troca o conteúdo de um elemento ignorando itens vazios (replaceChildren escreveria "null"). */
  const preencher = (alvo, ...kids) => alvo.replaceChildren(...kids.flat().filter(k => k != null && k !== false));

  /** "turma 9º A" ou "Turma 1" (sem repetir a palavra quando o nome já começa com ela). */
  const rotuloTurma = (nome, maiuscula) => /^turma\b/i.test(nome.trim()) ? nome : (maiuscula ? 'Turma ' : 'turma ') + nome;

  const prefersReducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Diálogos (substituem confirm/prompt, que são feios no projetor) ---------- */
  function dialogo({ titulo, texto, ok = 'Confirmar', cancelar = 'Cancelar', perigo = false, campo = null }) {
    return new Promise(resolve => {
      const d = $('#dlg');
      $('#dlgTitulo', d).textContent = titulo;
      $('#dlgTexto', d).textContent = texto || '';
      const input = $('#dlgCampo', d);
      const wrap = $('#dlgCampoWrap', d);
      wrap.classList.toggle('hide', !campo);
      if (campo) {
        $('#dlgCampoRotulo', d).textContent = campo.rotulo;
        input.value = campo.valor || '';
        input.maxLength = campo.max || 60;
      }
      const bOk = $('#dlgOk', d), bNo = $('#dlgNao', d);
      bOk.textContent = ok;
      bOk.className = 'btn ' + (perigo ? 'perigo' : 'main');
      bNo.textContent = cancelar;
      bNo.classList.toggle('hide', !cancelar);
      let feito = false;
      const fim = val => {
        if (feito) return;
        feito = true;
        bOk.onclick = bNo.onclick = null;
        d.removeEventListener('cancel', aoCancelar);
        if (d.open) d.close();
        resolve(val);
      };
      const aoCancelar = e => { e.preventDefault(); fim(campo ? null : false); };
      bOk.onclick = () => {
        if (campo) {
          const v = input.value.trim();
          if (!v) { input.focus(); return; }
          fim(v);
        } else fim(true);
      };
      bNo.onclick = () => fim(campo ? null : false);
      d.addEventListener('cancel', aoCancelar);
      if (campo) input.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); bOk.click(); } };
      d.showModal();
      (campo ? input : (perigo ? bNo : bOk)).focus();
    });
  }
  const confirmar = opts => dialogo(opts);
  const perguntar = (titulo, rotulo, valor, ok = 'Salvar') =>
    dialogo({ titulo, ok, campo: { rotulo, valor } });
  const avisar = (titulo, texto) => dialogo({ titulo, texto, ok: 'Entendi', cancelar: null });

  /* ---------- Aviso rápido (toast) com leitura por leitor de tela ---------- */
  let toastTimer;
  function toast(msg, acao) {
    const t = $('#toast');
    t.replaceChildren(el('span', { text: msg }));
    if (acao) t.append(el('button', { class: 'btn mini', text: acao.rotulo, onclick: () => { t.classList.remove('on'); acao.fn(); } }));
    t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('on'), acao ? 7000 : 3500);
  }

  Object.assign(OC, { $, $$, el, norm, uid, plural, preencher, rotuloTurma, prefersReducedMotion, confirmar, perguntar, avisar, toast });
})(window.OC);
