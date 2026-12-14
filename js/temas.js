/* Cor e ícone automáticos por secretaria, a partir do nome. */
(function (OC) {
  'use strict';

  // As cores são usadas só em barras, faixas e fundos de ícone (nunca como cor de texto),
  // e todas têm contraste mínimo de 3:1 com o fundo claro, como pede a WCAG para elementos gráficos.
  const TEMAS = [
    { chaves: ['mobilidade', 'transporte', 'transito', 'onibus'], icone: '🚌', cor: '#2563eb' },
    { chaves: ['saude', 'hospital', 'vacina'], icone: '🏥', cor: '#dc2626' },
    { chaves: ['meio ambiente', 'ambient', 'sustentab', 'verde', 'clima'], icone: '🌳', cor: '#15803d' },
    { chaves: ['seguranca', 'guarda', 'defesa civil'], icone: '🛡️', cor: '#7c3aed' },
    { chaves: ['educacao', 'escola', 'ensino'], icone: '📚', cor: '#c2410c' },
    { chaves: ['cultura', 'arte'], icone: '🎭', cor: '#be185d' },
    { chaves: ['esporte', 'lazer'], icone: '⚽', cor: '#0f766e' },
    { chaves: ['assistencia', 'social', 'cidadania', 'direitos'], icone: '🤝', cor: '#a16207' },
    { chaves: ['obras', 'urban', 'infraestrutura', 'habitacao', 'moradia'], icone: '🏗️', cor: '#4d7c0f' },
    { chaves: ['tecnologia', 'inovacao', 'digital', 'ciencia'], icone: '💻', cor: '#0e7490' },
    { chaves: ['alimenta', 'agricultura', 'abastecimento'], icone: '🥕', cor: '#b45309' },
    { chaves: ['turismo'], icone: '🧭', cor: '#1d4ed8' }
  ];
  const RESERVA = ['#475569', '#9333ea', '#0369a1', '#b91c1c', '#047857', '#c026d3'];

  /** Retorna { icone, cor } para o nome da secretaria. `i` desempata cores das não reconhecidas. */
  function temaDe(nome, i = 0) {
    const n = OC.norm(nome);
    const t = TEMAS.find(t => t.chaves.some(c => n.includes(c)));
    return t ? { icone: t.icone, cor: t.cor } : { icone: '🏛️', cor: RESERVA[i % RESERVA.length] };
  }

  OC.temaDe = temaDe;
})(window.OC);
