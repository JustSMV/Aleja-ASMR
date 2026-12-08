/* Aleja ASMR — clínica de limpieza extrema.
   Sitio estático sin dependencias. Canvas + Pointer Events + Web Audio + localStorage. */
(() => {
  'use strict';

  // ===========================================================================
  // Utilidades
  // ===========================================================================
  const TAU = Math.PI * 2;
  const $ = (s) => document.querySelector(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  const byId = (list, id) => list.find((x) => x.id === id) || list[0];
  const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function pickWeighted(weights) {
    let t = Math.random() * weights.reduce((s, w) => s + w[1], 0);
    for (const [k, w] of weights) { t -= w; if (t <= 0) return k; }
    return weights[0][0];
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function hexToRgb(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function hexA(hex, a) { const [r, g, b] = hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; }
  function haptic(ms = 10) { if (typeof save !== 'undefined' && save.settings && save.settings.vibration === false) return; if (navigator.vibrate) { try { navigator.vibrate(ms); } catch (_) { /* sin soporte */ } } }
  function localDate(d = new Date()) {
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }
  function fmtTime(s) { const m = Math.floor(s / 60), r = Math.round(s % 60); return m ? `${m} min ${r} s` : `${r} s`; }
  function roundRectPath(p, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    p.moveTo(x + r, y);
    p.arcTo(x + w, y, x + w, y + h, r);
    p.arcTo(x + w, y + h, x, y + h, r);
    p.arcTo(x, y + h, x, y, r);
    p.arcTo(x, y, x + w, y, r);
    p.closePath();
    return p;
  }

  // ===========================================================================
  // Catálogo
  // ===========================================================================
  const SKIN_TONES = [
    { id: 'tone-1', name: 'Porcelana', base: '#f3d9c8', deep: '#e2b9a2', pore: '#b8907a', line: '#b98b74' },
    { id: 'tone-2', name: 'Miel', base: '#e9c19f', deep: '#d39e78', pore: '#a67756', line: '#a8714c' },
    { id: 'tone-3', name: 'Canela', base: '#cf9a74', deep: '#b47e58', pore: '#8a5b3e', line: '#86563a' },
    { id: 'tone-4', name: 'Cacao', base: '#a26f4c', deep: '#865638', pore: '#613d25', line: '#5a3820' },
    { id: 'tone-5', name: 'Ébano', base: '#795036', deep: '#5c3b26', pore: '#422819', line: '#3a2215' },
  ];
  const OGRE_TONE = { id: 'ogre', name: 'Ogro', base: '#a3c47f', deep: '#749c56', pore: '#4f7338', line: '#3f5e2b' };

  const THEMES = [
    { id: 'bg-mint', name: 'Menta', a: '#e3f4ee', b: '#bfe3d6', towel: '#cfeee3', price: 0 },
    { id: 'bg-peach', name: 'Durazno', a: '#fdebe2', b: '#f4c8b3', towel: '#fbe0d2', price: 100 },
    { id: 'bg-lavender', name: 'Lavanda', a: '#efeafb', b: '#cfc4f0', towel: '#e4dcf8', price: 150 },
    { id: 'bg-sky', name: 'Cielo', a: '#e7f1fb', b: '#bcd6ef', towel: '#d8e8f7', price: 150 },
    { id: 'bg-night', name: 'Noche', a: '#2d3047', b: '#16192a', towel: '#3a3e5c', price: 300, dark: true },
  ];

  const TOOL_SKINS = {
    loop: [
      { id: 'loop-steel', name: 'Acero', color: '#aeb8c3', shine: '#eef2f6', price: 0 },
      { id: 'loop-rose', name: 'Oro rosa', color: '#d39486', shine: '#f7d9d0', price: 150 },
      { id: 'loop-gold', name: 'Oro', color: '#cfa43c', shine: '#f8e4a4', price: 300 },
    ],
    tweezer: [
      { id: 'tw-steel', name: 'Acero', color: '#b4bdc7', edge: '#7c8794', price: 0 },
      { id: 'tw-mint', name: 'Menta', color: '#86cdb4', edge: '#4f9a80', price: 150 },
      { id: 'tw-violet', name: 'Violeta', color: '#a58bd8', edge: '#6c55a3', price: 300 },
    ],
    brush: [
      { id: 'br-wood', name: 'Madera', color: '#c89a6a', bristle: '#f3efe6', price: 0 },
      { id: 'br-pink', name: 'Rosa', color: '#f1a7b8', bristle: '#fff5f8', price: 150 },
      { id: 'br-electric', name: 'Sónico', color: '#5b7bd5', bristle: '#dfe8ff', price: 300 },
    ],
    scraper: [
      { id: 'sc-steel', name: 'Acero', color: '#c2cad3', handle: '#3d4450', price: 0 },
      { id: 'sc-bamboo', name: 'Bambú', color: '#d9c48e', handle: '#7a6a3c', price: 150 },
      { id: 'sc-diamond', name: 'Diamante', color: '#c9f1f8', handle: '#3f7891', price: 300 },
    ],
    calm: [
      { id: 'ca-aloe', name: 'Aloe', gel: '#a8e2cf', price: 0 },
      { id: 'ca-lavender', name: 'Lavanda', gel: '#cdb8f0', price: 150 },
      { id: 'ca-gold', name: 'Oro 24k', gel: '#f1d78a', price: 300 },
    ],
  };
  const TOOL_SLOT_NAMES = { loop: 'Extractores', tweezer: 'Pinzas de precisión', brush: 'Cepillos', scraper: 'Raspadores', calm: 'Cremas y geles' };

  const UPGRADES = [
    { id: 'loop', name: 'Extractor de precisión', desc: 'Empuja los tapones un 12 % más rápido por nivel.', base: 120, max: 5 },
    { id: 'tweezer', name: 'Pinza firme', desc: 'Necesita un 10 % menos de tirón por nivel.', base: 120, max: 5 },
    { id: 'brush', name: 'Cepillo y toalla turbo', desc: 'Ablanda y limpia un 15 % más rápido por nivel.', base: 100, max: 5 },
    { id: 'scraper', name: 'Raspador y succionador', desc: 'Retira costras y succiona un 15 % más rápido por nivel.', base: 110, max: 5 },
    { id: 'calm', name: 'Fórmula premium', desc: 'Calma, limpia y da brillo un 15 % más rápido por nivel.', base: 100, max: 5 },
  ];
  const upgradeCost = (u, lvl) => Math.round(u.base * Math.pow(1.6, lvl));

  // Tapones (radio en unidades virtuales 0..1000; work = segundos base; len = largo del sebo)
  const TYPES = {
    small: { name: 'Punto negro', r: [10, 14], work: 0.9, coins: 4, len: 0.9 },
    large: { name: 'Comedón', r: [15, 20], work: 1.7, coins: 9, len: 1.8 },
    white: { name: 'Punto blanco', r: [12, 16], work: 1.2, coins: 6, len: 0.5 },
    deep: { name: 'Tapón profundo', r: [15, 20], work: 2.2, coins: 14, len: 2.4, deep: true },
    giant: { name: 'Tapón gigante', r: [26, 32], work: 3.4, coins: 30, len: 3.6, deep: true },
  };

  const SCENES = {
    nose: { name: 'Nariz', kind: 'skin', unlock: 1, desc: 'Clientes distintos, puntos negros, tapones y tiras de poros' },
    hand: { name: 'Manos y uñas', kind: 'clean', unlock: 1, desc: 'Mugre, costras y uñas sucias', skin: true },
    foot: { name: 'Pies', kind: 'clean', unlock: 2, price: 150, desc: 'Callos, barro y uñas descuidadas', skin: true },
    sneaker: { name: 'Zapatilla', kind: 'clean', unlock: 3, price: 250, desc: 'Barro seco, polvo y manchas de pasto' },
    back: { name: 'Espalda de ogro', kind: 'skin', unlock: 3, price: 300, desc: 'Comedones gigantes y gusanos escondidos', fantasy: true },
    pan: { name: 'Sartén', kind: 'clean', unlock: 4, price: 350, desc: 'Grasa, quemado y residuos' },
    toe: { name: 'Dedo infestado', kind: 'clean', unlock: 4, price: 400, desc: 'Gusanos, mugre y una uña muy sucia', skin: true, fantasy: true },
    eye: { name: 'Ojo monstruoso', kind: 'clean', unlock: 5, price: 500, desc: 'Gusanitos en el ojo y lagañas', fantasy: true },
  };
  const SCENE_ORDER = ['nose', 'hand', 'foot', 'sneaker', 'back', 'pan', 'toe', 'eye'];
  const sceneUnlocked = (id) => save.level >= SCENES[id].unlock || (save.unlockedScenes || []).includes(id);

  const CASE_TOOLS = {
    nose: ['towel', 'extractor', 'suction', 'tweezer', 'strip', 'wipe', 'cold'],
    back: ['towel', 'extractor', 'suction', 'tweezer', 'strip', 'wipe', 'cold'],
    hand: ['towel', 'brush', 'scraper', 'tweezer', 'wipe', 'cream'],
    foot: ['towel', 'brush', 'scraper', 'tweezer', 'wipe', 'cream'],
    toe: ['towel', 'brush', 'scraper', 'tweezer', 'wipe', 'cream'],
    sneaker: ['towel', 'brush', 'scraper', 'wipe', 'cream'],
    pan: ['towel', 'brush', 'scraper', 'wipe', 'cream'],
    eye: ['towel', 'tweezer', 'wipe', 'cold'],
  };
  const TOOL_INFO = {
    towel: { name: 'Toalla tibia' }, extractor: { name: 'Extractor' }, suction: { name: 'Succionador' }, tweezer: { name: 'Pinza' },
    strip: { name: 'Tira de poros' }, wipe: { name: 'Toallita' }, cold: { name: 'Algodón frío' },
    brush: { name: 'Cepillo' }, scraper: { name: 'Raspador' }, cream: { name: 'Crema' },
  };
  function toolName(id) {
    if (!S) return TOOL_INFO[id].name;
    if (id === 'towel' && S.caseId === 'eye') return 'Gotas';
    if (id === 'towel' && (S.caseId === 'sneaker' || S.caseId === 'pan')) return 'Agua tibia';
    if (id === 'cream' && (S.caseId === 'sneaker' || S.caseId === 'pan')) return 'Pulidor';
    return TOOL_INFO[id].name;
  }

  const ICONS = {
    towel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="9" width="16" height="11" rx="2"/><path d="M8 6c0-2 2-2 2-4M12 6c0-2 2-2 2-4M16 6c0-2 2-2 2-4"/></svg>',
    extractor: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="8" cy="8" r="4.5"/><path d="M11.3 11.3L20 20"/></svg>',
    suction: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6v4l-1 2v4h-4V9L9 7z"/><path d="M10 13v8h4v-8"/><circle cx="12" cy="5" r="1"/></svg>',
    tweezer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4l7 15h2"/><path d="M8 3l8 16"/></svg>',
    strip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10c3-3 15-3 18 0v4c-3 3-15 3-18 0z"/><path d="M8 11v2M12 10.5v3M16 11v2"/></svg>',
    wipe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 6h14v12H5z"/><path d="M5 10c3 1 6-1 9 0s4 1 5 0M5 14c3 1 6-1 9 0s4 1 5 0"/></svg>',
    cold: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="7"/><path d="M12 7v10M7.7 9.5l8.6 5M7.7 14.5l8.6-5"/></svg>',
    brush: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="5" rx="2"/><path d="M6 16v4M9 16v4M12 16v4M15 16v4M18 16v4"/><path d="M12 11V4"/></svg>',
    scraper: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h10l2 3-2 3H3z"/><path d="M15 12h6"/></svg>',
    cream: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z"/><path d="M9.5 15a2.5 2.5 0 0 0 2.5 2.5"/></svg>',
    soundOn: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
    soundOff: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>',
  };
  ICONS.loop = ICONS.extractor; ICONS.calm = ICONS.cream;

  // Clientes de la nariz: cada partida toca uno distinto
  const CLIENTS = [
    { name: 'Camila', desc: 'piel mixta', oil: 0.55, pores: 1, red: 0.4, width: 1, tip: 1, plugs: 1, deep: 1, white: 1 },
    { name: 'Don Ramiro', desc: 'el jefe, piel muy grasa', oil: 0.9, pores: 1.3, red: 0.5, width: 1.15, tip: 1.2, plugs: 1.35, deep: 1.5, white: 0.6 },
    { name: 'Valentina', desc: 'practicante, poros finos', oil: 0.35, pores: 0.7, red: 0.3, width: 0.88, tip: 0.9, plugs: 0.8, deep: 0.6, white: 1.2 },
    { name: 'Sebastián', desc: 'deportista, puntos blancos', oil: 0.6, pores: 1, red: 0.6, width: 1.05, tip: 1, plugs: 1, deep: 0.8, white: 1.8 },
    { name: 'Doña Gloria', desc: 'piel madura y sensible', oil: 0.4, pores: 1.2, red: 0.7, width: 1.02, tip: 1.1, plugs: 0.9, deep: 1.1, white: 0.7 },
    { name: 'Andrés', desc: 'tapones profundos', oil: 0.75, pores: 1.15, red: 0.45, width: 1.1, tip: 1.05, plugs: 1.1, deep: 2, white: 0.5 },
  ];

  // Paletas de suciedad por caso
  const DIRT = {
    hand: { dust: '#a8957a', mud: '#5f4026', crust: ['#8a5a35', '#6e4527', '#a06c42'], stain: '#7d6a3f', counts: [5, 4, 3, 3] },
    foot: { dust: '#b3a590', mud: '#5b4330', crust: ['#efe2c6', '#dccaa4', '#f7eedb'], stain: '#857245', counts: [4, 5, 4, 2] },
    toe: { dust: '#b3a590', mud: '#4f3a28', crust: ['#efe2c6', '#d8c49a', '#f5ead2'], stain: '#7a6a3a', counts: [3, 6, 5, 2] },
    sneaker: { dust: '#b8b2a6', mud: '#5e4632', crust: ['#4e3d2b', '#6a5238', '#3e3022'], stain: '#6f8a3a', counts: [6, 6, 4, 3] },
    pan: { dust: '#c9a85a', mud: '#6b3f1d', crust: ['#2a1a10', '#3b2414', '#1c120b'], stain: '#9a6a2a', counts: [5, 5, 5, 3] },
    eye: { dust: '#e8e0c8', mud: '#e6d7a6', crust: ['#efe3c2', '#e2d2a0', '#f6edd2'], stain: '#d9c48a', counts: [1, 3, 6, 2] },
  };

  const MEDALS = [
    { id: 'none', name: 'Sin medalla', min: 0, letter: '-', cls: 'm-none' },
    { id: 'bronce', name: 'Bronce', min: 50, letter: 'B', cls: 'm-bronce' },
    { id: 'plata', name: 'Plata', min: 70, letter: 'P', cls: 'm-plata' },
    { id: 'oro', name: 'Oro', min: 85, letter: 'O', cls: 'm-oro' },
    { id: 's', name: 'S', min: 95, letter: 'S', cls: 'm-s' },
  ];
  const medalFor = (score) => [...MEDALS].reverse().find((m) => score >= m.min);
  const medalRank = (id) => Math.max(0, MEDALS.findIndex((m) => m.id === id));
  const MEDAL_COINS = { none: 0, bronce: 8, plata: 15, oro: 25, s: 40 };

  // Reacciones de gato: el índice (1..8) corresponde a ./assets/cats/catN.gif
  const REACTIONS = [
    { id: 'ohhh', title: '¡Ohhh!', text: 'Se tapó la boca de la impresión.', hint: 'Deja algo al 100 % o saca un tapón enorme.', fur: '#f2a65a', stripe: '#d9823b' },
    { id: 'clap', title: '¡Bravo!', text: 'Aplausos de patitas.', hint: 'Supera un reto de patrón o gana Plata.', fur: '#a9b0bb', stripe: '#8a929e' },
    { id: 'hearts', title: 'Enamorado', text: 'Le encantó el resultado.', hint: 'Sube de nivel o gana Oro.', fur: '#f5f1ea', stripe: '#e2d8c8' },
    { id: 'shock', title: '¡¿Qué?!', text: 'No puede creer ese combo.', hint: 'Consigue un combo de x5 o encuentra un caso raro.', fur: '#3b3b45', stripe: '#2a2a32' },
    { id: 'cool', title: 'Impecable', text: 'Con estilo y sin un rasguño.', hint: 'Gana Oro sin maltratar la zona.', fur: '#f3e3cc', stripe: '#e39a4f' },
    { id: 'purr', title: 'Prrr...', text: 'Ronronea de pura calma.', hint: 'Termina una partida con Bronce.', fur: '#e9c89b', stripe: '#cfa874' },
    { id: 'tears', title: 'Lágrimas de alegría', text: 'Está orgulloso de ti.', hint: 'Reclama una misión diaria.', fur: '#8fa3b8', stripe: '#71859b' },
    { id: 'crown', title: 'Nivel S', text: 'Corona para la mejor clínica.', hint: 'Consigue una medalla S.', fur: '#f0b066', stripe: '#d18a3e' },
  ];

  const MISSION_TEMPLATES = [
    { id: 'sessions', text: (n) => `Completa ${n} partidas`, range: [2, 3], reward: 40 },
    { id: 'plugs', text: (n) => `Saca ${n} tapones profundos`, range: [2, 4], reward: 50 },
    { id: 'blackheads', text: (n) => `Saca ${n} puntos negros o comedones`, range: [10, 18], reward: 45 },
    { id: 'strip', text: (n) => `Saca ${n} puntos de una sola tira de poros`, range: [3, 6], reward: 50, max: true },
    { id: 'clean100', text: (n) => `Deja ${n} ${n > 1 ? 'casos' : 'caso'} al 100 %`, range: [1, 2], reward: 50 },
    { id: 'shine', text: (n) => `Deja ${n} ${n > 1 ? 'superficies brillantes' : 'superficie brillante'}`, range: [1, 2], reward: 45 },
    { id: 'medal', text: (n) => `Consigue ${n} ${n > 1 ? 'medallas' : 'medalla'} Oro o S`, range: [1, 2], reward: 60 },
    { id: 'combo', text: (n) => `Logra un combo de x${n}`, range: [4, 6], reward: 45, max: true },
    { id: 'gentle', text: (n) => `Termina ${n} ${n > 1 ? 'partidas' : 'partida'} sin maltratar la zona`, range: [1, 2], reward: 50 },
    { id: 'pattern', text: (n) => `Supera ${n} reto de patrón`, range: [1, 1], reward: 60, minLevel: 2 },
    { id: 'coins', text: (n) => `Gana ${n} monedas jugando`, range: [100, 180], reward: 40 },
    { id: 'worms', text: (n) => `Saca ${n} gusanos o vellos sin romperlos`, range: [2, 4], reward: 55, minLevel: 3 },
  ];

  const DIFFS = [
    { id: 'easy', name: 'Fácil', mult: 0.75, count: 0.75, work: 0.75, care: 0.6, worms: 0, pattern: 0.5, par: 1.3, snap: 900, hide: false, unlock: 1 },
    { id: 'normal', name: 'Normal', mult: 1, count: 1, work: 1, care: 1, worms: 0.2, pattern: 1, par: 1, snap: 560, hide: true, unlock: 1 },
    { id: 'hard', name: 'Difícil', mult: 1.4, count: 1.3, work: 1.25, care: 1.4, worms: 0.4, pattern: 1.5, par: 0.85, snap: 430, hide: true, unlock: 2 },
    { id: 'extreme', name: 'Extremo', mult: 2, count: 1.6, work: 1.5, care: 1.8, worms: 0.7, pattern: 2, par: 0.7, snap: 340, hide: true, unlock: 5, price: 400 },
  ];
  const diff = () => byId(DIFFS, save.difficulty || 'normal');
  const diffUnlocked = (d) => save.level >= d.unlock || (save.unlockedDiffs || []).includes(d.id);

  const BOOSTS = [
    { id: 'lens', name: 'Lupa', short: 'Lupa', desc: 'Resalta lo que falta (tapones, gusanos, suciedad) durante 12 s.', price: 40 },
    { id: 'gloves', name: 'Guantes suaves', short: 'Guantes', desc: 'Sin irritación, rayones ni gusanos rotos durante 15 s.', price: 50 },
    { id: 'steam', name: 'Vapor turbo', short: 'Vapor', desc: 'Calienta y humedece toda la zona al instante.', price: 35 },
    { id: 'magnet', name: 'Imán de monedas', short: 'Imán', desc: 'Da +50 % de monedas en la partida en que lo uses.', price: 60 },
  ];

  const LIGHTS = [
    { name: 'Frente', L: [-0.25, -0.35, 0.9] },
    { name: 'Izquierda', L: [-0.78, -0.22, 0.59] },
    { name: 'Derecha', L: [0.74, -0.28, 0.61] },
    { name: 'Rasante', L: [-0.25, -0.88, 0.4] },
  ];

  const DEFAULT_SETTINGS = { realism: 65, size: 50, sebum: 50, color: 55, pores: 50, redness: 45, shine: 50, hardness: 50, length: 50, depth: 45, rare: 30, hair: 25, quality: 'normal', toolPos: 'above', vibration: true };
  const SETTINGS_DEF = [
    { group: 'Aspecto', items: [['realism', 'Realismo'], ['size', 'Tamaño de los puntos'], ['sebum', 'Cantidad de sebo'], ['color', 'Color de los puntos (amarillo a negro)'], ['pores', 'Densidad de poros']] },
    { group: 'Piel', items: [['redness', 'Rojez'], ['shine', 'Brillo'], ['hardness', 'Dureza de los tapones'], ['length', 'Largo del sebo'], ['depth', 'Tapones profundos'], ['rare', 'Tapones gigantes'], ['hair', 'Vellos mezclados']] },
  ];
  const set01 = (k) => clamp(((save.settings && save.settings[k] != null ? save.settings[k] : DEFAULT_SETTINGS[k])) / 100, 0, 1);

  // ===========================================================================
  // Guardado (localStorage)
  // ===========================================================================
  const SAVE_KEY = 'aleja-asmr:v2';
  const OLD_KEY = 'alejas-game:v1';
  const defaultSave = () => ({
    version: 2, coins: 0, xp: 0, level: 1, sessions: 0, lastScene: null,
    owned: ['bg-mint', 'loop-steel', 'tw-steel', 'br-wood', 'sc-steel', 'ca-aloe'],
    equipped: { tone: 'tone-2', bg: 'bg-mint', loop: 'loop-steel', tweezer: 'tw-steel', brush: 'br-wood', scraper: 'sc-steel', calm: 'ca-aloe' },
    upgrades: { loop: 0, tweezer: 0, brush: 0, scraper: 0, calm: 0 },
    audio: { muted: false, volume: 0.7 },
    album: {},
    records: {},
    stats: { bestCombo: 0, medals: { bronce: 0, plata: 0, oro: 0, s: 0 }, careStreak: 0, bestCareStreak: 0, extracted: 0, cleaned: 0 },
    daily: null,
    difficulty: 'normal', unlockedDiffs: [], unlockedScenes: [],
    boosts: { lens: 1, gloves: 1, steam: 1, magnet: 0 },
    feedback: [],
    settings: { ...DEFAULT_SETTINGS },
    photos: [],
    clinic: { day: 1, idx: 0, queue: [], results: [], rep: 0, bestDay: 0 },
    collection: {}, scenes100: [], ach: {}, weekly: { week: '', done: false }, mode: 'normal',
  });

  function loadSave() {
    const d = defaultSave();
    try {
      let raw = localStorage.getItem(SAVE_KEY);
      if (!raw) raw = localStorage.getItem(OLD_KEY); // migra el progreso de la versión anterior
      if (!raw) return d;
      const s = JSON.parse(raw) || {};
      return {
        ...d, ...s, version: 2,
        equipped: { ...d.equipped, ...(s.equipped || {}) },
        upgrades: { ...d.upgrades, ...(s.upgrades || {}) },
        audio: { ...d.audio, ...(s.audio || {}) },
        album: { ...(s.album || {}) },
        records: { ...(s.records || {}) },
        stats: { ...d.stats, ...(s.stats || {}), medals: { ...d.stats.medals, ...((s.stats && s.stats.medals) || {}) } },
        owned: Array.from(new Set([...d.owned, ...(Array.isArray(s.owned) ? s.owned : [])])),
        boosts: { ...d.boosts, ...(s.boosts || {}) },
        unlockedDiffs: Array.isArray(s.unlockedDiffs) ? s.unlockedDiffs : [],
        unlockedScenes: Array.isArray(s.unlockedScenes) ? s.unlockedScenes : [],
        feedback: Array.isArray(s.feedback) ? s.feedback.slice(0, 30) : [],
        settings: { ...DEFAULT_SETTINGS, ...(s.settings || {}) },
        photos: [],
        clinic: { ...d.clinic, ...(s.clinic || {}) },
        collection: { ...(s.collection || {}) },
        scenes100: Array.isArray(s.scenes100) ? s.scenes100 : [],
        ach: { ...(s.ach || {}) },
        weekly: { ...d.weekly, ...(s.weekly || {}) },
      };
    } catch (_) {
      return d;
    }
  }

  let save = loadSave();
  let persistTimer = 0;
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (_) { /* modo privado */ } }
  function persistSoon() { clearTimeout(persistTimer); persistTimer = setTimeout(persist, 300); }
  const xpNeeded = (lvl) => 60 + (lvl - 1) * 40;

  // ===========================================================================
  // Misiones diarias (semilla = fecha local YYYY-MM-DD)
  // ===========================================================================
  function ensureDaily() {
    const today = localDate();
    if (save.daily && save.daily.date === today) return false;
    const rng = mulberry32(hashStr('aleja-' + today));
    const pool = MISSION_TEMPLATES.filter((t) => !t.minLevel || save.level >= t.minLevel);
    const chosen = [];
    while (chosen.length < 3 && pool.length) chosen.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
    save.daily = {
      date: today,
      missions: chosen.map((t) => {
        const target = t.range[0] + Math.floor(rng() * (t.range[1] - t.range[0] + 1));
        const bonus = target <= 10 ? (target - t.range[0]) * 10 : 0;
        return { id: t.id, target, progress: 0, claimed: false, reward: t.reward + bonus };
      }),
    };
    persist();
    return true;
  }

  function track(id, amount = 1) {
    if (!save.daily) return;
    for (const m of save.daily.missions) {
      if (m.id !== id || m.claimed) continue;
      const tpl = MISSION_TEMPLATES.find((t) => t.id === id);
      const wasDone = m.progress >= m.target;
      m.progress = tpl && tpl.max ? Math.max(m.progress, amount) : m.progress + amount;
      m.progress = Math.min(m.progress, m.target);
      if (!wasDone && m.progress >= m.target) { toast('Misión completada: reclámala en Misiones'); AudioFX.chime(); }
    }
    persistSoon();
    refreshMissionBadge();
  }
  const missionPending = (id) => save.daily && save.daily.missions.some((m) => m.id === id && m.progress < m.target);

  // ===========================================================================
  // Audio procedural (Web Audio API)
  // ===========================================================================
  const AudioFX = {
    ctx: null, master: null, noise: null, voices: {},
    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        // Safari 17+: reproduce aunque el interruptor de silencio del iPhone esté activo
        if (navigator.audioSession) { try { navigator.audioSession.type = 'playback'; } catch (_) { /* opcional */ } }
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0;
        const comp = this.ctx.createDynamicsCompressor();
        const makeup = this.ctx.createGain(); makeup.gain.value = 1.8;
        this.master.connect(comp);
        comp.connect(makeup);
        makeup.connect(this.ctx.destination);
        const len = this.ctx.sampleRate * 2;
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const ch = buf.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          b0 = 0.99765 * b0 + w * 0.099046;
          b1 = 0.963 * b1 + w * 0.2965164;
          b2 = 0.57 * b2 + w * 1.0526913;
          ch[i] = (b0 + b1 + b2 + w * 0.1848) * 0.42;
        }
        this.noise = buf;
        this.voices.press = this.noiseVoice('bandpass', 400, 3);
        this.voices.wash = this.noiseVoice('lowpass', 900, 0.7);
        this.voices.brush = this.noiseVoice('bandpass', 1800, 0.8);
        this.voices.scrape = this.noiseVoice('bandpass', 3200, 3);
        this.voices.stretch = this.toneVoice();
        this.voices.suck = this.noiseVoice('lowpass', 520, 2);
        this.voices.hum = this.toneVoice();
        this.apply();
      }
      try {
        // iOS puede dejar el contexto en 'suspended' o 'interrupted': se reanuda siempre dentro del gesto
        if (this.ctx.state !== 'running') { const pr = this.ctx.resume(); if (pr && pr.catch) pr.catch(() => {}); }
        if (!this.primed) {
          const b = this.ctx.createBuffer(1, 1, 22050);
          const src = this.ctx.createBufferSource();
          src.buffer = b; src.connect(this.ctx.destination); src.start(0);
          this.primed = true;
        }
      } catch (_) { /* sin audio */ }
    },
    noiseVoice(type, freq, q) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noise; src.loop = true;
      const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = this.ctx.createGain(); g.gain.value = 0;
      src.connect(f); f.connect(g); g.connect(this.master);
      src.start();
      return { f, g };
    },
    toneVoice() {
      const o = this.ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = 200;
      const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
      const g = this.ctx.createGain(); g.gain.value = 0;
      o.connect(f); f.connect(g); g.connect(this.master);
      o.start();
      return { o, f, g };
    },
    apply() {
      if (!this.ctx) return;
      this.master.gain.setTargetAtTime(save.audio.muted ? 0 : save.audio.volume, this.ctx.currentTime, 0.03);
    },
    setVoice(name, gain, freq) {
      const v = this.voices[name];
      if (!v) return;
      const t = this.ctx.currentTime;
      v.g.gain.setTargetAtTime(gain, t, 0.04);
      if (freq != null) (v.o ? v.o.frequency : v.f.frequency).setTargetAtTime(freq, t, 0.05);
    },
    silence() { for (const k in this.voices) this.setVoice(k, 0); },
    burst(type, freq, q, peak, decay) {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const s = this.ctx.createBufferSource(); s.buffer = this.noise;
      const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      s.connect(f); f.connect(g); g.connect(this.master);
      s.start(t, Math.random() * 1.5);
      s.stop(t + decay + 0.05);
    },
    tone(freq, to, type, peak, decay, delay = 0) {
      if (!this.ctx) return;
      const t = this.ctx.currentTime + delay;
      const o = this.ctx.createOscillator(); o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t + decay);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      o.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + decay + 0.05);
    },
    crackle() { this.burst('highpass', rand(2500, 5200), 1, rand(0.04, 0.11), rand(0.012, 0.03)); },
    squelch() { this.burst('lowpass', rand(550, 800), 4, 0.4, 0.13); },
    pop(size = 1) { this.tone(380 / size + 140, 90, 'sine', 0.5, 0.14); this.burst('bandpass', 1500 / size, 1.2, 0.35, 0.05); },
    snap() { this.burst('bandpass', 950, 2, 0.28, 0.06); },
    fizz() { this.burst('highpass', rand(4000, 7000), 2, rand(0.03, 0.07), rand(0.02, 0.05)); },
    sparkle() { this.tone(pickOne([1568, 1760, 2093, 2349, 2637]), null, 'sine', 0.05, 0.25); },
    coin() { this.tone(1046, null, 'sine', 0.16, 0.12, 0.05); this.tone(1568, null, 'sine', 0.13, 0.2, 0.12); },
    click() { this.tone(720, 520, 'sine', 0.1, 0.05); },
    wrong() { this.tone(260, 190, 'triangle', 0.16, 0.22); },
    chime() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, null, 'sine', 0.12, 0.6, i * 0.09)); },
    meow() {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(520, t); o.frequency.linearRampToValueAtTime(820, t + 0.18); o.frequency.linearRampToValueAtTime(480, t + 0.5);
      const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 4;
      f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(1600, t + 0.2); f.frequency.linearRampToValueAtTime(800, t + 0.5);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      o.connect(f); f.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + 0.6);
    },
  };

  // ===========================================================================
  // DOM
  // ===========================================================================
  const canvas = $('#canvas');
  const ctx = canvas.getContext('2d');
  const stage = $('#stage');
  const hitCtx = document.createElement('canvas').getContext('2d');
  const el = {
    coin: $('#coinLabel'), coins: document.querySelector('.coins'), level: $('#levelLabel'),
    home: $('#btnHome'), mute: $('#btnMute'), volume: $('#volume'), hudMute: $('#hudMute'), hudCoins: $('#hudCoins'), progBar: $('#progressBar'), mPanel: $('#hudMissionPanel'),
    tools: $('#tools'), toolOpt: $('#toolOpt'), hint: $('#phaseHint'), progress: $('#progressChip'), finish: $('#btnFinish'),
    toast: $('#toast'), combo: $('#combo'), caseChip: $('#caseChip'), pattern: $('#patternBanner'),
    catMini: $('#catMini'), catOverlay: $('#catOverlay'), aftercare: $('#aftercare'),
  };

  // ===========================================================================
  // Motor realista: mapa de alturas + iluminación por píxel
  // ===========================================================================
  const GR = 96;    // rejilla de rojez, grasa, humedad y calor
  const GC = 100;   // rejilla de suciedad
  let W = 1, H = 1, DPR = 1, K = 1, OX = 0, OY = 0, U = 1;
  let FITK = 1, FITX = 0, FITY = 0;
  const CAM = { zoom: 1, px: 0, py: 0, light: 0 };
  const toSX = (vx) => OX + vx * K;
  const toSY = (vy) => OY + vy * K;
  const toVX = (x) => (x - OX) / K;
  const toVY = (y) => (y - OY) / K;
  let S = null;
  let screen = 'home';

  const VIEW = {
    nose: [130, 60, 740, 940], back: [170, 40, 660, 920], eye: [140, 160, 720, 680], hand: [120, 80, 660, 920],
    foot: [230, 90, 590, 920], toe: [220, 80, 560, 940], sneaker: [80, 320, 860, 510], pan: [40, 40, 960, 920], def: [0, 0, 1000, 1000],
  };
  function fitView() {
    const v = VIEW[(S && S.caseId) || 'def'] || VIEW.def;
    const contain = Math.min(W / v[2], H / v[3]), cover = Math.max(W / 1000, H / 1000);
    // Acerca un poco si así la textura llena la pantalla, sin recortar más del 20 % del encuadre
    FITK = contain; void cover;
    FITX = (W - v[2] * FITK) / 2 - v[0] * FITK;
    FITY = (H - v[3] * FITK) / 2 - v[1] * FITK;
    const tw = 1000 * FITK;
    FITX = tw >= W ? clamp(FITX, W - tw, 0) : (W - tw) / 2;
    FITY = tw >= H ? clamp(FITY, H - tw, 0) : (H - tw) / 2;
    applyCam();
  }
  function applyCam() {
    const cx = W / 2, cy = H / 2;
    K = FITK * CAM.zoom;
    OX = cx + (FITX - cx) * CAM.zoom + CAM.px;
    OY = cy + (FITY - cy) * CAM.zoom + CAM.py;
    U = clamp(FITK * 2.75, 1, 2.2);
  }
  function clampCam() {
    CAM.zoom = 1; CAM.px = 0; CAM.py = 0; applyCam(); return;
    const lim = Math.max(W, H) * (CAM.zoom - 0.6);
    CAM.px = clamp(CAM.px, -lim, lim); CAM.py = clamp(CAM.py, -lim, lim);
    applyCam();
  }
  function zoomAt(sx, sy, factor) {
    return; // cámara fija: todo el caso siempre a la vista
    const vx = toVX(sx), vy = toVY(sy);
    CAM.zoom = clamp(CAM.zoom * factor, 1, 4);
    applyCam();
    CAM.px += sx - toSX(vx); CAM.py += sy - toSY(vy);
    clampCam();
  }
  function resetCam() { CAM.zoom = 1; CAM.px = 0; CAM.py = 0; applyCam(); }

  function resize() {
    const r = stage.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    W = r.width; H = r.height;
    DPR = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    fitView();
  }

  // --- Utilidades del motor ---
  function makeNoise(w, h, seed, fine = true) {
    w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    const rng = mulberry32(seed);
    const small = document.createElement('canvas'), sgc = small.getContext('2d');
    let amp = 0.6;
    for (let o = 0; o < 4; o++) {
      const cw = 6 * (2 ** o), chh = Math.max(2, Math.ceil((cw * h) / w));
      small.width = cw; small.height = chh;
      const img = sgc.createImageData(cw, chh);
      for (let i = 0; i < cw * chh; i++) { const v = rng() * 255; img.data[i * 4] = v; img.data[i * 4 + 1] = v; img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
      sgc.putImageData(img, 0, 0);
      g.globalAlpha = amp; g.imageSmoothingEnabled = true; g.drawImage(small, 0, 0, w, h);
      amp *= 0.6;
    }
    g.globalAlpha = 1;
    if (fine) {
      const img = g.getImageData(0, 0, w, h), d = img.data;
      for (let i = 0; i < d.length; i += 4) { const n = (rng() - 0.5) * 38; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
      g.putImageData(img, 0, 0);
    }
    return c;
  }
  function readGray(c) {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    const out = new Float32Array(c.width * c.height);
    for (let i = 0; i < out.length; i++) out[i] = d[i * 4] / 255;
    return out;
  }
  function boxBlur(a, T, r) {
    r = Math.round(r);
    if (r < 1) return a;
    const tmp = new Float32Array(a.length), n = 2 * r + 1;
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < T; y++) {
        const row = y * T; let acc = 0;
        for (let x = -r; x <= r; x++) acc += a[row + clamp(x, 0, T - 1)];
        for (let x = 0; x < T; x++) { tmp[row + x] = acc / n; acc += a[row + Math.min(T - 1, x + r + 1)] - a[row + Math.max(0, x - r)]; }
      }
      for (let x = 0; x < T; x++) {
        let acc = 0;
        for (let y = -r; y <= r; y++) acc += tmp[clamp(y, 0, T - 1) * T + x];
        for (let y = 0; y < T; y++) { a[y * T + x] = acc / n; acc += tmp[Math.min(T - 1, y + r + 1) * T + x] - tmp[Math.max(0, y - r) * T + x]; }
      }
    }
    return a;
  }
  // Muestreo bilineal de una rejilla G×G con u,v en 0..1
  function sg(arr, G, u, v) {
    const x = u * G - 0.5, y = v * G - 0.5;
    let x0 = Math.floor(x), y0 = Math.floor(y);
    const fx = x - x0, fy = y - y0;
    let x1 = x0 + 1, y1 = y0 + 1;
    x0 = x0 < 0 ? 0 : x0 > G - 1 ? G - 1 : x0; x1 = x1 < 0 ? 0 : x1 > G - 1 ? G - 1 : x1;
    y0 = y0 < 0 ? 0 : y0 > G - 1 ? G - 1 : y0; y1 = y1 < 0 ? 0 : y1 > G - 1 ? G - 1 : y1;
    const a = arr[y0 * G + x0], b = arr[y0 * G + x1], c = arr[y1 * G + x0], d = arr[y1 * G + x1];
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }
  function gridAdd(arr, G, vx, vy, rv, amount, maxV = 1) {
    const cv = 1000 / G;
    const gx0 = Math.max(0, Math.floor((vx - rv) / cv)), gx1 = Math.min(G - 1, Math.ceil((vx + rv) / cv));
    const gy0 = Math.max(0, Math.floor((vy - rv) / cv)), gy1 = Math.min(G - 1, Math.ceil((vy + rv) / cv));
    for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
      const d = Math.hypot((gx + 0.5) * cv - vx, (gy + 0.5) * cv - vy);
      if (d > rv) continue;
      const i = gy * G + gx;
      arr[i] = clamp(arr[i] + amount * (1 - (d / rv) * 0.6), 0, maxV);
    }
    markDirtyV(vx, vy, rv + cv * 2.5);
  }
  function hexRgb(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }

  // Materiales: especular, brillo, translucidez
  const MAT = { skin: 0, nail: 1, metal: 2, fabric: 3, rubber: 4, sclera: 5, iris: 6, dark: 7, towel: 8, wood: 9 };
  const MSPEC = [0.32, 0.9, 1.3, 0.06, 0.3, 0.9, 1.2, 0.4, 0.02, 0.18];
  const MSHIN = [22, 70, 34, 8, 18, 80, 120, 30, 6, 14];
  const MSSS = [1, 0.3, 0, 0, 0, 0.4, 0, 0.5, 0, 0];
  const matCol = (m) => `rgb(${m * 20},0,0)`;

  // --- Constructor de superficie ---
  function makeBuilder(T) {
    const mk = () => { const c = document.createElement('canvas'); c.width = T; c.height = T; const g = c.getContext('2d'); g.setTransform(T / 1000, 0, 0, T / 1000, 0, 0); return { c, g }; };
    return { T, ts: T / 1000, H: new Float32Array(T * T), alb: mk(), mat: mk(), ins: mk(), tmp: mk() };
  }
  function addVolume(B, vx, vy, rx, ry, h, ang = 0, pw = 1.5) {
    const T = B.T, ts = B.ts, cx = vx * ts, cy = vy * ts, Rx = rx * ts, Ry = ry * ts, R = Math.max(Rx, Ry);
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const x0 = Math.max(0, Math.floor(cx - R)), x1 = Math.min(T - 1, Math.ceil(cx + R));
    const y0 = Math.max(0, Math.floor(cy - R)), y1 = Math.min(T - 1, Math.ceil(cy + R));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const dx = x - cx, dy = y - cy;
      const u = (dx * ca + dy * sa) / Rx, v = (-dx * sa + dy * ca) / Ry;
      const d2 = u * u + v * v;
      if (d2 < 1) B.H[y * T + x] += h * Math.pow(1 - d2, pw);
    }
  }
  function addPillow(B, draw, h, blurV, round = true) {
    const { c, g } = B.tmp;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.restore();
    g.fillStyle = '#fff'; g.strokeStyle = '#fff';
    draw(g);
    const raw = readGray(c);
    const v = boxBlur(Float32Array.from(raw), B.T, blurV * B.ts);
    if (round) {
      const edge = boxBlur(raw, B.T, Math.max(1, 1.2 * B.ts * 2));
      for (let i = 0; i < v.length; i++) if (edge[i] > 0.001) B.H[i] += h * Math.sqrt(v[i]) * Math.min(1, edge[i] * 1.6);
    } else for (let i = 0; i < v.length; i++) if (v[i] > 0.001) B.H[i] += h * v[i];
  }
  function rr(g, x, y, w, h, r) { const p = roundRectPath(new Path2D(), x, y, w, h, r); g.fill(p); return p; }

  function paintBase(B, col, mat) {
    B.alb.g.fillStyle = col; B.alb.g.fillRect(0, 0, 1000, 1000);
    B.mat.g.fillStyle = matCol(mat); B.mat.g.fillRect(0, 0, 1000, 1000);
    B.ins.g.fillStyle = '#000'; B.ins.g.fillRect(0, 0, 1000, 1000);
  }
  function mottle(B, alpha = 0.5, seed = 5) {
    const g = B.alb.g;
    g.save(); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = alpha;
    g.drawImage(makeNoise(160, 160, seed, false), 0, 0, 1000, 1000);
    g.restore();
  }
  function radial(g, x, y, r, col) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }

  // --- Geometría de cada caso ---
  function sceneTone() { return S && (S.caseId === 'back' || S.variant === 'ogre') ? OGRE_TONE : byId(SKIN_TONES, save.equipped.tone); }

  function geoNose(B) {
    const c = S.client || CLIENTS[0], w = c.width, tp = c.tip, tone = sceneTone();
    const ax = 500 + 168 * w, axL = 500 - 168 * w;
    // Rostro: plano suave, mejillas y cuencas de los ojos arriba
    addVolume(B, 500, 560, 900, 900, 0.16, 0, 1.2);
    addVolume(B, 130, 690, 380, 470, 0.3, 0, 1.8); addVolume(B, 870, 690, 380, 470, 0.3, 0, 1.8);
    addVolume(B, 300, 120, 220, 150, -0.16, 0.2, 1.6); addVolume(B, 700, 120, 220, 150, -0.16, -0.2, 1.6);
    // Dorso nasal: cresta continua que se ensancha hacia la punta
    addPillow(B, (g) => {
      g.beginPath(); g.moveTo(500 - 62 * w, 40); g.bezierCurveTo(500 - 70 * w, 300, 500 - 92 * w, 520, 500 - 118 * w, 700);
      g.lineTo(500 + 118 * w, 700); g.bezierCurveTo(500 + 92 * w, 520, 500 + 70 * w, 300, 500 + 62 * w, 40); g.closePath(); g.fill();
    }, 0.5, 46, false);
    addVolume(B, 500, 660, 150 * w, 200, 0.08, 0, 2);
    // Punta (lóbulo) con dos domos sutiles
    addVolume(B, 500, 738, 150 * w * tp, 125 * tp, 0.24, 0, 1.6);
    addVolume(B, 500 - 34 * w, 748, 62 * tp, 58 * tp, 0.05, 0, 2); addVolume(B, 500 + 34 * w, 748, 62 * tp, 58 * tp, 0.05, 0, 2);
    // Aletas y surco alar que las separa de la mejilla
    addVolume(B, axL, 806, 110, 92, 0.17, -0.2, 1.5); addVolume(B, ax, 806, 110, 92, 0.17, 0.2, 1.5);
    addPillow(B, (g) => {
      g.lineWidth = 16; g.lineCap = 'round';
      for (const s of [-1, 1]) { const x = 500 + s * 168 * w; g.beginPath(); g.ellipse(x, 812, 104, 92, s * 0.2, s < 0 ? Math.PI * 0.55 : -Math.PI * 0.55, s < 0 ? Math.PI * 1.55 : Math.PI * 0.45, s > 0); g.stroke(); }
    }, -0.07, 9, false);
    // Columela y fosas nasales
    addVolume(B, 500, 852, 30 * w, 44, 0.06, 0, 1.4);
    addVolume(B, 500 - 74 * w, 864, 52 * w, 24, -0.42, 0.32, 1.2); addVolume(B, 500 + 74 * w, 864, 52 * w, 24, -0.42, -0.32, 1.2);
    // Surcos nasogenianos y labio superior con filtrum
    addPillow(B, (g) => {
      g.lineWidth = 22; g.lineCap = 'round';
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(500 + s * 262 * w, 800); g.bezierCurveTo(500 + s * 300 * w, 880, 500 + s * 320 * w, 940, 500 + s * 335 * w, 1010); g.stroke(); }
    }, -0.06, 18, false);
    addVolume(B, 500, 1000, 330, 90, 0.1, 0, 1.4);
    addVolume(B, 500, 960, 44, 60, -0.04, 0, 1.5);
    paintBase(B, tone.base, MAT.skin);
    const g = B.alb.g;
    const grd = g.createRadialGradient(500, 560, 120, 500, 600, 760); grd.addColorStop(0, tone.base); grd.addColorStop(1, tone.deep);
    g.fillStyle = grd; g.fillRect(0, 0, 1000, 1000);
    mottle(B, 0.32, S.seed + 1);
    const rd = 0.06 + 0.12 * c.red * (0.4 + set01('redness'));
    radial(g, axL, 812, 150, `rgba(200,90,80,${rd})`); radial(g, ax, 812, 150, `rgba(200,90,80,${rd})`);
    radial(g, 500, 742, 170, `rgba(205,100,90,${rd * 0.8})`);
    radial(g, 140, 700, 260, `rgba(205,110,100,${rd * 0.5})`); radial(g, 860, 700, 260, `rgba(205,110,100,${rd * 0.5})`);
    // Sombra de contacto suave en el surco alar y nasogeniano (albedo, muy leve)
    g.save(); g.filter = 'blur(10px)'; g.strokeStyle = hexA(tone.line || '#6b4030', 0.18); g.lineWidth = 14; g.lineCap = 'round';
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(500 + s * 262 * w, 800); g.bezierCurveTo(500 + s * 300 * w, 880, 500 + s * 320 * w, 940, 500 + s * 335 * w, 1010); g.stroke(); }
    g.restore();
    for (const s of [-1, 1]) {
      const nx = 500 + s * 74 * w;
      const ng = g.createRadialGradient(nx, 866, 3, nx, 866, 56 * w); ng.addColorStop(0, '#1d0f0b'); ng.addColorStop(0.55, 'rgba(70,35,26,0.8)'); ng.addColorStop(1, 'rgba(70,35,26,0)');
      g.fillStyle = ng; g.beginPath(); g.ellipse(nx, 866, 58 * w, 28, -s * 0.32, 0, TAU); g.fill();
      B.mat.g.fillStyle = matCol(MAT.dark); B.mat.g.beginPath(); B.mat.g.ellipse(nx, 867, 34 * w, 15, -s * 0.32, 0, TAU); B.mat.g.fill();
    }
    const ig = B.ins.g; ig.fillStyle = '#fff';
    ig.beginPath(); ig.ellipse(500, 360, 100 * w, 300, 0, 0, TAU); ig.fill();
    ig.beginPath(); ig.ellipse(500, 590, 150 * w, 220, 0, 0, TAU); ig.fill();
    ig.beginPath(); ig.ellipse(500, 748, 200 * w * tp, 130 * tp, 0, 0, TAU); ig.fill();
    ig.beginPath(); ig.ellipse(axL, 808, 92, 76, 0, 0, TAU); ig.fill();
    ig.beginPath(); ig.ellipse(ax, 808, 92, 76, 0, 0, TAU); ig.fill();
    ig.fillStyle = '#000';
    for (const s of [-1, 1]) { ig.beginPath(); ig.ellipse(500 + s * 74 * w, 866, 78 * w, 44, -s * 0.32, 0, TAU); ig.fill(); }
    S.oilZone = 1;
  }
  function geoBack(B) {
    const tone = sceneTone(), rng = mulberry32(S.seed + 3);
    addVolume(B, 500, 500, 800, 800, 0.15, 0, 1);
    addVolume(B, 290, 300, 230, 170, 0.28, -0.3); addVolume(B, 710, 300, 230, 170, 0.28, 0.3);
    addVolume(B, 230, 720, 260, 300, 0.22); addVolume(B, 770, 720, 260, 300, 0.22);
    addVolume(B, 500, 500, 34, 520, -0.12, 0, 1);
    paintBase(B, tone.base, MAT.skin);
    const g = B.alb.g;
    const grd = g.createRadialGradient(500, 420, 80, 500, 520, 700); grd.addColorStop(0, tone.base); grd.addColorStop(1, tone.deep);
    g.fillStyle = grd; g.fillRect(0, 0, 1000, 1000);
    mottle(B, 0.6, S.seed + 2);
    for (let i = 0; i < 14; i++) {
      const x = 60 + rng() * 880, y = 60 + rng() * 880, r = 10 + rng() * 10;
      addVolume(B, x, y, r, r, 0.2, 0, 2);
      radial(g, x, y, r * 1.4, 'rgba(70,95,45,0.35)');
    }
    for (let i = 0; i < 18; i++) radial(g, rng() * 1000, rng() * 1000, 50 + rng() * 120, 'rgba(60,90,40,0.12)');
    B.ins.g.fillStyle = '#fff'; rr(B.ins.g, 50, 50, 900, 900, 120);
    S.oilZone = 0.8;
  }

  function scleraPath() {
    const p = new Path2D();
    p.moveTo(175, 500); p.bezierCurveTo(310, 335, 690, 335, 825, 500); p.bezierCurveTo(690, 665, 310, 665, 175, 500); p.closePath();
    return p;
  }
  function geoEye(B) {
    const tone = sceneTone(), rng = mulberry32(S.seed + 9), scl = scleraPath();
    S.scleraP = scl;
    addVolume(B, 500, 520, 800, 700, 0.12, 0, 1);
    addVolume(B, 500, 210, 540, 130, 0.26);
    addVolume(B, 500, 380, 410, 150, 0.3); addVolume(B, 500, 650, 390, 115, 0.22);
    addVolume(B, 500, 500, 330, 175, 0.38, 0, 0.7);
    addVolume(B, 500, 500, 130, 130, 0.1, 0, 1);
    addPillow(B, (g) => { g.lineWidth = 16; g.stroke(scl); }, -0.06, 4, false);
    paintBase(B, tone.base, MAT.skin);
    const g = B.alb.g;
    mottle(B, 0.5, S.seed + 4);
    radial(g, 500, 500, 460, 'rgba(160,70,80,0.12)');
    g.strokeStyle = 'rgba(200,110,110,0.7)'; g.lineWidth = 14; g.stroke(scl);
    const sgr = g.createRadialGradient(500, 480, 60, 500, 500, 360);
    sgr.addColorStop(0, '#fbf8f3'); sgr.addColorStop(0.75, '#efe3dc'); sgr.addColorStop(1, '#d9a49b');
    g.fillStyle = sgr; g.fill(scl);
    g.save(); g.clip(scl);
    g.strokeStyle = 'rgba(195,50,50,0.5)'; g.lineWidth = 2.4;
    for (let i = 0; i < 18; i++) {
      const s = rng() < 0.5 ? -1 : 1, x0 = 500 + s * (330 + rng() * 40), y0 = 440 + rng() * 120;
      g.beginPath(); g.moveTo(x0, y0);
      g.bezierCurveTo(x0 - s * 60, y0 + rng() * 40 - 20, x0 - s * 100, y0 + rng() * 60 - 30, x0 - s * (120 + rng() * 60), y0 + rng() * 80 - 40);
      g.stroke();
    }
    const hues = [['#7cc4a0', '#1f5e47'], ['#7aa8e6', '#1d3f7a'], ['#d9a050', '#6b4214'], ['#b087e6', '#432477']];
    const hc = hues[Math.floor(rng() * hues.length)];
    const ig2 = g.createRadialGradient(500, 500, 30, 500, 500, 130); ig2.addColorStop(0, hc[0]); ig2.addColorStop(1, hc[1]);
    g.fillStyle = ig2; g.beginPath(); g.arc(500, 500, 128, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.2)'; g.lineWidth = 2;
    for (let a = 0; a < TAU; a += 0.1) { g.beginPath(); g.moveTo(500 + Math.cos(a) * 58, 500 + Math.sin(a) * 58); g.lineTo(500 + Math.cos(a + 0.06) * 122, 500 + Math.sin(a + 0.06) * 122); g.stroke(); }
    g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 7; g.beginPath(); g.arc(500, 500, 128, 0, TAU); g.stroke();
    g.fillStyle = '#0b0b0e'; g.beginPath(); g.arc(500, 500, 56, 0, TAU); g.fill();
    g.restore();
    g.strokeStyle = '#21140f'; g.lineWidth = 6; g.lineCap = 'round';
    for (let i = 1; i < 18; i++) {
      const t = i / 18, x = 175 + 650 * t, y = 500 - 4 * t * (1 - t) * 124;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (t - 0.5) * 50, y - 40, x + (t - 0.5) * 110, y - 64); g.stroke();
      const yl = 500 + 4 * t * (1 - t) * 124;
      if (i % 2) { g.lineWidth = 4; g.beginPath(); g.moveTo(x, yl); g.quadraticCurveTo(x + (t - 0.5) * 30, yl + 24, x + (t - 0.5) * 60, yl + 36); g.stroke(); g.lineWidth = 6; }
    }
    const mg = B.mat.g;
    mg.fillStyle = matCol(MAT.sclera); mg.fill(scl);
    mg.fillStyle = matCol(MAT.iris); mg.beginPath(); mg.arc(500, 500, 128, 0, TAU); mg.fill();
    mg.fillStyle = matCol(MAT.dark); mg.beginPath(); mg.arc(500, 500, 54, 0, TAU); mg.fill();
    const ig = B.ins.g; ig.fillStyle = '#fff'; ig.fill(scl); ig.strokeStyle = '#fff'; ig.lineWidth = 50; ig.stroke(scl); ig.fillStyle = '#000'; ig.beginPath(); ig.arc(500, 500, 140, 0, TAU); ig.fill();
    S.oilZone = 0;
  }

  function towelBg(B) {
    const theme = byId(THEMES, save.equipped.bg);
    paintBase(B, theme.towel, MAT.towel);
    const g = B.alb.g;
    g.fillStyle = 'rgba(255,255,255,0.35)';
    for (let y = 0; y < 1000; y += 60) g.fillRect(0, y, 1000, 18);
    mottle(B, 0.25, S.seed + 6);
  }
  function woodBg(B) {
    paintBase(B, '#c99a68', MAT.wood);
    const g = B.alb.g, rng = mulberry32(S.seed + 8);
    for (let y = 0; y < 1000; y += 6) { g.fillStyle = `rgba(${90 + rng() * 40},${55 + rng() * 25},25,${0.05 + rng() * 0.1})`; g.fillRect(0, y, 1000, 3 + rng() * 4); }
    g.strokeStyle = 'rgba(80,45,20,0.35)'; g.lineWidth = 3;
    for (const y of [180, 420, 660, 900]) { g.beginPath(); g.moveTo(0, y); g.lineTo(1000, y); g.stroke(); }
    mottle(B, 0.3, S.seed + 7);
  }
  function limb(B, shapes, nails, nailBoxes, creases, tone) {
    const fill = (g) => shapes.forEach((p) => g.fill(p));
    addPillow(B, fill, 0.62, 34);
    addPillow(B, (g) => nails.forEach((p) => g.fill(p)), 0.07, 5, false);
    if (creases) addPillow(B, (g) => { g.lineWidth = 7; g.lineCap = 'round'; creases(g); }, -0.035, 3, false);
    const g = B.alb.g;
    g.save();
    const clip = new Path2D(); shapes.forEach((p) => clip.addPath(p));
    g.clip(clip);
    const grd = g.createLinearGradient(150, 0, 850, 0); grd.addColorStop(0, tone.deep); grd.addColorStop(0.5, tone.base); grd.addColorStop(1, tone.deep);
    g.fillStyle = grd; g.fillRect(0, 0, 1000, 1000);
    g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.55; g.drawImage(makeNoise(160, 160, S.seed + 12, false), 0, 0, 1000, 1000);
    g.restore();
    if (creases) { g.strokeStyle = hexA(tone.line, 0.4); g.lineWidth = 4; creases(g); }
    nails.forEach((p, n) => {
      const [x, y, w, h] = nailBoxes[n];
      const ng = g.createLinearGradient(0, y, 0, y + h);
      ng.addColorStop(0, '#fbf1e6'); ng.addColorStop(0.22, '#f5d6c8'); ng.addColorStop(1, '#ebb9ab');
      g.fillStyle = ng; g.fill(p);
    });
    B.mat.g.fillStyle = matCol(MAT.skin); shapes.forEach((p) => B.mat.g.fill(p));
    B.mat.g.fillStyle = matCol(MAT.nail); nails.forEach((p) => B.mat.g.fill(p));
    B.ins.g.fillStyle = '#fff'; shapes.forEach((p) => B.ins.g.fill(p));
  }
  function geoHand(B) {
    towelBg(B);
    const shapes = [];
    [[300, 170, 100, 450], [410, 110, 105, 510], [525, 150, 100, 470], [635, 250, 88, 370]].forEach(([x, y, w, h]) => shapes.push(roundRectPath(new Path2D(), x, y, w, h, 50)));
    shapes.push(roundRectPath(new Path2D(), 290, 520, 440, 470, 120));
    const th = new Path2D(); th.ellipse(215, 610, 62, 150, -0.6, 0, TAU); shapes.push(th);
    const nails = [], boxes = [[318, 185, 64, 92], [430, 125, 66, 96], [543, 165, 64, 92], [650, 265, 58, 82], [134, 474, 68, 96]];
    boxes.slice(0, 4).forEach(([x, y, w, h]) => nails.push(roundRectPath(new Path2D(), x, y, w, h, 30)));
    const tn = new Path2D(); tn.ellipse(168, 522, 34, 48, -0.6, 0, TAU); nails.push(tn);
    limb(B, shapes, nails, boxes, (g) => { [[350, 420], [462, 380], [575, 410], [679, 470]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 22, 1.1 * Math.PI, 1.9 * Math.PI); g.stroke(); }); }, sceneTone());
  }
  // Pie visto desde arriba: dedos ahusados, uñas con cutícula, tendones y empeine
  const FOOT_TOES = [
    // x base, y base, ancho, largo, ángulo
    [366, 392, 138, 175, -0.1],
    [482, 362, 88, 150, -0.02],
    [566, 376, 82, 136, 0.07],
    [640, 410, 76, 120, 0.16],
    [700, 458, 68, 100, 0.27],
  ];
  function toePath(t, inset = 0) {
    const [bx, by, w, len, a] = t, p = new Path2D();
    const hw = w / 2 - inset, top = -len + inset;
    p.moveTo(-hw * 0.96, 30);
    p.bezierCurveTo(-hw * 1.04, -len * 0.45, -hw * 1.02, top + hw * 0.9, -hw * 0.55, top + hw * 0.2);
    p.bezierCurveTo(-hw * 0.25, top - 2, hw * 0.25, top - 2, hw * 0.55, top + hw * 0.2);
    p.bezierCurveTo(hw * 1.02, top + hw * 0.9, hw * 1.04, -len * 0.45, hw * 0.96, 30);
    p.closePath();
    const out = new Path2D(); out.addPath(p, new DOMMatrix().translate(bx, by).rotate(a * 180 / Math.PI)); return out;
  }
  function toeNail(t) {
    const [bx, by, w, len, a] = t, p = new Path2D();
    const nw = w * 0.34, top = -len + w * 0.16, nl = len * (t === FOOT_TOES[0] ? 0.36 : 0.3);
    p.moveTo(-nw, top + nl);
    p.bezierCurveTo(-nw * 1.08, top + nl * 0.4, -nw * 0.85, top, 0, top - 2);
    p.bezierCurveTo(nw * 0.85, top, nw * 1.08, top + nl * 0.4, nw, top + nl);
    p.bezierCurveTo(nw * 0.5, top + nl * 1.14, -nw * 0.5, top + nl * 1.14, -nw, top + nl);
    p.closePath();
    const m = new DOMMatrix().translate(bx, by).rotate(a * 180 / Math.PI);
    const out = new Path2D(); out.addPath(p, m);
    return { path: out, m, nw, top, nl };
  }
  function footBody() {
    const p = new Path2D();
    p.moveTo(292, 380);
    p.bezierCurveTo(272, 500, 290, 610, 330, 700);
    p.bezierCurveTo(356, 780, 352, 900, 368, 1010);
    p.lineTo(660, 1010);
    p.bezierCurveTo(664, 900, 676, 790, 696, 690);
    p.bezierCurveTo(722, 590, 752, 500, 742, 420);
    p.bezierCurveTo(690, 360, 420, 330, 292, 380);
    p.closePath();
    return p;
  }
  function geoFoot(B) {
    towelBg(B);
    const tone = sceneTone(), body = footBody(), toes = FOOT_TOES.map((t) => toePath(t));
    const nails = FOOT_TOES.map(toeNail);
    // Volumen general, empeine, dedos y huesos del tobillo
    addPillow(B, (g) => { g.fill(body); toes.forEach((p) => g.fill(p)); }, 0.5, 46);
    addPillow(B, (g) => toes.forEach((p) => g.fill(p)), 0.16, 16, false);
    addVolume(B, 500, 660, 210, 330, 0.24, 0.05, 1.6);
    addVolume(B, 360, 930, 52, 70, 0.08, 0, 2); addVolume(B, 662, 950, 46, 64, 0.07, 0, 2);
    addVolume(B, 330, 430, 70, 60, 0.07, 0, 2);
    // Tendones extensores: crestas finas desde la base de los dedos hacia el tobillo
    addPillow(B, (g) => {
      g.lineCap = 'round';
      FOOT_TOES.slice(0, 4).forEach(([bx, by], i) => { g.lineWidth = i === 0 ? 22 : 13; g.beginPath(); g.moveTo(bx, by + 10); g.quadraticCurveTo(bx + (500 - bx) * 0.3, by + 260, 470 + i * 22, 940); g.stroke(); });
    }, 0.025, 12, false);
    // Pliegues de las articulaciones
    const creases = (g) => FOOT_TOES.forEach((t) => {
      const [bx, by, w, len, a] = t;
      g.save(); g.translate(bx, by); g.rotate(a);
      for (const f of [0.42, 0.47]) { g.beginPath(); g.moveTo(-w * 0.32, -len * f); g.quadraticCurveTo(0, -len * f + 6, w * 0.32, -len * f); g.stroke(); }
      g.restore();
    });
    addPillow(B, (g) => { g.lineWidth = 4; g.lineCap = 'round'; creases(g); }, -0.025, 2, false);
    // Uñas: placa ligeramente abombada
    addPillow(B, (g) => nails.forEach((n) => g.fill(n.path)), 0.05, 4, false);
    addPillow(B, (g) => { g.lineWidth = 5; nails.forEach((n) => g.stroke(n.path)); }, -0.02, 2, false);
    const g = B.alb.g;
    const grd = g.createLinearGradient(260, 0, 760, 0); grd.addColorStop(0, tone.deep); grd.addColorStop(0.45, tone.base); grd.addColorStop(1, tone.deep);
    const skinNoise = makeNoise(160, 160, S.seed + 12, false);
    [body, ...toes].forEach((p) => {
      g.save(); g.clip(p); g.fillStyle = grd; g.fillRect(0, 0, 1000, 1000);
      g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.3; g.drawImage(skinNoise, 0, 0, 1000, 1000); g.restore();
    });
    g.save();
    const clip = new Path2D(); clip.addPath(body); toes.forEach((p) => clip.addPath(p));
    g.clip(clip, 'nonzero');
    // Puntas de los dedos y nudillos más rosados
    FOOT_TOES.forEach(([bx, by, w, len, a]) => {
      const tx = bx + Math.sin(a) * len * 0.8, ty = by - Math.cos(a) * len * 0.8;
      radial(g, tx, ty, w * 0.75, 'rgba(210,110,100,0.16)');
      const kx = bx + Math.sin(a) * len * 0.45, ky = by - Math.cos(a) * len * 0.45;
      radial(g, kx, ky, w * 0.5, 'rgba(150,80,60,0.1)');
    });
    radial(g, 360, 930, 80, 'rgba(150,85,65,0.1)'); radial(g, 662, 950, 70, 'rgba(150,85,65,0.1)');
    g.restore();
    g.strokeStyle = hexA(tone.line || '#6b4030', 0.22); g.lineWidth = 3; creases(g);
    // Uñas con lúnula, borde libre y cutícula
    nails.forEach((n) => {
      g.save(); g.setTransform(B.ts, 0, 0, B.ts, 0, 0); g.transform(n.m.a, n.m.b, n.m.c, n.m.d, n.m.e, n.m.f);
      const { nw, top, nl } = n;
      const ng = g.createLinearGradient(0, top, 0, top + nl);
      ng.addColorStop(0, '#f6efe6'); ng.addColorStop(0.12, '#efd9cc'); ng.addColorStop(0.75, '#e8b8a8'); ng.addColorStop(1, '#f0d2c6');
      g.restore();
      g.save(); g.clip(n.path);
      g.setTransform(B.ts, 0, 0, B.ts, 0, 0); g.transform(n.m.a, n.m.b, n.m.c, n.m.d, n.m.e, n.m.f);
      g.fillStyle = ng; g.fillRect(-nw * 1.3, top - 10, nw * 2.6, nl * 1.4);
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(0, top + nl * 1.02, nw * 0.6, nl * 0.2, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(-nw * 0.15, top, nw * 0.3, nl);
      g.restore();
      g.save(); g.setTransform(B.ts, 0, 0, B.ts, 0, 0); g.transform(n.m.a, n.m.b, n.m.c, n.m.d, n.m.e, n.m.f);
      g.strokeStyle = 'rgba(160,80,70,0.45)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(-nw, top + nl); g.bezierCurveTo(-nw * 0.5, top + nl * 1.16, nw * 0.5, top + nl * 1.16, nw, top + nl); g.stroke();
            g.restore();
    });
    B.mat.g.fillStyle = matCol(MAT.skin); B.mat.g.fill(body); toes.forEach((p) => B.mat.g.fill(p));
    B.mat.g.fillStyle = matCol(MAT.nail); nails.forEach((n) => B.mat.g.fill(n.path));
    B.ins.g.fillStyle = '#fff'; B.ins.g.fill(body); toes.forEach((p) => B.ins.g.fill(p));
  }
  function geoToe(B) {
    towelBg(B);
    const shapes = [roundRectPath(new Path2D(), 300, 110, 400, 900, 200)];
    const nails = [roundRectPath(new Path2D(), 362, 160, 276, 280, 120)];
    limb(B, shapes, nails, [[362, 160, 276, 280]], (g) => { for (const y of [600, 630, 662]) { g.beginPath(); g.moveTo(360, y); g.quadraticCurveTo(500, y - 22, 640, y); g.stroke(); } }, sceneTone());
  }
  // Zapatilla de perfil (puntera a la derecha): paneles, puntera, contrafuerte, cuello, lengüeta, ojales, cordones, costuras y suela
  function sneakerUpper() {
    const up = new Path2D();
    up.moveTo(140, 712);
    up.bezierCurveTo(118, 600, 132, 470, 196, 408);
    up.bezierCurveTo(232, 376, 284, 372, 318, 392);
    up.bezierCurveTo(352, 420, 404, 424, 432, 396);
    up.lineTo(452, 352); up.bezierCurveTo(476, 340, 506, 346, 516, 364);
    up.bezierCurveTo(580, 420, 668, 478, 752, 528);
    up.bezierCurveTo(846, 566, 912, 620, 916, 712);
    up.closePath();
    return up;
  }
  function geoSneaker(B) {
    woodBg(B);
    const theme = byId(THEMES, save.equipped.bg), accent = theme.dark ? '#6f78c9' : '#d9776a';
    const up = sneakerUpper();
    const mid = new Path2D();
    mid.moveTo(112, 700); mid.lineTo(930, 700); mid.bezierCurveTo(950, 704, 952, 730, 936, 748);
    mid.bezierCurveTo(900, 772, 820, 774, 720, 770); mid.lineTo(170, 776); mid.bezierCurveTo(122, 776, 104, 740, 112, 700); mid.closePath();
    const out = new Path2D();
    out.moveTo(150, 766); out.lineTo(900, 760); out.bezierCurveTo(930, 762, 936, 790, 912, 800);
    out.lineTo(170, 812); out.bezierCurveTo(140, 812, 128, 780, 150, 766); out.closePath();
    const toeCap = new Path2D();
    toeCap.moveTo(752, 528); toeCap.bezierCurveTo(846, 566, 912, 620, 916, 712); toeCap.lineTo(760, 712);
    toeCap.bezierCurveTo(770, 650, 760, 580, 752, 528); toeCap.closePath();
    const heel = new Path2D();
    heel.moveTo(140, 712); heel.bezierCurveTo(118, 600, 132, 470, 196, 408); heel.bezierCurveTo(250, 470, 300, 560, 318, 712); heel.closePath();
    const eyestay = new Path2D();
    eyestay.moveTo(432, 396); eyestay.bezierCurveTo(520, 452, 610, 500, 712, 540); eyestay.lineTo(690, 588);
    eyestay.bezierCurveTo(590, 552, 500, 506, 404, 452); eyestay.closePath();
    const stripe = new Path2D();
    stripe.moveTo(300, 650); stripe.bezierCurveTo(420, 600, 560, 560, 700, 600); stripe.bezierCurveTo(600, 600, 470, 640, 330, 690); stripe.closePath();
    const tongue = new Path2D();
    tongue.moveTo(430, 400); tongue.bezierCurveTo(424, 360, 440, 330, 470, 326); tongue.bezierCurveTo(500, 324, 520, 340, 522, 372); tongue.lineTo(470, 420); tongue.closePath();
    const eyelets = [];
    for (let i = 0; i < 6; i++) { const t = i / 5; eyelets.push([448 + 250 * t, 418 + 128 * t - 18 * t * (1 - t)]); }
    // Relieve
    addPillow(B, (g) => g.fill(up), 0.55, 34);
    addPillow(B, (g) => g.fill(tongue), 0.12, 10);
    addPillow(B, (g) => { g.lineWidth = 30; g.lineCap = 'round'; g.beginPath(); g.moveTo(200, 404); g.bezierCurveTo(250, 372, 300, 380, 322, 396); g.bezierCurveTo(356, 424, 404, 424, 432, 398); g.stroke(); }, 0.1, 12);
    addPillow(B, (g) => { g.fill(toeCap); g.fill(heel); g.fill(eyestay); g.fill(stripe); }, 0.035, 2.5, false);
    addPillow(B, (g) => g.fill(mid), 0.3, 9);
    addPillow(B, (g) => g.fill(out), 0.18, 4, false);
    addPillow(B, (g) => { for (let x = 170; x < 900; x += 26) { g.fillRect(x, 798, 12, 16); } }, -0.06, 1.5, false);
    addPillow(B, (g) => { g.lineWidth = 2.4; g.beginPath(); g.moveTo(150, 734); g.bezierCurveTo(400, 738, 700, 736, 925, 728); g.stroke(); }, -0.04, 1.5, false);
    addPillow(B, (g) => eyelets.forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 9, 0, TAU); g.lineWidth = 5; g.stroke(); }), 0.04, 1.5, false);
    const laces = (g) => {
      for (let i = 0; i < 5; i++) {
        const [x0, y0] = eyelets[i], [x1, y1] = eyelets[i + 1];
        g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + 6, (y0 + y1) / 2 - 22, x1 + 18, y1 - 30); g.stroke();
        g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo((x0 + x1) / 2 - 6, (y0 + y1) / 2 - 18, x0 + 24, y0 - 34); g.stroke();
      }
      g.beginPath(); g.moveTo(eyelets[0][0], eyelets[0][1]); g.bezierCurveTo(420, 380, 380, 470, 392, 540); g.stroke();
      g.beginPath(); g.moveTo(eyelets[0][0] + 6, eyelets[0][1]); g.bezierCurveTo(470, 360, 470, 450, 430, 520); g.stroke();
    };
    addPillow(B, (g) => { g.lineWidth = 11; g.lineCap = 'round'; laces(g); }, 0.08, 3, false);
    // Color
    const g = B.alb.g;
    g.fillStyle = '#e9ecef'; g.fill(up);
    g.save(); g.clip(up);
    // Malla del empeine: trama fina
    g.strokeStyle = 'rgba(120,128,140,0.13)'; g.lineWidth = 1.4;
    for (let x = -400; x < 1200; x += 9) { g.beginPath(); g.moveTo(x, 300); g.lineTo(x + 500, 800); g.stroke(); g.beginPath(); g.moveTo(x, 800); g.lineTo(x + 500, 300); g.stroke(); }
    g.fillStyle = '#f6f7f8'; g.fill(toeCap); g.fill(heel); g.fill(eyestay);
    g.fillStyle = accent; g.fill(stripe);
    const sh = g.createLinearGradient(0, 380, 0, 712); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(90,96,110,0.12)');
    g.fillStyle = sh; g.fillRect(100, 300, 860, 420);
    g.restore();
    g.fillStyle = '#dfe3e8'; g.fill(tongue);
    g.fillStyle = '#5a6070'; g.beginPath(); g.ellipse(476, 344, 26, 10, -0.1, 0, TAU); g.fill();
    // Forro del cuello
    g.strokeStyle = '#4a5060'; g.lineWidth = 12; g.lineCap = 'round';
    g.beginPath(); g.moveTo(206, 404); g.bezierCurveTo(252, 378, 298, 384, 320, 398); g.bezierCurveTo(356, 424, 404, 424, 428, 402); g.stroke();
    // Costuras
    g.strokeStyle = 'rgba(70,76,90,0.55)'; g.lineWidth = 2.2; g.setLineDash([7, 6]);
    g.save(); g.clip(up);
    g.translate(0, 0);
    [toeCap, heel, eyestay, stripe].forEach((p) => g.stroke(p));
    g.restore();
    g.setLineDash([]);
    // Suela
    g.fillStyle = '#fbfbfa'; g.fill(mid);
    g.strokeStyle = 'rgba(150,150,140,0.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(150, 734); g.bezierCurveTo(400, 738, 700, 736, 925, 728); g.stroke();
    g.fillStyle = '#b98e5a'; g.fill(out);
    g.save(); g.clip(out); g.fillStyle = 'rgba(70,45,20,0.35)'; for (let x = 170; x < 900; x += 26) g.fillRect(x, 798, 12, 16); g.restore();
    // Ojales y cordones
    eyelets.forEach(([x, y]) => { g.fillStyle = '#9aa0aa'; g.beginPath(); g.arc(x, y, 10, 0, TAU); g.fill(); g.fillStyle = '#2b2f38'; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); });
    g.strokeStyle = '#fafafa'; g.lineWidth = 10; g.lineCap = 'round'; laces(g);
    g.strokeStyle = 'rgba(120,120,130,0.4)'; g.lineWidth = 1.5; laces(g);
    const mg = B.mat.g;
    mg.fillStyle = matCol(MAT.fabric); mg.fill(up); mg.fill(tongue);
    mg.fillStyle = matCol(MAT.rubber); mg.fill(toeCap); mg.fill(heel); mg.fill(eyestay); mg.fill(stripe); mg.fill(mid); mg.fill(out);
    B.ins.g.fillStyle = '#fff'; B.ins.g.fill(up); B.ins.g.fill(mid); B.ins.g.fill(tongue);
  }
  function geoPan(B) {
    woodBg(B);
    const outer = new Path2D(); outer.arc(470, 470, 400, 0, TAU);
    const inner = new Path2D(); inner.arc(470, 470, 345, 0, TAU);
    const handle = new Path2D(); handle.moveTo(745, 720); handle.lineTo(780, 690); handle.lineTo(975, 885); handle.lineTo(940, 920); handle.closePath();
    addPillow(B, (g) => g.fill(handle), 0.22, 10);
    addPillow(B, (g) => g.fill(outer), 0.4, 16, false);
    addVolume(B, 470, 470, 350, 350, -0.18, 0, 0.5);
    const g = B.alb.g;
    g.fillStyle = '#2a2a2e'; g.fill(handle);
    g.fillStyle = '#55585f'; g.fill(outer);
    const gr = g.createRadialGradient(420, 400, 40, 470, 470, 350); gr.addColorStop(0, '#5a5e66'); gr.addColorStop(1, '#2c2e33');
    g.fillStyle = gr; g.fill(inner);
    B.mat.g.fillStyle = matCol(MAT.metal); B.mat.g.fill(outer);
    B.mat.g.fillStyle = matCol(MAT.rubber); B.mat.g.fill(handle);
    B.ins.g.fillStyle = '#fff'; B.ins.g.fill(inner);
    S.panCenter = [470, 470];
  }

  // --- Construye la superficie completa del caso ---
  function buildSurface() {
    const T = S.T, B = makeBuilder(T);
    ({ nose: geoNose, back: geoBack, eye: geoEye, hand: geoHand, foot: geoFoot, toe: geoToe, sneaker: geoSneaker, pan: geoPan })[S.caseId](B);
    const HS = 120 * B.ts, real = set01('realism');
    const Hh = B.H;
    for (let i = 0; i < Hh.length; i++) Hh[i] *= HS;
    // Materiales, área de trabajo y albedo
    const md = B.mat.c.getContext('2d').getImageData(0, 0, T, T).data;
    const idd = B.ins.c.getContext('2d').getImageData(0, 0, T, T).data;
    const ad = B.alb.c.getContext('2d').getImageData(0, 0, T, T).data;
    const M = new Uint8Array(T * T), INS = new Uint8Array(T * T), A = new Uint8ClampedArray(T * T * 3);
    for (let i = 0; i < T * T; i++) {
      M[i] = clamp(Math.round(md[i * 4] / 20), 0, 9);
      INS[i] = idd[i * 4] > 127 ? 1 : 0;
      A[i * 3] = ad[i * 4]; A[i * 3 + 1] = ad[i * 4 + 1]; A[i * 3 + 2] = ad[i * 4 + 2];
    }
    // Microrrelieve por material
    const fine = readGray(makeNoise(T, T, S.seed + 31, true));
    const rng = mulberry32(S.seed + 41);
    const pc = S.panCenter;
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const i = y * T + x, m = M[i], n = fine[i] - 0.5;
      if (m === MAT.skin) Hh[i] += n * (0.2 + 0.45 * real);
      else if (m === MAT.towel) Hh[i] += (rng() - 0.5) * 1.1 + n * 2.2;
      else if (m === MAT.fabric) Hh[i] += Math.sin(x * 0.9) * Math.sin(y * 0.9) * 0.25 + n * 0.25;
      else if (m === MAT.wood) Hh[i] += n * 1.2 + Math.sin(y * 0.35 + n * 3) * 0.25;
      else if (m === MAT.metal && pc) Hh[i] += Math.sin(Math.hypot(x - pc[0] * B.ts, y - pc[1] * B.ts) * 1.4) * 0.12 + n * 0.1;
      else if (m === MAT.rubber) Hh[i] += n * 0.5;
      else if (m === MAT.sclera || m === MAT.iris) Hh[i] += n * 0.15;
    }
    // Poros con profundidad
    if (S.kind === 'skin' || SCENES[S.caseId].skin || S.caseId === 'eye') {
      const dens = (S.client ? S.client.pores : 1) * (0.4 + 1.2 * set01('pores'));
      const count = Math.round(T * T / 720 * dens);
      for (let k = 0; k < count; k++) {
        const x = 2 + Math.floor(rng() * (T - 4)), y = 2 + Math.floor(rng() * (T - 4)), i = y * T + x;
        if (M[i] !== MAT.skin) continue;
        const onZone = INS[i] ? 1 : 0.55;
        const r = (0.4 + rng() * 0.5) * onZone * (T / 768);
        const R = Math.ceil(r + 1);
        for (let yy = -R; yy <= R; yy++) for (let xx = -R; xx <= R; xx++) {
          const d = Math.hypot(xx, yy) / r;
          if (d >= 1) continue;
          const j = (y + yy) * T + (x + xx);
          Hh[j] -= (1 - d * d) * (0.25 + 0.35 * real) * onZone;
          const f = 1 - (1 - d) * 0.035 * onZone;
          A[j * 3] *= f; A[j * 3 + 1] *= f; A[j * 3 + 2] *= f;
        }
      }
      // Vellos finos
      const hairs = Math.round(T * T / 9000 * (0.3 + set01('hair')));
      for (let k = 0; k < hairs; k++) {
        let x = rng() * T, y = rng() * T;
        const a = rng() * TAU, len = (4 + rng() * 6) * (T / 768);
        for (let s = 0; s < len; s++) {
          const j = Math.floor(y) * T + Math.floor(x);
          if (j > 0 && j < T * T && M[j] === MAT.skin) { A[j * 3] *= 0.93; A[j * 3 + 1] *= 0.92; A[j * 3 + 2] *= 0.91; }
          x += Math.cos(a); y += Math.sin(a);
        }
      }
    }
    S.H = Hh; S.D = new Float32Array(T * T); S.M = M; S.ins = INS; S.A = A;
    S.red = new Float32Array(GR * GR); S.oil = new Float32Array(GR * GR); S.wet = new Float32Array(GR * GR); S.warm = new Float32Array(GR * GR);
    // Grasa inicial (zona T)
    const oilBase = (S.client ? S.client.oil : 0.4) * (0.3 + 0.9 * set01('sebum'));
    for (let gy = 0; gy < GR; gy++) for (let gx = 0; gx < GR; gx++) {
      const x = Math.floor(((gx + 0.5) / GR) * T), y = Math.floor(((gy + 0.5) / GR) * T);
      const m = M[y * T + x];
      S.oil[gy * GR + gx] = m === MAT.skin ? oilBase * (INS[y * T + x] ? 1 : 0.45) * (S.oilZone == null ? 0.4 : S.oilZone || 0.3) : 0;
    }
    S.lit = document.createElement('canvas'); S.lit.width = T; S.lit.height = T;
    S.litCtx = S.lit.getContext('2d');
    S.litImg = S.litCtx.createImageData(T, T);
    S.hbuf = new Float32Array(1);
    setLight(CAM.light, false);
  }

  function setLight(idx, relight = true) {
    CAM.light = idx;
    const L = LIGHTS[idx].L, n = Math.hypot(L[0], L[1], L[2]);
    S.L = [L[0] / n, L[1] / n, L[2] / n];
    const hx = S.L[0], hy = S.L[1], hz = S.L[2] + 1, hn = Math.hypot(hx, hy, hz);
    S.Hv = [hx / hn, hy / hn, hz / hn];
    if (relight) { S.fullY = 0; }
  }

  // Texturas para limpieza: escamas de costra, burbujas y grano
  function buildCleanTextures() {
    const T = S.T, rng = mulberry32(S.seed + 51);
    const c = document.createElement('canvas'); c.width = T; c.height = T;
    const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, T, T);
    const n = Math.round((T * T) / 70);
    for (let k = 0; k < n; k++) {
      const x = rng() * T, y = rng() * T, r = (2 + rng() * 5) * (T / 768);
      const v = 120 + rng() * 135;
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.beginPath();
      for (let j = 0; j < 6; j++) { const a = (j / 6) * TAU + rng() * 0.6, q = r * (0.6 + rng() * 0.6); if (j) g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); else g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
      g.closePath(); g.fill();
    }
    S.FLAKE = readGray(c);
    g.fillStyle = '#000'; g.fillRect(0, 0, T, T);
    const nb = Math.round((T * T) / 55);
    for (let k = 0; k < nb; k++) {
      const x = rng() * T, y = rng() * T, r = (1.2 + rng() * rng() * 6) * (T / 768);
      const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
      gr.addColorStop(0, '#fff'); gr.addColorStop(0.7, '#bbb'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
    S.BUB = readGray(c);
    const gn = readGray(makeNoise(T, T, S.seed + 52, true));
    for (let i = 0; i < gn.length; i++) gn[i] = 0.65 + gn[i] * 0.7;
    S.GRAIN = gn;
  }

  // --- Iluminación por píxel (solo en las zonas que cambian) ---
  function markDirtyV(vx, vy, rv) {
    if (!S || !S.ts) return;
    const ts = S.ts;
    markDirtyT((vx - rv) * ts, (vy - rv) * ts, (vx + rv) * ts, (vy + rv) * ts);
  }
  function markDirtyT(x0, y0, x1, y1) {
    const d = S.dirty;
    if (!d) S.dirty = [x0, y0, x1, y1];
    else { d[0] = Math.min(d[0], x0); d[1] = Math.min(d[1], y0); d[2] = Math.max(d[2], x1); d[3] = Math.max(d[3], y1); }
  }

  function relightRect(x0, y0, x1, y1) {
    const T = S.T;
    x0 = Math.max(1, Math.floor(x0)); y0 = Math.max(1, Math.floor(y0));
    x1 = Math.min(T - 2, Math.ceil(x1)); y1 = Math.min(T - 2, Math.ceil(y1));
    if (x1 < x0 || y1 < y0) return;
    const w = x1 - x0 + 3, h = y1 - y0 + 3;
    if (S.hbuf.length < w * h) S.hbuf = new Float32Array(Math.ceil(w * h * 1.3));
    const hb = S.hbuf, Hh = S.H, D = S.D, clean = S.kind === 'clean' && S.dirt;
    const ts = S.ts, crustAmp = 9 * (T / 768), foamAmp = 4.5 * (T / 768);
    const dirt = S.dirt, FL = S.FLAKE, BU = S.BUB;
    for (let yy = 0; yy < h; yy++) {
      const y = y0 - 1 + yy, v = y / T;
      for (let xx = 0; xx < w; xx++) {
        const x = x0 - 1 + xx, i = y * T + x;
        let hv = Hh[i] + D[i];
        if (clean) {
          const u = x / T;
          const c = sg(dirt.crust, GC, u, v);
          if (c > 0.01) hv += Math.min(1, c * 1.3) * FL[i] * crustAmp;
          const f = sg(dirt.foam, GC, u, v);
          if (f > 0.01) hv += f * BU[i] * foamAmp;
        }
        hb[yy * w + xx] = hv;
      }
    }
    const out = S.litImg.data, A = S.A, M = S.M, L = S.L, Hv = S.Hv;
    const real = set01('realism'), shineK = 0.35 + 1.3 * set01('shine');
    const aoK = 0.02 + 0.045 * real, sssK = 0.7 + 1.0 * real;
    const pal = clean ? S.palRgb : null;
    for (let y = y0; y <= y1; y++) {
      const v = y / T;
      for (let x = x0; x <= x1; x++) {
        const bi = (y - y0 + 1) * w + (x - x0 + 1);
        const hc = hb[bi], hl = hb[bi - 1], hr = hb[bi + 1], hu = hb[bi - w], hd = hb[bi + w];
        let nx = hl - hr, ny = hu - hd;
        const inv = 1 / Math.sqrt(nx * nx + ny * ny + 1);
        nx *= inv; ny *= inv; const nz = inv;
        const ndl = nx * L[0] + ny * L[1] + nz * L[2], dif = Math.max(0, (ndl + 0.3) / 1.3);
        const cav = hl + hr + hu + hd - 4 * hc;
        let ao = 1 - cav * aoK; ao = ao < 0.5 ? 0.5 : ao > 1.15 ? 1.15 : ao;
        const i = y * T + x, m = M[i], u = x / T;
        let r = A[i * 3], g = A[i * 3 + 1], b = A[i * 3 + 2];
        let spec = MSPEC[m];
        let gloss = 0.25;
        const red = sg(S.red, GR, u, v);
        if (red > 0.004) { const k = red * 0.6; r += (205 - r) * k; g += (68 - g) * k; b += (62 - b) * k; }
        const wet = sg(S.wet, GR, u, v);
        if (m === MAT.skin) gloss += sg(S.oil, GR, u, v) * 1.6;
        if (wet > 0.01) { gloss += wet * 1.4; const k = 1 - wet * 0.08; r *= k; g *= k; b *= k; }
        if (clean) {
          const gr = S.GRAIN[i];
          const st = sg(dirt.stain, GC, u, v), md = sg(dirt.mud, GC, u, v), du = sg(dirt.dust, GC, u, v);
          const cr = sg(dirt.crust, GC, u, v), fo = sg(dirt.foam, GC, u, v), sh = sg(dirt.shine, GC, u, v);
          let a;
          if (st > 0.01) { a = Math.min(1, st * 0.8 * gr); r += (pal.stain[0] - r) * a; g += (pal.stain[1] - g) * a; b += (pal.stain[2] - b) * a; }
          if (md > 0.01) { a = Math.min(1, md * 1.05 * gr); r += (pal.mud[0] * gr - r) * a; g += (pal.mud[1] * gr - g) * a; b += (pal.mud[2] * gr - b) * a; spec *= 1 - a * 0.7; }
          if (du > 0.01) { a = Math.min(1, du * 0.8 * gr); r += (pal.dust[0] - r) * a; g += (pal.dust[1] - g) * a; b += (pal.dust[2] - b) * a; spec *= 1 - a * 0.8; }
          if (cr > 0.02) {
            const fl = FL[i];
            a = Math.min(1, cr * 1.5) * (fl > 0.2 ? 1 : 0.55);
            const c0 = pal.crust[0], c1 = pal.crust[1];
            const cr0 = c0[0] + (c1[0] - c0[0]) * fl, cg0 = c0[1] + (c1[1] - c0[1]) * fl, cb0 = c0[2] + (c1[2] - c0[2]) * fl;
            r += (cr0 - r) * a; g += (cg0 - g) * a; b += (cb0 - b) * a; spec *= 1 - a * 0.85;
          }
          if (fo > 0.01) { a = Math.min(1, fo * (0.55 + BU[i] * 0.6)); r += (250 - r) * a; g += (252 - g) * a; b += (255 - b) * a; gloss += fo * 1.2; }
          if (sh > 0.01) { gloss += sh * 1.6; spec = Math.max(spec, MSPEC[m] + sh * 0.5); }
        }
        let shade = (0.42 + 0.68 * dif) * ao;
        let R = r * shade, G = g * shade, Bc = b * shade;
        if (MSSS[m] > 0) { const s = (1 - dif) * MSSS[m] * sssK; R += s * 30; G += s * 9; Bc += s * 5; }
        const nh = nx * Hv[0] + ny * Hv[1] + nz * Hv[2];
        if (nh > 0) {
          const sp = spec * gloss * shineK;
          if (sp > 0.004) {
            const p = Math.pow(nh, MSHIN[m]) * sp * 255;
            if (m === MAT.metal) { R += p * (0.6 + r / 400); G += p * (0.6 + g / 400); Bc += p * (0.6 + b / 400); }
            else { R += p; G += p; Bc += p; }
          }
        }
        const o = i * 4;
        out[o] = R; out[o + 1] = G; out[o + 2] = Bc; out[o + 3] = 255;
      }
    }
    S.litCtx.putImageData(S.litImg, 0, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
  }

  function processLighting() {
    if (!S || !S.lit) return;
    const T = S.T;
    if (S.fullY != null && S.fullY < T) {
      const rows = Math.max(8, Math.ceil(70000 / T));
      relightRect(0, S.fullY, T - 1, Math.min(T - 1, S.fullY + rows));
      S.fullY += rows + 1;
      if (S.fullY >= T) S.fullY = null;
    }
    if (S.dirty) {
      const d = S.dirty; S.dirty = null;
      const area = (d[2] - d[0]) * (d[3] - d[1]);
      if (area > 160000) {
        const mid = Math.floor((d[1] + d[3]) / 2);
        relightRect(d[0], d[1], d[2], mid);
        markDirtyT(d[0], mid, d[2], d[3]);
      } else relightRect(d[0], d[1], d[2], d[3]);
    }
  }

  // --- Relieve dinámico de cada tapón (cráter, presión, pústula) ---
  function restampPlug(p) {
    const T = S.T, ts = S.ts;
    const R = p.r * ts * 3.4;
    const cx = p.vx * ts, cy = p.vy * ts;
    const x0 = Math.max(0, Math.floor(cx - R)), x1 = Math.min(T - 1, Math.ceil(cx + R));
    const y0 = Math.max(0, Math.floor(cy - R)), y1 = Math.min(T - 1, Math.ceil(cy + R));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) S.D[y * T + x] = 0;
    for (const q of S.imps) {
      const qr = q.r * ts, qx = q.vx * ts, qy = q.vy * ts, QR = qr * 3.4;
      if (qx + QR < x0 || qx - QR > x1 || qy + QR < y0 || qy - QR > y1) continue;
      const crater = (1.2 + q.r * 0.06) * (q.state === 'gone' ? 1 - q.closed * 0.75 : 0.55) * (T / 768);
      const dome = q.press * qr * 1.1;
      const pus = q.type === 'white' && q.state !== 'gone' ? qr * 0.5 * (1 + q.p * 0.6) : 0;
      for (let y = Math.max(y0, Math.floor(qy - QR)); y <= Math.min(y1, Math.ceil(qy + QR)); y++) {
        for (let x = Math.max(x0, Math.floor(qx - QR)); x <= Math.min(x1, Math.ceil(qx + QR)); x++) {
          const d = Math.hypot(x - qx, y - qy) / qr;
          let v = 0;
          if (d < 1.5) { const t = 1 - (d / 1.5) * (d / 1.5); v -= crater * t * t; }
          if (dome > 0) v += dome * Math.exp(-(d * d) / (2 * 1.25 * 1.25));
          if (pus > 0 && d < 1.6) v += pus * Math.exp(-(d * d) / 0.9);
          S.D[y * T + x] += v;
        }
      }
    }
    markDirtyT(x0, y0, x1, y1);
  }

  // ===========================================================================
  // Sesión
  // ===========================================================================
  function chooseRandomScene() {
    const unlocked = SCENE_ORDER.filter((id) => sceneUnlocked(id));
    const pool = unlocked.length > 1 ? unlocked.filter((id) => id !== save.lastScene) : unlocked;
    return pickOne(pool);
  }
  function decidePattern() {
    const pm = diff().pattern;
    if (save.level < 2) return false;
    if (save.sessions % 3 === 2) return Math.random() < Math.min(1, 0.6 * pm);
    if (missionPending('pattern') && Math.random() < 0.5) return true;
    return Math.random() < 0.12 * pm;
  }

  function newSession(caseId, opts = {}) {
    caseId = caseId || chooseRandomScene();
    save.lastScene = caseId;
    const meta = SCENES[caseId];
    const q = save.settings.quality;
    const T = q === 'alta' ? 1000 : q === 'ligera' ? 512 : 768;
    S = {
      caseId, kind: meta.kind, seed: (Math.random() * 1e9) | 0, T, ts: T / 1000,
      client: caseId === 'nose' ? pickOne(CLIENTS) : null,
      tool: CASE_TOOLS[caseId][0], phase: 'play',
      imps: [], residues: [], worms: [], marks: [], particles: [], floats: [], gel: [], scratches: [],
      strip: null, stripsLeft: 2, suction: 1,
      coins: 0, combo: 0, bestCombo: 0, lastExtract: -10, time: 0, irritation: 0,
      target: null, grab: null, rgrab: null, wgrab: null, lock: false, blocked: false,
      pattern: null, patternErrors: 0, nextOrder: 1, memoUntil: 0, flashUntil: 0,
      extracted: 0, removedW: 0, totalW: 0, resCreated: 0, resWiped: 0, mainDone: false,
      wormsOut: 0, wormSnaps: 0, curZone: -1, fullY: 0, dirty: null, lotion: false, mask: false,
    };
    setupMode(opts);
    resetCam();
    showScreen('game');
    resize();
    buildSurface();
    if (S.kind === 'skin') genPlugs(); else genDirt();
    genWorms();
    if (S.mode !== 'zen' && S.mode !== 'time' && decidePattern()) setupPattern();
    if (S.pattern && S.pattern.type === 'memory') S.memoUntil = 4;
    el.caseChip.textContent = modeTag() + (S.client ? `${S.client.name} · ${S.client.desc}` : meta.name) + (S.rareCase ? ' · caso raro' : '') + ' · ' + diff().name;
    afterSetupMode();
    el.pattern.classList.toggle('hidden', !S.pattern);
    if (S.pattern) el.pattern.textContent = patternLabel();
    el.aftercare.classList.add('hidden');
    el.finish.textContent = 'Terminar';
    S.fullY = null;
    relightRect(0, 0, T - 1, T - 1);
    renderTools();
    renderBoostBar();
    S.hintAt = 0;
    if (S.rareCase) setTimeout(() => { if (S && S.phase === 'play') { toast('¡Caso raro! Algo se mueve bajo la piel'); showCatMini('shock'); } }, 1200);
  }

  // --- Tapones de piel ---
  function insideV(vx, vy) {
    const x = Math.floor(vx * S.ts), y = Math.floor(vy * S.ts);
    if (x < 0 || y < 0 || x >= S.T || y >= S.T) return false;
    return S.ins[y * S.T + x] === 1;
  }
  function visibleV(vx, vy, m = 6) { const x = toSX(vx), y = toSY(vy); return x > m && x < W - m && y > m && y < H - m; }

  function genPlugs() {
    const lvl = save.level, d = diff(), c = S.client || { plugs: 1, deep: 1, white: 1 };
    let count = Math.round((10 + Math.min(lvl, 10) * 1.6) * d.count * c.plugs * (S.countK || 1));
    if (S.caseId === 'back') count = Math.round(count * 0.85);
    count = clamp(count, 6, S.mode === 'boss' ? 40 : 34);
    const deepW = (0.4 + 2.2 * set01('depth')) * c.deep * (S.caseId === 'back' ? 1.5 : 1);
    const giantW = set01('rare') * (S.caseId === 'back' ? 2.4 : 0.9) * (S.giantK || 1) + (S.giantK ? 0.6 : 0);
    const weights = [['small', 5], ['large', 2.4 + lvl * 0.1], ['white', 1.6 * c.white], ['deep', deepW], ['giant', giantW]];
    const sizeK = (0.75 + 0.6 * set01('size')) * (S.caseId === 'back' ? 1.25 : 1);
    let tries = 0;
    while (S.imps.length < count && tries < 6000) {
      tries++;
      const type = S.imps.length === 0 ? 'large' : S.imps.length === 1 ? 'deep' : pickWeighted(weights);
      const t = TYPES[type];
      const r = rand(t.r[0], t.r[1]) * sizeK;
      const vx = rand(40, 960), vy = rand(40, 960);
      if (!insideV(vx, vy) || !insideV(vx + r * 1.6, vy) || !insideV(vx - r * 1.6, vy) || !insideV(vx, vy + r * 1.6)) continue;
      if (!visibleV(vx, vy, 30)) continue;
      if (S.imps.some((o) => dist(vx, vy, o.vx, o.vy) < (r + o.r) * 2.2 + 10)) continue;
      const hair = type !== 'white' && Math.random() < set01('hair') * 0.35;
      S.imps.push({ type, vx, vy, r, p: 0, press: 0, state: 'in', red: 0, closed: 0, angle: rand(0, TAU), wob: rand(0, TAU), order: 0, hair, shape: Array.from({ length: 7 }, () => rand(0.8, 1.15)) });
    }
    S.totalW = S.imps.reduce((s, p) => s + TYPES[p.type].coins, 0);
    S.imps.forEach((p) => restampPlug(p));
  }

  // --- Suciedad por capas (limpieza) ---
  function genDirt() {
    const pal = DIRT[S.caseId];
    const N = GC * GC, cv = 1000 / GC;
    S.dirt = { dust: new Float32Array(N), mud: new Float32Array(N), crust: new Float32Array(N), stain: new Float32Array(N), foam: new Float32Array(N), shine: new Float32Array(N) };
    S.cmask = new Uint8Array(N);
    const cells = [];
    for (let gy = 0; gy < GC; gy++) for (let gx = 0; gx < GC; gx++) {
      const i = gy * GC + gx, vx = (gx + 0.5) * cv, vy = (gy + 0.5) * cv;
      if (insideV(vx, vy) && visibleV(vx, vy, 3)) { S.cmask[i] = 1; cells.push(i); }
    }
    S.maskCount = Math.max(1, cells.length);
    const scale = (1 + Math.min(save.level - 1, 8) * 0.12) * diff().count;
    ['dust', 'mud', 'crust', 'stain'].forEach((layer, li) => {
      const blobs = Math.round(pal.counts[li] * scale);
      for (let b = 0; b < blobs; b++) {
        const c = cells[Math.floor(Math.random() * cells.length)];
        const bx = (c % GC) + 0.5, by = Math.floor(c / GC) + 0.5;
        const R = layer === 'crust' ? rand(3, 7) : layer === 'dust' ? rand(7, 14) : rand(5, 11);
        const amp = layer === 'crust' ? rand(0.8, 1) : rand(0.6, 1);
        for (let s = 0; s < (layer === 'crust' ? 3 : 2); s++) {
          const ox = bx + rand(-R * 0.6, R * 0.6), oy = by + rand(-R * 0.6, R * 0.6), rr2 = R * rand(0.6, 1);
          for (let gy = Math.max(0, Math.floor(oy - rr2)); gy <= Math.min(GC - 1, Math.ceil(oy + rr2)); gy++) {
            for (let gx = Math.max(0, Math.floor(ox - rr2)); gx <= Math.min(GC - 1, Math.ceil(ox + rr2)); gx++) {
              const i = gy * GC + gx;
              if (!S.cmask[i]) continue;
              const d = Math.hypot(gx + 0.5 - ox, gy + 0.5 - oy) / rr2;
              if (d > 1) continue;
              const f = layer === 'crust' ? (d < 0.75 ? 1 : (1 - d) / 0.25) : 1 - d * d;
              S.dirt[layer][i] = Math.min(1, S.dirt[layer][i] + amp * f * (0.75 + Math.random() * 0.5));
            }
          }
        }
      }
    });
    // Mugre bajo las uñas
    for (let i = 0; i < N; i++) {
      if (!S.cmask[i]) continue;
      const vx = ((i % GC) + 0.5) * cv, vy = (Math.floor(i / GC) + 0.5) * cv;
      const tx = Math.floor(vx * S.ts), ty = Math.floor(vy * S.ts);
      if (S.M[ty * S.T + tx] === MAT.nail) S.dirt.mud[i] = Math.min(1, S.dirt.mud[i] + rand(0.5, 0.9));
    }
    S.initDirt = Math.max(0.001, sumDirt());
    S.initCrust = Math.max(0.001, sumLayer('crust'));
    S.lastStep = 0;
    S.palRgb = { dust: hexRgb(pal.dust), mud: hexRgb(pal.mud), stain: hexRgb(pal.stain), crust: [hexRgb(pal.crust[0]), hexRgb(pal.crust[1])] };
    let minX = GC, maxX = 0;
    for (const i of cells) { const gx = i % GC; minX = Math.min(minX, gx); maxX = Math.max(maxX, gx); }
    S.zone = new Uint8Array(N);
    const span = Math.max(1, maxX - minX + 1);
    for (const i of cells) S.zone[i] = Math.min(2, Math.floor(((i % GC) - minX) / (span / 3)));
    S.zoneMid = [0, 1, 2].map((z) => (minX + (span * (z + 0.5)) / 3) * cv);
    S.zoneHalf = (span / 6) * cv;
    buildCleanTextures();
  }
  function sumLayer(name) { const a = S.dirt[name]; let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
  function sumDirt() { return sumLayer('dust') + sumLayer('mud') + sumLayer('crust') + sumLayer('stain'); }
  function cleanCompletion() { return S.dirt ? clamp(1 - sumDirt() / S.initDirt, 0, 1) : 1; }
  function shineCoverage() { if (!S.dirt) return 0; let n = 0; const f = S.dirt.shine; for (let i = 0; i < f.length; i++) if (S.cmask[i] && f[i] >= 0.9) n++; return n / S.maskCount; }

  // --- Gusanos y vellos ---
  function genWorms() {
    S.worms = [];
    const d = diff();
    let n = 0;
    if (S.caseId === 'back' || S.caseId === 'toe') n = 2 + Math.round(d.count * 1.5);
    else if (S.caseId === 'eye') n = 3 + Math.round(d.count * 1.5);
    else if (['nose', 'hand', 'foot'].includes(S.caseId) && Math.random() < d.worms) { n = Math.random() < 0.5 ? 1 : 2; S.rareCase = true; }
    if (S.forceWorms) { n = Math.max(n, S.forceWorms); S.rareCase = true; }
    if (S.mode === 'zen') n = 0;
    let tries = 0;
    while (S.worms.length < n && tries < 3000) {
      tries++;
      const vx = rand(80, 920), vy = rand(80, 920);
      if (S.caseId === 'eye') { if (!hitCtx.isPointInPath(S.scleraP, vx, vy) || dist(vx, vy, 500, 500) < 155) continue; }
      else if (!insideV(vx, vy)) continue;
      if (!visibleV(vx, vy, 40)) continue;
      if (S.worms.some((w) => dist(vx, vy, w.vx, w.vy) < 130)) continue;
      if (S.imps.some((o) => dist(vx, vy, o.vx, o.vy) < o.r * 2.5 + 45)) continue;
      const big = S.caseId === 'back' ? 1.35 : S.caseId === 'eye' ? 0.8 : 1;
      const col = S.caseId === 'back' ? ['#dfe08e', '#8c9140'] : S.caseId === 'eye' ? ['#f6ece6', '#b49a90'] : S.caseId === 'toe' ? ['#f1d7b8', '#9b7550'] : ['#f0c4b2', '#a5705e'];
      const ang = S.caseId === 'eye' ? Math.atan2(vy - 500, vx - 500) + rand(-0.5, 0.5) : rand(0, TAU);
      S.worms.push({ kind: 'worm', vx, vy, ang, r: rand(9, 12) * big, maxLen: rand(120, 170) * big, peekLen: rand(30, 46) * big, cur: 0, hidden: false, timer: rand(2, 4), state: 'in', wob: rand(0, TAU), red: 0, tension: 0, over: 0, prevL: 0, col });
    }
  }
  function addHair(p) {
    S.worms.push({ kind: 'hair', vx: p.vx, vy: p.vy, ang: rand(0, TAU), r: 2.2, maxLen: rand(55, 80), peekLen: rand(16, 24), cur: 0, hidden: false, timer: 99, state: 'in', wob: rand(0, TAU), red: 0, tension: 0, over: 0, prevL: 0, col: ['#2a1d16', '#120c09'] });
  }
  const wormsLeft = () => S.worms.filter((w) => w.state !== 'done').length;
  function wormTip(w) { const L = w.cur * K; return [toSX(w.vx) + Math.cos(w.ang) * L, toSY(w.vy) + Math.sin(w.ang) * L]; }
  function findWorm(x, y) {
    let best = null, bd = Infinity;
    for (const w of S.worms) {
      if (w.state === 'done' || w.cur < w.peekLen * 0.4) continue;
      const [tx, ty] = wormTip(w);
      const d = Math.min(dist(x, y, tx, ty), dist(x, y, (tx + toSX(w.vx)) / 2, (ty + toSY(w.vy)) / 2));
      if (d < Math.max(w.r * K * 3, 8) + 22 && d < bd) { bd = d; best = w; }
    }
    return best;
  }

  // --- Retos de patrón ---
  function setupPattern() {
    if (S.kind === 'skin') {
      const N = Math.min(4 + Math.floor(save.level / 3), 6, S.imps.length);
      [...S.imps].sort(() => Math.random() - 0.5).slice(0, N).forEach((imp, i) => { imp.order = i + 1; });
      S.pattern = { type: Math.random() < 0.5 ? 'sequence' : 'memory', N };
    } else if (S.dirt) {
      S.pattern = { type: Math.random() < 0.55 ? 'zones' : 'crustFirst', N: 3 };
    }
  }
  function patternLabel() {
    const p = S.pattern;
    if (p.type === 'sequence') return `Reto: saca en orden del 1 al ${p.N}`;
    if (p.type === 'memory') return `Reto de memoria: recuerda el orden 1 a ${p.N}`;
    if (p.type === 'zones') return 'Reto: limpia por zonas en orden 1, 2, 3';
    return 'Regla: primero todas las costras';
  }
  const orderBlocked = (p) => S.pattern && p.order && p.order !== S.nextOrder;

  // ===========================================================================
  // Utensilios
  // ===========================================================================
  function caseTools() { return CASE_TOOLS[S.caseId].filter((t) => !(t === 'tweezer' && S.kind === 'clean' && !S.worms.length)); }
  function renderTools() {
    el.tools.innerHTML = '';
    if (!S) return;
    caseTools().forEach((id, n) => {
      const b = document.createElement('button');
      b.className = 'tool-btn' + (S.tool === id ? ' active' : '');
      b.type = 'button';
      let badge = '';
      if (id === 'strip') badge = `<span class="tool-badge">${S.stripsLeft}</span>`;
      b.innerHTML = `${ICONS[id]}<span>${toolName(id)}</span>${badge}<kbd>${n + 1}</kbd>`;
      b.setAttribute('aria-label', toolName(id));
      b.addEventListener('click', () => selectTool(id));
      el.tools.appendChild(b);
    });
    const opt = el.toolOpt;
    if (S.tool === 'suction') {
      opt.classList.remove('hidden');
      opt.innerHTML = ['Débil', 'Normal', 'Fuerte'].map((t, i) => `<button type="button" class="opt-btn${S.suction === i ? ' active' : ''}" data-i="${i}">${t}</button>`).join('');
      opt.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { S.suction = Number(b.dataset.i); AudioFX.click(); renderTools(); }));
    } else opt.classList.add('hidden');
  }
  function selectTool(id) {
    if (!S || S.phase !== 'play' || !caseTools().includes(id)) return;
    if (S.tool === id) return;
    S.tool = id;
    S.target = S.grab = S.rgrab = S.wgrab = null;
    S.lock = P.down;
    AudioFX.unlock(); AudioFX.click();
    renderTools();
    S.hintAt = 0;
  }

  const P = { x: 0, y: 0, rx: 0, ry: 0, lx: 0, ly: 0, down: false, id: null, hover: false, type: 'mouse' };
  const pointers = new Map();
  let gesture = null;
  function localPos(e) { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function setP(e) {
    const [x, y] = localPos(e);
    P.rx = x; P.ry = y;
    const off = e.pointerType === 'touch' && save.settings.toolPos === 'above' ? 64 : 0;
    P.x = x; P.y = y - off;
  }
  function startGesture() {
    const pts = [...pointers.values()];
    const mx = (pts[0].x + pts[1].x) / 2, my = (pts[0].y + pts[1].y) / 2;
    gesture = { d0: Math.max(10, dist(pts[0].x, pts[0].y, pts[1].x, pts[1].y)), z0: CAM.zoom, vx: toVX(mx), vy: toVY(my) };
  }
  function updateGesture() {
    return;
    const pts = [...pointers.values()];
    if (pts.length < 2) return;
    const mx = (pts[0].x + pts[1].x) / 2, my = (pts[0].y + pts[1].y) / 2;
    const d = dist(pts[0].x, pts[0].y, pts[1].x, pts[1].y);
    CAM.zoom = clamp(gesture.z0 * (d / gesture.d0), 1, 4);
    applyCam();
    CAM.px += mx - toSX(gesture.vx); CAM.py += my - toSY(gesture.vy);
    clampCam();
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (el.mPanel && !el.mPanel.classList.contains('hidden')) el.mPanel.classList.add('hidden');
    AudioFX.unlock();
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* opcional */ }
    const [lx, ly] = localPos(e);
    pointers.set(e.pointerId, { x: lx, y: ly });
    if (pointers.size === 2) {
      if (P.down) { P.down = false; P.id = null; onPointerUp(); }
      startGesture();
      return;
    }
    if (pointers.size > 2 || P.id !== null) return;
    if (S && S.strip && S.strip.state === 'view') { S.strip = null; renderTools(); return; }
    P.id = e.pointerId; P.type = e.pointerType;
    setP(e);
    P.lx = P.x; P.ly = P.y;
    P.down = true; P.hover = true;
    onPointerDown();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (pointers.has(e.pointerId)) { const [lx, ly] = localPos(e); pointers.set(e.pointerId, { x: lx, y: ly }); }
    if (gesture && pointers.size >= 2) { updateGesture(); return; }
    if (P.id !== null && e.pointerId !== P.id) return;
    setP(e);
    P.type = e.pointerType; P.hover = true;
  });
  function endPointer(e) {
    pointers.delete(e.pointerId);
    if (gesture && pointers.size < 2) gesture = null;
    if (e.pointerId !== P.id) return;
    P.down = false; P.id = null;
    if (e.pointerType !== 'mouse') P.hover = false;
    onPointerUp();
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !P.down) P.hover = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => {
    if (!S) return;
    e.preventDefault();
    const [x, y] = localPos(e);
    void x; void y;
  }, { passive: false });

  function findPlug(x, y, filter) {
    let best = null, bd = Infinity;
    for (const p of S.imps) {
      if (!filter(p)) continue;
      const d = dist(x, y, toSX(p.vx), toSY(p.vy));
      if (d < p.r * K * 2.6 + 18 && d < bd) { bd = d; best = p; }
    }
    return best;
  }
  function findResidue(x, y) {
    for (const r of S.residues) {
      const ex = toSX(r.vx + Math.cos(r.ang) * r.len * 0.5), ey = toSY(r.vy + Math.sin(r.ang) * r.len * 0.5);
      if (dist(x, y, ex, ey) < r.len * K * 0.6 + 18) return r;
    }
    return null;
  }
  function patternReject(msg) {
    S.patternErrors++; S.combo = 0; S.flashUntil = S.time + 1.2;
    AudioFX.wrong(); haptic(20); toast(msg);
  }

  function onPointerDown() {
    if (!S || S.phase !== 'play') return;
    S.lock = false; S.blocked = false; S.ruleHitPress = false;
    if (S.time < S.memoUntil) { S.blocked = true; toast('Espera: memoriza el orden'); return; }
    const t = S.tool;
    if (t === 'tweezer') {
      const wm = findWorm(P.x, P.y);
      if (wm) { S.wgrab = wm; wm.prevL = wm.cur; wm.over = 0; AudioFX.snap(); haptic(8); return; }
      const pl = S.kind === 'skin' ? findPlug(P.x, P.y, (p) => p.state === 'in') : null;
      if (pl && orderBlocked(pl)) { S.blocked = true; patternReject(`Sigue el orden: ahora va el ${S.nextOrder}`); return; }
      if (pl && pl.p >= 0.45) { S.grab = pl; pl.pull = 0; AudioFX.snap(); haptic(8); return; }
      const res = findResidue(P.x, P.y);
      if (res) { removeResidue(res, true); return; }
      if (pl) { toast('Primero sácalo un poco con el extractor o el succionador'); careHit(0.01); gridAdd(S.red, GR, pl.vx, pl.vy, pl.r * 2, 0.08); }
    } else if (t === 'extractor') {
      const pl = findPlug(P.x, P.y, (p) => p.state === 'in');
      if (pl && orderBlocked(pl)) { S.blocked = true; patternReject(`Sigue el orden: ahora va el ${S.nextOrder}`); return; }
      S.target = pl;
      if (pl) AudioFX.squelch();
    } else if (t === 'strip') {
      stripDown();
    }
  }

  function onPointerUp() {
    if (!S) return;
    S.lock = false; S.blocked = false;
    if (S.wgrab) { if (S.wgrab.cur > S.wgrab.peekLen * 1.6) toast('Se escapó: tira firme pero despacio'); S.wgrab = null; }
    if (S.grab) { S.grab.pull = 0; S.grab = null; }
    if (S.target) { S.target = null; }
    if (S.strip && S.strip.state === 'peeling') S.strip.grip = false;
  }

  // --- Lógica de piel ---
  function careHit(amount) {
    if (S.time < (S.glovesUntil || 0)) return;
    S.irritation += amount * diff().care;
    S.combo = 0;
    save.stats.careStreak = 0;
  }
  function plugSoft(p) { return 0.5 + 0.75 * sg(S.warm, GR, p.vx / 1000, p.vy / 1000); }
  function plugWork(p) { return TYPES[p.type].work * diff().work * (0.6 + 0.8 * set01('hardness')) / (1 + 0.12 * save.upgrades.loop); }
  const plugCap = (p) => (TYPES[p.type].deep ? 0.72 : 1);
  const redK = () => 0.5 + set01('redness');

  function popPlug(p, how) {
    if (p.state === 'gone') return;
    p.state = 'gone'; p.p = 1; p.press = 0;
    S.extracted++;
    const ty = TYPES[p.type];
    if (!p.gold) S.removedW += ty.coins;
    collect(p.gold ? 'golden' : p.type);
    if (p.gold) { AudioFX.chime(); toast('¡Punto dorado! +' + Math.round(ty.coins * 5 * coinMul()) + ' monedas'); showCatMini('shock'); }
    S.combo = S.time - S.lastExtract < 2.5 ? S.combo + 1 : 0;
    S.lastExtract = S.time;
    S.bestCombo = Math.max(S.bestCombo, S.combo + 1);
    save.stats.careStreak++;
    save.stats.bestCareStreak = Math.max(save.stats.bestCareStreak, save.stats.careStreak);
    if (S.pattern && p.order === S.nextOrder) { S.nextOrder++; if (S.nextOrder > S.pattern.N) toast('Secuencia completa'); }
    const gain = Math.round(ty.coins * (1 + S.combo * 0.15) * (p.gold ? 5 : 1) * coinMul());
    S.coins += gain;
    const x = toSX(p.vx), y = toSY(p.vy), rpx = p.r * K;
    for (let k = 0; k < 8; k++) {
      const a = rand(0, TAU), sp = rand(30, 110) * U;
      S.particles.push({ kind: 'fleck', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30 * U, life: rand(0.3, 0.7), max: 0.7, size: rand(0.7, 1.8) * U, color: p.type === 'white' ? '#f6eedd' : '#e3d3a5' });
    }
    const lenK = (0.55 + 0.9 * set01('length')) * (0.6 + 0.8 * set01('sebum'));
    if (how === 'extractor' || how === 'tweezer') {
      const a = p.angle;
      S.residues.push({ vx: p.vx + Math.cos(a) * p.r * 1.2, vy: p.vy + Math.sin(a) * p.r * 1.2, ang: a + rand(-0.6, 0.6), len: ty.len * p.r * 2 * lenK, w: p.r * (p.type === 'white' ? 1 : 0.75), white: p.type === 'white', dark: set01('color'), wob: rand(0, TAU), wipe: 0 });
      S.resCreated++;
    } else if (how === 'suction') {
      S.particles.push({ kind: 'suck', x, y, tx: P.x, ty: P.y, life: 0.35, max: 0.35, size: rpx * 0.8 });
    }
    if (how !== 'strip') AudioFX.pop(p.type === 'small' ? 0.8 : p.type === 'giant' ? 1.8 : 1.3);
    AudioFX.coin();
    haptic(p.type === 'giant' ? 30 : 14);
    S.floats.push({ x, y: y - rpx * 2, text: '+' + gain, life: 1 });
    if (S.combo > 0) showCombo(S.combo + 1);
    if (S.combo + 1 >= 5 && !S.comboCat) { S.comboCat = true; showCatMini('shock'); }
    if (p.type === 'giant' && !S.giantCat) { S.giantCat = true; showCatMini('ohhh'); }
    if (TYPES[p.type].deep) track('plugs'); else if (p.type !== 'white') track('blackheads');
    track('combo', S.combo + 1);
    if (p.hair) { addHair(p); toast('Quedó un vello: sácalo despacio con la pinza'); }
    gridAdd(S.red, GR, p.vx, p.vy, p.r * 2.4, 0.35 * redK());
    restampPlug(p);
    if (S.target === p) S.target = null;
    checkSkinDone();
  }

  function removeResidue(r, picked) {
    const i = S.residues.indexOf(r);
    if (i < 0) return;
    S.residues.splice(i, 1);
    S.resWiped++;
    const x = toSX(r.vx), y = toSY(r.vy);
    if (picked) S.particles.push({ kind: 'strand', x, y, vx: rand(-60, 60) * U, vy: -160 * U, ang: r.ang, va: rand(-5, 5), len: r.len * K, w: r.w * K, base: r.white ? '#f6ecd6' : '#efe2b8', tip: r.white ? '#e8d2a0' : '#2a2019', life: 0.9, max: 0.9 });
    AudioFX.burst('lowpass', 700, 1, 0.12, 0.12);
    checkSkinDone();
  }

  function checkSkinDone() {
    if (S.kind !== 'skin' || S.mainDone) return;
    if (S.imps.every((p) => p.state === 'gone') && wormsLeft() === 0 && S.residues.length === 0) {
      S.mainDone = true;
      AudioFX.chime();
      toast('¡100 % limpio! Calma la piel y toca Terminar');
      showCatMini('ohhh');
      track('clean100');
      save.stats.cleaned++;
    }
  }

  function pressMark(dt) {
    gridAdd(S.red, GR, toVX(P.x), toVY(P.y), 22 / K * U, dt * 0.45 * redK(), 0.8);
    careHit(dt * 0.05);
    toast('Ahí no hay nada: evita presionar piel sana');
  }

  // --- Tira de poros ---
  function stripDown() {
    const vx = toVX(P.x), vy = toVY(P.y);
    const st = S.strip;
    if (!st) {
      if (S.stripsLeft <= 0) { toast('No te quedan tiras en esta sesión'); AudioFX.wrong(); return; }
      const w = S.caseId === 'back' ? 460 : 400, h = S.caseId === 'back' ? 190 : 150;
      S.strip = { vx: clamp(vx, w / 2 + 20, 980 - w / 2), vy: clamp(vy, h / 2 + 20, 980 - h / 2), w, h, state: 'drying', t: 0, dry: 0, peel: 0, from: -1, grip: false, spikes: [] };
      const warmAvg = sg(S.warm, GR, vx / 1000, vy / 1000);
      S.strip.dry = 3.6 / (1 + warmAvg * 0.8);
      S.stripsLeft--;
      renderTools();
      AudioFX.burst('lowpass', 900, 1, 0.2, 0.2); haptic(10);
      toast('Tira puesta: espera a que se seque');
      return;
    }
    if (st.state === 'ready' || st.state === 'peeling') {
      const lx = vx - st.vx, ly = vy - st.vy;
      if (Math.abs(ly) > st.h / 2 + 50) return;
      if (st.state === 'ready') {
        if (Math.abs(lx) > st.w / 2 - 70) { st.state = 'peeling'; st.from = lx < 0 ? -1 : 1; st.grip = true; AudioFX.snap(); }
        else toast('Agárrala desde un extremo');
      } else st.grip = true;
    } else if (st.state === 'drying') toast('Todavía está húmeda');
  }

  function updateStrip(dt, active, voices) {
    const st = S.strip;
    if (!st) return;
    if (st.state === 'drying') {
      st.t += dt;
      if (st.t >= st.dry) { st.state = 'ready'; AudioFX.click(); toast('Lista: despégala desde un extremo'); }
    } else if (st.state === 'peeling') {
      if (active && st.grip) {
        const lx = toVX(P.x) - st.vx;
        const pos = st.from === -1 ? (lx + st.w / 2) / st.w : (st.w / 2 - lx) / st.w;
        const np = clamp(pos, 0, 1);
        if (np > st.peel) {
          const sp = (np - st.peel) / Math.max(dt, 1e-3);
          voices.stretch = Math.max(voices.stretch, 0.08 + Math.min(0.25, sp * 0.12));
          voices.stretchF = 300 + Math.min(900, sp * 300);
          if (Math.random() < 0.6) AudioFX.crackle();
          st.peel = np;
        }
        for (const p of S.imps) {
          if (p.state !== 'in' || p.stripTried) continue;
          const lx2 = p.vx - st.vx, ly2 = p.vy - st.vy;
          if (Math.abs(lx2) > st.w / 2 || Math.abs(ly2) > st.h / 2) continue;
          const along = st.from === -1 ? (lx2 + st.w / 2) / st.w : (st.w / 2 - lx2) / st.w;
          if (along > st.peel) continue;
          if (orderBlocked(p)) continue;
          p.stripTried = true;
          const ty = TYPES[p.type];
          const chance = (p.type === 'white' ? 0.15 : ty.deep ? 0.5 : 0.72) + 0.25 * sg(S.warm, GR, p.vx / 1000, p.vy / 1000) + 0.3 * p.p - (p.type === 'giant' ? 0.25 : 0);
          if (Math.random() < chance) {
            st.spikes.push({ u: lx2 / st.w, v: ly2 / st.h, len: ty.len * (0.5 + set01('length')), r: p.r, white: p.type === 'white', dark: set01('color') });
            popPlug(p, 'strip');
            AudioFX.burst('bandpass', rand(1800, 3200), 2, 0.2, 0.04);
          }
        }
        if (st.peel >= 0.98) {
          st.state = 'view'; st.t = 0;
          track('strip', st.spikes.length);
          AudioFX.chime();
          if (st.spikes.length >= 4) showCatMini('ohhh');
        }
      }
    } else if (st.state === 'view') {
      st.t += dt;
      if (st.t > 3.2) { S.strip = null; renderTools(); }
    }
  }

  function updateSkin(dt, active, speed, voices) {
    const up = save.upgrades, t = S.tool;
    const Rpx = (t === 'suction' ? 30 : t === 'towel' || t === 'wipe' || t === 'cold' ? 48 : 30) * U;
    const vx = toVX(P.x), vy = toVY(P.y), rv = Rpx / K;
    const moveF = 0.4 + Math.min(speed / 500, 1.2);
    if (active && !S.blocked) {
      if (t === 'towel') {
        gridAdd(S.warm, GR, vx, vy, rv, dt * 1.6 * (1 + 0.15 * up.brush) * moveF);
        gridAdd(S.wet, GR, vx, vy, rv, dt * 0.6 * moveF, 0.8);
        voices.wash = 0.1 + Math.min(speed / 1500, 0.2);
        if (Math.random() < dt * 24) S.particles.push({ kind: 'steam', x: P.x + rand(-26, 26) * U, y: P.y + rand(-10, 10) * U, vx: rand(-8, 8) * U, vy: -rand(25, 50) * U, life: 1.1, max: 1.1, size: rand(10, 18) * U, noGrav: true });
      } else if (t === 'extractor') {
        const tg = S.target;
        if (tg && (tg.state !== 'in' || dist(P.x, P.y, toSX(tg.vx), toSY(tg.vy)) > (tg.r * K * 2.6 + 18) * 1.6)) S.target = null;
        if (S.target) {
          const p = S.target, cap = plugCap(p);
          p.press = Math.min(1, p.press + dt * 4);
          if (p.p < cap) p.p = Math.min(cap, p.p + (dt / plugWork(p)) * plugSoft(p));
          gridAdd(S.red, GR, p.vx, p.vy, p.r * 3, dt * 0.1 * redK(), 0.9);
          voices.press = 0.18 + 0.25 * p.p; voices.pressF = 300 + 700 * p.p;
          if (Math.random() < dt * (3 + 10 * p.p)) AudioFX.crackle();
          if (p.p >= 1) popPlug(p, 'extractor');
          else if (cap < 1 && p.p >= cap - 0.001 && !p.stuckTold) { p.stuckTold = true; toast('Está muy profundo: termínalo con la pinza o la tira'); AudioFX.squelch(); }
          restampPlug(p);
        } else pressMark(dt);
      } else if (t === 'suction') {
        const str = [0.55, 1, 1.6][S.suction];
        let any = false;
        for (const p of S.imps) {
          if (p.state !== 'in' || orderBlocked(p)) continue;
          if (dist(P.x, P.y, toSX(p.vx), toSY(p.vy)) > Rpx + p.r * K) continue;
          any = true;
          const cap = plugCap(p);
          if (p.p < cap) p.p = Math.min(cap, p.p + (dt / plugWork(p)) * plugSoft(p) * str * 0.85 * (1 + 0.15 * up.scraper));
          if (p.p >= 1) popPlug(p, 'suction');
        }
        for (const r of [...S.residues]) if (dist(P.x, P.y, toSX(r.vx), toSY(r.vy)) < Rpx + 10) removeResidue(r, false);
        gridAdd(S.red, GR, vx, vy, rv, dt * 0.05 * str * str * redK(), 0.9);
        if (S.suction === 2) careHit(dt * 0.012);
        voices.suck = 0.12 + 0.12 * str; voices.suckF = 380 + 260 * str;
        voices.hum = 0.05 + 0.04 * str; voices.humF = 80 + 30 * str + (any ? 20 : 0);
      } else if (t === 'tweezer') {
        const g = S.grab;
        if (g && g.state === 'in') {
          const need = (40 + g.r * 2) * U * (1 - 0.1 * up.tweezer);
          g.px = P.x; g.py = P.y;
          g.pull = clamp(dist(P.x, P.y, toSX(g.vx), toSY(g.vy)) / need, 0, 1);
          voices.stretch = 0.07 + 0.18 * g.pull; voices.stretchF = 160 + 520 * g.pull;
          if (Math.random() < dt * 10 * g.pull) AudioFX.crackle();
          if (g.pull >= 1) { S.grab = null; popPlug(g, 'tweezer'); }
        }
      } else if (t === 'strip') {
        // la tira se maneja en updateStrip
      } else if (t === 'wipe') {
        for (const r of [...S.residues]) {
          if (dist(P.x, P.y, toSX(r.vx + Math.cos(r.ang) * r.len * 0.4), toSY(r.vy + Math.sin(r.ang) * r.len * 0.4)) < Rpx + r.len * K * 0.4) {
            r.wipe += dt * 3 * moveF;
            if (r.wipe >= 1) removeResidue(r, false);
          }
        }
        gridAdd(S.oil, GR, vx, vy, rv, -dt * 1.4 * moveF);
        gridAdd(S.wet, GR, vx, vy, rv, dt * 0.3, 0.6);
        voices.wash = 0.1 + Math.min(speed / 1300, 0.25);
      } else if (t === 'cold') {
        gridAdd(S.red, GR, vx, vy, rv, -dt * 0.9 * (1 + 0.15 * up.calm) * moveF);
        for (const p of S.imps) if (p.state === 'gone' && p.closed < 1 && dist(P.x, P.y, toSX(p.vx), toSY(p.vy)) < Rpx) { p.closed = Math.min(1, p.closed + dt * 0.8); restampPlug(p); }
        for (const w of S.worms) if (dist(P.x, P.y, toSX(w.vx), toSY(w.vy)) < Rpx) w.red = Math.max(0, w.red - dt);
        voices.wash = 0.06 + Math.min(speed / 1600, 0.18);
        if (Math.random() < dt * 4) S.particles.push({ kind: 'spark', x: P.x + rand(-30, 30) * U, y: P.y + rand(-30, 30) * U, vx: 0, vy: -10 * U, life: 0.6, max: 0.6, size: rand(2, 4) * U, noGrav: true });
      }
    }
    for (const p of S.imps) {
      if (p.press > 0 && !(S.target === p && active)) { p.press = Math.max(0, p.press - dt * 3); restampPlug(p); }
    }
  }

  // --- Lógica de limpieza ---
  function zoneSums() {
    const s = [0, 0, 0], d = S.dirt;
    for (let i = 0; i < S.zone.length; i++) if (S.cmask[i]) s[S.zone[i]] += d.dust[i] + d.mud[i] + d.crust[i] + d.stain[i];
    return s;
  }
  function currentZone() {
    if (!S.pattern || S.pattern.type !== 'zones') return -1;
    if (!S.zoneInit) S.zoneInit = zoneSums();
    const rem = zoneSums();
    for (let z = 0; z < 3; z++) if (rem[z] > S.zoneInit[z] * 0.03) return z;
    return 3;
  }
  let ruleToastAt = 0;
  function cleanApply(tool, dt, moveF) {
    const up = save.upgrades;
    const R = (tool === 'scraper' ? 30 : tool === 'cream' ? 50 : 46) * U;
    const rv = R / K, vx = toVX(P.x), vy = toVY(P.y), cv = 1000 / GC;
    const d = S.dirt, eye = S.caseId === 'eye';
    const zoneNow = S.curZone;
    const crustLeft = S.pattern && S.pattern.type === 'crustFirst' && sumLayer('crust') > S.initCrust * 0.02;
    const dw = 1.2 / diff().work;
    const bm = (1 + 0.15 * up.brush) * dw, sm = (1 + 0.15 * up.scraper) * dw, cm = 1 + 0.15 * up.calm;
    let removed = 0, touchedDirt = 0, cells = 0, blockedZone = false, blockedRule = false;
    const gx0 = Math.max(0, Math.floor((vx - rv) / cv)), gx1 = Math.min(GC - 1, Math.ceil((vx + rv) / cv));
    const gy0 = Math.max(0, Math.floor((vy - rv) / cv)), gy1 = Math.min(GC - 1, Math.ceil((vy + rv) / cv));
    for (let gy = gy0; gy <= gy1; gy++) {
      for (let gx = gx0; gx <= gx1; gx++) {
        const i = gy * GC + gx;
        if (!S.cmask[i]) continue;
        const dd = Math.hypot((gx + 0.5) * cv - vx, (gy + 0.5) * cv - vy);
        if (dd > rv) continue;
        const f = 1 - (dd / rv) * 0.6;
        cells++;
        if (zoneNow >= 0 && zoneNow < 3 && S.zone[i] !== zoneNow && tool !== 'cream' && tool !== 'towel') { blockedZone = true; continue; }
        const before = d.dust[i] + d.mud[i] + d.crust[i] + d.stain[i];
        if (before > 0.05) touchedDirt++;
        const wet = sg(S.wet, GR, ((gx + 0.5) * cv) / 1000, ((gy + 0.5) * cv) / 1000);
        if (tool === 'brush') {
          if (crustLeft) blockedRule = true;
          else {
            d.dust[i] -= dt * 2.6 * f * moveF * bm;
            if (d.crust[i] < 0.15) {
              d.mud[i] -= dt * (wet > 0.25 ? 1.6 : 0.75) * f * moveF * bm;
              d.stain[i] -= dt * (wet > 0.25 ? 0.95 : 0.12) * f * moveF * bm;
            }
            if (wet > 0.15) d.foam[i] = Math.min(1, d.foam[i] + dt * 1.6 * f * moveF * Math.min(1, wet + 0.2));
          }
        } else if (tool === 'scraper') {
          d.crust[i] -= dt * 3.4 * f * moveF * sm * (eye ? 0.3 : 1);
          d.mud[i] -= dt * 0.6 * f * moveF * sm;
          d.stain[i] -= dt * 0.2 * f * moveF;
          d.dust[i] -= dt * 0.5 * f * moveF;
        } else if (tool === 'wipe') {
          d.foam[i] = Math.max(0, d.foam[i] - dt * 2.4 * f * moveF);
          if (!crustLeft || eye) {
            d.dust[i] -= dt * 1.4 * f * moveF;
            d.mud[i] -= dt * (eye ? 1.6 : wet > 0.25 ? 0.7 : 0.3) * f * moveF * bm;
            d.stain[i] -= dt * (wet > 0.25 ? 0.4 : 0.08) * f * moveF;
            if (eye) d.crust[i] -= dt * (0.35 + wet * 1.6) * f * moveF * bm;
          } else blockedRule = true;
        } else if (tool === 'cream') {
          d.shine[i] = Math.min(1, d.shine[i] + dt * 1.7 * f * moveF * cm);
          d.foam[i] = Math.max(0, d.foam[i] - dt * 2.2 * f);
        }
        if (d.dust[i] < 0) d.dust[i] = 0;
        if (d.mud[i] < 0) d.mud[i] = 0;
        if (d.crust[i] < 0) d.crust[i] = 0;
        if (d.stain[i] < 0) d.stain[i] = 0;
        removed += before - (d.dust[i] + d.mud[i] + d.crust[i] + d.stain[i]);
      }
    }
    markDirtyV(vx, vy, rv + cv * 3);
    return { removed, touchedDirt, cells, blockedZone, blockedRule };
  }

  function updateClean(dt, active, speed, voices) {
    const moveF = Math.min(speed / 450, 1.4);
    const pal = DIRT[S.caseId];
    S.curZone = currentZone();
    const t = S.tool, vx = toVX(P.x), vy = toVY(P.y);
    if (active && !S.blocked) {
      if (t === 'towel') {
        const rv = 50 * U / K;
        gridAdd(S.wet, GR, vx, vy, rv, dt * 1.4 * (0.5 + moveF) * (1 + 0.15 * save.upgrades.brush));
        if (S.caseId === 'eye') gridAdd(S.red, GR, vx, vy, rv, -dt * 0.4);
        voices.wash = 0.1 + Math.min(speed / 1400, 0.22);
        if (Math.random() < dt * 20) S.particles.push({ kind: 'drop', x: P.x + rand(-20, 20) * U, y: P.y + rand(-10, 10) * U, vx: rand(-20, 20) * U, vy: rand(-40, 10) * U, life: 0.6, max: 0.6, size: rand(1.5, 3) * U });
      } else if (t === 'cold') {
        const rv = 48 * U / K;
        gridAdd(S.red, GR, vx, vy, rv, -dt * 0.9 * (0.5 + moveF));
        for (const w of S.worms) if (dist(P.x, P.y, toSX(w.vx), toSY(w.vy)) < 48 * U) w.red = Math.max(0, w.red - dt);
        voices.wash = 0.06 + Math.min(speed / 1600, 0.18);
      } else if (t !== 'tweezer') {
        const res = cleanApply(t, dt, t === 'cream' ? 0.4 + moveF : moveF);
        if (t === 'brush' && moveF > 0.05) {
          if (Math.random() < dt * 30) S.particles.push({ kind: 'bubble', x: P.x + rand(-26, 26) * U, y: P.y + rand(-20, 20) * U, vx: rand(-8, 8) * U, vy: -rand(10, 30) * U, life: rand(0.6, 1.2), max: 1.2, size: rand(2.5, 6) * U, noGrav: true });
          voices.brush = 0.1 + Math.min(speed / 1400, 0.25);
          voices.brushF = (save.equipped.brush === 'br-electric' ? 2600 : 1500) + Math.min(speed, 1000);
          if (Math.random() < dt * 8) AudioFX.fizz();
          if (res.removed > 0.02 && Math.random() < 0.4) S.particles.push({ kind: 'fleck', x: P.x + rand(-20, 20) * U, y: P.y + rand(-12, 12) * U, vx: rand(-60, 60) * U, vy: rand(-80, -20) * U, life: 0.6, max: 0.6, size: rand(1, 2.4) * U, color: pal.dust });
        } else if (t === 'scraper') {
          if (moveF > 0.05) { voices.scrape = 0.05 + Math.min(res.removed * 2, 0.3); voices.scrapeF = 2600 + Math.min(speed * 1.5, 2000); }
          if (res.removed > 0.01) {
            if (Math.random() < 0.6) AudioFX.crackle();
            for (let k = 0, n = Math.min(4, 1 + Math.floor(res.removed * 4)); k < n; k++) {
              S.particles.push({ kind: 'chip', x: P.x + rand(-10, 10) * U, y: P.y + rand(-6, 6) * U, vx: rand(-90, 90) * U, vy: rand(-150, -40) * U, ang: rand(0, TAU), va: rand(-8, 8), life: rand(0.6, 1), max: 1, size: rand(2, 4.5) * U, color: pickOne(pal.crust) });
            }
            if (Math.random() < 0.15) haptic(6);
          }
          if (moveF > 0.3 && res.cells > 0 && res.touchedDirt === 0 && !res.blockedZone) {
            careHit(dt * 0.07);
            if (SCENES[S.caseId].skin || S.caseId === 'eye') { gridAdd(S.red, GR, vx, vy, 30 * U / K, dt * 0.6, 0.8); toast('Cuidado: estás raspando piel limpia'); }
            else { if (Math.random() < dt * 8) S.scratches.push({ vx, vy, a: rand(0, Math.PI), l: rand(20, 45) }); toast('Cuidado: estás rayando la superficie limpia'); }
          }
        } else if (t === 'wipe') {
          voices.wash = 0.1 + Math.min(speed / 1300, 0.25);
        } else if (t === 'cream') {
          addGel();
          gridAdd(S.red, GR, vx, vy, 50 * U / K, -dt * 0.8);
          voices.wash = 0.1 + Math.min(speed / 1300, 0.28);
          if (Math.random() < dt * 5) { S.particles.push({ kind: 'spark', x: P.x + rand(-40, 40) * U, y: P.y + rand(-40, 40) * U, vx: 0, vy: -10 * U, life: 0.7, max: 0.7, size: rand(3, 6) * U, noGrav: true }); if (Math.random() < 0.5) AudioFX.sparkle(); }
        }
        const now = performance.now();
        if ((res.blockedZone || res.blockedRule) && now - ruleToastAt > 1300) {
          ruleToastAt = now;
          if (!S.ruleHitPress) { S.patternErrors++; S.ruleHitPress = true; }
          AudioFX.wrong();
          toast(res.blockedZone ? `Sigue el orden: limpia la zona ${S.curZone + 1}` : 'Regla: primero retira todas las costras');
        }
      }
    }
    if (!S.mainDone) {
      const comp = cleanCompletion();
      const step = Math.floor(comp * 20);
      if (step > S.lastStep) {
        for (let s = S.lastStep + 1; s <= step; s++) {
          S.combo++; S.bestCombo = Math.max(S.bestCombo, S.combo);
          S.coins += Math.round(3 * (1 + S.combo * 0.08) * coinMul());
          if (s % 4 === 0) { S.floats.push({ x: P.x, y: P.y - 30 * U, text: `${s * 5} %`, life: 1 }); AudioFX.coin(); }
        }
        S.lastStep = step;
        if (S.combo >= 3) showCombo(S.combo, 'Racha');
        track('combo', S.combo);
        if (S.combo >= 8 && !S.comboCat) { S.comboCat = true; showCatMini('shock'); }
      }
      if (comp >= 0.985 && wormsLeft() > 0 && !S.wormWarned) { S.wormWarned = true; toast('Todo limpio, pero faltan gusanos por sacar'); }
      if (comp >= 0.985 && wormsLeft() === 0) {
        S.mainDone = true;
        for (const k of ['dust', 'mud', 'crust', 'stain']) S.dirt[k].fill(0);
        S.fullY = 0;
        AudioFX.chime(); toast('¡100 % limpio! Ahora dale brillo y toca Terminar');
        showCatMini('ohhh');
        track('clean100');
        save.stats.cleaned++;
      }
    }
  }

  // --- Gusanos y vellos con la pinza ---
  function snapWorm(w) {
    careHit(0.06);
    w.red = Math.min(1, w.red + 0.5);
    S.wormSnaps++;
    const hx = toSX(w.vx), hy = toSY(w.vy);
    S.particles.push({ kind: 'wormfly', x: P.x, y: P.y, vx: rand(-60, 60) * U, vy: -120 * U, ang: Math.atan2(P.y - hy, P.x - hx), va: rand(-6, 6), len: w.cur * K * 0.5, w: Math.max(2, w.r * K * 1.4), col: w.col, hair: w.kind === 'hair', life: 1, max: 1 });
    w.cur = 0; w.hidden = w.kind !== 'hair'; w.timer = 1.6; S.wgrab = null;
    AudioFX.snap(); AudioFX.wrong(); haptic(30);
    toast(w.kind === 'hair' ? '¡Se partió el vello! Tira más despacio' : '¡Se rompió! Tira más despacio');
  }
  function extractWorm(w) {
    w.state = 'done'; w.red = Math.max(w.red, 0.5);
    S.wgrab = null; S.wormsOut++; collect(w.kind === 'hair' ? 'hair' : 'worm');
    S.combo = S.time - S.lastExtract < 3 ? S.combo + 1 : 0;
    S.lastExtract = S.time;
    S.bestCombo = Math.max(S.bestCombo, S.combo + 1);
    const gain = Math.round((w.kind === 'hair' ? 6 : 14) * (1 + S.combo * 0.15) * coinMul());
    S.coins += gain;
    const hx = toSX(w.vx), hy = toSY(w.vy);
    S.particles.push({ kind: 'wormfly', x: P.x, y: P.y, vx: rand(-80, 80) * U, vy: -200 * U, ang: Math.atan2(P.y - hy, P.x - hx), va: rand(-5, 5), len: w.maxLen * K * 0.8, w: Math.max(2, w.r * K * 1.4), col: w.col, hair: w.kind === 'hair', life: 1.3, max: 1.3 });
    AudioFX.pop(w.kind === 'hair' ? 0.7 : 1.6); if (w.kind !== 'hair') AudioFX.squelch(); AudioFX.coin(); haptic(20);
    S.floats.push({ x: P.x, y: P.y - 20 * U, text: '+' + gain, life: 1 });
    if (S.combo > 0) showCombo(S.combo + 1);
    track('worms'); track('combo', S.combo + 1);
    if (w.kind !== 'hair' && !S.wormCat) { S.wormCat = true; showCatMini('ohhh'); }
    gridAdd(S.red, GR, w.vx, w.vy, w.r * 3 + 10, 0.3);
    checkSkinDone();
  }
  function updateWorms(dt, active, voices) {
    if (!S.worms.length) return;
    const d = diff(), gloves = S.time < (S.glovesUntil || 0);
    for (const w of S.worms) {
      if (w.state === 'done') continue;
      if (S.wgrab === w && active) {
        const L = dist(P.x, P.y, toSX(w.vx), toSY(w.vy)) / K;
        const sp = (L - w.prevL) / Math.max(dt, 1e-3);
        w.prevL = L;
        w.tension = clamp(sp / (d.snap * (w.kind === 'hair' ? 0.75 : 1)), 0, 1.5);
        w.cur = clamp(L, 0, w.maxLen);
        voices.stretch = Math.max(voices.stretch, 0.08 + 0.22 * Math.min(1, w.tension));
        voices.stretchF = 180 + 620 * Math.min(1, w.tension);
        if (Math.random() < dt * 12 * Math.min(1, w.tension + 0.2)) AudioFX.crackle();
        if (w.tension > 1 && !gloves) w.over += dt; else w.over = Math.max(0, w.over - dt);
        if (w.over > 0.09) { snapWorm(w); continue; }
        if (L >= w.maxLen) { extractWorm(w); continue; }
      } else {
        if (S.wgrab === w) S.wgrab = null;
        w.tension = 0;
        if (w.kind === 'worm' && d.hide) { w.timer -= dt; if (w.timer <= 0) { w.hidden = !w.hidden; w.timer = w.hidden ? rand(0.8, 1.6) : rand(3, 6); } }
        else if (w.kind === 'worm') w.hidden = false;
        const target = w.hidden ? 0 : w.peekLen;
        w.cur += (target - w.cur) * Math.min(1, dt * (w.cur > target ? 5 : 2.5));
      }
    }
  }

  function addGel() {
    const last = S.gel[S.gel.length - 1];
    if (!last || dist(last.x, last.y, P.x, P.y) > 6 * U) S.gel.push({ x: P.x, y: P.y, life: 1 });
  }

  // ===========================================================================
  // Progreso, pista y fotograma
  // ===========================================================================
  function progress() {
    if (S.kind === 'skin') {
      const wN = S.worms.length;
      const rem = (S.removedW + S.wormsOut * 8) / Math.max(1, S.totalW + wN * 8);
      const res = S.resCreated ? S.resWiped / S.resCreated : 1;
      return clamp(rem * (0.85 + 0.15 * res), 0, 1);
    }
    const comp = S.mainDone ? 1 : cleanCompletion();
    return S.worms.length ? comp * 0.8 + (S.wormsOut / S.worms.length) * 0.2 : comp;
  }
  function avgRed() { let s = 0; for (let i = 0; i < S.red.length; i++) s += S.red[i]; return s / S.red.length; }
  function maxRedArea() { let m = 0; for (let i = 0; i < S.red.length; i++) if (S.red[i] > m) m = S.red[i]; return m; }

  function hintText() {
    const t = S.tool;
    if (S.strip) {
      if (S.strip.state === 'drying') return 'La tira se está secando...';
      if (S.strip.state === 'ready') return 'Agarra la tira desde un extremo y despégala de un tirón';
      if (S.strip.state === 'peeling') return 'Sigue despegando hasta el otro extremo';
    }
    if (S.kind === 'skin') {
      const warm = S.warm.reduce((a, b) => a + b, 0) / S.warm.length;
      if (warm < 0.15 && S.extracted === 0) return 'Empieza con la toalla tibia: ablanda los tapones y salen más fácil';
      if (S.worms.some((w) => w.state !== 'done' && w.kind === 'hair')) return 'Hay vellos: sácalos despacio con la pinza';
      if (S.imps.some((p) => p.state === 'in')) {
        if (S.imps.some((p) => p.state === 'in' && p.p >= 0.7 && TYPES[p.type].deep)) return 'Hay tapones profundos asomando: termínalos con la pinza';
        return 'Usa el extractor o el succionador. La tira de poros saca varios de una vez';
      }
      if (wormsLeft()) return 'Quedan gusanos: agárralos con la pinza y tira despacio';
      if (S.residues.length) return `Limpia el sebo que quedó con la toallita (${S.residues.length})`;
      if (maxRedArea() > 0.25) return 'Calma la piel roja con el algodón frío';
      return 'Calma las zonas rojas con el algodón frío';
    }
    const wet = S.wet.reduce((a, b) => a + b, 0) / S.wet.length;
    if (!S.mainDone) {
      if (wet < 0.05 && cleanCompletion() < 0.1) return S.caseId === 'eye' ? 'Empieza con gotas: ablandan las lagañas' : 'Moja primero con agua tibia: ablanda la mugre';
      if (S.caseId === 'eye') return wormsLeft() ? 'Saca los gusanitos con la pinza y limpia las lagañas con la toallita' : 'Limpia las lagañas con la toallita';
      if (sumLayer('crust') > S.initCrust * 0.05) return 'Raspa las costras con el raspador';
      if (wormsLeft()) return 'Quedan gusanos: sácalos con la pinza, despacio';
      return 'Cepilla polvo, mugre y manchas; quita la espuma con la toallita';
    }
    if (S.caseId === 'eye') return 'Calma el ojo con el algodón frío y toca Terminar';
    return t === 'cream' ? 'Pasa la crema por toda la superficie hasta que brille' : 'Usa la crema o el pulidor para dar brillo y toca Terminar';
  }

  function update(dt) {
    S.time += dt;
    const speed = P.down ? dist(P.x, P.y, P.lx, P.ly) / Math.max(dt, 1e-3) : 0;
    P.lx = P.x; P.ly = P.y;
    const active = P.down && !S.lock && S.phase === 'play' && !gesture;
    const voices = { press: 0, pressF: 400, wash: 0, brush: 0, brushF: 1800, scrape: 0, scrapeF: 3200, stretch: 0, stretchF: 200, suck: 0, suckF: 500, hum: 0, humF: 90 };
    if (S.phase === 'play') {
      if (S.kind === 'skin') updateSkin(dt, active, speed, voices); else updateClean(dt, active, speed, voices);
      updateWorms(dt, active, voices);
      updateStrip(dt, active, voices);
    }
    for (const p of S.particles) {
      p.life -= dt;
      if (p.kind === 'suck') continue;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === 'steam') p.size += dt * 12 * U;
      else if (!p.noGrav) p.vy += 380 * U * dt;
      if (p.va) p.ang += p.va * dt;
    }
    S.particles = S.particles.filter((p) => p.life > 0);
    if (S.particles.length > 400) S.particles.splice(0, S.particles.length - 400);
    for (const f of S.floats) { f.life -= dt * 0.9; f.y -= dt * 30 * U; }
    S.floats = S.floats.filter((f) => f.life > 0);
    for (const g of S.gel) g.life -= dt * 0.6;
    S.gel = S.gel.filter((g) => g.life > 0);
    if (AudioFX.ctx) {
      AudioFX.setVoice('press', voices.press, voices.pressF);
      AudioFX.setVoice('wash', voices.wash);
      AudioFX.setVoice('brush', voices.brush, voices.brushF);
      AudioFX.setVoice('scrape', voices.scrape, voices.scrapeF);
      AudioFX.setVoice('stretch', voices.stretch, voices.stretchF);
      AudioFX.setVoice('suck', voices.suck, voices.suckF);
      AudioFX.setVoice('hum', voices.hum, voices.humF);
    }
    const pct = Math.floor(progress() * 100);
    if (pct !== S.lastPct || S.mode === 'time' || S.mode === 'precision') { S.lastPct = pct; el.progress.textContent = progressLabel(pct); el.progBar.style.width = pct + '%'; }
    const cn = save.coins + (S.coins || 0);
    if (cn !== S.lastCoins) { S.lastCoins = cn; el.hudCoins.textContent = cn; }
    varietyTick(dt, pct);
    if (S.time >= (S.hintAt || 0)) {
      S.hintAt = S.time + 0.6;
      const h = hintText();
      if (h !== S.hint) { S.hint = h; el.hint.textContent = h; }
    }
  }

  // ===========================================================================
  // Terminar, cuidado final, puntuación y fotos
  // ===========================================================================
  let finishArmTimer = 0;
  function requestFinish() {
    if (!S || S.phase !== 'play') return;
    const pct = Math.floor(progress() * 100);
    if (pct < 100 && !S.finishArmed) {
      S.finishArmed = true;
      el.finish.textContent = 'Toca otra vez';
      toast(`Vas en ${pct} %. Toca otra vez para terminar`);
      clearTimeout(finishArmTimer);
      finishArmTimer = setTimeout(() => { if (S) { S.finishArmed = false; el.finish.textContent = 'Terminar'; } }, 3500);
      return;
    }
    clearTimeout(finishArmTimer);
    AudioFX.silence();
    finishSession();
  }
  function applyLotion() {
    if (!S || S.lotion) return;
    S.lotion = true;
    for (let i = 0; i < S.wet.length; i++) S.wet[i] = Math.min(1, S.wet[i] + 0.55);
    for (let i = 0; i < S.red.length; i++) S.red[i] *= 0.75;
    S.fullY = 0;
    for (let k = 0; k < 30; k++) S.particles.push({ kind: 'spark', x: rand(0.1, 0.9) * W, y: rand(0.1, 0.9) * H, vx: 0, vy: -8 * U, life: 1.2, max: 1.2, size: rand(3, 7) * U, noGrav: true });
    AudioFX.chime(); $('#acLotion').disabled = true;
  }
  function applyMask() {
    if (!S || S.mask) return;
    S.mask = true; S.maskT = 0;
    for (let i = 0; i < S.red.length; i++) S.red[i] *= 0.5;
    S.fullY = 0;
    AudioFX.burst('lowpass', 600, 1, 0.2, 0.4); $('#acMask').disabled = true;
  }

  function snapshot(maxW = 320) {
    const ratio = canvas.height / canvas.width;
    const w = maxW, h = Math.round(maxW * ratio);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d').drawImage(canvas, 0, 0, w, h);
    try { return c.toDataURL('image/jpeg', 0.74); } catch (_) { return ''; }
  }

  function finishSession() {
    if (!S || S.phase === 'done') return;
    hideEventUI();
    el.aftercare.classList.add('hidden');
    S.phase = 'done';
    P.hover = false; P.down = false;
    AudioFX.silence();
    const irr = clamp(S.irritation, 0, 1);
    let completion, finishQ, par;
    if (S.kind === 'skin') {
      completion = progress();
      finishQ = clamp(1 - avgRed() * 3, 0, 1) * (S.resCreated ? S.resWiped / S.resCreated : 1);
      par = (S.imps.length * 3.2 + 30 + S.worms.length * 6) * diff().par;
    } else {
      completion = S.mainDone ? 1 : progress();
      finishQ = S.caseId === 'eye' ? clamp(1 - avgRed() * 3, 0, 1) : 0.7 + 0.3 * shineCoverage();
      par = (75 + save.level * 4 + S.worms.length * 8) * diff().par;
    }
    const care = 1 - irr;
    const speedQ = clamp(par / Math.max(1, S.time), 0, 1);
    const patternOk = !!S.pattern && S.patternErrors <= 1 && (S.kind === 'skin' ? S.nextOrder > S.pattern.N : S.mainDone);
    let score = Math.round(completion * 55 + care * 25 + finishQ * 10 + speedQ * 10 + (patternOk ? 5 : 0) + (S.lotion ? 2 : 0) + (S.mask ? 2 : 0));
    score = clamp(score, 0, 100);
    if (completion < 0.5) score = Math.min(score, 45);
    if (S.mode === 'precision' && S.failed) score = Math.min(score, 40);
    const medal = medalFor(score);
    const dd = diff();
    const MR = modeResult(score, medal, completion, irr);
    const coins = Math.round((S.coins + (S.mode === 'zen' ? 0 : MEDAL_COINS[medal.id]) + (patternOk ? 25 : 0)) * dd.mult * (S.magnet ? 1.5 : 1)) + MR.bonus;
    const xpGain = Math.round((20 + score / 2) * dd.mult);

    save.coins += coins;
    save.sessions++;
    save.stats.extracted += S.extracted;
    if (medal.id !== 'none' && S.mode !== 'zen') save.stats.medals[medal.id] = (save.stats.medals[medal.id] || 0) + 1;
    if (completion >= 0.99 && !save.scenes100.includes(sceneKey())) save.scenes100.push(sceneKey());
    save.stats.bestCombo = Math.max(save.stats.bestCombo, S.bestCombo);
    const rec = save.records[S.caseId] || { best: 0, medal: 'none', time: 0, plays: 0 };
    const newRecord = score > rec.best;
    rec.plays = (rec.plays || 0) + 1;
    if (newRecord) { rec.best = score; rec.time = Math.round(S.time); rec.diff = dd.name; }
    if (medalRank(medal.id) > medalRank(rec.medal)) rec.medal = medal.id;
    save.records[S.caseId] = rec;
    save.xp += xpGain;
    let leveled = 0;
    const before = save.level;
    while (save.xp >= xpNeeded(save.level)) { save.xp -= xpNeeded(save.level); save.level++; leveled++; }
    track('sessions'); track('coins', coins);
    if (medal.id === 'oro' || medal.id === 's') track('medal');
    if (irr < 0.05) track('gentle');
    if (patternOk) track('pattern');
    if (S.kind === 'clean' && finishQ >= 0.9) track('shine');
    const title = S.client ? `${SCENES[S.caseId].name} · ${S.client.name}` : SCENES[S.caseId].name;
    persist();

    $('#sumCase').textContent = title;
    const md = $('#sumMedal'); md.className = 'medal ' + medal.cls; md.textContent = medal.letter;
    $('#sumTitle').textContent = MR.title || (medal.id === 'none' ? 'Sesión terminada' : `Medalla ${medal.name}`);
    $('#sumScore').textContent = `${score} / 100 puntos`;
    const rows = [
      ['Limpio', Math.round(completion * 100) + ' %'],
      ['Cuidado de la zona', Math.round(care * 100) + ' %'],
      [S.kind === 'skin' || S.caseId === 'eye' ? 'Calma final' : 'Brillo final', Math.round(finishQ * 100) + ' %'],
      ['Tiempo', fmtTime(S.time)],
      ['Mejor combo', 'x' + Math.max(1, S.bestCombo)],
    ];
    if (S.worms.length) rows.push(['Gusanos y vellos', `${S.wormsOut} / ${S.worms.length}${S.wormSnaps ? ` (${S.wormSnaps} rotos)` : ''}`]);
    if (S.pattern) rows.push(['Reto de patrón', patternOk ? 'Superado' : `No superado (${S.patternErrors} errores)`]);
    if (S.lotion || S.mask) rows.push(['Cuidado final', [S.lotion ? 'loción' : '', S.mask ? 'mascarilla' : ''].filter(Boolean).join(' y ')]);
    MR.rows.forEach((r) => rows.push(r));
    rows.push(['Dificultad', `${dd.name} (x${dd.mult})`]);
    rows.push(['Monedas', `+${coins}${S.magnet ? ' con imán' : ''}`]);
    rows.push(['Experiencia', `+${xpGain} XP`]);
    $('#sumList').innerHTML = rows.map(([a, b]) => `<li><span>${a}</span><b>${b}</b></li>`).join('') +
      (newRecord ? `<li class="hl"><span>Nuevo récord personal</span><b>${score}</b></li>` : '');
    let extra = '';
    if (leveled) {
      extra = `Subiste al nivel ${save.level}.`;
      const unlocked = SCENE_ORDER.filter((id) => SCENES[id].unlock > before && SCENES[id].unlock <= save.level);
      if (unlocked.length) extra += ' Nuevo caso: ' + unlocked.map((id) => SCENES[id].name).join(', ') + '.';
    }
    if (!extra) extra = `Tienes ${save.coins} monedas: úsalas en la Tienda en potenciadores, utensilios, temas o casos nuevos.`;
    if (MR.extra) extra = MR.extra + ' ' + (leveled ? extra : '');
    $('#sumExtra').textContent = extra.trim();
    $('#btnAgain').textContent = MR.again || 'Otra partida';
    const achQ = checkAchievements();
    refreshHUD(true);
    AudioFX.chime();
    showScreen('summary');
    const main = medal.id === 's' ? 'crown' : medal.id === 'oro' ? (irr < 0.05 ? 'cool' : 'hearts') : medal.id === 'plata' ? 'clap' : medal.id === 'bronce' ? 'purr' : null;
    const queue = [];
    if (main) queue.push([main, `${medal.name}: ${score} puntos`]);
    if (patternOk) queue.push(['clap', 'Reto de patrón superado']);
    if (leveled) queue.push(['hearts', extra]);
    if (MR.cat) queue.unshift(MR.cat);
    achQ.forEach((q) => queue.push(q));
    setTimeout(() => queue.forEach(([id, txt]) => showCat(id, txt)), 450);
  }

  // ===========================================================================
  // Dibujo
  // ===========================================================================
  function circle(x, y, r) { ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, TAU); ctx.fill(); }

  function drawWorm(x, y, ang, len, w, baseCol, tipCol, wob, alpha = 1) {
    if (len < 0.5) return;
    const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
    const nx = -Math.sin(ang), ny = Math.cos(ang);
    const bend = len * 0.18 * Math.sin(wob);
    const cx = (x + ex) / 2 + nx * bend, cy = (y + ey) / 2 + ny * bend;
    ctx.globalAlpha = alpha;
    const g = ctx.createLinearGradient(x, y, ex, ey);
    g.addColorStop(0, baseCol); g.addColorStop(0.72, baseCol); g.addColorStop(1, tipCol);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(40,20,10,0.22)'; ctx.lineWidth = w * 1.05;
    ctx.beginPath(); ctx.moveTo(x - S.L[0] * 2, y - S.L[1] * 2 + 1); ctx.quadraticCurveTo(cx - S.L[0] * 2, cy - S.L[1] * 2 + 1, ex - S.L[0] * 2, ey - S.L[1] * 2 + 1); ctx.stroke();
    ctx.strokeStyle = g; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(cx, cy, ex, ey); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = w * 0.3;
    const o2 = w * 0.25;
    ctx.beginPath(); ctx.moveTo(x - nx * o2 * S.L[1], y + ny * o2); ctx.quadraticCurveTo(cx + nx * o2, cy + ny * o2, ex + nx * o2, ey + ny * o2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = w * 0.2;
    const o = w * 0.22;
    ctx.beginPath(); ctx.moveTo(x - nx * o, y - ny * o); ctx.quadraticCurveTo(cx - nx * o, cy - ny * o, ex - nx * o, ey - ny * o); ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function capColor(dark) {
    const a = [200, 168, 110], b = [20, 15, 11];
    return `rgb(${Math.round(lerp(a[0], b[0], dark))},${Math.round(lerp(a[1], b[1], dark))},${Math.round(lerp(a[2], b[2], dark))})`;
  }
  function blobPath(x, y, r, shape) {
    const n = shape.length;
    ctx.beginPath();
    for (let k = 0; k <= n; k++) {
      const a0 = (k / n) * TAU, r0 = r * shape[k % n];
      const px = x + Math.cos(a0) * r0, py = y + Math.sin(a0) * r0;
      if (!k) ctx.moveTo(px, py);
      else { const am = a0 - Math.PI / n, rm = r * (shape[k % n] + shape[(k - 1) % n]) / 2 * 1.04; ctx.quadraticCurveTo(x + Math.cos(am) * rm, y + Math.sin(am) * rm, px, py); }
    }
    ctx.closePath();
  }

  function drawPlug(p) {
    if (p.state === 'gone') return;
    const x = toSX(p.vx), y = toSY(p.vy), r = p.r * K, prog = p.p;
    const L = S.L, hx = -L[0], hy = -L[1];
    const dark = set01('color');
    const rise = Math.min(1, prog / 0.6);
    const jitter = S.target === p && P.down ? Math.sin(S.time * 40) * 0.4 * U : 0;
    if (p.gold) {
      const gl = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 3);
      gl.addColorStop(0, `rgba(255,214,90,${0.45 + 0.2 * Math.sin(S.time * 5)})`); gl.addColorStop(1, 'rgba(255,214,90,0)');
      ctx.fillStyle = gl; circle(x, y, r * 3);
    }
    if (p.type === 'white') {
      const g = ctx.createRadialGradient(x + hx * r * 0.35, y + hy * r * 0.35, r * 0.05, x, y, r * 1.1);
      g.addColorStop(0, 'rgba(255,253,240,0.95)'); g.addColorStop(0.45, 'rgba(244,228,180,0.85)'); g.addColorStop(1, 'rgba(230,190,140,0)');
      ctx.fillStyle = g; circle(x + jitter, y, r * 1.1);
      ctx.fillStyle = `rgba(232,196,104,${0.5 + 0.45 * prog})`; circle(x + jitter, y, r * 0.34);
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.ellipse(x + hx * r * 0.4, y + hy * r * 0.4, r * 0.2, r * 0.12, -0.6, 0, TAU); ctx.fill();
    } else {
      const deep = TYPES[p.type].deep;
      if ((p.type === 'large' || deep) && prog > 0.4) {
        const lenK = (0.55 + 0.9 * set01('length'));
        drawWorm(x, y, p.angle, ((prog - 0.4) / 0.6) * r * 2.4 * TYPES[p.type].len * lenK * 0.6, r * 0.85, '#f1e3bb', capColor(dark), p.wob + S.time * 0.5);
      }
      ctx.fillStyle = `rgba(214,188,128,${0.3 + 0.55 * prog})`; circle(x + jitter, y, r * (0.9 + 0.3 * rise));
      ctx.fillStyle = 'rgba(30,15,8,0.28)'; blobPath(x + jitter - hx * r * 0.18 * rise, y - hy * r * 0.18 * rise + 1, r * (0.72 + 0.2 * rise), p.shape); ctx.fill();
      const g = ctx.createRadialGradient(x + hx * r * 0.3, y + hy * r * 0.3, r * 0.05, x, y, r);
      if (p.gold) { g.addColorStop(0, '#fff6c8'); g.addColorStop(0.5, '#f0bf3a'); g.addColorStop(1, '#a4740f'); }
      else { g.addColorStop(0, deep ? '#efe0b6' : '#6a5544'); g.addColorStop(0.55, deep ? '#c9ad74' : capColor(dark)); g.addColorStop(1, capColor(Math.min(1, dark + 0.15))); }
      ctx.fillStyle = g; blobPath(x + jitter, y, r * (0.72 + 0.2 * rise), p.shape); ctx.fill();
      if (deep) { ctx.fillStyle = capColor(dark); circle(x + jitter, y, r * 0.3); }
      ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(x + hx * r * 0.32, y + hy * r * 0.32, r * 0.16, r * 0.1, -0.5, 0, TAU); ctx.fill();
      if (p.hair) { ctx.strokeStyle = '#1a120d'; ctx.lineWidth = Math.max(1, 1.2 * K); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(p.wob) * r * 1.5, y + Math.sin(p.wob) * r * 1.5, x + Math.cos(p.wob + 0.5) * r * 2.6, y + Math.sin(p.wob + 0.5) * r * 2.6); ctx.stroke(); }
    }
    if (S.grab === p) {
      const need = (40 + p.r * 2) * U;
      const k = clamp(dist(P.x, P.y, x, y) / need, 0, 1);
      drawWorm(x, y, Math.atan2(P.y - y, P.x - x), dist(x, y, P.x, P.y), r * (0.9 - 0.3 * k), '#f3e6be', capColor(dark), p.wob + S.time * 2);
    }
    if (S.time < (S.lensUntil || 0)) { ctx.strokeStyle = `rgba(150,80,255,${0.55 + 0.35 * Math.sin(S.time * 6)})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, r * 2.4, 0, TAU); ctx.stroke(); }
    if (p.order && (S.pattern.type === 'sequence' || S.time < S.memoUntil || S.time < S.flashUntil)) {
      const bx = x + r * 1.5, by = y - r * 1.5, br = 9 * U, isNext = p.order === S.nextOrder;
      ctx.fillStyle = isNext ? '#7a4fd6' : 'rgba(255,255,255,0.95)'; circle(bx, by, br);
      ctx.strokeStyle = '#7a4fd6'; ctx.lineWidth = 1.5 * U; ctx.beginPath(); ctx.arc(bx, by, br, 0, TAU); ctx.stroke();
      ctx.fillStyle = isNext ? '#fff' : '#4a2f8f';
      ctx.font = `800 ${Math.round(11 * U)}px -apple-system, BlinkMacSystemFont, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(p.order), bx, by + 0.5); ctx.textBaseline = 'alphabetic';
    }
  }

  function drawResidue(r) {
    const x = toSX(r.vx), y = toSY(r.vy);
    const a = 1 - r.wipe * 0.6;
    if (r.white) {
      ctx.globalAlpha = a;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r.len * K * 0.4);
      g.addColorStop(0, 'rgba(250,240,210,0.95)'); g.addColorStop(1, 'rgba(240,215,160,0)');
      ctx.fillStyle = g; circle(x, y, r.len * K * 0.4 + 4);
      ctx.globalAlpha = 1;
    } else drawWorm(x, y, r.ang, r.len * K, r.w * K, '#f0e2b8', capColor(r.dark), r.wob, a);
    if (S.time < (S.lensUntil || 0)) { ctx.strokeStyle = 'rgba(150,80,255,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r.len * K * 0.6 + 8, 0, TAU); ctx.stroke(); }
  }

  function drawWormBody(x0, y0, x1, y1, wpx, col, amp, ph, alpha = 1) {
    const L = dist(x0, y0, x1, y1);
    if (L < 1) return;
    const dx = (x1 - x0) / L, dy = (y1 - y0) / L, nx = -dy, ny = dx;
    const n = Math.max(6, Math.min(44, Math.round(L / 4)));
    const pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n, o = Math.sin(t * 7 + ph) * amp * Math.min(1, t * 1.6); pts.push([x0 + dx * L * t + nx * o, y0 + dy * L * t + ny * o]); }
    const path = (ox = 0, oy = 0) => { ctx.beginPath(); ctx.moveTo(pts[0][0] + ox, pts[0][1] + oy); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0] + ox, pts[i][1] + oy); };
    ctx.globalAlpha = alpha; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = wpx + 2; path(-S.L[0] * 3, -S.L[1] * 3); ctx.stroke();
    ctx.strokeStyle = col[1]; ctx.lineWidth = wpx + 1.5; path(); ctx.stroke();
    ctx.strokeStyle = col[0]; ctx.lineWidth = wpx * 0.8; path(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = Math.max(1, wpx * 0.2); path(-nx * wpx * 0.18, -ny * wpx * 0.18); ctx.stroke();
    ctx.strokeStyle = hexA(col[1], 0.6); ctx.lineWidth = Math.max(1, wpx * 0.12);
    for (let i = 2; i < pts.length - 1; i += 2) { const [px, py] = pts[i]; ctx.beginPath(); ctx.moveTo(px + nx * wpx * 0.42, py + ny * wpx * 0.42); ctx.lineTo(px - nx * wpx * 0.42, py - ny * wpx * 0.42); ctx.stroke(); }
    const [hx, hy] = pts[pts.length - 1];
    ctx.fillStyle = col[1]; circle(hx, hy, wpx * 0.56);
    ctx.fillStyle = col[0]; circle(hx - dx * wpx * 0.1, hy - dy * wpx * 0.1, wpx * 0.42);
    ctx.fillStyle = 'rgba(45,20,20,0.75)'; circle(hx + dx * wpx * 0.24, hy + dy * wpx * 0.24, wpx * 0.12);
    ctx.globalAlpha = 1;
  }
  function drawHairLine(x0, y0, x1, y1, ph, alpha = 1, bulb = false) {
    const L = dist(x0, y0, x1, y1);
    if (L < 1) return;
    const nx = -(y1 - y0) / L, ny = (x1 - x0) / L, bend = Math.sin(ph) * L * 0.15;
    ctx.globalAlpha = alpha; ctx.strokeStyle = '#1a120d'; ctx.lineWidth = Math.max(1, 1.4 * K); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2 + nx * bend, (y0 + y1) / 2 + ny * bend, x1, y1); ctx.stroke();
    if (bulb) { ctx.fillStyle = '#f2e6c8'; circle(x0, y0, Math.max(2, 2.4 * K)); }
    ctx.globalAlpha = 1;
  }
  function drawWormEntity(w) {
    const hx = toSX(w.vx), hy = toSY(w.vy), r = w.r * K;
    if (w.kind === 'worm') {
      const hg = ctx.createRadialGradient(hx, hy, 0, hx, hy, r * 1.4);
      hg.addColorStop(0, 'rgba(35,12,10,0.9)'); hg.addColorStop(0.65, 'rgba(95,35,30,0.6)'); hg.addColorStop(1, 'rgba(150,70,60,0)');
      ctx.fillStyle = hg; circle(hx, hy, r * 1.4);
    }
    if (w.state === 'done') return;
    const grabbed = S.wgrab === w;
    const [tx, ty] = grabbed ? [P.x, P.y] : wormTip(w);
    if (S.time < (S.lensUntil || 0)) { ctx.strokeStyle = `rgba(150,80,255,${0.55 + 0.35 * Math.sin(S.time * 6)})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(hx, hy, Math.max(r * 3, 14), 0, TAU); ctx.stroke(); }
    if (dist(hx, hy, tx, ty) < 1) return;
    if (w.kind === 'hair') drawHairLine(hx, hy, tx, ty, w.wob);
    else drawWormBody(hx, hy, tx, ty, r * 1.4, w.col, grabbed ? r * 0.7 * (1 - Math.min(1, w.tension)) : r * 0.9, S.time * 8 + w.wob);
    if (grabbed) {
      const t = Math.min(1, w.tension);
      ctx.strokeStyle = `rgb(${Math.round(80 + 175 * t)},${Math.round(200 - 150 * t)},90)`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(tx, ty, Math.max(r * 2.2, 12), 0, TAU); ctx.stroke();
    }
  }

  function stripCorners(st) { return [toSX(st.vx - st.w / 2), toSY(st.vy - st.h / 2), st.w * K, st.h * K]; }
  function stripPath(x, y, w, h) {
    const p = new Path2D(), k = h * 0.28;
    p.moveTo(x + k, y); p.quadraticCurveTo(x + w / 2, y + h * 0.18, x + w - k, y);
    p.quadraticCurveTo(x + w, y, x + w, y + k); p.lineTo(x + w, y + h - k);
    p.quadraticCurveTo(x + w, y + h, x + w - k, y + h); p.quadraticCurveTo(x + w / 2, y + h * 0.82, x + k, y + h);
    p.quadraticCurveTo(x, y + h, x, y + h - k); p.lineTo(x, y + k); p.quadraticCurveTo(x, y, x + k, y); p.closePath();
    return p;
  }
  function drawSpike(x, y, r, len, white, dark, scale = 1) {
    const w = Math.max(2, r * 0.9 * scale), hgt = Math.max(3, len * r * 1.4 * scale);
    const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    g.addColorStop(0, white ? '#e9dcbc' : '#d7c391'); g.addColorStop(0.45, white ? '#fff8e6' : '#f6ebc8'); g.addColorStop(1, white ? '#d9c79a' : '#bfa66e');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w * 0.38, y - hgt); ctx.quadraticCurveTo(x, y - hgt - w * 0.4, x + w * 0.38, y - hgt); ctx.lineTo(x + w / 2, y); ctx.closePath(); ctx.fill();
    if (!white) { ctx.fillStyle = capColor(dark); ctx.beginPath(); ctx.ellipse(x, y - hgt, w * 0.4, w * 0.25, 0, 0, TAU); ctx.fill(); }
  }
  function drawStrip() {
    const st = S.strip;
    if (!st || st.state === 'view') return;
    const [x, y, w, h] = stripCorners(st);
    const dryK = st.state === 'drying' ? st.t / st.dry : 1;
    ctx.save();
    const path = stripPath(x, y, w, h);
    ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
    ctx.fillStyle = `rgba(${Math.round(lerp(236, 246, dryK))},${Math.round(lerp(232, 241, dryK))},${Math.round(lerp(222, 232, dryK))},${0.78 + 0.14 * dryK})`;
    if (st.state === 'peeling') {
      const cut = st.from === -1 ? x + w * st.peel : x + w * (1 - st.peel);
      ctx.save(); ctx.beginPath();
      if (st.from === -1) ctx.rect(cut, y - 10, x + w - cut + 10, h + 20); else ctx.rect(x - 10, y - 10, cut - x + 10, h + 20);
      ctx.clip(); ctx.fill(path); ctx.restore();
      ctx.shadowColor = 'transparent';
      ctx.save();
      const lift = Math.min(1, st.peel * 1.6);
      ctx.translate(cut, y + h / 2); ctx.scale(st.from === -1 ? -1 : 1, 1);
      const pw = w * st.peel;
      ctx.fillStyle = '#fbf7ef';
      ctx.beginPath(); ctx.moveTo(0, -h / 2); ctx.quadraticCurveTo(pw * 0.5, -h / 2 - 30 * lift, pw, -h / 2 - 50 * lift); ctx.lineTo(pw, h / 2 - 50 * lift); ctx.quadraticCurveTo(pw * 0.5, h / 2 - 30 * lift, 0, h / 2); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.stroke();
      for (const sp of st.spikes) {
        const along = st.from === -1 ? sp.u + 0.5 : 0.5 - sp.u;
        const px = along * w, py = sp.v * h - 50 * lift * (px / Math.max(1, pw));
        drawSpike(px, py + 4, sp.r * K * 0.8, sp.len, sp.white, sp.dark, 0.7);
      }
      ctx.restore();
    } else {
      ctx.fill(path);
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 1; ctx.stroke(path);
      ctx.fillStyle = 'rgba(0,0,0,0.04)';
      for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc(x + ((i * 37) % 100) / 100 * w, y + ((i * 53) % 100) / 100 * h, 1.2, 0, TAU); ctx.fill(); }
      if (st.state === 'drying') {
        ctx.strokeStyle = 'rgba(122,79,214,0.85)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 16, -Math.PI / 2, -Math.PI / 2 + TAU * dryK); ctx.stroke();
      } else if (st.state === 'ready') {
        const pulse = 0.5 + 0.5 * Math.sin(S.time * 5);
        ctx.fillStyle = `rgba(122,79,214,${0.5 + 0.4 * pulse})`;
        circle(x + 12, y + h / 2, 7); circle(x + w - 12, y + h / 2, 7);
      }
    }
    ctx.restore();
  }
  function drawStripView() {
    const st = S.strip;
    if (!st || st.state !== 'view') return;
    const a = Math.min(1, st.t * 3) * Math.min(1, (3.2 - st.t) * 3);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(20,14,12,0.78)'; ctx.fillRect(0, 0, W, H);
    const w = Math.min(W * 0.86, 520), h = w * (st.h / st.w), x = (W - w) / 2, y = H / 2 - h / 2 + 10;
    ctx.fillStyle = '#fbf7ef'; ctx.fill(stripPath(x, y, w, h));
    st.spikes.forEach((sp) => drawSpike(x + (sp.u + 0.5) * w, y + (sp.v + 0.5) * h, (sp.r / st.w) * w * 1.1, sp.len * 1.3, sp.white, sp.dark, 1));
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.font = '800 20px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText(st.spikes.length ? `¡Mira! Salieron ${st.spikes.length}` : 'No salió nada esta vez', W / 2, y - 24);
    ctx.font = '600 13px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText('Toca para seguir', W / 2, y + h + 34);
    ctx.restore();
  }

  function drawTool() {
    const t = S.tool, x = P.x, y = P.y;
    ctx.save(); ctx.translate(x, y); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (t === 'extractor') {
      const L = byId(TOOL_SKINS.loop, save.equipped.loop);
      const tg = S.target;
      const rr2 = (tg ? tg.r * K * 2 : 12 * U) * (P.down ? 0.92 : 1);
      const hx = rr2 * 0.72, hy = rr2 * 0.72;
      ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = 5 * U;
      ctx.beginPath(); ctx.moveTo(hx + 1, hy + 3); ctx.lineTo(hx + 58 * U + 1, hy + 62 * U + 3); ctx.stroke();
      ctx.strokeStyle = L.color; ctx.lineWidth = 4.5 * U; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + 58 * U, hy + 62 * U); ctx.stroke();
      ctx.strokeStyle = L.shine; ctx.lineWidth = 1.2 * U; ctx.beginPath(); ctx.moveTo(hx + 4 * U, hy + 2 * U); ctx.lineTo(hx + 50 * U, hy + 51 * U); ctx.stroke();
      ctx.lineWidth = 2.6 * U; ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.arc(1, 2, rr2, 0, TAU); ctx.stroke();
      ctx.strokeStyle = L.color; ctx.beginPath(); ctx.arc(0, 0, rr2, 0, TAU); ctx.stroke();
      ctx.strokeStyle = L.shine; ctx.lineWidth = 1 * U; ctx.beginPath(); ctx.arc(0, 0, rr2, Math.PI * 1.05, Math.PI * 1.6); ctx.stroke();
    } else if (t === 'tweezer') {
      const T = byId(TOOL_SKINS.tweezer, save.equipped.tweezer);
      const gap = S.grab || S.wgrab ? 1.2 * U : 6 * U;
      ctx.rotate(-0.6);
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(side * gap * 0.5, 0); ctx.lineTo(side * (gap * 0.5 + 2.2 * U), 2 * U);
        ctx.lineTo(side * 10 * U, 76 * U); ctx.lineTo(side * 3 * U, 76 * U); ctx.closePath();
        ctx.fillStyle = T.color; ctx.fill(); ctx.strokeStyle = T.edge; ctx.lineWidth = 1 * U; ctx.stroke();
      }
      ctx.fillStyle = T.edge; ctx.fillRect(-10 * U, 74 * U, 20 * U, 8 * U);
    } else if (t === 'suction') {
      const R = 30 * U, str = [0.55, 1, 1.6][S.suction];
      ctx.fillStyle = `rgba(200,225,240,${P.down ? 0.28 : 0.16})`; circle(0, 0, R);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
      ctx.strokeStyle = 'rgba(80,120,160,0.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, R * 0.55 + (P.down ? Math.sin(S.time * 30) * str : 0), 0, TAU); ctx.stroke();
      ctx.fillStyle = '#e8ecf0'; ctx.save(); ctx.rotate(0.5); ctx.fillRect(-7 * U, R, 14 * U, 70 * U); ctx.fillStyle = '#7a8a9a'; ctx.fillRect(-7 * U, R + 20 * U, 14 * U, 6 * U); ctx.restore();
    } else if (t === 'towel' || t === 'wipe' || t === 'cold') {
      const R = (t === 'cold' ? 42 : 48) * U;
      const col = t === 'towel' ? (S.caseId === 'eye' ? 'rgba(170,215,255,0.35)' : 'rgba(255,250,240,0.55)') : t === 'wipe' ? 'rgba(245,250,255,0.6)' : 'rgba(255,255,255,0.75)';
      ctx.fillStyle = col;
      ctx.beginPath();
      if (t === 'wipe') { roundRectPath(ctx, -R, -R * 0.75, R * 2, R * 1.5, 10); }
      else { for (let k = 0; k < 18; k++) { const a = (k / 18) * TAU, q = R * (0.92 + 0.08 * Math.sin(k * 3.1)); if (k) ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); else ctx.moveTo(Math.cos(a) * q, Math.sin(a) * q); } ctx.closePath(); }
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.04)';
      for (let k = 0; k < 24; k++) circle(Math.cos(k * 2.4) * R * 0.7 * ((k % 5) / 5), Math.sin(k * 2.4) * R * 0.7 * ((k % 5) / 5), 2);
    } else if (t === 'strip') {
      ctx.fillStyle = 'rgba(250,246,238,0.75)'; ctx.fill(stripPath(-34 * U, -12 * U, 68 * U, 24 * U));
    } else if (t === 'brush') {
      const B = byId(TOOL_SKINS.brush, save.equipped.brush);
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5 * U; ctx.setLineDash([4 * U, 5 * U]); ctx.beginPath(); ctx.arc(0, 0, 46 * U, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      const wig = P.down ? Math.sin(performance.now() / (B.id === 'br-electric' ? 18 : 60)) * 2 * U : 0;
      ctx.rotate(-0.35); ctx.translate(wig, 0);
      ctx.fillStyle = B.bristle; for (let k = -5; k <= 5; k++) ctx.fillRect(k * 4.2 * U - 1.2 * U, -4 * U, 2.4 * U, 16 * U);
      ctx.fillStyle = B.color; ctx.beginPath(); ctx.moveTo(-26 * U, -4 * U); ctx.lineTo(26 * U, -4 * U); ctx.lineTo(22 * U, -18 * U); ctx.lineTo(-22 * U, -18 * U); ctx.closePath(); ctx.fill();
      ctx.fillRect(-5 * U, -60 * U, 10 * U, 44 * U);
    } else if (t === 'scraper') {
      const C = byId(TOOL_SKINS.scraper, save.equipped.scraper);
      ctx.rotate(-0.7);
      ctx.fillStyle = C.color; ctx.beginPath(); ctx.moveTo(-16 * U, 0); ctx.lineTo(16 * U, 0); ctx.lineTo(10 * U, -22 * U); ctx.lineTo(-10 * U, -22 * U); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1 * U; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(-14 * U, -3 * U, 28 * U, 2 * U);
      ctx.fillStyle = C.handle; ctx.fillRect(-4.5 * U, -72 * U, 9 * U, 52 * U);
    } else if (t === 'cream') {
      const A = byId(TOOL_SKINS.calm, save.equipped.calm);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.5 * U; ctx.setLineDash([4 * U, 5 * U]); ctx.beginPath(); ctx.arc(0, 0, 50 * U, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      ctx.rotate(0.7);
      ctx.fillStyle = '#f4f7f9'; ctx.fillRect(-3.5 * U, 8 * U, 7 * U, 60 * U);
      ctx.fillStyle = hexA(A.gel, 0.9); ctx.beginPath(); ctx.ellipse(0, 0, 9 * U, 14 * U, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
    if (P.type === 'touch' && P.down && save.settings.toolPos === 'above') {
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; circle(P.rx, P.ry, 10);
    }
  }
  function drawSpark(x, y, s, a) {
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha = a; ctx.fillStyle = '#fffbe6';
    ctx.beginPath(); for (let k = 0; k < 8; k++) { const r = k % 2 ? s * 0.25 : s, ang = (k / 8) * TAU; ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }

  function render() {
    if (!S || !S.lit) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); return; }
    processLighting();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const tone = sceneTone();
    ctx.fillStyle = S.kind === 'skin' ? tone.deep : SCENES[S.caseId].skin ? byId(THEMES, save.equipped.bg).towel : '#b98c5c';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    // Fuera de la textura: reflejo en espejo de los bordes (sin franjas planas) y viñeta suave
    const T = S.T, sx = toSX(0), sy = toSY(0), sw = 1000 * K, sh = 1000 * K;
    const needX = sx > 0.5 || sx + sw < W - 0.5, needY = sy > 0.5 || sy + sh < H - 0.5;
    ctx.setTransform((DPR * K) / S.ts, 0, 0, (DPR * K) / S.ts, DPR * OX, DPR * OY);
    // Rellena los lados repitiendo en espejo solo una franja fina del borde (fondo), nunca el objeto
    const sp = Math.round(90 * S.ts);
    if (needX) {
      const nL = Math.ceil(Math.max(0, sx) / (sp * K / S.ts)) + 1, nR = Math.ceil(Math.max(0, W - sx - sw) / (sp * K / S.ts)) + 1;
      for (let k = 0; k < Math.max(nL, nR); k++) {
        const flip = k % 2 === 0;
        if (k < nL) { ctx.save(); ctx.translate(-sp * k, 0); if (flip) { ctx.scale(-1, 1); ctx.drawImage(S.lit, 0, 0, sp, T, 0, 0, sp, T); } else ctx.drawImage(S.lit, 0, 0, sp, T, -sp, 0, sp, T); ctx.restore(); }
        if (k < nR) { ctx.save(); ctx.translate(T + sp * k, 0); if (flip) { ctx.scale(-1, 1); ctx.drawImage(S.lit, T - sp, 0, sp, T, -sp, 0, sp, T); } else ctx.drawImage(S.lit, T - sp, 0, sp, T, 0, 0, sp, T); ctx.restore(); }
      }
    }
    if (needY) {
      const nT = Math.ceil(Math.max(0, sy) / (sp * K / S.ts)) + 1, nB = Math.ceil(Math.max(0, H - sy - sh) / (sp * K / S.ts)) + 1;
      for (let k = 0; k < Math.max(nT, nB); k++) {
        const flip = k % 2 === 0;
        if (k < nT) { ctx.save(); ctx.translate(0, -sp * k); if (flip) { ctx.scale(1, -1); ctx.drawImage(S.lit, 0, 0, T, sp, 0, 0, T, sp); } else ctx.drawImage(S.lit, 0, 0, T, sp, 0, -sp, T, sp); ctx.restore(); }
        if (k < nB) { ctx.save(); ctx.translate(0, T + sp * k); if (flip) { ctx.scale(1, -1); ctx.drawImage(S.lit, 0, T - sp, T, sp, 0, -sp, T, sp); } else ctx.drawImage(S.lit, 0, T - sp, T, sp, 0, 0, T, sp); ctx.restore(); }
      }
    }
    ctx.drawImage(S.lit, 0, 0);
    if (needX || needY) {
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.fillStyle = 'rgba(20,12,10,0.12)';
      if (sx > 0) ctx.fillRect(0, 0, sx, H);
      if (sx + sw < W) ctx.fillRect(sx + sw, 0, W - sx - sw, H);
      if (sy > 0) ctx.fillRect(Math.max(0, sx), 0, Math.min(W, sx + sw) - Math.max(0, sx), sy);
      if (sy + sh < H) ctx.fillRect(Math.max(0, sx), sy + sh, Math.min(W, sx + sw) - Math.max(0, sx), H - sy - sh);
      const fade = 40;
      const edge = (x0, y0, x1, y1) => { const gr = ctx.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(20,12,10,0.12)'); gr.addColorStop(1, 'rgba(20,12,10,0)'); return gr; };
      if (sx > 0) { ctx.fillStyle = edge(sx, 0, sx + fade, 0); ctx.fillRect(sx, 0, fade, H); }
      if (sx + sw < W) { ctx.fillStyle = edge(sx + sw, 0, sx + sw - fade, 0); ctx.fillRect(sx + sw - fade, 0, fade, H); }
    }
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (S.scratches.length) {
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
      for (const s of S.scratches) { const x = toSX(s.vx), y = toSY(s.vy), l = s.l * K; ctx.beginPath(); ctx.moveTo(x - Math.cos(s.a) * l, y - Math.sin(s.a) * l); ctx.lineTo(x + Math.cos(s.a) * l, y + Math.sin(s.a) * l); ctx.stroke(); }
    }
    if (S.dirt && S.time < (S.lensUntil || 0)) {
      const pulse = 0.35 + 0.25 * Math.sin(S.time * 6), cv = 1000 / GC, d = S.dirt;
      ctx.fillStyle = `rgba(150,80,255,${pulse})`;
      for (let i = 0; i < GC * GC; i += 2) { if (!S.cmask[i]) continue; if (d.dust[i] + d.mud[i] + d.crust[i] + d.stain[i] > 0.08) { ctx.fillRect(toSX((i % GC) * cv), toSY(Math.floor(i / GC) * cv), cv * K * 1.6, cv * K); } }
    }
    if (S.pattern && S.pattern.type === 'zones' && S.curZone >= 0 && S.curZone < 3) {
      for (let z = 0; z < 3; z++) {
        if (z !== S.curZone && z > S.curZone) { ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(toSX(S.zoneMid[z] - S.zoneHalf), 0, S.zoneHalf * 2 * K, H); }
        const x = toSX(S.zoneMid[z]), y = 150;
        ctx.fillStyle = z === S.curZone ? '#7a4fd6' : z < S.curZone ? 'rgba(122,79,214,0.35)' : 'rgba(255,255,255,0.92)'; circle(x, y, 12 * U);
        ctx.fillStyle = z === S.curZone ? '#fff' : '#4a2f8f'; ctx.font = `800 ${Math.round(13 * U)}px -apple-system, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(z + 1), x, y + 0.5); ctx.textBaseline = 'alphabetic';
      }
    }
    for (const r of S.residues) drawResidue(r);
    for (const p of S.imps) drawPlug(p);
    for (const w of S.worms) drawWormEntity(w);
    drawStrip();
    const gelCol = byId(TOOL_SKINS.calm, save.equipped.calm).gel;
    for (const g of S.gel) { ctx.fillStyle = hexA(gelCol, 0.25 * g.life); circle(g.x, g.y, 18 * U * (0.6 + 0.4 * g.life)); }
    for (const p of S.particles) {
      const a = clamp(p.life / p.max, 0, 1);
      if (p.kind === 'strand') drawWorm(p.x, p.y, p.ang, p.len, p.w, p.base, p.tip, p.ang * 2, a);
      else if (p.kind === 'wormfly') { if (p.hair) drawHairLine(p.x, p.y, p.x + Math.cos(p.ang) * p.len, p.y + Math.sin(p.ang) * p.len, S.time * 8, a, true); else drawWormBody(p.x, p.y, p.x + Math.cos(p.ang) * p.len, p.y + Math.sin(p.ang) * p.len, p.w, p.col, p.w * 0.8, S.time * 14, a); }
      else if (p.kind === 'suck') { const k = 1 - a; ctx.globalAlpha = a; ctx.fillStyle = '#e8d6a6'; circle(lerp(p.x, p.tx, k), lerp(p.y, p.ty, k), p.size * a); ctx.globalAlpha = 1; }
      else if (p.kind === 'bubble') { ctx.strokeStyle = `rgba(255,255,255,${0.8 * a})`; ctx.lineWidth = 1; ctx.fillStyle = `rgba(255,255,255,${0.25 * a})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill(); ctx.stroke(); }
      else if (p.kind === 'steam') { const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size); g.addColorStop(0, `rgba(255,255,255,${0.3 * a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; circle(p.x, p.y, p.size); }
      else if (p.kind === 'drop') { ctx.fillStyle = `rgba(200,230,255,${0.8 * a})`; circle(p.x, p.y, p.size); }
      else if (p.kind === 'spark') drawSpark(p.x, p.y, p.size, a);
      else if (p.kind === 'chip') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.ang); ctx.globalAlpha = a; ctx.fillStyle = p.color; ctx.fillRect(-p.size, -p.size * 0.6, p.size * 2, p.size * 1.2); ctx.restore(); }
      else { ctx.globalAlpha = a; ctx.fillStyle = p.color; circle(p.x, p.y, p.size); ctx.globalAlpha = 1; }
    }
    ctx.textAlign = 'center';
    ctx.font = `800 ${Math.round(15 * U)}px -apple-system, BlinkMacSystemFont, sans-serif`;
    for (const f of S.floats) { ctx.globalAlpha = clamp(f.life, 0, 1); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillText(f.text, f.x + 1, f.y + 2); ctx.fillStyle = '#fff6d6'; ctx.fillText(f.text, f.x, f.y); }
    ctx.globalAlpha = 1;
    if (S.mask && S.maskT != null && S.maskT < 2.4) {
      S.maskT += 1 / 60;
      const a = Math.sin(Math.min(1, S.maskT / 2.4) * Math.PI) * 0.85;
      ctx.fillStyle = `rgba(250,250,252,${a})`;
      ctx.beginPath(); roundRectPath(ctx, W * 0.08, H * 0.06, W * 0.84, H * 0.88, 60); ctx.fill();
    }
    if (S.time < S.memoUntil) {
      const w = 150, h = 30, x = W / 2 - w / 2, y = H - h - 70;
      ctx.fillStyle = 'rgba(122,79,214,0.88)'; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#fff'; ctx.font = '700 14px -apple-system, sans-serif'; ctx.textBaseline = 'middle';
      ctx.fillText(`Memoriza... ${Math.ceil(S.memoUntil - S.time)}`, W / 2, y + h / 2); ctx.textBaseline = 'alphabetic';
    }
    if ((P.hover || P.down) && S.phase === 'play' && !gesture) {
      drawTool();
      if (S.time < (S.glovesUntil || 0)) { ctx.strokeStyle = 'rgba(122,79,214,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(P.x, P.y, 20 * U, 0, TAU); ctx.stroke(); }
    }
    drawStripView();
  }

  // --- Vista previa de cada caso (para el menú) ---
  const previewCache = {};
  function previewCase(id, cv) {
    if (previewCache[id]) { const img = new Image(); img.onload = () => cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); img.src = previewCache[id]; return; }
    const prev = S, prevCam = { ...CAM };
    try {
      S = { caseId: id, kind: SCENES[id].kind, seed: 42 + id.length, T: 220, ts: 0.22, client: id === 'nose' ? CLIENTS[0] : null, imps: [], worms: [], preview: true };
      CAM.light = 0;
      buildSurface();
      if (S.kind === 'clean') genDirtPreview();
      relightRect(0, 0, S.T - 1, S.T - 1);
      const g = cv.getContext('2d'), v = VIEW[id] || VIEW.def;
      const k = Math.max(cv.width / v[2], cv.height / v[3]);
      g.fillStyle = '#ccc'; g.fillRect(0, 0, cv.width, cv.height);
      g.imageSmoothingEnabled = true;
      g.drawImage(S.lit, (v[0] * S.ts), (v[1] * S.ts), v[2] * S.ts, v[3] * S.ts, (cv.width - v[2] * k) / 2, (cv.height - v[3] * k) / 2, v[2] * k, v[3] * k);
      if (id === 'nose' || id === 'back') {
        const rng = mulberry32(7);
        for (let n = 0; n < 26; n++) {
          const vx = 200 + rng() * 600, vy = 150 + rng() * 750;
          if (!insideV(vx, vy)) continue;
          g.fillStyle = n % 4 ? '#2a1d15' : '#efe0b6';
          g.beginPath(); g.arc((cv.width - v[2] * k) / 2 + (vx - v[0]) * k, (cv.height - v[3] * k) / 2 + (vy - v[1]) * k, 2.2, 0, TAU); g.fill();
        }
      }
      try { previewCache[id] = cv.toDataURL('image/jpeg', 0.8); } catch (_) { /* opcional */ }
    } catch (e) { /* vista previa opcional */ }
    S = prev; Object.assign(CAM, prevCam);
  }
  function genDirtPreview() {
    const N = GC * GC; S.dirt = { dust: new Float32Array(N), mud: new Float32Array(N), crust: new Float32Array(N), stain: new Float32Array(N), foam: new Float32Array(N), shine: new Float32Array(N) };
    S.cmask = new Uint8Array(N);
    const rng = mulberry32(3), cv = 1000 / GC;
    for (let i = 0; i < N; i++) {
      const vx = ((i % GC) + 0.5) * cv, vy = (Math.floor(i / GC) + 0.5) * cv;
      if (!insideV(vx, vy)) continue;
      S.cmask[i] = 1;
      const n = Math.sin(vx * 0.02 + rng()) * Math.cos(vy * 0.025);
      S.dirt.mud[i] = n > 0.3 ? 0.8 : 0; S.dirt.crust[i] = n < -0.6 ? 0.9 : 0; S.dirt.dust[i] = 0.3;
    }
    const pal = DIRT[S.caseId];
    S.palRgb = { dust: hexRgb(pal.dust), mud: hexRgb(pal.mud), stain: hexRgb(pal.stain), crust: [hexRgb(pal.crust[0]), hexRgb(pal.crust[1])] };
    buildCleanTextures();
  }

  // ===========================================================================
  // Gatos: primero ./assets/cats/catN.(gif|webp|png|jpg), si no, SVG animado
  // ===========================================================================
  const catSrc = {};
  function loadCatAssets() {
    REACTIONS.forEach((r, idx) => {
      const exts = ['gif', 'webp', 'png', 'jpg'];
      let k = 0;
      const tryNext = () => {
        if (k >= exts.length) { catSrc[r.id] = null; return; }
        const src = `./assets/cats/cat${idx + 1}.${exts[k++]}`;
        const img = new Image();
        img.onload = () => { catSrc[r.id] = src; };
        img.onerror = tryNext;
        img.src = src;
      };
      tryNext();
    });
  }

  function catSVG(id) {
    const R = byId(REACTIONS, id);
    const fur = R.fur, st = R.stripe, dark = fur === '#3b3b45';
    const lineC = dark ? '#15151a' : '#5a3e2b', inner = '#f6b3c0', muzzle = dark ? '#55556a' : '#fff8ef';
    const eyeWhite = '<circle cx="78" cy="88" r="13" fill="#fff"/><circle cx="122" cy="88" r="13" fill="#fff"/>';
    const pupils = (r) => `<circle cx="78" cy="89" r="${r}" fill="#2a2a2a"/><circle cx="122" cy="89" r="${r}" fill="#2a2a2a"/><circle cx="74" cy="84" r="3.5" fill="#fff"/><circle cx="118" cy="84" r="3.5" fill="#fff"/>`;
    const happy = `<path d="M68 90 q10 -12 20 0" stroke="${lineC}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M112 90 q10 -12 20 0" stroke="${lineC}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    const smile = `<path d="M88 116 q6 7 12 0 q6 7 12 0" stroke="${lineC}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    const heart = (x, y, s, c = '#ff5d7a') => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 4 C0 -2 8 -4 10 2 C12 -4 20 -2 20 4 C20 12 10 18 10 18 C10 18 0 12 0 4z" fill="${c}"/>`;
    const blush = '<circle cx="62" cy="106" r="8" fill="#ff9aa8" opacity=".55"/><circle cx="138" cy="106" r="8" fill="#ff9aa8" opacity=".55"/>';
    let eyes = eyeWhite + pupils(8), mouth = smile, extra = '', fx = '', paws = '';
    if (id === 'ohhh') {
      eyes = eyeWhite + pupils(7) + `<path d="M64 68 q14 -10 26 -2" stroke="${lineC}" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M110 66 q12 -8 26 2" stroke="${lineC}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
      mouth = '<ellipse cx="100" cy="120" rx="6" ry="8" fill="#5a2a2a"/>';
      paws = `<g class="c-paws"><ellipse cx="86" cy="121" rx="17" ry="14" fill="${fur}" stroke="${lineC}" stroke-width="2.5"/><ellipse cx="114" cy="121" rx="17" ry="14" fill="${fur}" stroke="${lineC}" stroke-width="2.5"/><path d="M80 112 v8 M88 111 v9 M108 111 v9 M116 112 v8" stroke="${lineC}" stroke-width="2" stroke-linecap="round"/></g>`;
      extra = blush;
      fx = '<g class="c-fx"><text x="140" y="38" font-size="22" font-weight="900" fill="#e2b33f" font-family="sans-serif">Oh!</text></g>';
    } else if (id === 'clap') {
      eyes = happy;
      mouth = '<path d="M90 114 q10 14 20 0 z" fill="#c2414f"/>';
      paws = `<ellipse class="c-pawL" cx="62" cy="152" rx="15" ry="13" fill="${fur}" stroke="${lineC}" stroke-width="2.5"/><ellipse class="c-pawR" cx="138" cy="152" rx="15" ry="13" fill="${fur}" stroke="${lineC}" stroke-width="2.5"/>`;
      fx = '<g class="c-fx"><path d="M40 120 l-10 -6 M38 136 l-12 0 M160 120 l10 -6 M162 136 l12 0" stroke="#e2b33f" stroke-width="3" stroke-linecap="round"/></g>';
    } else if (id === 'hearts') {
      eyes = heart(66, 78, 1.2) + heart(110, 78, 1.2);
      extra = blush;
      fx = `<g class="c-fx">${heart(150, 40, 0.9)}${heart(30, 52, 0.7, '#ff8fa3')}${heart(140, 12, 0.6, '#ff8fa3')}</g>`;
    } else if (id === 'shock') {
      eyes = '<circle cx="78" cy="88" r="17" fill="#fff"/><circle cx="122" cy="88" r="17" fill="#fff"/><circle cx="78" cy="88" r="3.5" fill="#111"/><circle cx="122" cy="88" r="3.5" fill="#111"/>';
      mouth = '<ellipse cx="100" cy="122" rx="9" ry="12" fill="#5a2a2a"/>';
      extra = `<path d="M42 70 l-10 -8 l12 0 l-8 -12 l14 6 M158 70 l10 -8 l-12 0 l8 -12 l-14 6" stroke="${lineC}" stroke-width="3" fill="none" stroke-linejoin="round"/>`;
      fx = '<g class="c-fx"><text x="150" y="40" font-size="28" font-weight="900" fill="#e2b33f" font-family="sans-serif">!!</text></g>';
    } else if (id === 'cool') {
      eyes = '<path d="M58 80 h36 q2 18 -16 20 q-18 -2 -20 -20z M106 80 h36 q-2 18 -20 20 q-16 -2 -16 -20z" fill="#1d1d24"/><path d="M94 84 h12" stroke="#1d1d24" stroke-width="4"/><path d="M64 84 l10 0" stroke="#fff" stroke-width="3" opacity=".6"/>';
      mouth = `<path d="M92 118 q10 6 18 -4" stroke="${lineC}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
      extra = `<path d="M60 52 q20 -10 30 6 z" fill="${st}"/><path d="M118 46 q18 -2 22 16 z" fill="#3a3a3a"/>`;
    } else if (id === 'purr') {
      eyes = happy;
      extra = blush;
      fx = `<g class="c-fx"><text x="138" y="44" font-size="20" font-weight="800" fill="${lineC}" font-family="sans-serif" opacity=".7">prrr</text></g>`;
    } else if (id === 'tears') {
      eyes = happy;
      mouth = '<path d="M86 114 q14 18 28 0 z" fill="#c2414f"/>';
      fx = '<g class="c-fx"><path d="M70 96 q-4 10 0 16 q4 -6 0 -16z M130 96 q-4 10 0 16 q4 -6 0 -16z" fill="#6fc3ff"/></g>';
    } else if (id === 'crown') {
      mouth = '<path d="M88 114 q12 14 24 0 z" fill="#c2414f"/>';
      extra = '<path d="M70 44 l10 -24 l12 16 l8 -20 l8 20 l12 -16 l10 24 z" fill="#f5c542" stroke="#b8860b" stroke-width="2.5" stroke-linejoin="round"/><circle cx="100" cy="30" r="4" fill="#ff5d7a"/>';
      fx = '<g class="c-fx"><path d="M150 40 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4z" fill="#fff3b0"/><path d="M40 60 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3z" fill="#fff3b0"/></g>';
    }
    return `<svg class="cat cat-${id}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="100" cy="192" rx="60" ry="7" fill="rgba(0,0,0,0.12)"/>
      <g class="c-body"><ellipse cx="100" cy="162" rx="56" ry="36" fill="${fur}" stroke="${lineC}" stroke-width="3"/><path d="M150 168 q34 -10 26 -46" stroke="${fur}" stroke-width="13" fill="none" stroke-linecap="round"/></g>
      <g class="c-head">
        <path d="M48 76 L58 24 L94 52 Z" fill="${fur}" stroke="${lineC}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M152 76 L142 24 L106 52 Z" fill="${fur}" stroke="${lineC}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M58 64 L62 36 L82 52 Z M142 64 L138 36 L118 52 Z" fill="${inner}"/>
        <ellipse cx="100" cy="94" rx="62" ry="52" fill="${fur}" stroke="${lineC}" stroke-width="3"/>
        <path d="M86 46 q4 10 0 18 M100 44 v20 M114 46 q-4 10 0 18" stroke="${st}" stroke-width="5" stroke-linecap="round" fill="none"/>
        <ellipse cx="100" cy="114" rx="27" ry="18" fill="${muzzle}"/>
        ${extra}${eyes}
        <path d="M95 104 h10 l-5 6 z" fill="#f08a9a"/>
        ${mouth}
        <path d="M70 110 h-26 M70 116 l-24 6 M130 110 h26 M130 116 l24 6" stroke="${lineC}" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>
        ${paws}
      </g>
      ${fx}
    </svg>`;
  }

  function catNode(id) {
    const src = catSrc[id];
    if (src) {
      const img = new Image();
      img.alt = byId(REACTIONS, id).title;
      img.src = src;
      img.onerror = () => { const w = document.createElement('div'); w.innerHTML = catSVG(id); img.replaceWith(w.firstElementChild); };
      return img;
    }
    const w = document.createElement('div');
    w.innerHTML = catSVG(id);
    return w.firstElementChild;
  }

  function unlockCat(id) {
    const isNew = !save.album[id];
    if (isNew) { save.album[id] = localDate(); persistSoon(); }
    return isNew;
  }

  const catQueue = [];
  function showCat(id, text) {
    catQueue.push([id, text]);
    if (catQueue.length === 1) openCat();
  }
  function openCat() {
    const [id, text] = catQueue[0];
    const R = byId(REACTIONS, id);
    const isNew = unlockCat(id);
    const media = $('#catMedia');
    media.innerHTML = '';
    media.appendChild(catNode(id));
    $('#catTitle').textContent = R.title;
    $('#catText').textContent = text || R.text;
    $('#catNew').classList.toggle('hidden', !isNew);
    el.catOverlay.classList.remove('hidden');
    AudioFX.meow();
    haptic(25);
  }
  function closeCat() {
    if (!catQueue.length) return;
    catQueue.shift();
    el.catOverlay.classList.add('hidden');
    if (catQueue.length) setTimeout(openCat, 200);
  }
  $('#catOk').addEventListener('click', () => { AudioFX.click(); closeCat(); });
  el.catOverlay.addEventListener('click', (e) => { if (e.target === el.catOverlay) closeCat(); });

  let catMiniTimer = 0;
  function showCatMini(id) {
    const R = byId(REACTIONS, id);
    const isNew = unlockCat(id);
    const box = el.catMini.querySelector('.cat-mini-media');
    box.innerHTML = '';
    box.appendChild(catNode(id));
    el.catMini.querySelector('.cat-mini-text').textContent = isNew ? `${R.title} (nuevo)` : R.title;
    el.catMini.classList.add('show');
    AudioFX.meow();
    clearTimeout(catMiniTimer);
    catMiniTimer = setTimeout(() => el.catMini.classList.remove('show'), 2400);
  }

  // ===========================================================================
  // Interfaz
  // ===========================================================================
  let toastTimer = 0, lastToast = '', lastToastAt = 0;
  function toast(msg) {
    const now = performance.now();
    if (msg === lastToast && now - lastToastAt < 2200) return;
    lastToast = msg; lastToastAt = now;
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), 1800);
  }

  let comboTimer = 0;
  function showCombo(n, label = 'Combo') {
    el.combo.textContent = `${label} x${n}`;
    el.combo.classList.remove('show'); void el.combo.offsetWidth; el.combo.classList.add('show');
    clearTimeout(comboTimer);
    comboTimer = setTimeout(() => el.combo.classList.remove('show'), 1200);
  }

  function applyTheme() {
    const bg = byId(THEMES, save.equipped.bg);
    document.documentElement.style.setProperty('--bg-a', bg.a);
    document.documentElement.style.setProperty('--bg-b', bg.b);
    document.body.classList.toggle('dark', !!bg.dark);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', bg.b);
  }

  function refreshMissionBadge() {
    const b = $('#missionBadge');
    const n = save.daily ? save.daily.missions.filter((m) => m.progress >= m.target && !m.claimed).length : 0;
    b.textContent = n;
    b.classList.toggle('hidden', n === 0);
    const hb = $('#hudMissionBadge'); hb.textContent = n; hb.classList.toggle('hidden', n === 0);
  }

  function refreshHUD(bump) {
    el.coin.textContent = save.coins;
    el.hudCoins.textContent = save.coins + (S && screen === 'game' ? S.coins || 0 : 0);
    el.level.textContent = 'Nivel ' + save.level;
    $('#homeLevel').textContent = 'Nivel ' + save.level;
    $('#homeXp').textContent = `${save.xp} / ${xpNeeded(save.level)} XP`;
    $('#homeXpBar').style.width = Math.round((save.xp / xpNeeded(save.level)) * 100) + '%';
    refreshMissionBadge();
    if (bump) { el.coins.classList.remove('bump'); void el.coins.offsetWidth; el.coins.classList.add('bump'); }
  }

  function refreshAudioUI() {
    el.mute.innerHTML = save.audio.muted || save.audio.volume === 0 ? ICONS.soundOff : ICONS.soundOn;
    el.mute.setAttribute('aria-pressed', String(save.audio.muted));
    el.mute.setAttribute('aria-label', save.audio.muted ? 'Activar sonido' : 'Silenciar sonido');
    el.volume.value = Math.round(save.audio.volume * 100);
    if (el.hudMute) { el.hudMute.innerHTML = el.mute.innerHTML; el.hudMute.setAttribute('aria-label', el.mute.getAttribute('aria-label')); }
  }

  // --- Potenciadores en partida ---
  function renderBoostBar() {
    const bar = $('#boostBar');
    if (!bar) return;
    bar.innerHTML = '';
    if (!S || S.phase !== 'play') return;
    BOOSTS.forEach((b) => {
      const n = save.boosts[b.id] || 0;
      if (!n) return;
      if (b.id === 'magnet' && S.magnet) return;
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'boost-btn';
      btn.innerHTML = `${b.short}<span class="boost-n">${n}</span>`;
      btn.setAttribute('aria-label', `${b.name}: ${n}`);
      btn.addEventListener('click', (e) => { e.stopPropagation(); useBoost(b.id); });
      bar.appendChild(btn);
    });
  }
  function useBoost(id) {
    if (!S || S.phase !== 'play' || !(save.boosts[id] > 0)) return;
    const b = byId(BOOSTS, id);
    save.boosts[id]--; persistSoon();
    if (id === 'lens') S.lensUntil = S.time + 12;
    if (id === 'gloves') S.glovesUntil = S.time + 15;
    if (id === 'magnet') S.magnet = true;
    if (id === 'steam') { S.warm.fill(1); for (let i = 0; i < S.wet.length; i++) S.wet[i] = Math.max(S.wet[i], 0.6); S.fullY = 0; }
    AudioFX.unlock(); AudioFX.chime(); haptic(15);
    toast(`${b.name} activado`);
    renderBoostBar();
  }

  // --- Compras con doble toque de confirmación ---
  let pendingBuy = null, pendingTimer = 0;
  function confirmBuy(key, price, onBuy, rerender) {
    if (save.coins < price) { AudioFX.wrong(); return; }
    if (pendingBuy !== key) {
      pendingBuy = key; clearTimeout(pendingTimer);
      pendingTimer = setTimeout(() => { pendingBuy = null; rerender(); }, 4000);
      AudioFX.click(); rerender(); return;
    }
    pendingBuy = null;
    save.coins -= price; onBuy(); persist();
    AudioFX.coin(); refreshHUD(true); rerender();
  }

  function renderDiffRow() {
    const row = $('#diffRow');
    if (!row) return;
    row.innerHTML = '';
    DIFFS.forEach((d) => {
      const ok = diffUnlocked(d);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'seg-btn' + ((save.difficulty || 'normal') === d.id ? ' active' : '') + (ok ? '' : ' locked');
      const sub = ok ? `x${d.mult} monedas` : pendingBuy === 'diff-' + d.id ? `Toca: ${d.price}` : d.price ? `Nv ${d.unlock} o ${d.price}` : `Nivel ${d.unlock}`;
      b.innerHTML = `<span>${d.name}</span><small>${sub}</small>`;
      b.addEventListener('click', () => {
        AudioFX.unlock();
        if (ok) { save.difficulty = d.id; persist(); AudioFX.click(); renderDiffRow(); return; }
        if (!d.price) { AudioFX.wrong(); return; }
        confirmBuy('diff-' + d.id, d.price, () => { save.unlockedDiffs.push(d.id); save.difficulty = d.id; }, renderDiffRow);
      });
      row.appendChild(b);
    });
  }

  // --- Ideas y comentarios (se envían a /api/feedback; si falla, quedan en cola y se reintentan) ---
  const FB_CATS = [['idea', 'Idea nueva'], ['caso', 'Caso que quiero'], ['error', 'Algo falla'], ['encanta', 'Me encanta']];
  let fbCat = 'idea', fbRating = 0, fbSending = false;
  const heartSVG = (on) => `<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3.3 5 6.8 5c2 0 3.4 1.1 4.2 2.4C11.8 6.1 13.2 5 15.2 5c3.5 0 5.6 3.6 4.3 6.8C19.5 16.4 12 21 12 21z" fill="${on ? '#d9776b' : 'rgba(127,127,127,0.25)'}"/></svg>`;
  function deviceLabel() {
    const ua = navigator.userAgent || '';
    const kind = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'iPhone/iPad' : /Android/.test(ua) ? 'Android' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'Otro';
    return `${kind} · ${window.innerWidth}x${window.innerHeight}`;
  }
  function renderFeedback() {
    const cats = $('#fbCats');
    cats.innerHTML = '';
    FB_CATS.forEach(([id, label]) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chip' + (fbCat === id ? ' active' : '');
      b.textContent = label;
      b.addEventListener('click', () => { fbCat = id; AudioFX.click(); renderFeedback(); });
      cats.appendChild(b);
    });
    const rt = $('#fbRating');
    rt.innerHTML = '';
    for (let k = 1; k <= 5; k++) {
      const b = document.createElement('button');
      b.type = 'button'; b.setAttribute('aria-label', `${k} de 5`);
      b.innerHTML = heartSVG(k <= fbRating);
      b.addEventListener('click', () => { fbRating = k; AudioFX.click(); renderFeedback(); });
      rt.appendChild(b);
    }
    const hist = $('#fbHistory');
    hist.innerHTML = save.feedback.length ? '<div class="grid-title">Tus mensajes</div>' : '';
    save.feedback.slice(0, 10).forEach((f) => {
      const it = document.createElement('div');
      it.className = 'fb-item';
      const label = (FB_CATS.find((c) => c[0] === f.category) || [0, 'Otro'])[1];
      it.innerHTML = `<div class="meta"><span>${label} · ${f.at}</span><span>${f.sent ? 'Enviado' : 'Pendiente de envío'}</span></div><div class="txt"></div>`;
      it.querySelector('.txt').textContent = f.message;
      hist.appendChild(it);
    });
  }
  async function postFeedback(f) {
    try {
      const r = await fetch('./api/feedback', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: f.category, rating: f.rating, name: f.name, message: f.message, level: f.level, device: f.device }),
      });
      return r.ok;
    } catch (_) { return false; }
  }
  async function flushFeedback() {
    if (fbSending || !navigator.onLine) return;
    const pending = save.feedback.filter((f) => !f.sent).slice(0, 3);
    if (!pending.length) return;
    fbSending = true;
    for (const f of pending) { if (await postFeedback(f)) f.sent = true; else break; }
    fbSending = false;
    persist();
    if (screen === 'feedback') renderFeedback();
  }
  $('#fbSend').addEventListener('click', async () => {
    const text = $('#fbText').value.trim();
    const st = $('#fbStatus');
    if (text.length < 3) { st.textContent = 'Escribe un poco más para poder entenderte.'; AudioFX.wrong(); return; }
    const now = new Date();
    const f = { category: fbCat, rating: fbRating, name: $('#fbName').value.trim().slice(0, 40), message: text.slice(0, 1200), level: save.level, device: deviceLabel(), at: `${localDate(now)} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`, sent: false };
    save.feedback.unshift(f);
    save.feedback = save.feedback.slice(0, 30);
    persist();
    $('#fbText').value = '';
    st.textContent = 'Enviando...';
    const ok = await postFeedback(f);
    f.sent = ok; persist();
    st.textContent = ok ? 'Enviado. Gracias por tu idea.' : 'Guardado en este dispositivo: se enviará solo cuando sea posible.';
    renderFeedback();
    if (ok) { AudioFX.chime(); showCat('hearts', 'Gracias por tu idea'); }
  });

  const SCREENS = { feedback: '#screenFeedback', home: '#screenHome', modes: '#screenModes', game: '#screenGame', missions: '#screenMissions', album: '#screenAlbum', records: '#screenRecords', shop: '#screenShop', style: '#screenStyle', settings: '#screenSettings', summary: '#screenSummary', collection: '#screenCollection' };
  function showScreen(name) {
    screen = name;
    document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
    $(SCREENS[name]).classList.add('active');
    el.home.classList.toggle('hidden', name === 'home');
    document.body.classList.toggle('in-game', name === 'game');
    if (name !== 'game') { AudioFX.silence(); P.down = false; P.id = null; P.hover = false; pointers.clear(); gesture = null; el.catMini.classList.remove('show'); }
    if (name === 'home') { ensureDaily(); refreshHUD(); renderDiffRow(); renderHomeSide(); }
    if (name !== 'game' && el.mPanel) { el.mPanel.classList.add('hidden'); hideEventUI(); }
    if (name === 'modes') renderModes();
    if (name === 'missions') { ensureDaily(); renderMissions(); }
    if (name === 'album') renderAlbum();
    if (name === 'records') renderRecords();
    if (name === 'collection') renderCollection();
    if (name === 'shop') renderShop();
    if (name === 'style') renderStyle();
    if (name === 'settings') renderSettings();
    if (name === 'feedback') { renderFeedback(); flushFeedback(); }
  }

  // --- Casos ---
  function renderModes() {
    renderModeBar();
    const list = $('#modeList');
    list.innerHTML = '';
    const pending = [];
    SCENE_ORDER.forEach((id) => {
      const m = SCENES[id], locked = !sceneUnlocked(id);
      const rec = save.records[id];
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mode-card' + (locked ? ' locked' : '');
      const medal = rec && rec.medal !== 'none' ? MEDALS[medalRank(rec.medal)].name : '';
      const lockTxt = pendingBuy === 'scene-' + id ? `Toca otra vez para desbloquear por ${m.price}` : `Nivel ${m.unlock} o ${m.price} monedas`;
      b.innerHTML = `<canvas width="260" height="200"></canvas><span class="name">${m.name}${m.fantasy ? ' <em class="tag">raro</em>' : ''}</span><span class="desc">${locked ? lockTxt : m.desc}</span>${medal ? `<span class="medal-mini">Mejor: ${medal} · ${rec.best} pts</span>` : ''}`;
      list.appendChild(b);
      pending.push([id, b.querySelector('canvas')]);
      b.addEventListener('click', () => {
        AudioFX.unlock();
        if (locked) { confirmBuy('scene-' + id, m.price, () => save.unlockedScenes.push(id), renderModes); return; }
        AudioFX.click(); startMode(save.mode && MODES[save.mode] ? save.mode : 'normal', id);
      });
    });
    const next = () => { const it = pending.shift(); if (!it || screen !== 'modes') return; previewCase(it[0], it[1]); setTimeout(next, 16); };
    setTimeout(next, 30);
  }

  // --- Álbum: fotos y gatos ---
  let albumTab = 'cats';
  function dataUrlToBlob(url) {
    const [h, b] = url.split(',');
    const mime = (h.match(/:(.*?);/) || [])[1] || 'image/jpeg';
    const bin = atob(b); const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }
  async function sharePhoto(ph) {
    try {
      const file = new File([dataUrlToBlob(ph.after)], `aleja-asmr-${ph.id}.jpg`, { type: 'image/jpeg' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Aleja ASMR', text: `${ph.title}: ${ph.score} puntos` }); return; }
    } catch (_) { /* se usa la descarga */ }
    const a = document.createElement('a'); a.href = ph.after; a.download = `aleja-asmr-${ph.id}.jpg`; document.body.appendChild(a); a.click(); a.remove();
  }
  function renderAlbum() {
    const list = $('#albumList');
    list.innerHTML = '';
    document.querySelectorAll('#albumTabs button').forEach((b) => b.classList.toggle('active', b.dataset.tab === albumTab));
    if (albumTab === 'photos') {
      $('#albumCount').textContent = save.photos.length ? `Tus últimas ${save.photos.length} sesiones (máximo 12). Se guardan solo en este dispositivo.` : 'Termina una sesión para guardar tu primera foto de antes y después.';
      save.photos.forEach((ph, idx) => {
        const card = document.createElement('div');
        card.className = 'photo-card';
        const md = MEDALS[medalRank(ph.medal)];
        card.innerHTML = `<div class="ba">${ph.before ? `<figure><img alt="Antes" src="${ph.before}"><figcaption>Antes</figcaption></figure>` : ''}<figure><img alt="Después" src="${ph.after}"><figcaption>Después</figcaption></figure></div>
          <div class="photo-meta"><div class="medal sm ${md.cls}">${md.letter}</div><div class="info"><span class="name">${ph.title}</span><span class="desc">${ph.at} · ${ph.score} puntos</span></div></div>
          <div class="row"><button class="btn" type="button" data-a="share">Compartir</button><button class="btn" type="button" data-a="del">Borrar</button></div>`;
        card.querySelector('[data-a=share]').addEventListener('click', () => { AudioFX.click(); sharePhoto(ph); });
        const del = card.querySelector('[data-a=del]');
        del.addEventListener('click', () => {
          if (del.dataset.armed !== '1') { del.dataset.armed = '1'; del.textContent = 'Toca otra vez'; return; }
          save.photos.splice(idx, 1); persist(); renderAlbum();
        });
        list.appendChild(card);
      });
      return;
    }
    const got = REACTIONS.filter((r) => save.album[r.id]).length;
    $('#albumCount').textContent = `${got} de ${REACTIONS.length} reacciones de gatos desbloqueadas`;
    const grid = document.createElement('div'); grid.className = 'grid album';
    REACTIONS.forEach((r) => {
      const unlocked = !!save.album[r.id];
      const card = document.createElement('div');
      card.className = 'album-card' + (unlocked ? '' : ' locked');
      const frame = document.createElement('div');
      frame.className = 'cat-frame';
      if (unlocked) frame.appendChild(catNode(r.id)); else frame.textContent = '?';
      card.appendChild(frame);
      card.insertAdjacentHTML('beforeend', `<span class="name">${unlocked ? r.title : 'Bloqueada'}</span><span class="desc">${unlocked ? 'Desde ' + save.album[r.id] : r.hint}</span>`);
      if (unlocked) card.addEventListener('click', () => { AudioFX.unlock(); showCat(r.id, r.text); });
      grid.appendChild(card);
    });
    list.appendChild(grid);
  }
  document.querySelectorAll('#albumTabs button').forEach((b) => b.addEventListener('click', () => { albumTab = b.dataset.tab; AudioFX.click(); renderAlbum(); }));

  // --- Ajustes (deslizadores de realismo y opciones) ---
  function renderSettings() {
    const root = $('#settingsList');
    root.innerHTML = '';
    SETTINGS_DEF.forEach((grp) => {
      const g = document.createElement('div'); g.className = 'card set-group';
      g.innerHTML = `<h3>${grp.group}</h3>`;
      grp.items.forEach(([k, label]) => {
        const row = document.createElement('label'); row.className = 'set-row';
        row.innerHTML = `<span>${label}</span><input type="range" min="0" max="100" step="1" value="${save.settings[k]}"><b>${save.settings[k]}</b>`;
        const inp = row.querySelector('input'), val = row.querySelector('b');
        inp.addEventListener('input', () => { save.settings[k] = Number(inp.value); val.textContent = inp.value; persistSoon(); });
        g.appendChild(row);
      });
      root.appendChild(g);
    });
    const opts = document.createElement('div'); opts.className = 'card set-group';
    opts.innerHTML = '<h3>Opciones</h3>';
    const seg = (title, key, choices) => {
      const row = document.createElement('div'); row.className = 'set-seg';
      row.innerHTML = `<span>${title}</span><div class="seg"></div>`;
      const box = row.querySelector('.seg');
      choices.forEach(([v, l]) => {
        const b = document.createElement('button'); b.type = 'button';
        b.className = 'seg-btn' + (save.settings[key] === v ? ' active' : '');
        b.innerHTML = `<span>${l}</span>`;
        b.addEventListener('click', () => { save.settings[key] = v; persist(); AudioFX.click(); renderSettings(); });
        box.appendChild(b);
      });
      opts.appendChild(row);
    };
    seg('Calidad de imagen', 'quality', [['alta', 'Alta'], ['normal', 'Normal'], ['ligera', 'Ligera']]);
    seg('Posición del utensilio', 'toolPos', [['above', 'Encima del dedo'], ['under', 'Bajo el dedo']]);
    seg('Vibración', 'vibration', [[true, 'Sí'], [false, 'No']]);
    root.appendChild(opts);
    const reset = document.createElement('button'); reset.type = 'button'; reset.className = 'btn';
    reset.textContent = 'Restablecer ajustes';
    reset.addEventListener('click', () => { save.settings = { ...DEFAULT_SETTINGS }; persist(); AudioFX.click(); renderSettings(); });
    root.appendChild(reset);
    const note = document.createElement('p'); note.className = 'reset-note';
    note.textContent = 'Los cambios se aplican en la siguiente partida. Si el juego va lento, usa la calidad Ligera.';
    root.appendChild(note);
  }

  // --- Misiones ---
  // Lista compacta de misiones (inicio y panel dentro del juego)
  function claimMission(m) {
    if (m.claimed || m.progress < m.target) return;
    m.claimed = true;
    save.coins += m.reward;
    persist();
    AudioFX.unlock(); AudioFX.coin();
    refreshHUD(true);
    renderMissionViews();
    showCat('tears', `Misión cumplida: +${m.reward} monedas`);
  }
  function renderMissionMini(box) {
    if (!box || !save.daily) return;
    box.innerHTML = '';
    save.daily.missions.forEach((m) => {
      const tpl = MISSION_TEMPLATES.find((t) => t.id === m.id);
      const done = m.progress >= m.target;
      const row = document.createElement('div');
      row.className = 'mm-row' + (m.claimed ? ' claimed' : done ? ' ready' : '');
      const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
      row.innerHTML = `<div class="mm-main"><span class="mm-text">${tpl ? tpl.text(m.target) : m.id}</span><div class="mm-bar"><div style="width:${pct}%"></div></div></div>` +
        (m.claimed ? '<span class="mm-state">Hecha</span>' : done ? `<button class="mm-claim" type="button">+${m.reward}</button>` : `<span class="mm-state">${Math.min(m.progress, m.target)}/${m.target}</span>`);
      const b = row.querySelector('button');
      if (b) b.addEventListener('click', (e) => { e.stopPropagation(); claimMission(m); });
      box.appendChild(row);
    });
  }
  function missionResetText() {
    const now = new Date(), mid = new Date(now); mid.setHours(24, 0, 0, 0);
    const mins = Math.max(0, Math.round((mid - now) / 60000));
    return `Nuevas en ${Math.floor(mins / 60)} h ${mins % 60} min`;
  }
  function renderHomeSide() {
    ensureDaily();
    renderMissionMini($('#homeMissions'));
    $('#homeMissionReset').textContent = missionResetText();
    $('#btnPlay').textContent = clinicLabel();
    const st = save.stats, m = st.medals || {};
    $('#homeStats').innerHTML = `<div><b>${save.sessions}</b><span>Partidas</span></div><div><b>${(m.s || 0) + (m.oro || 0)}</b><span>Oro o S</span></div><div><b>${Object.keys(save.album || {}).length}</b><span>Gatos</span></div><div><b>x${st.bestCombo || 0}</b><span>Mejor combo</span></div>`;
  }
  function renderHudMissions() {
    const p = el.mPanel; if (!p) return;
    p.innerHTML = `<div class="side-head"><h3>Misiones de hoy</h3><span class="side-sub">${missionResetText()}</span></div><div class="mission-mini"></div>`;
    renderMissionMini(p.querySelector('.mission-mini'));
  }
  function renderMissionViews() {
    if (screen === 'missions') renderMissions();
    if (screen === 'home') renderHomeSide();
    if (el.mPanel && !el.mPanel.classList.contains('hidden')) renderHudMissions();
  }
  function toggleHudMissions(force) {
    const open = force != null ? force : el.mPanel.classList.contains('hidden');
    el.mPanel.classList.toggle('hidden', !open);
    if (open) { ensureDaily(); renderHudMissions(); }
  }

  function renderMissions() {
    const list = $('#missionList');
    list.innerHTML = '';
    $('#missionDate').textContent = `Misiones del ${save.daily.date}. Cambian cada día a medianoche.`;
    save.daily.missions.forEach((m) => {
      const tpl = MISSION_TEMPLATES.find((t) => t.id === m.id);
      const done = m.progress >= m.target;
      const card = document.createElement('div');
      card.className = 'mission' + (m.claimed ? ' claimed' : '');
      card.innerHTML = `<div class="mission-top"><span class="text">${tpl ? tpl.text(m.target) : m.id}</span><span class="reward">+${m.reward}</span></div>
        <div class="progress"><div style="width:${Math.round((m.progress / m.target) * 100)}%"></div></div>
        <div class="meta"><span>${m.progress} / ${m.target}</span>${m.claimed ? '<span>Reclamada</span>' : `<button class="btn ${done ? 'primary' : ''}" type="button" ${done ? '' : 'disabled'}>Reclamar</button>`}</div>`;
      const btn = card.querySelector('button');
      if (btn) btn.addEventListener('click', () => claimMission(m));
      list.appendChild(card);
    });
    const note = document.createElement('p');
    note.className = 'reset-note';
    const now = new Date(), mid = new Date(now); mid.setHours(24, 0, 0, 0);
    const mins = Math.max(0, Math.round((mid - now) / 60000));
    note.textContent = `Nuevas misiones en ${Math.floor(mins / 60)} h ${mins % 60} min`;
    list.appendChild(note);
  }

  // --- Récords ---
  function renderRecords() {
    const list = $('#recordList');
    const st = save.stats;
    list.innerHTML = `<div class="record-summary">
      <div><b>${st.medals.s || 0}</b><span>Medallas S</span></div>
      <div><b>${st.medals.oro || 0}</b><span>Oro</span></div>
      <div><b>x${st.bestCombo || 0}</b><span>Mejor combo</span></div>
      <div><b>${st.bestCareStreak || 0}</b><span>Racha de cuidado</span></div></div>`;
    SCENE_ORDER.forEach((id) => {
      const rec = save.records[id];
      const md = MEDALS[medalRank(rec ? rec.medal : 'none')];
      const row = document.createElement('div');
      row.className = 'record-row';
      const desc = rec ? `Récord ${rec.best} pts${rec.diff ? ' en ' + rec.diff : ''} · ${fmtTime(rec.time)} · ${rec.plays} partidas` : (!sceneUnlocked(id) ? `Se desbloquea en el nivel ${SCENES[id].unlock}` : 'Sin jugar todavía');
      row.innerHTML = `<div class="medal sm ${md.cls}">${md.letter}</div><div class="info"><span class="name">${SCENES[id].name}</span><span class="desc">${desc}</span></div>`;
      list.appendChild(row);
    });
    const tot = document.createElement('p');
    tot.className = 'reset-note';
    tot.textContent = `Partidas: ${save.sessions} · Extracciones: ${st.extracted} · Limpiezas al 100 %: ${st.cleaned}`;
    list.appendChild(tot);
  }

  // --- Tienda ---
  let shopTab = 'tools';
  function toolSwatch(slot, it) {
    const c = it.color || it.gel;
    if (slot === 'loop') return `<svg viewBox="0 0 44 44"><circle cx="16" cy="16" r="9" fill="none" stroke="${c}" stroke-width="3.5"/><path d="M22.5 22.5L38 38" stroke="${c}" stroke-width="4" stroke-linecap="round"/></svg>`;
    if (slot === 'tweezer') return `<svg viewBox="0 0 44 44"><path d="M8 6l14 30h3L12 5z" fill="${c}" stroke="${it.edge}"/><path d="M15 4l15 32h3L19 3z" fill="${c}" stroke="${it.edge}"/></svg>`;
    if (slot === 'brush') return `<svg viewBox="0 0 44 44"><rect x="8" y="18" width="28" height="9" rx="3" fill="${c}"/><path d="M11 27v9M16 27v9M21 27v9M26 27v9M31 27v9" stroke="${it.bristle}" stroke-width="2.5" stroke-linecap="round"/><rect x="19" y="4" width="6" height="15" rx="2" fill="${c}"/></svg>`;
    if (slot === 'scraper') return `<svg viewBox="0 0 44 44"><path d="M8 28h28l-5-10H13z" fill="${c}" stroke="rgba(0,0,0,.25)"/><rect x="19" y="4" width="6" height="15" rx="2" fill="${it.handle}"/></svg>`;
    return `<svg viewBox="0 0 44 44"><ellipse cx="22" cy="16" rx="9" ry="12" fill="${c}"/><rect x="19" y="26" width="6" height="15" rx="2" fill="#e8edf1"/></svg>`;
  }

  function itemCard(it, slot) {
    const owned = save.owned.includes(it.id);
    const equipped = save.equipped[slot] === it.id;
    const card = document.createElement('div');
    card.className = 'item';
    let label, cls = 'btn';
    if (equipped) { label = 'Equipado'; cls += ' owned'; }
    else if (owned) label = 'Equipar';
    else if (save.coins >= it.price) { label = `Comprar · ${it.price}`; cls += ' primary'; }
    else { label = `Faltan ${it.price - save.coins}`; cls += ' short'; }
    const sw = slot === 'bg' ? `<div class="swatch" style="background:linear-gradient(160deg,${it.a},${it.b})"></div>` : `<div class="swatch">${toolSwatch(slot, it)}</div>`;
    card.innerHTML = `${sw}<div class="info"><span class="name">${it.name}</span><span class="desc">${owned ? 'En tu colección' : it.price + ' monedas'}</span></div><button class="${cls}" type="button">${label}</button>`;
    card.querySelector('button').addEventListener('click', () => {
      AudioFX.unlock();
      if (equipped) return;
      if (owned) { save.equipped[slot] = it.id; AudioFX.click(); }
      else if (save.coins >= it.price) { save.coins -= it.price; save.owned.push(it.id); save.equipped[slot] = it.id; AudioFX.coin(); }
      else { AudioFX.wrong(); return; }
      persist();
      if (slot === 'bg') applyTheme();
      refreshHUD(true);
      renderShop();
    });
    return card;
  }

  function upgradeCard(u) {
    const lvl = save.upgrades[u.id] || 0, maxed = lvl >= u.max, cost = upgradeCost(u, lvl);
    const card = document.createElement('div');
    card.className = 'item wide';
    let label, cls = 'btn';
    if (maxed) { label = 'Máximo'; cls += ' owned'; }
    else if (save.coins >= cost) { label = `Mejorar · ${cost}`; cls += ' primary'; }
    else { label = `Faltan ${cost - save.coins}`; cls += ' short'; }
    const pips = Array.from({ length: u.max }, (_, k) => `<i class="${k < lvl ? 'on' : ''}"></i>`).join('');
    card.innerHTML = `<div class="swatch">${ICONS[u.id]}</div><div class="info"><span class="name">${u.name}</span><span class="desc">${u.desc}</span><div class="pips">${pips}</div></div><button class="${cls}" type="button">${label}</button>`;
    card.querySelector('button').addEventListener('click', () => {
      AudioFX.unlock();
      if (maxed) return;
      if (save.coins < cost) { AudioFX.wrong(); return; }
      save.coins -= cost; save.upgrades[u.id] = lvl + 1;
      AudioFX.coin(); persist(); refreshHUD(true); renderShop();
    });
    return card;
  }

  function renderShop() {
    const list = $('#shopList');
    list.innerHTML = '';
    const title = (t) => { const h = document.createElement('div'); h.className = 'grid-title'; h.textContent = t; list.appendChild(h); };
    if (shopTab === 'tools') {
      Object.keys(TOOL_SKINS).forEach((slot) => { title(TOOL_SLOT_NAMES[slot]); TOOL_SKINS[slot].forEach((it) => list.appendChild(itemCard(it, slot))); });
    } else if (shopTab === 'boost') {
      title('Potenciadores de un solo uso');
      BOOSTS.forEach((b) => {
        const card = document.createElement('div');
        card.className = 'item wide';
        const n = save.boosts[b.id] || 0, can = save.coins >= b.price;
        card.innerHTML = `<div class="swatch boost-sw">${b.short}</div><div class="info"><span class="name">${b.name}</span><span class="desc">${b.desc}</span><span class="desc">Tienes ${n}</span></div><button class="btn ${can ? 'primary' : 'short'}" type="button">${can ? 'Comprar · ' + b.price : 'Faltan ' + (b.price - save.coins)}</button>`;
        card.querySelector('button').addEventListener('click', () => {
          AudioFX.unlock();
          if (save.coins < b.price) { AudioFX.wrong(); return; }
          save.coins -= b.price; save.boosts[b.id] = n + 1; persist();
          AudioFX.coin(); refreshHUD(true); renderShop();
        });
        list.appendChild(card);
      });
      title('Casos nuevos');
      SCENE_ORDER.filter((id) => !sceneUnlocked(id)).forEach((id) => {
        const m = SCENES[id];
        const card = document.createElement('div');
        card.className = 'item wide';
        const label = pendingBuy === 'scene-' + id ? 'Confirmar' : `Desbloquear · ${m.price}`;
        card.innerHTML = `<div class="swatch boost-sw">Nv ${m.unlock}</div><div class="info"><span class="name">${m.name}</span><span class="desc">${m.desc}</span></div><button class="btn ${save.coins >= m.price ? 'primary' : 'short'}" type="button">${save.coins >= m.price ? label : 'Faltan ' + (m.price - save.coins)}</button>`;
        card.querySelector('button').addEventListener('click', () => { AudioFX.unlock(); confirmBuy('scene-' + id, m.price, () => save.unlockedScenes.push(id), renderShop); });
        list.appendChild(card);
      });
    } else if (shopTab === 'bg') {
      title('Temas visuales'); THEMES.forEach((it) => list.appendChild(itemCard(it, 'bg')));
    } else {
      title('Mejoras permanentes'); UPGRADES.forEach((u) => list.appendChild(upgradeCard(u)));
    }
    document.querySelectorAll('#shopTabs button').forEach((b) => b.classList.toggle('active', b.dataset.tab === shopTab));
  }
  document.querySelectorAll('#shopTabs button').forEach((b) => {
    b.addEventListener('click', () => { shopTab = b.dataset.tab; AudioFX.unlock(); AudioFX.click(); renderShop(); });
  });

  // --- Estilo ---
  function renderStyle() {
    const root = $('#styleList');
    root.innerHTML = '';
    const group = (title, items, slot, swatch) => {
      const g = document.createElement('div');
      g.className = 'style-group';
      g.innerHTML = `<h3>${title}</h3>`;
      const chips = document.createElement('div');
      chips.className = 'chips';
      const avail = slot === 'tone' ? items : items.filter((it) => save.owned.includes(it.id));
      avail.forEach((it) => {
        const c = document.createElement('button');
        c.type = 'button';
        c.className = 'chip' + (save.equipped[slot] === it.id ? ' active' : '');
        c.innerHTML = `<span class="sw" style="background:${swatch(it)}"></span>${it.name}`;
        c.addEventListener('click', () => {
          AudioFX.unlock(); AudioFX.click();
          save.equipped[slot] = it.id; persist();
          if (slot === 'bg') applyTheme();
          renderStyle();
        });
        chips.appendChild(c);
      });
      g.appendChild(chips);
      if (slot !== 'tone' && avail.length < items.length) {
        const n = document.createElement('p'); n.className = 'empty-note'; n.textContent = 'Desbloquea más opciones en la tienda.'; g.appendChild(n);
      }
      root.appendChild(g);
    };
    group('Tono de piel', SKIN_TONES, 'tone', (t) => `radial-gradient(circle at 35% 35%, ${t.base}, ${t.deep})`);
    group('Tema', THEMES, 'bg', (b) => `linear-gradient(160deg, ${b.a}, ${b.b})`);
    Object.keys(TOOL_SKINS).forEach((slot) => group(TOOL_SLOT_NAMES[slot], TOOL_SKINS[slot], slot, (t) => t.color || t.gel));
  }

  // ===========================================================================
  // Eventos
  // ===========================================================================
  const go = (fn) => () => { AudioFX.unlock(); AudioFX.click(); fn(); };
  $('#btnPlay').addEventListener('click', go(() => startClinic()));
  $('#btnModes').addEventListener('click', go(() => showScreen('modes')));
  $('#btnMissions').addEventListener('click', go(() => showScreen('missions')));
  $('#btnAlbum').addEventListener('click', go(() => showScreen('album')));
  $('#btnRecords').addEventListener('click', go(() => showScreen('records')));
  $('#btnCollection').addEventListener('click', go(() => showScreen('collection')));
  $('#btnShop').addEventListener('click', go(() => showScreen('shop')));
  $('#btnStyle').addEventListener('click', go(() => showScreen('style')));
  $('#btnSettings').addEventListener('click', go(() => showScreen('settings')));
  $('#btnFeedback').addEventListener('click', go(() => showScreen('feedback')));
  $('#btnAgain').addEventListener('click', go(() => playAgain()));
  $('#btnSumHome').addEventListener('click', go(() => { S = null; showScreen('home'); }));
  el.home.addEventListener('click', go(() => { S = null; showScreen('home'); }));
  $('#hudBack').addEventListener('click', go(() => { S = null; showScreen('home'); }));
  $('#hudMissions').addEventListener('click', (e) => { e.stopPropagation(); AudioFX.unlock(); AudioFX.click(); toggleHudMissions(); });
  el.hudMute.addEventListener('click', () => el.mute.click());
  el.mPanel.addEventListener('pointerdown', (e) => e.stopPropagation());
  el.finish.addEventListener('click', () => { AudioFX.unlock(); AudioFX.click(); requestFinish(); });
  $('#btnLight').addEventListener('click', () => { if (!S || !S.lit) return; AudioFX.click(); setLight((CAM.light + 1) % LIGHTS.length); toast(`Luz: ${LIGHTS[CAM.light].name}`); });
  $('#acLotion').addEventListener('click', () => { AudioFX.unlock(); applyLotion(); });
  $('#acMask').addEventListener('click', () => { AudioFX.unlock(); applyMask(); });
  $('#acDone').addEventListener('click', () => { AudioFX.click(); finishSession(); });

  el.mute.addEventListener('click', () => {
    AudioFX.unlock();
    save.audio.muted = !save.audio.muted;
    if (!save.audio.muted && save.audio.volume === 0) save.audio.volume = 0.5;
    AudioFX.apply(); refreshAudioUI(); persistSoon();
    if (!save.audio.muted) AudioFX.click();
  });
  el.volume.addEventListener('input', () => {
    AudioFX.unlock();
    save.audio.volume = Number(el.volume.value) / 100;
    save.audio.muted = save.audio.volume === 0;
    AudioFX.apply(); refreshAudioUI(); persistSoon();
  });

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (!el.catOverlay.classList.contains('hidden') && (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ')) { e.preventDefault(); closeCat(); return; }
    if (e.key === 'm' || e.key === 'M') { el.mute.click(); return; }
    if (S && S.lit && screen === 'game' && S.phase === 'play') {
      const tools = caseTools();
      const n = Number(e.key);
      if (n >= 1 && n <= tools.length) selectTool(tools[n - 1]);
      if (e.key === 'Enter') requestFinish();
      if (e.key === 'l' || e.key === 'L') $('#btnLight').click();
      if (e.key === '0') resetCam();
      if (e.key === '+' || e.key === '=') zoomAt(W / 2, H / 2, 1.25);
      if (e.key === '-') zoomAt(W / 2, H / 2, 0.8);
    }
  });

  ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach((ev) => document.addEventListener(ev, () => AudioFX.unlock(), { capture: true, passive: true }));
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      AudioFX.silence();
      P.down = false; P.id = null; pointers.clear(); gesture = null;
      if (S) { S.target = S.grab = S.wgrab = null; }
      persist();
    } else {
      if (AudioFX.ctx && AudioFX.ctx.state !== 'running') AudioFX.ctx.resume();
      if (ensureDaily()) { refreshMissionBadge(); if (screen === 'missions') renderMissions(); }
    }
  });
  window.addEventListener('pagehide', persist);
  setInterval(() => { if (ensureDaily()) { refreshMissionBadge(); if (screen === 'missions') renderMissions(); } }, 30000);

  if ('ResizeObserver' in window) new ResizeObserver(() => resize()).observe(stage);
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 250));

  // ===========================================================================
  // Bucle principal
  // ===========================================================================
  let lastT = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    if (screen === 'game' && S && S.lit) {
      if (S.phase !== 'done') update(dt);
      render();
    }
    requestAnimationFrame(frame);
  }

  // ===========================================================================
  // Variedad: clínica por días, modos de reto, eventos sorpresa, colección y logros
  // ===========================================================================
  const MODES = {
    normal: { name: 'Libre', desc: 'Juega a tu ritmo con eventos sorpresa' },
    time: { name: 'Contrarreloj', desc: 'Limpia todo antes de que se acabe el tiempo' },
    precision: { name: 'Precisión', desc: 'Si irritas demasiado la zona, pierdes' },
    zen: { name: 'Zen', desc: 'Sin tiempo, sin eventos, sin gusanos. Solo relajarse' },
  };
  const SECRETS = {
    ogre: { base: 'nose', name: 'Nariz de ogro', desc: 'Piel verde, tapones gigantes y algún gusano', hint: 'Extrae 100 impurezas para descubrirla', need: (sv) => (sv.stats.extracted || 0) >= 100 },
    swamp: { base: 'foot', name: 'Pie del pantano', desc: 'Barro, costras y una familia de gusanos', hint: 'Saca 15 gusanos para descubrirlo', need: (sv) => (sv.collection.worm || 0) >= 15 },
  };
  const CLINIC_REQUESTS = [
    { id: 'fast', text: 'Tiene prisa: termina rápido', ok: (r) => r.time <= r.par * 0.9, label: (r) => `menos de ${fmtTime(r.par * 0.9)}` },
    { id: 'gentle', text: 'Piel sensible: casi sin irritar', ok: (r) => r.irr < 0.1 },
    { id: 'perfect', text: 'Perfeccionista: déjalo al 100 %', ok: (r) => r.completion >= 0.99 },
    { id: 'combo', text: 'Quiere ver un combo x5', ok: (r) => r.combo >= 5, skin: true },
    { id: 'worms', text: 'Cree que tiene gusanos: sácalos sin romperlos', ok: (r) => r.wormsAll && r.snaps === 0, worms: true },
    { id: 'pattern', text: 'Le gustan los retos: supera el patrón', ok: (r) => r.patternOk, pattern: true, minLevel: 2 },
  ];
  const COLLECTION = [
    ['small', 'Punto negro'], ['large', 'Comedón'], ['white', 'Punto blanco'], ['deep', 'Tapón profundo'], ['giant', 'Tapón gigante'],
    ['golden', 'Punto dorado'], ['worm', 'Gusano'], ['hair', 'Vello encarnado'],
  ];
  const ACHIEVEMENTS = [
    { id: 'first', name: 'Primera clienta', desc: 'Termina una partida', reward: 30, test: (sv) => sv.sessions >= 1 },
    { id: 'ext50', name: 'Manos firmes', desc: 'Extrae 50 impurezas', reward: 60, test: (sv) => sv.stats.extracted >= 50 },
    { id: 'ext250', name: 'Exprimidora profesional', desc: 'Extrae 250 impurezas', reward: 150, test: (sv) => sv.stats.extracted >= 250 },
    { id: 'giant10', name: 'Cazadora de gigantes', desc: 'Saca 10 tapones gigantes', reward: 90, test: (sv) => (sv.collection.giant || 0) >= 10 },
    { id: 'gold1', name: 'Oro puro', desc: 'Atrapa un punto dorado', reward: 50, test: (sv) => (sv.collection.golden || 0) >= 1 },
    { id: 'gold10', name: 'Fiebre del oro', desc: 'Atrapa 10 puntos dorados', reward: 150, test: (sv) => (sv.collection.golden || 0) >= 10 },
    { id: 'worm10', name: 'Domadora de gusanos', desc: 'Saca 10 gusanos', reward: 80, test: (sv) => (sv.collection.worm || 0) >= 10 },
    { id: 's1', name: 'Nota perfecta', desc: 'Gana una medalla S', reward: 60, test: (sv) => (sv.stats.medals.s || 0) >= 1 },
    { id: 's15', name: 'Leyenda de la clínica', desc: 'Gana 15 medallas S', reward: 200, test: (sv) => (sv.stats.medals.s || 0) >= 15 },
    { id: 'combo8', name: 'En racha', desc: 'Logra un combo x8', reward: 70, test: (sv) => sv.stats.bestCombo >= 8 },
    { id: 'day3', name: 'Clínica abierta', desc: 'Completa 3 días de clínica', reward: 80, test: (sv) => sv.clinic.bestDay >= 3 },
    { id: 'day10', name: 'Clínica famosa', desc: 'Completa 10 días de clínica', reward: 250, test: (sv) => sv.clinic.bestDay >= 10 },
    { id: 'star5', name: 'Cinco estrellas', desc: 'Deja a un cliente con 5 estrellas', reward: 50, test: (sv) => !!sv.ach._star5 },
    { id: 'time', name: 'Contra el reloj', desc: 'Gana un contrarreloj', reward: 70, test: (sv) => !!sv.ach._time },
    { id: 'precise', name: 'Pulso de cirujana', desc: 'Precisión sin irritar nada', reward: 70, test: (sv) => !!sv.ach._precise },
    { id: 'boss', name: 'Mata jefes', desc: 'Vence al jefe de la semana', reward: 120, test: (sv) => !!sv.ach._boss },
    { id: 'all100', name: 'Todo reluciente', desc: 'Deja 8 casos distintos al 100 %', reward: 200, test: (sv) => sv.scenes100.length >= 8 },
    { id: 'collect', name: 'Coleccionista', desc: 'Completa la colección de impurezas', reward: 180, test: (sv) => COLLECTION.every(([k]) => (sv.collection[k] || 0) > 0) },
  ];
  function isoWeek(d = new Date()) {
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
    const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    return `${t.getUTCFullYear()}-S${Math.ceil(((t - y0) / 86400000 + 1) / 7)}`;
  }
  function weeklyBoss() {
    const wk = isoWeek();
    if (save.weekly.week !== wk) { save.weekly = { week: wk, done: false }; persistSoon(); }
    const rng = mulberry32(hashStr('boss-' + wk));
    const pool = ['back', 'nose', 'toe', 'foot'].filter((id) => sceneUnlocked(id));
    return { week: wk, caseId: pool[Math.floor(rng() * pool.length)] || 'nose' };
  }
  const coinMul = () => (S && S.time < (S.rushUntil || 0) ? 2 : 1);
  function collect(k) { save.collection[k] = (save.collection[k] || 0) + 1; }
  const sceneKey = () => (S.variant ? 'secret-' + S.variant : S.caseId);
  function modeTag() {
    if (S.mode === 'clinic') return `Día ${save.clinic.day} · Cliente ${save.clinic.idx + 1}/${save.clinic.queue.length} · `;
    if (S.mode === 'boss') return 'Jefe semanal · ';
    if (S.variant) return SECRETS[S.variant].name + ' · ';
    if (S.mode !== 'normal') return MODES[S.mode].name + ' · ';
    return '';
  }

  function setupMode(opts) {
    S.mode = opts.mode || 'normal';
    S.variant = opts.variant || null;
    S.request = opts.request || null;
    S.events = 0; S.nextEvent = rand(9, 16); S.ev = null;
    if (S.mode === 'clinic') S.countK = Math.min(1.5, 1 + (save.clinic.day - 1) * 0.05);
    if (S.mode === 'boss') { S.countK = 1.5; S.giantK = 3; S.forceWorms = 3; }
    if (S.variant === 'ogre') { S.giantK = 2.5; S.forceWorms = 1; S.client = { name: 'Grumo', desc: 'ogro del pantano', width: 1.25, tip: 1.2, red: 0.4, oil: 0.9, pores: 1.3, plugs: 1.3, deep: 1.6, white: 0.6 }; }
    if (S.variant === 'swamp') S.forceWorms = 4;
    if (S.request && S.request.worms) S.forceWorms = Math.max(S.forceWorms || 0, S.kind === 'skin' ? 2 : 2);
    if (S.mode === 'zen') { S.nextEvent = 1e9; }
  }
  function afterSetupMode() {
    hideEventUI();
    if (S.request && S.request.pattern && !S.pattern && (S.imps.length || S.dirt)) { setupPattern(); el.pattern.classList.remove('hidden'); el.pattern.textContent = patternLabel(); }
    if (S.mode === 'time') {
      const par = (S.kind === 'skin' ? S.imps.length * 3.2 + 30 + S.worms.length * 6 : 75 + save.level * 4 + S.worms.length * 8) * diff().par;
      S.timeLimit = Math.round(clamp(par * 1.15, 50, 150));
    }
    S.par = (S.kind === 'skin' ? S.imps.length * 3.2 + 30 + S.worms.length * 6 : 75 + save.level * 4 + S.worms.length * 8) * diff().par;
    if (S.request) setTimeout(() => { if (S && S.phase === 'play') toast('Pedido: ' + S.request.text); }, 700);
    if (S.mode === 'boss') setTimeout(() => { if (S && S.phase === 'play') { toast('¡Jefe de la semana! Tapones gigantes y gusanos'); showCatMini('shock'); } }, 700);
  }
  function progressLabel(pct) {
    if (S.mode === 'time' && S.timeLimit) { const t = Math.max(0, Math.ceil(S.timeLimit - S.time)); return `${pct} % · ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; }
    if (S.mode === 'precision') return `${pct} % · cuidado ${Math.max(0, Math.round((1 - S.irritation / 0.6) * 100))} %`;
    return `Limpio ${pct} %`;
  }

  // --- Eventos sorpresa ---
  function eventChip(text) { const c = $('#eventChip'); c.textContent = text; c.classList.remove('hidden'); }
  function hideEventUI() { $('#eventChip').classList.add('hidden'); $('#completeBanner').classList.add('hidden'); }
  function spawnGolden() {
    for (let t = 0; t < 400; t++) {
      const r = rand(14, 18), vx = rand(60, 940), vy = rand(60, 940);
      if (!insideV(vx, vy) || !insideV(vx + r * 1.6, vy) || !insideV(vx - r * 1.6, vy) || !visibleV(vx, vy, 40)) continue;
      if (S.imps.some((o) => o.state !== 'gone' && dist(vx, vy, o.vx, o.vy) < (r + o.r) * 2.2 + 10)) continue;
      const p = { type: 'large', vx, vy, r, p: 0, press: 0, state: 'in', red: 0, closed: 0, angle: rand(0, TAU), wob: rand(0, TAU), order: 0, hair: false, gold: true, shape: Array.from({ length: 7 }, () => rand(0.85, 1.1)) };
      S.imps.push(p); restampPlug(p);
      for (let k = 0; k < 16; k++) S.particles.push({ kind: 'spark', x: toSX(vx) + rand(-20, 20) * U, y: toSY(vy) + rand(-20, 20) * U, vx: 0, vy: -10 * U, life: 1, max: 1, size: rand(3, 6) * U, noGrav: true });
      return p;
    }
    return null;
  }
  function spawnWorm() {
    for (let t = 0; t < 600; t++) {
      const vx = rand(80, 920), vy = rand(80, 920);
      if (!insideV(vx, vy) || !visibleV(vx, vy, 50)) continue;
      if (S.worms.some((w) => dist(vx, vy, w.vx, w.vy) < 120) || S.imps.some((o) => o.state !== 'gone' && dist(vx, vy, o.vx, o.vy) < o.r * 2.5 + 45)) continue;
      const col = S.caseId === 'back' || S.variant === 'ogre' ? ['#dfe08e', '#8c9140'] : ['#f0c4b2', '#a5705e'];
      S.worms.push({ kind: 'worm', vx, vy, ang: rand(0, TAU), r: rand(9, 12), maxLen: rand(120, 160), peekLen: rand(30, 44), cur: 0, hidden: false, timer: 0.5, state: 'in', wob: rand(0, TAU), red: 0, tension: 0, over: 0, prevL: 0, col });
      return true;
    }
    return false;
  }
  function startEvent() {
    const opts = ['rush', 'impatient'];
    if (S.kind === 'skin') opts.push('golden', 'golden');
    if (S.kind === 'skin' || SCENES[S.caseId].skin) opts.push('worm');
    const type = pickOne(opts);
    S.events++;
    AudioFX.chime(); haptic(15);
    if (type === 'golden') {
      const p = spawnGolden();
      if (!p) return;
      S.ev = { type, until: S.time + 12, p };
      showCatMini('shock');
    } else if (type === 'rush') {
      S.rushUntil = S.time + 12; S.ev = { type, until: S.rushUntil };
    } else if (type === 'impatient') {
      S.ev = S.kind === 'skin'
        ? { type, until: S.time + 15, base: S.extracted + S.wormsOut, need: Math.min(3, S.imps.filter((p) => p.state !== 'gone').length) }
        : { type, until: S.time + 15, base: progress(), need: 0.15 };
      if (S.kind === 'skin' && S.ev.need < 1) { S.ev = null; return; }
    } else if (type === 'worm') {
      if (!spawnWorm()) return;
      S.ev = { type, until: S.time + 4 };
      showCatMini('shock');
    }
  }
  function tickEvent() {
    const e = S.ev, left = Math.max(0, Math.ceil(e.until - S.time));
    if (e.type === 'golden') {
      if (e.p.state === 'gone') { S.ev = null; hideEventUI(); return; }
      eventChip(`Punto dorado: sácalo antes de ${left} s`);
      if (S.time >= e.until && e.p.state === 'in' && e.p.p < 0.3) {
        S.imps.splice(S.imps.indexOf(e.p), 1); restampPlug(e.p);
        toast('El punto dorado se escondió'); S.ev = null; hideEventUI();
      } else if (S.time >= e.until + 6) { S.ev = null; hideEventUI(); }
    } else if (e.type === 'rush') {
      eventChip(`Monedas dobles · ${left} s`);
      if (S.time >= e.until) { S.ev = null; hideEventUI(); }
    } else if (e.type === 'impatient') {
      const done = S.kind === 'skin' ? S.extracted + S.wormsOut - e.base : progress() - e.base;
      const ok = S.kind === 'skin' ? done >= e.need : done >= e.need;
      eventChip(S.kind === 'skin' ? `Cliente impaciente: saca ${Math.max(0, e.need - done)} más en ${left} s` : `Cliente impaciente: limpia ${Math.max(0, Math.ceil((e.need - done) * 100))} % más en ${left} s`);
      if (ok) { S.coins += 40; toast('¡Cliente feliz! +40 monedas'); AudioFX.coin(); showCatMini('clap'); S.ev = null; hideEventUI(); }
      else if (S.time >= e.until) { toast('El cliente se impacientó'); S.ev = null; hideEventUI(); }
    } else if (e.type === 'worm') {
      eventChip('¡Algo salió de la piel! Atrápalo con la pinza');
      if (S.time >= e.until) { S.ev = null; hideEventUI(); }
    }
  }
  function isComplete(pct) {
    if (pct >= 100) return true;
    if (S.kind === 'skin') return !S.imps.some((p) => p.state !== 'gone' && !p.gold) && wormsLeft() === 0 && S.residues.length === 0 && !S.strip;
    return S.mainDone && wormsLeft() === 0;
  }
  function completeSession(text, sub) {
    if (S.phase !== 'play') return;
    S.phase = 'complete';
    S.target = S.grab = S.rgrab = S.wgrab = null; P.down = false;
    AudioFX.silence(); AudioFX.chime(); haptic([20, 40, 20]);
    $('#eventChip').classList.add('hidden');
    const b = $('#completeBanner');
    b.innerHTML = `<b>${text}</b>${sub ? `<span>${sub}</span>` : ''}`;
    b.classList.remove('hidden');
    for (let k = 0; k < 60; k++) { const a = rand(0, TAU), sp = rand(80, 260) * U; S.particles.push({ kind: 'spark', x: W / 2, y: H * 0.42, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(0.8, 1.4), max: 1.4, size: rand(3, 7) * U, noGrav: true }); }
    setTimeout(() => { if (S && S.phase === 'complete') finishSession(); }, 1500);
  }
  function varietyTick(dt, pct) {
    if (S.phase !== 'play') return;
    if (S.mode === 'time' && S.timeLimit && S.time >= S.timeLimit) { S.timeUp = true; completeSession('¡Tiempo!', `Llegaste al ${pct} %`); return; }
    if (S.mode === 'precision' && S.irritation >= 0.6) { S.failed = true; completeSession('Zona irritada', 'Precisión perdida: ve con más suavidad'); return; }
    if (isComplete(pct)) { completeSession('¡Completo!', S.mode === 'time' ? `Con ${fmtTime(S.timeLimit - S.time)} de sobra` : 'Quedó impecable'); return; }
    if (S.ev) tickEvent();
    else if (S.time >= S.nextEvent && S.events < 2 && pct < 85) { startEvent(); S.nextEvent = S.time + rand(14, 24); }
  }

  // --- Resultado según el modo ---
  function modeResult(score, medal, completion, irr) {
    const out = { bonus: 0, rows: [], extra: '', again: '', title: '', cat: null };
    const r = { time: S.time, par: S.par || 60, irr, completion, combo: S.bestCombo, wormsAll: S.wormsOut >= S.worms.length, snaps: S.wormSnaps || 0, patternOk: !!S.pattern && S.patternErrors <= 1 && (S.kind === 'skin' ? S.nextOrder > S.pattern.N : S.mainDone) };
    if (S.mode === 'clinic') {
      const c = save.clinic;
      let stars = score >= 95 ? 5 : score >= 85 ? 4 : score >= 70 ? 3 : score >= 50 ? 2 : 1;
      let reqOk = null;
      if (S.request) { reqOk = !!S.request.ok(r); stars = clamp(stars + (reqOk ? 1 : -1), 1, 5); }
      const tip = stars * 12 + c.day * 3;
      out.bonus = tip;
      if (stars === 5) save.ach._star5 = 1;
      c.results.push(stars);
      out.rows.push(['Cliente', '★'.repeat(stars) + '☆'.repeat(5 - stars)]);
      if (S.request) out.rows.push(['Pedido', reqOk ? 'Cumplido' : 'No cumplido']);
      out.rows.push(['Propina', `+${tip}`]);
      c.idx++;
      if (c.idx >= c.queue.length) {
        const total = c.results.reduce((a, b) => a + b, 0), avg = total / c.results.length;
        const dayBonus = Math.round(avg * 20 + c.day * 10);
        out.bonus += dayBonus;
        c.rep += total;
        c.bestDay = Math.max(c.bestDay, c.day);
        out.title = `Día ${c.day} completado`;
        out.extra = `Promedio ${avg.toFixed(1)} estrellas. Bono del día +${dayBonus}. Reputación de la clínica: ${c.rep}.`;
        out.rows.push(['Bono del día', `+${dayBonus}`]);
        c.day++; c.idx = 0; c.queue = []; c.results = [];
        out.again = `Empezar día ${c.day}`;
        out.cat = ['crown', `Día completado: ${avg.toFixed(1)} estrellas`];
      } else {
        out.title = `${'★'.repeat(stars)} Cliente ${c.idx} de ${c.queue.length}`;
        out.again = 'Siguiente cliente';
      }
    } else if (S.mode === 'time') {
      const won = !S.timeUp;
      if (won) { out.bonus = 40; save.ach._time = 1; }
      out.rows.push(['Contrarreloj', won ? `Ganado con ${fmtTime(Math.max(0, S.timeLimit - S.time))} de sobra` : 'Se acabó el tiempo']);
      out.again = 'Otro contrarreloj';
    } else if (S.mode === 'precision') {
      out.rows.push(['Precisión', S.failed ? 'Perdida' : `${Math.round((1 - irr / 0.6) * 100)} % de cuidado`]);
      if (!S.failed && irr < 0.03 && completion > 0.95) { save.ach._precise = 1; out.bonus = 50; }
      out.again = 'Otra de precisión';
    } else if (S.mode === 'zen') {
      out.title = 'Sesión zen terminada';
      out.again = 'Otra sesión zen';
    } else if (S.mode === 'boss') {
      const won = score >= 70;
      if (won && !save.weekly.done) { save.weekly.done = true; out.bonus = 300; out.extra = '¡Venciste al jefe de la semana! +300 monedas.'; }
      if (won) save.ach._boss = 1;
      out.rows.push(['Jefe semanal', won ? 'Vencido' : 'Necesitas 70 puntos']);
      out.again = won ? 'Jugar libre' : 'Reintentar jefe';
    }
    return out;
  }
  function checkAchievements() {
    const q = [];
    ACHIEVEMENTS.forEach((a) => {
      if (save.ach[a.id] || !a.test(save)) return;
      save.ach[a.id] = localDate();
      save.coins += a.reward;
      q.push(['crown', `Logro: ${a.name} (+${a.reward})`]);
    });
    Object.keys(SECRETS).forEach((k) => {
      if (save.ach['secret-' + k] || !SECRETS[k].need(save)) return;
      save.ach['secret-' + k] = localDate();
      q.push(['shock', `Caso secreto desbloqueado: ${SECRETS[k].name}`]);
    });
    if (q.length) { persist(); refreshHUD(true); }
    return q;
  }

  // --- Clínica por días ---
  function buildClinicDay() {
    const c = save.clinic;
    const n = 3 + Math.min(2, Math.floor((c.day - 1) / 3));
    const rng = mulberry32(hashStr('clinic-' + c.day + '-' + c.rep));
    const pool = SCENE_ORDER.filter((id) => sceneUnlocked(id));
    c.queue = []; c.results = []; c.idx = 0;
    for (let i = 0; i < n; i++) {
      const caseId = pool[Math.floor(rng() * pool.length)];
      const reqs = CLINIC_REQUESTS.filter((q) => (!q.skin || SCENES[caseId].kind === 'skin') && (!q.minLevel || save.level >= q.minLevel) && (!q.worms || caseId !== 'pan' && caseId !== 'sneaker'));
      const req = rng() < 0.75 ? reqs[Math.floor(rng() * reqs.length)].id : null;
      c.queue.push({ caseId, req });
    }
    persist();
  }
  function startClinic() {
    const c = save.clinic;
    if (!c.queue || !c.queue.length || c.idx >= c.queue.length) buildClinicDay();
    const it = c.queue[c.idx];
    newSession(it.caseId, { mode: 'clinic', request: it.req ? CLINIC_REQUESTS.find((q) => q.id === it.req) : null });
  }
  function startMode(mode, caseId) {
    save.mode = mode; persistSoon();
    if (mode === 'boss') { const b = weeklyBoss(); newSession(b.caseId, { mode: 'boss' }); return; }
    newSession(caseId, { mode });
  }
  function playAgain() {
    if (!S) { newSession(); return; }
    if (S.mode === 'clinic') { startClinic(); return; }
    if (S.mode === 'boss') { if (save.weekly.done) newSession(undefined, { mode: 'normal' }); else startMode('boss'); return; }
    newSession(Math.random() < 0.4 ? S.caseId : undefined, { mode: S.mode, variant: S.variant && Math.random() < 0.5 ? S.variant : null });
  }
  function clinicLabel() {
    const c = save.clinic;
    const started = c.queue && c.queue.length && c.idx > 0 && c.idx < c.queue.length;
    return started ? `Clínica · Día ${c.day} (${c.idx}/${c.queue.length})` : `Clínica · Día ${c.day}`;
  }

  // --- Colección y logros ---
  let collTab = 'items';
  function renderCollection() {
    document.querySelectorAll('#collTabs button').forEach((b) => b.classList.toggle('active', b.dataset.tab === collTab));
    const box = $('#collList');
    if (collTab === 'items') {
      const got = COLLECTION.filter(([k]) => save.collection[k]).length;
      $('#collSub').textContent = `${got} de ${COLLECTION.length} impurezas encontradas · ${save.scenes100.length} casos al 100 %`;
      let h = '<div class="coll-grid">' + COLLECTION.map(([k, name]) => {
        const n = save.collection[k] || 0;
        return `<div class="coll-item ${n ? '' : 'locked'}"><span class="coll-ico coll-${k}"></span><b>${n ? name : '???'}</b><small>${n ? 'x' + n : 'Sin descubrir'}</small></div>`;
      }).join('') + '</div>';
      h += '<h3 class="coll-h">Casos secretos</h3><div class="coll-grid">' + Object.entries(SECRETS).map(([k, sc]) => {
        const open = !!save.ach['secret-' + k];
        return `<button type="button" class="coll-item secret ${open ? '' : 'locked'}" data-secret="${k}" ${open ? '' : 'disabled'}><b>${open ? sc.name : '???'}</b><small>${open ? 'Toca para jugar' : sc.hint}</small></button>`;
      }).join('') + '</div>';
      box.innerHTML = h;
      box.querySelectorAll('[data-secret]').forEach((b) => b.addEventListener('click', () => { AudioFX.unlock(); AudioFX.click(); const k = b.dataset.secret; newSession(SECRETS[k].base, { mode: 'normal', variant: k }); }));
    } else {
      const got = ACHIEVEMENTS.filter((a) => save.ach[a.id]).length;
      $('#collSub').textContent = `${got} de ${ACHIEVEMENTS.length} logros`;
      box.innerHTML = '<div class="ach-list">' + ACHIEVEMENTS.map((a) => `<div class="ach ${save.ach[a.id] ? 'done' : ''}"><div><b>${a.name}</b><small>${a.desc}</small></div><span>${save.ach[a.id] ? 'Logrado' : '+' + a.reward}</span></div>`).join('') + '</div>';
    }
  }
  document.querySelectorAll('#collTabs button').forEach((b) => b.addEventListener('click', () => { collTab = b.dataset.tab; AudioFX.click(); renderCollection(); }));

  // --- Selector de modos (pantalla de casos) ---
  function renderModeBar() {
    const bar = $('#modeBar');
    const b = weeklyBoss();
    const cur = save.mode && MODES[save.mode] ? save.mode : 'normal';
    bar.innerHTML = Object.entries(MODES).map(([id, m]) => `<button type="button" class="mode-pill ${id === cur ? 'active' : ''}" data-mode="${id}"><b>${m.name}</b><small>${m.desc}</small></button>`).join('') +
      `<button type="button" class="mode-pill boss" data-boss="1"><b>Jefe semanal</b><small>${save.weekly.done ? 'Vencido esta semana' : SCENES[b.caseId].name + ' · +300 monedas'}</small></button>`;
    bar.querySelectorAll('[data-mode]').forEach((x) => x.addEventListener('click', () => { save.mode = x.dataset.mode; persistSoon(); AudioFX.click(); renderModeBar(); }));
    bar.querySelector('[data-boss]').addEventListener('click', () => { AudioFX.unlock(); AudioFX.click(); startMode('boss'); });
  }

  ensureDaily();
  applyTheme();
  refreshHUD();
  renderDiffRow();
  renderHomeSide();
  refreshAudioUI();
  loadCatAssets();
  setTimeout(flushFeedback, 2500);
  window.addEventListener('online', flushFeedback);
  requestAnimationFrame(frame);

  // Acceso de depuración desde la consola
  window.__aleja = { get state() { return S; }, get save() { return save; }, newSession, showCat, toScreen: (vx, vy) => [toSX(vx), toSY(vy)], audioState: () => (AudioFX.ctx ? AudioFX.ctx.state : 'none'), requestFinish, finishSession };
})();
