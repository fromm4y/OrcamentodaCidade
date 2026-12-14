/* Efeitos sonoros sintetizados (Web Audio): nada para baixar, leve para PC de escola.
   Começam DESLIGADOS; a professora liga no botão 🔇/🔊 do topo. */
(function (OC) {
  'use strict';
  let ctx = null;

  function tom(freq, inicio, dur, tipo = 'sine', vol = 0.18) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tipo;
    o.frequency.value = freq;
    const t0 = ctx.currentTime + inicio;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  const SONS = {
    moeda: () => { tom(988, 0, 0.08, 'square', 0.06); tom(1319, 0.07, 0.18, 'square', 0.06); },
    tirar: () => tom(440, 0, 0.1, 'triangle', 0.1),
    confirmar: () => { tom(523, 0, 0.15); tom(659, 0.1, 0.15); tom(784, 0.2, 0.3); },
    desfazer: () => { tom(659, 0, 0.12, 'triangle'); tom(440, 0.1, 0.25, 'triangle'); },
    tique: () => tom(880, 0, 0.06, 'square', 0.05),
    aviso: () => { tom(660, 0, 0.15, 'triangle'); tom(660, 0.25, 0.15, 'triangle'); },
    fim: () => { tom(392, 0, 0.35, 'sawtooth', 0.12); tom(330, 0.4, 0.6, 'sawtooth', 0.12); },
    rufar: () => { for (let i = 0; i < 10; i++) tom(140 + i * 8, i * 0.09, 0.08, 'triangle', 0.12); },
    fanfarra: () => { [523, 659, 784, 1047].forEach((f, i) => tom(f, i * 0.13, 0.35, 'triangle', 0.16)); tom(1047, 0.6, 0.8, 'triangle', 0.16); },
    empate: () => { tom(523, 0, 0.3, 'triangle'); tom(523, 0.32, 0.3, 'triangle'); tom(659, 0.64, 0.5, 'triangle'); }
  };

  function tocar(nome) {
    if (!OC.DB.prefs.som || !SONS[nome]) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      SONS[nome]();
    } catch (e) { /* sem áudio neste computador: segue em silêncio */ }
  }

  OC.som = tocar;
})(window.OC);
