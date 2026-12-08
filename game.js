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
  function haptic(ms = 10) { if (navigator.vibrate) { try { navigator.vibrate(ms); } catch (_) { /* sin soporte */ } } }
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
    { id: 'tone-1', name: 'Porcelana', base: '#f7e1d3', deep: '#e6c0aa', pore: '#c49a84', line: '#b98b74' },
    { id: 'tone-2', name: 'Miel', base: '#efc9a6', deep: '#d9a47c', pore: '#b0805c', line: '#a8714c' },
    { id: 'tone-3', name: 'Canela', base: '#d4a07a', deep: '#b9835c', pore: '#8f5f41', line: '#86563a' },
    { id: 'tone-4', name: 'Cacao', base: '#a8734f', deep: '#8b5a3a', pore: '#664027', line: '#5a3820' },
    { id: 'tone-5', name: 'Ébano', base: '#7c5137', deep: '#5f3c27', pore: '#44291a', line: '#3a2215' },
  ];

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
  const TOOL_SLOT_NAMES = { loop: 'Lazos extractores', tweezer: 'Pinzas de precisión', brush: 'Cepillos', scraper: 'Raspadores', calm: 'Aplicadores' };

  const UPGRADES = [
    { id: 'loop', name: 'Lazo de precisión', desc: 'Extrae un 12 % más rápido por nivel.', base: 120, max: 5 },
    { id: 'tweezer', name: 'Pinza firme', desc: 'Necesita un 10 % menos de tirón por nivel.', base: 120, max: 5 },
    { id: 'brush', name: 'Cepillo turbo', desc: 'Limpia y enjabona un 15 % más rápido por nivel.', base: 100, max: 5 },
    { id: 'scraper', name: 'Raspador afilado', desc: 'Retira costras un 15 % más rápido por nivel.', base: 110, max: 5 },
    { id: 'calm', name: 'Fórmula premium', desc: 'Calma y da brillo un 15 % más rápido por nivel.', base: 100, max: 5 },
  ];
  const upgradeCost = (u, lvl) => Math.round(u.base * Math.pow(1.6, lvl));

  // Impurezas de piel (radio en unidades virtuales 0..1000)
  const TYPES = {
    small: { name: 'Punto negro', r: [14, 19], work: 0.8, coins: 4 },
    large: { name: 'Comedón', r: [24, 30], work: 2.0, coins: 10 },
    white: { name: 'Punto blanco', r: [18, 23], work: 1.3, coins: 7 },
    plug: { name: 'Tapón sebáceo', r: [25, 31], work: 1.8, coins: 16, pull: 70 },
  };

  const SCENES = {
    nose: { name: 'Nariz', engine: 'skin', unlock: 1, desc: 'Puntos negros, comedones y tapones', bg: 'skin' },
    cheek: { name: 'Mejilla', engine: 'skin', unlock: 1, desc: 'Poros obstruidos y puntos blancos', bg: 'skin' },
    hand: { name: 'Manos y uñas', engine: 'clean', unlock: 1, desc: 'Mugre, costras y uñas sucias', bg: 'towel', skin: true },
    foot: { name: 'Pies', engine: 'clean', unlock: 2, price: 150, desc: 'Callos, barro y uñas descuidadas', bg: 'towel', skin: true },
    sneaker: { name: 'Zapatilla', engine: 'clean', unlock: 3, price: 250, desc: 'Barro seco, polvo y manchas de pasto', bg: 'table' },
    ogre: { name: 'Espalda de ogro', engine: 'skin', unlock: 3, price: 300, desc: 'Comedones gigantes y gusanos escondidos', bg: 'skin', fantasy: true },
    pan: { name: 'Sartén', engine: 'clean', unlock: 4, price: 350, desc: 'Grasa, quemado y residuos', bg: 'table' },
    toe: { name: 'Dedo infestado', engine: 'clean', unlock: 4, price: 400, desc: 'Gusanos, mugre y una uña muy sucia', bg: 'towel', skin: true, fantasy: true },
    eye: { name: 'Ojo monstruoso', engine: 'skin', unlock: 5, price: 500, desc: 'Gusanitos en el ojo y lagañas', bg: 'skin', fantasy: true },
  };
  const SCENE_ORDER = ['nose', 'cheek', 'hand', 'foot', 'sneaker', 'ogre', 'pan', 'toe', 'eye'];
  const OGRE_TONE = { id: 'ogre', name: 'Ogro', base: '#a6c983', deep: '#76a058', pore: '#52763a', line: '#3f5e2b' };
  const sceneUnlocked = (id) => save.level >= SCENES[id].unlock || (save.unlockedScenes || []).includes(id);

  const DIFFS = [
    { id: 'easy', name: 'Fácil', mult: 0.75, count: 0.75, work: 0.75, care: 0.6, worms: 0, pattern: 0.5, par: 1.3, snap: 900, hide: false, unlock: 1 },
    { id: 'normal', name: 'Normal', mult: 1, count: 1, work: 1, care: 1, worms: 0.2, pattern: 1, par: 1, snap: 560, hide: true, unlock: 1 },
    { id: 'hard', name: 'Difícil', mult: 1.4, count: 1.3, work: 1.25, care: 1.4, worms: 0.4, pattern: 1.5, par: 0.85, snap: 430, hide: true, unlock: 2 },
    { id: 'extreme', name: 'Extremo', mult: 2, count: 1.6, work: 1.5, care: 1.8, worms: 0.7, pattern: 2, par: 0.7, snap: 340, hide: true, unlock: 5, price: 400 },
  ];
  const diff = () => byId(DIFFS, save.difficulty || 'normal');
  const diffUnlocked = (d) => save.level >= d.unlock || (save.unlockedDiffs || []).includes(d.id);

  const BOOSTS = [
    { id: 'lens', name: 'Lupa', short: 'Lupa', desc: 'Resalta las impurezas, gusanos y suciedad que faltan durante 12 s.', price: 40 },
    { id: 'gloves', name: 'Guantes suaves', short: 'Guantes', desc: 'Sin irritación, rayones ni gusanos rotos durante 15 s.', price: 50 },
    { id: 'steam', name: 'Vapor turbo', short: 'Vapor', desc: 'Completa al instante la fase de preparación.', price: 35 },
    { id: 'magnet', name: 'Imán de monedas', short: 'Imán', desc: 'Da +50 % de monedas en la partida en que lo uses.', price: 60 },
  ];

  // Paletas de suciedad por escena
  const DIRT = {
    hand: { dust: '#a8957a', mud: '#6b4a2b', crust: ['#8a5a35', '#6e4527', '#a06c42'], stain: '#7d6a3f', counts: [5, 4, 3, 3] },
    foot: { dust: '#b3a590', mud: '#5b4330', crust: ['#efe2c6', '#dccaa4', '#f7eedb'], stain: '#857245', counts: [4, 5, 4, 2] },
    sneaker: { dust: '#b8b2a6', mud: '#5e4632', crust: ['#4e3d2b', '#6a5238', '#3e3022'], stain: '#6f8a3a', counts: [6, 6, 4, 3] },
    pan: { dust: '#c9a85a', mud: '#6b3f1d', crust: ['#2a1a10', '#3b2414', '#1c120b'], stain: '#9a6a2a', counts: [5, 5, 5, 3] },
    toe: { dust: '#b3a590', mud: '#4f3a28', crust: ['#efe2c6', '#d8c49a', '#f5ead2'], stain: '#7a6a3a', counts: [3, 6, 5, 2] },
  };

  const ENGINES = {
    skin: [
      { id: 'prep', name: 'Limpieza', tools: ['brush'], hint: 'Frota el limpiador con el cepillo por toda la zona para abrir los poros. Las zonas grises faltan.', next: 'Extracción' },
      { id: 'main', name: 'Extracción', tools: ['loop', 'tweezer'], hint: 'Mantén el lazo sobre cada impureza. Los tapones profundos se terminan tirando con la pinza.', next: 'Terminar' },
      { id: 'finish', name: 'Calma', tools: ['calm'], hint: 'Desliza el gel calmante sobre las zonas rojas hasta dejar la piel sana.', next: 'Finalizar' },
    ],
    clean: [
      { id: 'prep', name: 'Enjabonar', tools: ['brush'], hint: 'Frota con el cepillo hasta cubrir todo de espuma. La espuma ablanda manchas y mugre.', next: 'Limpieza' },
      { id: 'main', name: 'A fondo', tools: ['scraper', 'brush'], hint: 'Raspa las costras con el raspador y cepilla polvo, mugre y manchas hasta el 100 %.', next: 'Terminar' },
      { id: 'finish', name: 'Brillo', tools: ['calm'], hint: 'Pasa la crema o el pulidor por toda la superficie hasta que brille.', next: 'Finalizar' },
    ],
  };

  const TOOL_INFO = { brush: { name: 'Cepillo' }, loop: { name: 'Lazo' }, tweezer: { name: 'Pinza' }, scraper: { name: 'Raspador' }, calm: { name: 'Calma' } };

  const ICONS = {
    brush: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="5" rx="2"/><path d="M6 16v4M9 16v4M12 16v4M15 16v4M18 16v4"/><path d="M12 11V4"/></svg>',
    loop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="8" cy="8" r="4.5"/><path d="M11.3 11.3L20 20"/></svg>',
    tweezer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4l7 15h2"/><path d="M8 3l8 16"/></svg>',
    scraper: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h10l2 3-2 3H3z"/><path d="M15 12h6"/></svg>',
    calm: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z"/><path d="M9.5 15a2.5 2.5 0 0 0 2.5 2.5"/></svg>',
    soundOn: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
    soundOff: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>',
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
    { id: 'shock', title: '¡¿Qué?!', text: 'No puede creer ese combo.', hint: 'Consigue un combo de x5 o una racha de x8.', fur: '#3b3b45', stripe: '#2a2a32' },
    { id: 'cool', title: 'Impecable', text: 'Con estilo y sin un rasguño.', hint: 'Gana Oro sin maltratar la zona.', fur: '#f3e3cc', stripe: '#e39a4f' },
    { id: 'purr', title: 'Prrr...', text: 'Ronronea de pura calma.', hint: 'Termina una partida con Bronce.', fur: '#e9c89b', stripe: '#cfa874' },
    { id: 'tears', title: 'Lágrimas de alegría', text: 'Está orgulloso de ti.', hint: 'Reclama una misión diaria.', fur: '#8fa3b8', stripe: '#71859b' },
    { id: 'crown', title: 'Nivel S', text: 'Corona para la mejor clínica.', hint: 'Consigue una medalla S.', fur: '#f0b066', stripe: '#d18a3e' },
  ];

  const MISSION_TEMPLATES = [
    { id: 'sessions', text: (n) => `Completa ${n} partidas`, range: [2, 3], reward: 40 },
    { id: 'plugs', text: (n) => `Extrae ${n} tapones sebáceos`, range: [3, 5], reward: 50 },
    { id: 'blackheads', text: (n) => `Extrae ${n} puntos negros o comedones`, range: [10, 18], reward: 45 },
    { id: 'clean100', text: (n) => `Deja ${n} ${n > 1 ? 'casos' : 'caso'} de limpieza al 100 %`, range: [1, 2], reward: 50 },
    { id: 'shine', text: (n) => `Deja ${n} ${n > 1 ? 'superficies brillantes' : 'superficie brillante'}`, range: [1, 2], reward: 45 },
    { id: 'medal', text: (n) => `Consigue ${n} ${n > 1 ? 'medallas' : 'medalla'} Oro o S`, range: [1, 2], reward: 60 },
    { id: 'combo', text: (n) => `Logra un combo o racha de x${n}`, range: [4, 6], reward: 45, max: true },
    { id: 'gentle', text: (n) => `Termina ${n} ${n > 1 ? 'partidas' : 'partida'} sin maltratar la zona`, range: [1, 2], reward: 50 },
    { id: 'pattern', text: (n) => `Supera ${n} reto de patrón`, range: [1, 1], reward: 60, minLevel: 2 },
    { id: 'coins', text: (n) => `Gana ${n} monedas jugando`, range: [100, 180], reward: 40 },
    { id: 'worms', text: (n) => `Saca ${n} gusanos sin romperlos`, range: [2, 4], reward: 55, minLevel: 3 },
  ];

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
    home: $('#btnHome'), mute: $('#btnMute'), volume: $('#volume'),
    tools: $('#tools'), next: $('#btnNext'), hint: $('#phaseHint'), progress: $('#phaseProgress'),
    toast: $('#toast'), combo: $('#combo'), caseChip: $('#caseChip'), pattern: $('#patternBanner'),
    catMini: $('#catMini'), catOverlay: $('#catOverlay'),
  };

  // ===========================================================================
  // Lienzo y espacio virtual (0..1000 encajado en el escenario)
  // ===========================================================================
  let W = 1, H = 1, DPR = 1, K = 1, OX = 0, OY = 0, U = 1;
  let baseLayer = null;
  const toSX = (vx) => OX + vx * K;
  const toSY = (vy) => OY + vy * K;
  const toVX = (x) => (x - OX) / K;
  const toVY = (y) => (y - OY) / K;

  // Encuadre por escena: cada caso define la zona virtual que debe llenar el escenario
  const VIEW = {
    nose: [100, 0, 800, 960], cheek: [60, 60, 880, 920], hand: [130, 90, 640, 910],
    foot: [240, 95, 570, 915], sneaker: [90, 330, 840, 490], pan: [50, 50, 960, 900],
    ogre: [40, 40, 920, 920], toe: [230, 90, 540, 920], eye: [60, 200, 880, 600], def: [60, 0, 880, 1000],
  };
  function fitView() {
    const v = VIEW[(S && S.sceneId) || 'def'] || VIEW.def;
    K = Math.min(W / v[2], H / v[3]);
    OX = (W - v[2] * K) / 2 - v[0] * K;
    OY = (H - v[3] * K) / 2 - v[1] * K;
    U = clamp(K * 2.75, 1, 2.2);
  }

  function resize() {
    const r = stage.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    W = r.width; H = r.height;
    DPR = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    fitView();
    if (S && S.scene) { buildBase(); if (S.dirt || S.engine === 'skin') buildTextures(); }
  }

  // ===========================================================================
  // Escenas (geometría en coordenadas virtuales)
  // ===========================================================================
  function buildScene(id) {
    const sc = { id, mask: new Path2D(), nails: null, parts: [], nailParts: [], nailBoxes: [], avoid: [], minY: 40 };
    if (id === 'nose') {
      const p = new Path2D();
      p.moveTo(445, -20); p.lineTo(555, -20);
      p.bezierCurveTo(570, 230, 620, 430, 690, 600);
      p.bezierCurveTo(830, 620, 900, 760, 835, 855);
      p.bezierCurveTo(780, 935, 650, 930, 592, 885);
      p.bezierCurveTo(545, 915, 455, 915, 408, 885);
      p.bezierCurveTo(350, 930, 220, 935, 165, 855);
      p.bezierCurveTo(100, 760, 170, 620, 310, 600);
      p.bezierCurveTo(380, 430, 430, 230, 445, -20);
      p.closePath();
      sc.parts = [p];
      sc.avoid = [[432, 858, 75], [568, 858, 75]];
      sc.minY = 60;
    } else if (id === 'cheek') {
      const p = new Path2D();
      p.ellipse(500, 520, 420, 420, 0, 0, TAU);
      sc.parts = [p];
      sc.minY = 120;
    } else if (id === 'hand') {
      [[300, 170, 100, 450], [410, 110, 105, 510], [525, 150, 100, 470], [635, 250, 88, 370]]
        .forEach(([x, y, w, h]) => sc.parts.push(roundRectPath(new Path2D(), x, y, w, h, 50)));
      sc.parts.push(roundRectPath(new Path2D(), 290, 520, 440, 470, 120));
      const th = new Path2D(); th.ellipse(215, 610, 62, 150, -0.6, 0, TAU); sc.parts.push(th);
      [[318, 185, 64, 92, 30], [430, 125, 66, 96, 30], [543, 165, 64, 92, 30], [650, 265, 58, 82, 28]]
        .forEach(([x, y, w, h, r]) => sc.nailParts.push(roundRectPath(new Path2D(), x, y, w, h, r)));
      const tn = new Path2D(); tn.ellipse(168, 522, 34, 48, -0.6, 0, TAU); sc.nailParts.push(tn);
      sc.nailBoxes = [[318, 185, 64, 92], [430, 125, 66, 96], [543, 165, 64, 92], [650, 265, 58, 82], [134, 474, 68, 96]];
    } else if (id === 'foot') {
      const body = new Path2D(); body.ellipse(535, 640, 215, 330, 0.05, 0, TAU); sc.parts.push(body);
      [[372, 250, 80, 95, -0.2], [500, 205, 52, 62, 0], [590, 215, 46, 55, 0.05], [668, 252, 40, 48, 0.12], [735, 310, 36, 43, 0.2]]
        .forEach(([x, y, rx, ry, a]) => { const t = new Path2D(); t.ellipse(x, y, rx, ry, a, 0, TAU); sc.parts.push(t); });
      [[372, 208, 46, 44, -0.2], [500, 178, 28, 28, 0], [590, 192, 24, 25, 0.05], [668, 232, 21, 22, 0.12], [735, 292, 18, 19, 0.2]]
        .forEach(([x, y, rx, ry, a]) => { const t = new Path2D(); t.ellipse(x, y, rx, ry, a, 0, TAU); sc.nailParts.push(t); sc.nailBoxes.push([x - rx, y - ry, rx * 2, ry * 2]); });
    } else if (id === 'sneaker') {
      const up = new Path2D();
      up.moveTo(150, 705);
      up.bezierCurveTo(130, 560, 165, 430, 255, 380);
      up.lineTo(335, 360);
      up.bezierCurveTo(385, 425, 455, 430, 505, 398);
      up.bezierCurveTo(565, 420, 645, 470, 725, 520);
      up.bezierCurveTo(825, 560, 905, 615, 905, 705);
      up.closePath();
      sc.parts.push(up);
      sc.parts.push(roundRectPath(new Path2D(), 110, 690, 810, 105, 48));
    } else if (id === 'pan') {
      const inner = new Path2D(); inner.arc(470, 470, 345, 0, TAU); sc.parts.push(inner);
    } else if (id === 'ogre') {
      sc.parts.push(roundRectPath(new Path2D(), 30, 30, 940, 940, 160));
      sc.minY = 70;
    } else if (id === 'toe') {
      sc.parts.push(roundRectPath(new Path2D(), 300, 110, 400, 900, 200));
      sc.nailParts.push(roundRectPath(new Path2D(), 362, 160, 276, 280, 120));
      sc.nailBoxes = [[362, 160, 276, 280]];
    } else if (id === 'eye') {
      const outer = new Path2D();
      outer.moveTo(80, 500); outer.bezierCurveTo(250, 230, 750, 230, 920, 500); outer.bezierCurveTo(750, 780, 250, 780, 80, 500); outer.closePath();
      const scl = new Path2D();
      scl.moveTo(175, 500); scl.bezierCurveTo(310, 335, 690, 335, 825, 500); scl.bezierCurveTo(690, 665, 310, 665, 175, 500); scl.closePath();
      sc.parts.push(outer); sc.sclera = scl; sc.minY = 260;
    }
    const m = new Path2D();
    sc.parts.forEach((p) => m.addPath(p));
    sc.mask = m;
    if (sc.nailParts.length) { const n = new Path2D(); sc.nailParts.forEach((p) => n.addPath(p)); sc.nails = n; }
    return sc;
  }

  function sceneTone() { return S && S.sceneId === 'ogre' ? OGRE_TONE : byId(SKIN_TONES, save.equipped.tone); }

  // --- Ruido procedural para texturas realistas ---
  function makeNoise(w, h, seed, fine = true) {
    w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    const rng = mulberry32(seed);
    const small = document.createElement('canvas'), sg = small.getContext('2d');
    let amp = 0.6;
    for (let o = 0; o < 4; o++) {
      const cw = 6 * (2 ** o), chh = Math.max(2, Math.ceil((cw * h) / w));
      small.width = cw; small.height = chh;
      const img = sg.createImageData(cw, chh);
      for (let i = 0; i < cw * chh; i++) { const v = rng() * 255; img.data[i * 4] = v; img.data[i * 4 + 1] = v; img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
      sg.putImageData(img, 0, 0);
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
  let _skinNoise = null, _fineNoise = null;
  const skinNoise = () => _skinNoise || (_skinNoise = makeNoise(160, 160, 77, false));
  const fineNoise = () => _fineNoise || (_fineNoise = makeNoise(96, 96, 13, true));

  function sheen(g, x, y, rx, ry, a) {
    const m = Math.max(rx, ry);
    g.save(); g.translate(x, y); g.scale(rx / m, ry / m);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, m);
    gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, m, 0, TAU); g.fill();
    g.restore();
  }

  function inSclera(vx, vy) { return !!(S.scene.sclera && hitCtx.isPointInPath(S.scene.sclera, vx, vy)); }

  function inMask(vx, vy) {
    for (const p of S.scene.parts) if (hitCtx.isPointInPath(p, vx, vy)) return true;
    return false;
  }
  function inNails(vx, vy) {
    for (const p of S.scene.nailParts) if (hitCtx.isPointInPath(p, vx, vy)) return true;
    return false;
  }
  function visibleV(vx, vy, m = 6) { const x = toSX(vx), y = toSY(vy); return x > m && x < W - m && y > m && y < H - m; }

  // --- Fondo y escena base (cacheados en baseLayer) ---
  function drawBackground(g) {
    const tone = sceneTone();
    const theme = byId(THEMES, save.equipped.bg);
    const kind = SCENES[S.sceneId].bg;
    if (kind === 'skin') {
      const gr = g.createRadialGradient(W * 0.5, H * 0.45, Math.min(W, H) * 0.1, W * 0.5, H * 0.5, Math.max(W, H) * 0.8);
      gr.addColorStop(0, tone.base); gr.addColorStop(1, tone.deep);
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      const rng = mulberry32(S.seed + 7);
      g.fillStyle = hexA(tone.pore, 0.28);
      const n = Math.round((W * H) / 90);
      for (let i = 0; i < n; i++) { g.beginPath(); g.arc(rng() * W, rng() * H, (0.4 + rng() * 0.7) * U, 0, TAU); g.fill(); }
      g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.5;
      g.drawImage(skinNoise(), 0, 0, W, H);
      g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.15;
      g.fillStyle = g.createPattern(fineNoise(), 'repeat'); g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    } else if (kind === 'towel') {
      g.fillStyle = theme.towel; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(255,255,255,0.35)';
      for (let y = 0; y < H; y += 26 * U) g.fillRect(0, y, W, 9 * U);
      const rng = mulberry32(S.seed + 3);
      g.fillStyle = 'rgba(0,0,0,0.04)';
      for (let i = 0; i < 1400; i++) g.fillRect(rng() * W, rng() * H, 1.2, 1.2);
    } else {
      const gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, '#dcb98f'); gr.addColorStop(1, '#c49a6c');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(110,70,35,0.18)'; g.lineWidth = 1.5;
      for (let y = 40 * U; y < H; y += 70 * U) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(W * 0.3, y + 6, W * 0.6, y - 6, W, y + 3); g.stroke(); }
    }
    const vig = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
    vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(50,25,15,0.2)');
    g.fillStyle = vig; g.fillRect(0, 0, W, H);
  }

  function drawPores(g, path, tone, count, seed) {
    g.save(); g.clip(path);
    g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.6;
    g.drawImage(skinNoise(), 0, 0, 1000, 1000);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    const rng = mulberry32(seed);
    for (let i = 0; i < 12; i++) {
      const x = rng() * 1000, y = rng() * 1000, r = 40 + rng() * 120;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(215,105,95,0.10)'); gr.addColorStop(1, 'rgba(215,105,95,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < count; i++) {
      const x = rng() * 1000, y = rng() * 1000, r = 1.3 + rng() * 2.2;
      g.fillStyle = hexA(tone.pore, 0.38); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.13)'; g.beginPath(); g.arc(x + r * 0.45, y + r * 0.55, r * 0.75, 0, TAU); g.fill();
    }
    g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.22;
    g.fillStyle = g.createPattern(fineNoise(), 'repeat'); g.fillRect(0, 0, 1000, 1000);
    g.restore();
  }

  function outlineFill(g, parts, fill, line, lw) {
    g.lineJoin = 'round';
    g.strokeStyle = line; g.lineWidth = lw;
    parts.forEach((p) => g.stroke(p));
    g.fillStyle = fill;
    parts.forEach((p) => g.fill(p));
  }

  function drawScene(g) {
    const tone = sceneTone();
    const theme = byId(THEMES, save.equipped.bg);
    const sc = S.scene;
    const seed = S.seed || 1;
    if (S.sceneId === 'nose') {
      const p = sc.parts[0];
      g.save(); g.shadowColor = 'rgba(60,30,20,0.35)'; g.shadowBlur = 40; g.shadowOffsetY = 18;
      const gr = g.createLinearGradient(150, 0, 850, 0);
      gr.addColorStop(0, tone.deep); gr.addColorStop(0.5, tone.base); gr.addColorStop(1, tone.deep);
      g.fillStyle = gr; g.fill(p); g.restore();
      drawPores(g, p, tone, 1800, seed + 11);
      g.save(); g.clip(p);
      const sub = g.createRadialGradient(500, 790, 20, 500, 790, 260);
      sub.addColorStop(0, 'rgba(225,110,100,0.18)'); sub.addColorStop(1, 'rgba(225,110,100,0)');
      g.fillStyle = sub; g.fillRect(200, 560, 600, 400);
      sheen(g, 495, 330, 34, 230, 0.32);
      sheen(g, 485, 730, 85, 62, 0.42);
      sheen(g, 470, 712, 26, 16, 0.6);
      g.strokeStyle = hexA(tone.line, 0.5); g.lineWidth = 6;
      g.beginPath(); g.arc(250, 780, 95, -1.2, 0.9); g.stroke();
      g.beginPath(); g.arc(750, 780, 95, 2.25, 4.35); g.stroke();
      g.restore();
      g.strokeStyle = tone.line; g.lineWidth = 6; g.stroke(p);
      for (const [x, y, a] of [[432, 862, 0.35], [568, 862, -0.35]]) {
        const ng = g.createRadialGradient(x, y - 6, 4, x, y, 52);
        ng.addColorStop(0, '#2a1610'); ng.addColorStop(1, hexA(tone.line, 0.9));
        g.fillStyle = ng; g.beginPath(); g.ellipse(x, y, 50, 24, a, 0, TAU); g.fill();
      }
    } else if (S.sceneId === 'cheek') {
      drawPores(g, sc.parts[0], tone, 2600, seed + 13);
      g.fillStyle = 'rgba(235,120,110,0.12)';
      g.beginPath(); g.ellipse(520, 580, 240, 170, 0, 0, TAU); g.fill();
      sheen(g, 380, 360, 200, 120, 0.22);
      g.strokeStyle = hexA(tone.line, 0.4); g.lineWidth = 8; g.lineCap = 'round';
      g.beginPath(); g.moveTo(870, 640); g.bezierCurveTo(910, 760, 870, 860, 790, 930); g.stroke();
      g.fillStyle = hexA(tone.line, 0.75);
      for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(170 + i * 42, 75 - Math.sin((i / 8) * Math.PI) * 32, 26, 7, -0.2 + i * 0.05, 0, TAU); g.fill(); }
    } else if (S.sceneId === 'hand' || S.sceneId === 'foot' || S.sceneId === 'toe') {
      g.save(); g.shadowColor = 'rgba(40,30,25,0.3)'; g.shadowBlur = 30; g.shadowOffsetY = 14;
      g.fillStyle = tone.base; sc.parts.forEach((p) => g.fill(p)); g.restore();
      outlineFill(g, sc.parts, tone.base, tone.line, 9);
      g.save(); g.clip(sc.mask);
      const shade = g.createLinearGradient(200, 0, 800, 0);
      shade.addColorStop(0, hexA(tone.deep, 0.5)); shade.addColorStop(0.5, 'rgba(255,255,255,0.06)'); shade.addColorStop(1, hexA(tone.deep, 0.5));
      g.fillStyle = shade; g.fillRect(0, 0, 1000, 1000);
      g.restore();
      drawPores(g, sc.mask, tone, 900, seed + 17);
      g.strokeStyle = hexA(tone.line, 0.45); g.lineWidth = 4; g.lineCap = 'round';
      if (S.sceneId === 'hand') {
        [[350, 420], [462, 380], [575, 410], [679, 470]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 22, 1.1 * Math.PI, 1.9 * Math.PI); g.stroke(); });
      } else if (S.sceneId === 'foot') {
        g.beginPath(); g.arc(535, 900, 120, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
      } else {
        for (const y of [600, 630, 662]) { g.beginPath(); g.moveTo(360, y); g.quadraticCurveTo(500, y - 22, 640, y); g.stroke(); }
      }
      g.save(); g.clip(sc.mask);
      sheen(g, 430, 420, 120, 260, 0.16);
      g.restore();
      sc.nailParts.forEach((p, n) => {
        const [x, y, w, h] = sc.nailBoxes[n] || [0, 0, 1000, 1000];
        const ng = g.createLinearGradient(0, y, 0, y + h);
        ng.addColorStop(0, '#fbf3ea'); ng.addColorStop(0.22, '#f7dccf'); ng.addColorStop(1, '#eebfb2');
        g.fillStyle = ng; g.fill(p);
        g.save(); g.clip(p);
        sheen(g, x + w * 0.36, y + h * 0.5, w * 0.14, h * 0.32, 0.55);
        g.fillStyle = 'rgba(255,255,255,0.35)';
        g.beginPath(); g.ellipse(x + w / 2, y + h * 1.02, w * 0.32, h * 0.18, 0, 0, TAU); g.fill();
        g.restore();
        g.strokeStyle = hexA(tone.line, 0.7); g.lineWidth = 4; g.stroke(p);
      });
    } else if (S.sceneId === 'sneaker') {
      g.save(); g.shadowColor = 'rgba(40,25,15,0.35)'; g.shadowBlur = 30; g.shadowOffsetY = 16;
      sc.parts.forEach((p) => { g.fillStyle = '#eef1f5'; g.fill(p); }); g.restore();
      outlineFill(g, [sc.parts[0]], '#eef1f5', '#3c4250', 9);
      outlineFill(g, [sc.parts[1]], '#fafafa', '#3c4250', 9);
      g.save(); g.clip(sc.parts[1]); g.fillStyle = '#d9d2c3'; g.fillRect(100, 760, 840, 50); g.restore();
      g.strokeStyle = theme.dark ? '#7f86d6' : '#e07a6b'; g.lineWidth = 22; g.lineCap = 'round';
      g.beginPath(); g.moveTo(260, 600); g.bezierCurveTo(420, 640, 560, 600, 760, 560); g.stroke();
      g.strokeStyle = '#3c4250'; g.lineWidth = 7;
      for (let i = 0; i < 5; i++) { const x = 470 + i * 52; g.beginPath(); g.moveTo(x, 420 + i * 18); g.lineTo(x + 40, 470 + i * 18); g.stroke(); }
      g.lineWidth = 5; g.beginPath(); g.moveTo(720, 525); g.bezierCurveTo(780, 600, 800, 660, 800, 700); g.stroke();
      g.save(); g.clip(sc.parts[0]);
      g.fillStyle = 'rgba(40,50,70,0.06)';
      for (let y = 360; y < 710; y += 13) for (let x = 120 + ((y / 13) % 2) * 6; x < 910; x += 13) { g.beginPath(); g.arc(x, y, 2.2, 0, TAU); g.fill(); }
      sheen(g, 420, 470, 220, 70, 0.35);
      g.restore();
      g.strokeStyle = 'rgba(60,66,80,0.45)'; g.lineWidth = 3; g.setLineDash([10, 8]);
      g.beginPath(); g.moveTo(160, 676); g.lineTo(895, 676); g.stroke(); g.setLineDash([]);
    } else if (S.sceneId === 'pan') {
      g.save(); g.shadowColor = 'rgba(30,20,10,0.4)'; g.shadowBlur = 40; g.shadowOffsetY = 20;
      const handle = new Path2D(); handle.moveTo(745, 720); handle.lineTo(780, 690); handle.lineTo(975, 885); handle.lineTo(940, 920); handle.closePath();
      g.fillStyle = '#2b2b2f'; g.fill(handle);
      g.fillStyle = '#4a4d55'; g.beginPath(); g.arc(470, 470, 400, 0, TAU); g.fill(); g.restore();
      const gr = g.createRadialGradient(400, 380, 50, 470, 470, 350);
      gr.addColorStop(0, '#4b4f57'); gr.addColorStop(1, '#25272c');
      g.fillStyle = gr; g.fill(sc.parts[0]);
      g.save(); g.clip(sc.parts[0]);
      for (let r = 20; r < 345; r += 6) { g.strokeStyle = r % 12 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.05)'; g.lineWidth = 3; g.beginPath(); g.arc(470, 470, r, 0, TAU); g.stroke(); }
      sheen(g, 360, 330, 170, 90, 0.16);
      g.restore();
      g.strokeStyle = 'rgba(255,255,255,0.15)'; g.lineWidth = 10; g.beginPath(); g.arc(470, 470, 372, 3.6, 5.2); g.stroke();
      g.strokeStyle = '#1b1c20'; g.lineWidth = 6; g.beginPath(); g.arc(470, 470, 400, 0, TAU); g.stroke();
    } else if (S.sceneId === 'ogre') {
      const p = sc.parts[0];
      g.save(); g.shadowColor = 'rgba(30,40,20,0.35)'; g.shadowBlur = 40; g.shadowOffsetY = 16;
      const gr = g.createRadialGradient(500, 420, 80, 500, 520, 640);
      gr.addColorStop(0, tone.base); gr.addColorStop(1, tone.deep);
      g.fillStyle = gr; g.fill(p); g.restore();
      drawPores(g, p, tone, 2600, seed + 21);
      g.save(); g.clip(p);
      g.strokeStyle = hexA(tone.line, 0.35); g.lineWidth = 16; g.lineCap = 'round';
      g.beginPath(); g.moveTo(500, 50); g.bezierCurveTo(488, 380, 512, 660, 500, 970); g.stroke();
      g.lineWidth = 8;
      g.beginPath(); g.arc(300, 300, 170, 0.5, 2.3); g.stroke();
      g.beginPath(); g.arc(700, 300, 170, 0.84, 2.64); g.stroke();
      const rng = mulberry32(seed + 5);
      for (let i = 0; i < 10; i++) {
        const x = 80 + rng() * 840, y = 80 + rng() * 840, r = 8 + rng() * 11;
        const wg = g.createRadialGradient(x - r * 0.35, y - r * 0.35, 1, x, y, r);
        wg.addColorStop(0, '#d2e6b0'); wg.addColorStop(1, tone.line);
        g.fillStyle = wg; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      }
      sheen(g, 360, 260, 260, 150, 0.2);
      g.restore();
      g.strokeStyle = tone.line; g.lineWidth = 7; g.stroke(p);
    } else if (S.sceneId === 'eye') {
      const outer = sc.parts[0], scl = sc.sclera;
      g.save(); g.shadowColor = 'rgba(40,20,20,0.3)'; g.shadowBlur = 30; g.fillStyle = tone.base; g.fill(outer); g.restore();
      drawPores(g, outer, tone, 900, seed + 31);
      g.strokeStyle = hexA(tone.line, 0.55); g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath(); g.moveTo(150, 420); g.bezierCurveTo(330, 245, 670, 245, 850, 420); g.stroke();
      const sg = g.createRadialGradient(500, 480, 60, 500, 500, 360);
      sg.addColorStop(0, '#fffdf9'); sg.addColorStop(0.75, '#f6ece6'); sg.addColorStop(1, '#e8b6ad');
      g.fillStyle = sg; g.fill(scl);
      g.save(); g.clip(scl);
      const rng = mulberry32(seed + 9);
      g.strokeStyle = 'rgba(200,55,55,0.45)'; g.lineWidth = 2.2;
      for (let i = 0; i < 16; i++) {
        const side = rng() < 0.5 ? -1 : 1, x0 = 500 + side * (330 + rng() * 40), y0 = 440 + rng() * 120;
        g.beginPath(); g.moveTo(x0, y0);
        g.bezierCurveTo(x0 - side * 60, y0 + rng() * 40 - 20, x0 - side * 100, y0 + rng() * 60 - 30, x0 - side * (120 + rng() * 60), y0 + rng() * 80 - 40);
        g.stroke();
      }
      const hues = [['#6fbf98', '#1f5e47'], ['#6a9de0', '#1d3f7a'], ['#d39a45', '#6b4214'], ['#a77ae0', '#432477']];
      const hc = hues[Math.floor(rng() * hues.length)];
      const ig = g.createRadialGradient(500, 500, 30, 500, 500, 130);
      ig.addColorStop(0, hc[0]); ig.addColorStop(1, hc[1]);
      g.fillStyle = ig; g.beginPath(); g.arc(500, 500, 128, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 2;
      for (let a = 0; a < TAU; a += 0.12) { g.beginPath(); g.moveTo(500 + Math.cos(a) * 60, 500 + Math.sin(a) * 60); g.lineTo(500 + Math.cos(a + 0.05) * 122, 500 + Math.sin(a + 0.05) * 122); g.stroke(); }
      g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 6; g.beginPath(); g.arc(500, 500, 128, 0, TAU); g.stroke();
      g.fillStyle = '#0d0d10'; g.beginPath(); g.arc(500, 500, 56, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.ellipse(462, 458, 22, 15, -0.5, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.arc(540, 545, 9, 0, TAU); g.fill();
      const ls = g.createLinearGradient(0, 335, 0, 430);
      ls.addColorStop(0, 'rgba(60,30,25,0.35)'); ls.addColorStop(1, 'rgba(60,30,25,0)');
      g.fillStyle = ls; g.fillRect(0, 330, 1000, 110);
      g.restore();
      g.strokeStyle = hexA(tone.line, 0.9); g.lineWidth = 6; g.stroke(scl);
      g.strokeStyle = '#2a1c18'; g.lineWidth = 5;
      for (let i = 1; i < 16; i++) {
        const t = i / 16, x = 175 + 650 * t, y = 500 - 4 * t * (1 - t) * 124;
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (t - 0.5) * 50, y - 40, x + (t - 0.5) * 110, y - 62); g.stroke();
      }
      g.strokeStyle = tone.line; g.lineWidth = 5; g.stroke(outer);
    }
  }

  function buildBase() {
    if (!S || W < 2) return;
    const c = document.createElement('canvas');
    c.width = canvas.width; c.height = canvas.height;
    const g = c.getContext('2d');
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    drawBackground(g);
    g.save(); g.translate(OX, OY); g.scale(K, K);
    drawScene(g);
    g.restore();
    baseLayer = c;
  }

  // ===========================================================================
  // Sesión
  // ===========================================================================
  const GW = 16;   // rejilla de preparación (piel)
  const GC = 80;   // rejilla de suciedad (limpieza)
  let S = null;
  let screen = 'home';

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

  function newSession(sceneId) {
    sceneId = sceneId || chooseRandomScene();
    save.lastScene = sceneId;
    const meta = SCENES[sceneId];
    S = {
      sceneId, engine: meta.engine, scene: buildScene(sceneId), seed: (Math.random() * 1e9) | 0,
      phaseIdx: 0, phase: 'prep', tool: 'brush',
      imps: [], marks: [], scratches: [], gel: [], particles: [], floats: [],
      coins: 0, combo: 0, bestCombo: 0, lastExtract: -10, time: 0, irritation: 0,
      target: null, grab: null, pinch: null, lock: false, blocked: false,
      prepDone: false, mainDone: false, ending: false, calmStart: 1,
      pattern: null, patternErrors: 0, nextOrder: 1, memoUntil: 0, flashUntil: 0,
      extracted: 0, total: 0, curZone: -1,
    };
    baseLayer = null; crustTex = null; crustVis = null;
    showScreen('game');
    resize();
    if (S.engine === 'skin') genSkin(); else genClean();
    genWorms();
    buildTextures();
    if (S.engine === 'skin') S.total = S.imps.length + S.worms.length;
    if (decidePattern()) setupPattern();
    buildBase();
    el.caseChip.textContent = meta.name + (S.rareCase ? ' · caso raro' : '') + ' · ' + diff().name;
    setPhase(0);
  }

  // --- Generación: piel ---
  function genSkin() {
    const lvl = save.level;
    let count = Math.round((Math.min(7 + lvl * 2, 22) + (S.sceneId === 'cheek' ? 2 : 0)) * diff().count);
    if (S.sceneId === 'eye') count = Math.round(count * 0.45);
    count = clamp(count, 5, 28);
    const weights = S.sceneId === 'nose'
      ? [['small', 5], ['white', 1.6], ['large', 1.6 + lvl * 0.15], ['plug', 1 + lvl * 0.2]]
      : S.sceneId === 'ogre'
        ? [['small', 2.5], ['white', 1.5], ['large', 3], ['plug', 2.6]]
        : S.sceneId === 'eye'
          ? [['small', 2], ['white', 4], ['large', 0.4], ['plug', 0.4]]
          : [['small', 3], ['white', 3.2], ['large', 1.2 + lvl * 0.1], ['plug', 0.8 + lvl * 0.2]];
    const big = S.sceneId === 'ogre' ? 1.3 : S.sceneId === 'eye' ? 0.85 : 1;
    const forced = ['small', 'white', 'large', 'plug'];
    let tries = 0;
    while (S.imps.length < count && tries < 4000) {
      tries++;
      const type = S.imps.length < forced.length ? forced[S.imps.length] : pickWeighted(weights);
      const t = TYPES[type];
      const r = rand(t.r[0], t.r[1]) * big;
      const vx = rand(60, 940), vy = rand(S.scene.minY, 940);
      if (!inMask(vx, vy) || !inMask(vx + r * 1.5, vy) || !inMask(vx - r * 1.5, vy)) continue;
      if (S.sceneId === 'eye' && (inSclera(vx, vy) || inSclera(vx, vy + r * 2) || inSclera(vx, vy - r * 2))) continue;
      if (!visibleV(vx, vy, 30)) continue;
      if (S.scene.avoid.some(([ax, ay, ar]) => dist(vx, vy, ax, ay) < ar)) continue;
      if (S.imps.some((o) => dist(vx, vy, o.vx, o.vy) < (r + o.r) * 2.4 + 18)) continue;
      S.imps.push({ type, vx, vy, r, progress: 0, state: 'embedded', red: 0, fade: 0, pull: 0, pullRel: 1, px: 0, py: 0, angle: rand(0, TAU), wob: rand(0, TAU), order: 0, shape: Array.from({ length: 7 }, () => rand(0.8, 1.15)) });
    }
    S.total = S.imps.length;
    S.warm = new Float32Array(GW * GW);
    S.warmMask = new Uint8Array(GW * GW);
    let n = 0;
    for (let gy = 0; gy < GW; gy++) for (let gx = 0; gx < GW; gx++) {
      const vx = (gx + 0.5) * (1000 / GW), vy = (gy + 0.5) * (1000 / GW);
      if (inMask(vx, vy) && visibleV(vx, vy)) { S.warmMask[gy * GW + gx] = 1; n++; }
    }
    S.warmCells = Math.max(1, n);
  }

  // --- Gusanos (casos raros y escenas de fantasía) ---
  function genWorms() {
    S.worms = []; S.wormsOut = 0; S.wormSnaps = 0; S.wgrab = null;
    const d = diff();
    let n = 0;
    if (S.sceneId === 'ogre' || S.sceneId === 'toe') n = 2 + Math.round(d.count * 1.5);
    else if (S.sceneId === 'eye') n = 3 + Math.round(d.count * 1.5);
    else if (['nose', 'cheek', 'hand', 'foot'].includes(S.sceneId) && Math.random() < d.worms) { n = Math.random() < 0.5 ? 1 : 2; S.rareCase = true; }
    let tries = 0;
    while (S.worms.length < n && tries < 3000) {
      tries++;
      const vx = rand(80, 920), vy = rand(S.scene.minY || 80, 920);
      if (S.sceneId === 'eye') { if (!inSclera(vx, vy) || dist(vx, vy, 500, 500) < 155) continue; }
      else if (!inMask(vx, vy)) continue;
      if (!visibleV(vx, vy, 40)) continue;
      if (S.worms.some((w) => dist(vx, vy, w.vx, w.vy) < 130)) continue;
      if (S.imps.some((o) => dist(vx, vy, o.vx, o.vy) < o.r * 2.5 + 45)) continue;
      const big = S.sceneId === 'ogre' ? 1.35 : S.sceneId === 'eye' ? 0.8 : 1;
      const col = S.sceneId === 'ogre' ? ['#dfe08e', '#8c9140'] : S.sceneId === 'eye' ? ['#f6ece6', '#b49a90'] : S.sceneId === 'toe' ? ['#f1d7b8', '#9b7550'] : ['#f0c4b2', '#a5705e'];
      const ang = S.sceneId === 'eye' ? Math.atan2(vy - 500, vx - 500) + rand(-0.5, 0.5) : rand(0, TAU);
      S.worms.push({ vx, vy, ang, r: rand(9, 12) * big, maxLen: rand(120, 170) * big, peekLen: rand(30, 46) * big, cur: 0, hidden: true, timer: rand(1, 3), state: 'in', wob: rand(0, TAU), red: 0, tension: 0, over: 0, prevL: 0, col });
    }
  }
  const wormsLeft = () => (S.worms || []).filter((w) => w.state !== 'done').length;
  function wormTip(w) { const L = w.cur * K; return [toSX(w.vx) + Math.cos(w.ang) * L, toSY(w.vy) + Math.sin(w.ang) * L]; }
  function findWorm(x, y) {
    let best = null, bd = Infinity;
    for (const w of S.worms || []) {
      if (w.state === 'done' || w.cur < w.peekLen * 0.4) continue;
      const [tx, ty] = wormTip(w);
      const d = Math.min(dist(x, y, tx, ty), dist(x, y, (tx + toSX(w.vx)) / 2, (ty + toSY(w.vy)) / 2));
      if (d < w.r * K * 3 + 22 && d < bd) { bd = d; best = w; }
    }
    return best;
  }

  // --- Generación: limpieza (capas aleatorias sobre una rejilla) ---
  function genClean() {
    const pal = DIRT[S.sceneId];
    const N = GC * GC, cv = 1000 / GC;
    S.dirt = { dust: new Float32Array(N), mud: new Float32Array(N), crust: new Float32Array(N), stain: new Float32Array(N), foam: new Float32Array(N), shine: new Float32Array(N) };
    S.cmask = new Uint8Array(N);
    S.grain = new Float32Array(N);
    S.nailCell = new Uint8Array(N);
    const cells = [];
    for (let gy = 0; gy < GC; gy++) for (let gx = 0; gx < GC; gx++) {
      const i = gy * GC + gx, vx = (gx + 0.5) * cv, vy = (gy + 0.5) * cv;
      S.grain[i] = 0.7 + Math.random() * 0.6;
      if (inMask(vx, vy) && visibleV(vx, vy, 3)) {
        S.cmask[i] = 1; cells.push(i);
        if (inNails(vx, vy)) S.nailCell[i] = 1;
      }
    }
    S.maskCount = Math.max(1, cells.length);
    const scale = (1 + Math.min(save.level - 1, 8) * 0.12) * diff().count;
    ['dust', 'mud', 'crust', 'stain'].forEach((layer, li) => {
      const blobs = Math.round(pal.counts[li] * scale);
      for (let b = 0; b < blobs; b++) {
        const c = cells[Math.floor(Math.random() * cells.length)];
        const bx = (c % GC) + 0.5, by = Math.floor(c / GC) + 0.5;
        const R = layer === 'crust' ? rand(3, 6.5) : layer === 'dust' ? rand(7, 14) : rand(5, 10);
        const amp = layer === 'crust' ? rand(0.8, 1) : rand(0.6, 1);
        const sub = layer === 'crust' ? 3 : 2;
        for (let s = 0; s < sub; s++) {
          const ox = bx + rand(-R * 0.6, R * 0.6), oy = by + rand(-R * 0.6, R * 0.6), rr = R * rand(0.6, 1);
          for (let gy = Math.max(0, Math.floor(oy - rr)); gy <= Math.min(GC - 1, Math.ceil(oy + rr)); gy++) {
            for (let gx = Math.max(0, Math.floor(ox - rr)); gx <= Math.min(GC - 1, Math.ceil(ox + rr)); gx++) {
              const i = gy * GC + gx;
              if (!S.cmask[i]) continue;
              const d = Math.hypot(gx + 0.5 - ox, gy + 0.5 - oy) / rr;
              if (d > 1) continue;
              const f = layer === 'crust' ? (d < 0.75 ? 1 : (1 - d) / 0.25) : 1 - d * d;
              S.dirt[layer][i] = Math.min(1, S.dirt[layer][i] + amp * f * (0.75 + Math.random() * 0.5));
            }
          }
        }
      }
    });
    for (let i = 0; i < N; i++) if (S.nailCell[i]) S.dirt.mud[i] = Math.min(1, S.dirt.mud[i] + rand(0.55, 0.95));
    S.initDirt = Math.max(0.001, sumDirt());
    S.initCrust = Math.max(0.001, sumLayer('crust'));
    S.crustInit = Float32Array.from(S.dirt.crust);
    S.lastStep = 0;
    let minX = GC, maxX = 0;
    for (const i of cells) { const gx = i % GC; minX = Math.min(minX, gx); maxX = Math.max(maxX, gx); }
    S.zone = new Uint8Array(N);
    const span = Math.max(1, maxX - minX + 1);
    for (const i of cells) S.zone[i] = Math.min(2, Math.floor(((i % GC) - minX) / (span / 3)));
    S.zoneMid = [0, 1, 2].map((z) => (minX + (span * (z + 0.5)) / 3) * cv);
    S.zoneHalf = (span / 6) * cv;
    S.dirtCanvas = document.createElement('canvas'); S.dirtCanvas.width = GC; S.dirtCanvas.height = GC;
    S.dirtCtx = S.dirtCanvas.getContext('2d'); S.dirtImg = S.dirtCtx.createImageData(GC, GC);
    S.crustCanvas = document.createElement('canvas'); S.crustCanvas.width = GC; S.crustCanvas.height = GC;
    S.crustCtx = S.crustCanvas.getContext('2d'); S.crustImg = S.crustCtx.createImageData(GC, GC);
    S.dirtDirty = true;
    S.total = 1;
  }

  function sumLayer(name) { const a = S.dirt[name]; let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
  function sumDirt() { return sumLayer('dust') + sumLayer('mud') + sumLayer('crust') + sumLayer('stain'); }

  // Textura de costras (escamas) cacheada a resolución de pantalla
  let crustTex = null, crustVis = null;
  function tintTex(noise, w, h, col, contrast) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = col; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'overlay'; g.globalAlpha = contrast;
    g.drawImage(noise, 0, 0, w, h);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    return c;
  }
  function speckle(c, n, rmin, rmax, cols, seed) {
    const g = c.getContext('2d'), rng = mulberry32(seed);
    for (let i = 0; i < n; i++) {
      g.fillStyle = cols[Math.floor(rng() * cols.length)];
      g.beginPath(); g.arc(rng() * c.width, rng() * c.height, rmin + rng() * (rmax - rmin), 0, TAU); g.fill();
    }
  }
  function foamTexture(w, h, cd, seed) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), rng = mulberry32(seed);
    g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(0, 0, w, h);
    const n = Math.round((w * h) / (70 * cd * cd));
    for (let i = 0; i < n; i++) {
      const x = rng() * w, y = rng() * h, r = (1.5 + rng() * rng() * 7) * cd;
      g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(175,195,215,0.85)'; g.lineWidth = 0.8 * cd; g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.arc(x - r * 0.35, y - r * 0.35, r * 0.25, 0, TAU); g.fill();
    }
    return c;
  }
  function shineTexture(w, h, cd) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.save(); g.translate(w / 2, h / 2); g.rotate(-0.6);
    const D = Math.hypot(w, h);
    for (let x = -D; x < D; x += 70 * cd) {
      const gr = g.createLinearGradient(x, 0, x + 36 * cd, 0);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(x, -D, 36 * cd, D * 2);
    }
    g.restore();
    return c;
  }
  function buildTextures() {
    if (!S || W < 2) return;
    const cd = Math.min(DPR, 1.5), w = Math.round(W * cd), h = Math.round(H * cd);
    S.cd = cd;
    S.tex = { foam: foamTexture(w, h, cd, S.seed + 4), shine: shineTexture(w, h, cd) };
    S.scratch = document.createElement('canvas'); S.scratch.width = w; S.scratch.height = h;
    if (S.engine !== 'clean') return;
    const pal = DIRT[S.sceneId];
    const noise = makeNoise(w, h, S.seed + 3, true);
    S.tex.stain = tintTex(noise, w, h, pal.stain, 0.55);
    S.tex.mud = tintTex(noise, w, h, pal.mud, 0.9);
    speckle(S.tex.mud, Math.round((w * h) / 110), 0.5 * cd, 2 * cd, ['rgba(0,0,0,0.28)', 'rgba(255,255,255,0.08)', 'rgba(40,25,10,0.3)'], S.seed + 5);
    S.tex.dust = tintTex(noise, w, h, pal.dust, 0.7);
    speckle(S.tex.dust, Math.round((w * h) / 55), 0.4 * cd, 1.4 * cd, ['rgba(255,255,255,0.35)', 'rgba(0,0,0,0.18)'], S.seed + 6);
    const ct = document.createElement('canvas'); ct.width = w; ct.height = h;
    const g = ct.getContext('2d');
    g.setTransform(cd * K, 0, 0, cd * K, cd * OX, cd * OY);
    const rng = mulberry32(S.seed + 99), cv = 1000 / GC, init = S.crustInit;
    for (let i = 0; i < init.length; i++) {
      if (init[i] < 0.12) continue;
      const cx = ((i % GC) + 0.5) * cv, cy = (Math.floor(i / GC) + 0.5) * cv;
      for (let f = 0, fl = 1 + (rng() < 0.6 ? 1 : 0); f < fl; f++) {
        const x = cx + (rng() - 0.5) * cv, y = cy + (rng() - 0.5) * cv, r = cv * (0.7 + rng() * 0.9);
        g.beginPath();
        for (let k = 0; k < 7; k++) {
          const a = (k / 7) * TAU + rng() * 0.5, rr = r * (0.55 + rng() * 0.55);
          if (k) g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
        }
        g.closePath();
        const base = pal.crust[Math.floor(rng() * pal.crust.length)];
        const fg = g.createLinearGradient(x - r, y - r, x + r, y + r);
        fg.addColorStop(0, base); fg.addColorStop(1, hexA(base, 0.85));
        g.fillStyle = fg; g.fill();
        g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1.4; g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.22)';
        g.beginPath(); g.arc(x - r * 0.25, y - r * 0.3, r * 0.22, 0, TAU); g.fill();
      }
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.35; g.drawImage(noise, 0, 0);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    S.tex.crust = ct;
    S.comp = document.createElement('canvas'); S.comp.width = w; S.comp.height = h;
    S.compDirty = true;
  }
  const buildCrustTex = buildTextures;

  // --- Retos de patrón (solo en algunas partidas) ---
  function setupPattern() {
    if (S.engine === 'skin') {
      const N = Math.min(4 + Math.floor(save.level / 3), 6, S.imps.length);
      const pool = [...S.imps].sort(() => Math.random() - 0.5).slice(0, N);
      pool.forEach((imp, i) => { imp.order = i + 1; });
      S.pattern = { type: Math.random() < 0.5 ? 'sequence' : 'memory', N };
    } else {
      S.pattern = { type: Math.random() < 0.55 ? 'zones' : 'crustFirst', N: 3 };
    }
  }
  function patternLabel() {
    const p = S.pattern;
    if (p.type === 'sequence') return `Reto: extrae en orden del 1 al ${p.N}`;
    if (p.type === 'memory') return `Reto de memoria: recuerda el orden 1 a ${p.N}`;
    if (p.type === 'zones') return 'Reto: limpia por zonas en orden 1, 2, 3';
    return 'Regla: primero todas las costras, luego el cepillo';
  }

  // ===========================================================================
  // Fases
  // ===========================================================================
  const phaseDef = () => ENGINES[S.engine][S.phaseIdx];
  function phaseTools() {
    const t = phaseDef().tools.slice();
    if (S.phase === 'main' && S.worms && S.worms.length && !t.includes('tweezer')) t.push('tweezer');
    return t;
  }

  function setPhase(idx) {
    S.phaseIdx = idx;
    const def = phaseDef();
    S.phase = def.id;
    S.tool = def.tools[0];
    S.lock = P.down;
    S.target = S.grab = S.pinch = null;
    if (S.phase === 'finish' && S.engine === 'skin') {
      for (const i of S.imps) if (i.state === 'extracted') i.red = Math.max(i.red, 0.45);
      S.calmStart = Math.max(0.01, totalRed());
    }
    if (S.phase === 'main') {
      S.mainStart = S.time;
      if (S.worms && S.worms.length) {
        S.worms.forEach((w) => { w.hidden = false; w.timer = rand(2, 4); });
        toast(S.rareCase ? '¡Caso raro! Algo se mueve: usa la pinza despacio' : 'Hay gusanos: sácalos con la pinza, despacio');
        if (S.rareCase) setTimeout(() => showCatMini('shock'), 600);
      }
    }
    renderBoostBar();
    if (S.phase === 'main' && S.pattern && S.pattern.type === 'memory') {
      S.memoUntil = S.time + 3.5;
      toast('Memoriza el orden de los números');
    }
    const steps = document.querySelectorAll('.phase-steps span');
    ENGINES[S.engine].forEach((p, i) => {
      steps[i].textContent = `${i + 1}. ${p.name}`;
      steps[i].classList.toggle('active', i === idx);
      steps[i].classList.toggle('done', i < idx);
    });
    el.hint.textContent = S.sceneId === 'pan' && S.phase === 'finish' ? 'Pasa el pulidor por toda la sartén hasta que brille como nueva.' : def.hint;
    el.next.textContent = def.next;
    const showPattern = !!S.pattern && S.phase === 'main';
    el.pattern.classList.toggle('hidden', !showPattern);
    if (showPattern) el.pattern.textContent = patternLabel();
    renderTools();
    lastProg = -1;
  }

  function renderTools() {
    el.tools.innerHTML = '';
    if (!S) return;
    phaseTools().forEach((id, n) => {
      const b = document.createElement('button');
      b.className = 'tool-btn' + (S.tool === id ? ' active' : '');
      b.type = 'button';
      b.setAttribute('aria-label', TOOL_INFO[id].name);
      b.innerHTML = `${ICONS[id]}<span>${TOOL_INFO[id].name}</span><kbd>${n + 1}</kbd>`;
      b.addEventListener('click', () => selectTool(id));
      el.tools.appendChild(b);
    });
  }

  function selectTool(id) {
    if (!S || !phaseTools().includes(id) || S.tool === id) return;
    S.tool = id;
    S.target = S.grab = S.pinch = null;
    S.lock = P.down;
    AudioFX.unlock(); AudioFX.click();
    renderTools();
  }

  function warmCoverage() {
    let n = 0;
    for (let i = 0; i < S.warm.length; i++) if (S.warmMask[i] && S.warm[i] >= 0.95) n++;
    return n / S.warmCells;
  }
  function warmAt(vx, vy) {
    const gx = clamp(Math.floor(vx / (1000 / GW)), 0, GW - 1), gy = clamp(Math.floor(vy / (1000 / GW)), 0, GW - 1);
    return S.warm[gy * GW + gx];
  }
  function foamCoverage() { let n = 0; const f = S.dirt.foam; for (let i = 0; i < f.length; i++) if (S.cmask[i] && f[i] >= 0.6) n++; return n / S.maskCount; }
  function shineCoverage() { let n = 0; const f = S.dirt.shine; for (let i = 0; i < f.length; i++) if (S.cmask[i] && f[i] >= 0.9) n++; return n / S.maskCount; }
  function cleanCompletion() { return clamp(1 - sumDirt() / S.initDirt, 0, 1); }
  function totalRed() { let s = 0; for (const i of S.imps) s += i.red; for (const m of S.marks) s += m.red; for (const w of S.worms || []) s += w.red; return s; }
  function maxRed() { let m = 0; for (const i of S.imps) m = Math.max(m, i.red); for (const k of S.marks) m = Math.max(m, k.red); for (const w of S.worms || []) m = Math.max(m, w.red); return m; }

  const hitRadius = (i) => i.r * K * 2.6 + 18;
  const impScreen = (i) => [toSX(i.vx), toSY(i.vy)];
  function findImp(x, y, filter) {
    let best = null, bd = Infinity;
    for (const i of S.imps) {
      if (!filter(i)) continue;
      const [sx, sy] = impScreen(i);
      const d = dist(x, y, sx, sy);
      if (d < hitRadius(i) && d < bd) { bd = d; best = i; }
    }
    return best;
  }

  // ===========================================================================
  // Entrada: Pointer Events (táctil, trackpad, ratón)
  // ===========================================================================
  const P = { x: 0, y: 0, lx: 0, ly: 0, down: false, id: null, hover: false, type: 'mouse' };
  function localPos(e) { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }

  canvas.addEventListener('pointerdown', (e) => {
    AudioFX.unlock();
    if (P.id !== null) return;
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* opcional */ }
    P.id = e.pointerId; P.type = e.pointerType;
    [P.x, P.y] = localPos(e);
    P.lx = P.x; P.ly = P.y;
    P.down = true; P.hover = true;
    onPointerDown();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (P.id !== null && e.pointerId !== P.id) return;
    [P.x, P.y] = localPos(e);
    P.type = e.pointerType; P.hover = true;
  });
  function endPointer(e) {
    if (e.pointerId !== P.id) return;
    P.down = false; P.id = null;
    if (e.pointerType !== 'mouse') P.hover = false;
    onPointerUp();
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !P.down) P.hover = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  function patternReject(msg) {
    S.patternErrors++;
    S.combo = 0;
    S.flashUntil = S.time + 1.2;
    AudioFX.wrong(); haptic(20);
    toast(msg);
  }

  function onPointerDown() {
    if (!S || S.ending || S.phase === 'done') return;
    S.lock = false; S.blocked = false; S.ruleHitPress = false;
    if (S.phase === 'main' && S.tool === 'tweezer') {
      const wm = findWorm(P.x, P.y);
      if (wm) { S.wgrab = wm; wm.prevL = wm.cur; wm.over = 0; AudioFX.snap(); haptic(8); return; }
    }
    if (S.engine !== 'skin' || S.phase !== 'main') return;
    if (S.time < S.memoUntil) { S.blocked = true; toast('Espera: memoriza el orden'); return; }
    if (S.tool === 'loop') {
      const t = findImp(P.x, P.y, (i) => i.state !== 'extracted');
      if (t && S.pattern && t.order && t.order !== S.nextOrder && t.state === 'embedded') {
        S.blocked = true; t.red = Math.min(1, t.red + 0.12);
        patternReject(`Sigue el orden: ahora va el ${S.nextOrder}`);
        return;
      }
      S.target = t;
      if (t && t.state === 'embedded') AudioFX.squelch();
    } else if (S.tool === 'tweezer') {
      const imp = findImp(P.x, P.y, (i) => i.state !== 'extracted');
      if (imp && imp.state === 'exposed') {
        S.grab = imp; imp.pullRel = 1; AudioFX.snap(); haptic(8);
      } else if (imp) {
        S.pinch = imp;
        toast(imp.type === 'plug' ? 'Primero ábrelo con el lazo' : 'Este se extrae con el lazo');
      }
    }
  }

  function onPointerUp() {
    if (!S) return;
    S.lock = false; S.blocked = false;
    if (S.wgrab) {
      if (S.wgrab.cur > S.wgrab.peekLen * 1.6) toast('Se escapó: tira firme pero despacio');
      S.wgrab = null;
    }
    if (S.grab && S.grab.state === 'exposed') {
      S.grab.pullRel = Math.max(0.01, S.grab.pull);
      if (S.grab.pull > 0.15) { AudioFX.snap(); toast('Se soltó: tira hasta el final sin levantar'); }
    }
    S.target = S.grab = S.pinch = null;
  }

  // ===========================================================================
  // Lógica de piel
  // ===========================================================================
  function careHit(amount) {
    if (S.time < (S.glovesUntil || 0)) return;
    S.irritation += amount * diff().care;
    S.combo = 0;
    save.stats.careStreak = 0;
  }

  function pressMark(dt) {
    const vx = toVX(P.x), vy = toVY(P.y);
    let m = S.marks.find((k) => dist(toSX(k.vx), toSY(k.vy), P.x, P.y) < 14 * U);
    if (!m) { m = { vx, vy, red: 0 }; S.marks.push(m); }
    m.red = Math.min(0.8, m.red + dt * 0.5);
    careHit(dt * 0.05);
    toast('Ahí no hay impureza: evita presionar piel sana');
  }

  function extract(i, pulled) {
    i.state = 'extracted'; i.progress = 1; i.red = Math.max(i.red, 0.5);
    S.extracted++;
    S.combo = S.time - S.lastExtract < 2.5 ? S.combo + 1 : 0;
    S.lastExtract = S.time;
    S.bestCombo = Math.max(S.bestCombo, S.combo + 1);
    save.stats.careStreak++;
    save.stats.bestCareStreak = Math.max(save.stats.bestCareStreak, save.stats.careStreak);
    if (S.pattern && i.order === S.nextOrder) {
      S.nextOrder++;
      if (S.nextOrder > S.pattern.N) toast('Secuencia completa');
    }
    const gain = Math.round(TYPES[i.type].coins * (1 + S.combo * 0.15));
    S.coins += gain;
    const [x, y] = impScreen(i), r = i.r * K;
    const fleck = i.type === 'white' ? '#f6eedd' : i.type === 'plug' ? '#e3d3a5' : '#3a2e26';
    for (let k = 0; k < 10; k++) {
      const a = rand(0, TAU), sp = rand(30, 120) * U;
      S.particles.push({ kind: 'fleck', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40 * U, life: rand(0.4, 0.8), max: 0.8, size: rand(0.8, 2) * U, color: fleck });
    }
    if (pulled) {
      const a = Math.atan2(i.py - y, i.px - x);
      S.particles.push({ kind: 'strand', x: i.px, y: i.py, vx: Math.cos(a) * 140 * U, vy: Math.sin(a) * 140 * U - 90 * U, ang: a + Math.PI, va: rand(-4, 4), len: r * 3.6, w: r * 0.85, base: '#efe2b8', tip: '#b99f66', life: 1.1, max: 1.1 });
    } else if (i.type === 'large') {
      S.particles.push({ kind: 'strand', x: x + Math.cos(i.angle) * r * 1.5, y: y + Math.sin(i.angle) * r * 1.5, vx: Math.cos(i.angle) * 120 * U, vy: -160 * U, ang: i.angle, va: rand(-5, 5), len: r * 3.2, w: r * 0.9, base: '#efe3bd', tip: '#2a2019', life: 1.1, max: 1.1 });
    } else {
      S.particles.push({ kind: 'blob', x, y, vx: rand(-40, 40) * U, vy: -150 * U, life: 0.9, max: 0.9, size: r * 0.9, color: i.type === 'white' ? '#f8f1e2' : '#2f241e' });
    }
    AudioFX.pop(i.type === 'small' ? 0.8 : i.type === 'white' ? 1 : 1.4);
    AudioFX.coin();
    haptic(15);
    S.floats.push({ x, y: y - r * 2, text: '+' + gain, life: 1 });
    if (S.combo > 0) showCombo(S.combo + 1);
    if (S.combo + 1 >= 5 && !S.comboCat) { S.comboCat = true; showCatMini('shock'); }
    if (i.type === 'plug') { track('plugs'); if (!S.plugCat && i.r > 28) { S.plugCat = true; showCatMini('ohhh'); } }
    else if (i.type === 'small' || i.type === 'large') track('blackheads');
    track('combo', S.combo + 1);
    if (S.target === i) S.target = null;
    checkSkinDone();
  }

  function snapWorm(w) {
    careHit(0.06);
    w.red = Math.min(1, w.red + 0.5);
    S.wormSnaps++;
    const [hx, hy] = [toSX(w.vx), toSY(w.vy)];
    S.particles.push({ kind: 'wormfly', x: P.x, y: P.y, vx: rand(-60, 60) * U, vy: -120 * U, ang: Math.atan2(P.y - hy, P.x - hx), va: rand(-6, 6), len: w.cur * K * 0.5, w: w.r * K * 1.4, col: w.col, life: 1, max: 1 });
    w.cur = 0; w.hidden = true; w.timer = 1.6; S.wgrab = null;
    AudioFX.snap(); AudioFX.wrong(); haptic(30);
    toast('¡Se rompió! Tira más despacio');
  }

  function extractWorm(w) {
    w.state = 'done'; w.red = Math.max(w.red, 0.5);
    S.wgrab = null; S.wormsOut++;
    if (S.engine === 'skin') S.extracted++;
    S.combo = S.time - S.lastExtract < 3 ? S.combo + 1 : 0;
    S.lastExtract = S.time;
    S.bestCombo = Math.max(S.bestCombo, S.combo + 1);
    const gain = Math.round(14 * (1 + S.combo * 0.15));
    S.coins += gain;
    const hx = toSX(w.vx), hy = toSY(w.vy);
    S.particles.push({ kind: 'wormfly', x: P.x, y: P.y, vx: rand(-80, 80) * U, vy: -200 * U, ang: Math.atan2(P.y - hy, P.x - hx), va: rand(-5, 5), len: w.maxLen * K * 0.8, w: w.r * K * 1.4, col: w.col, life: 1.3, max: 1.3 });
    AudioFX.pop(1.6); AudioFX.squelch(); AudioFX.coin(); haptic(20);
    S.floats.push({ x: P.x, y: P.y - 20 * U, text: '+' + gain, life: 1 });
    if (S.combo > 0) showCombo(S.combo + 1);
    track('worms');
    track('combo', S.combo + 1);
    if (!S.wormCat) { S.wormCat = true; showCatMini('ohhh'); }
    if (S.engine === 'skin') checkSkinDone();
  }

  function updateWorms(dt, active, voices) {
    if (!S.worms || !S.worms.length) return;
    const d = diff();
    const gloves = S.time < (S.glovesUntil || 0);
    for (const w of S.worms) {
      if (w.state === 'done') continue;
      if (S.wgrab === w && active) {
        const L = dist(P.x, P.y, toSX(w.vx), toSY(w.vy)) / K;
        const sp = (L - w.prevL) / Math.max(dt, 1e-3);
        w.prevL = L;
        w.tension = clamp(sp / d.snap, 0, 1.5);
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
        if (S.phase === 'main' && d.hide) {
          w.timer -= dt;
          if (w.timer <= 0) { w.hidden = !w.hidden; w.timer = w.hidden ? rand(0.8, 1.6) : rand(3, 6); }
        } else if (S.phase === 'main') w.hidden = false;
        if (S.phase === 'prep') w.hidden = true;
        const target = w.hidden ? 0 : w.peekLen;
        w.cur += (target - w.cur) * Math.min(1, dt * (w.cur > target ? 5 : 2.5));
      }
    }
  }

  function checkSkinDone() {
    if (S.extracted === S.total && !S.mainDone) {
      S.mainDone = true;
      AudioFX.chime();
      toast('Extracción completa');
      showCatMini('ohhh');
      setTimeout(() => { if (S && S.phase === 'main') setPhase(2); }, 900);
    }
  }

  function addGel() {
    const last = S.gel[S.gel.length - 1];
    if (!last || dist(last.x, last.y, P.x, P.y) > 6 * U) S.gel.push({ x: P.x, y: P.y, life: 1 });
  }
  function spawnBubbles(rate) {
    if (Math.random() < rate * 0.05) {
      S.particles.push({ kind: 'bubble', x: P.x + rand(-26, 26) * U, y: P.y + rand(-20, 20) * U, vx: rand(-8, 8) * U, vy: -rand(10, 30) * U, life: rand(0.6, 1.2), max: 1.2, size: rand(2.5, 6) * U, noGrav: true });
    }
  }

  function updateSkin(dt, active, speed, movedX, movedY, voices) {
    const up = save.upgrades;
    if (S.phase === 'prep' && active && S.tool === 'brush') {
      const R = 46 * U, cell = (1000 / GW) * K, rate = 2.4 * (1 + 0.15 * up.brush);
      const moveF = 0.5 + Math.min(speed / 600, 1);
      for (let gy = 0; gy < GW; gy++) for (let gx = 0; gx < GW; gx++) {
        const idx = gy * GW + gx;
        if (!S.warmMask[idx]) continue;
        const d = dist(toSX((gx + 0.5) * (1000 / GW)), toSY((gy + 0.5) * (1000 / GW)), P.x, P.y), reach = R + cell * 0.5;
        if (d < reach) S.warm[idx] = Math.min(1, S.warm[idx] + dt * rate * moveF * (0.4 + (1 - d / reach)));
      }
      spawnBubbles(dt * 25);
      voices.brush = 0.12 + Math.min(speed / 1500, 0.22);
      voices.brushF = 1500 + Math.min(speed, 1200);
      if (Math.random() < dt * 6) AudioFX.fizz();
      if (!S.prepDone && warmCoverage() >= 1) {
        S.prepDone = true; AudioFX.chime(); toast('Piel limpia: poros abiertos');
        setTimeout(() => { if (S && S.phase === 'prep') setPhase(1); }, 700);
      }
    }

    if (S.phase === 'main') {
      if (active && !S.blocked && S.tool === 'loop' && S.time >= S.memoUntil) {
        const t = S.target;
        if (t && (t.state === 'extracted' || dist(P.x, P.y, toSX(t.vx), toSY(t.vy)) > hitRadius(t) * 1.6)) S.target = null;
        const tg = S.target;
        if (tg && tg.state === 'embedded') {
          const ty = TYPES[tg.type];
          const mult = (0.55 + 0.65 * warmAt(tg.vx, tg.vy)) * (1 + 0.12 * up.loop);
          tg.progress = Math.min(1, tg.progress + (dt / (ty.work * diff().work)) * mult);
          tg.red = Math.min(1, tg.red + dt * 0.16);
          voices.press = 0.2 + 0.25 * tg.progress;
          voices.pressF = 300 + 700 * tg.progress;
          if (Math.random() < dt * (3 + 10 * tg.progress)) AudioFX.crackle();
          if (tg.progress >= 1) {
            if (tg.type === 'plug') {
              tg.state = 'exposed'; S.target = null;
              AudioFX.squelch(); haptic(12);
              toast('Tapón expuesto: termínalo con la pinza');
            } else extract(tg, false);
          }
        } else if (tg && tg.state === 'exposed') {
          tg.red = Math.min(1, tg.red + dt * 0.35);
          careHit(dt * 0.04);
          toast('Cambia a la pinza para sacarlo');
        } else if (!tg) pressMark(dt);
      }
      if (active && S.tool === 'tweezer') {
        const g = S.grab;
        if (g && g.state === 'exposed') {
          const need = TYPES.plug.pull * U * (1 - 0.1 * up.tweezer);
          g.px = P.x; g.py = P.y;
          g.pull = clamp(dist(P.x, P.y, toSX(g.vx), toSY(g.vy)) / need, 0, 1);
          voices.stretch = 0.07 + 0.18 * g.pull;
          voices.stretchF = 160 + 520 * g.pull;
          if (Math.random() < dt * 10 * g.pull) AudioFX.crackle();
          if (g.pull >= 1) { S.grab = null; extract(g, true); }
        } else if (S.pinch) {
          S.pinch.red = Math.min(1, S.pinch.red + dt * 0.3);
          careHit(dt * 0.03);
        }
      }
      for (const i of S.imps) {
        if (i.state === 'embedded' && !(S.target === i && P.down)) i.progress = Math.max(0, i.progress - dt * 0.12);
        if (S.grab !== i && i.pull > 0) i.pull = Math.max(0, i.pull - dt * 3.5);
        if (i.state === 'extracted') i.fade = Math.min(1, i.fade + dt * 1.5);
        i.red = Math.max(0, i.red - dt * 0.006);
      }
    }

    if (S.phase === 'finish' && !S.ending) {
      if (active && S.tool === 'calm') {
        const R = 52 * U;
        const rate = 0.9 * (1 + 0.15 * up.calm) * (0.45 + Math.min(speed / 600, 1));
        const soothe = (o) => {
          const d = dist(toSX(o.vx), toSY(o.vy), P.x, P.y);
          if (d < R) o.red = Math.max(0, o.red - dt * rate * (1 - (d / R) * 0.6));
        };
        S.imps.forEach(soothe); S.marks.forEach(soothe); (S.worms || []).forEach(soothe);
        addGel();
        voices.wash = 0.12 + Math.min(speed / 1200, 0.3);
        if (Math.hypot(movedX, movedY) > 0.5 && Math.random() < dt * 4) AudioFX.burst('lowpass', 500, 1, 0.05, 0.2);
      }
      if (maxRed() < 0.1) { S.ending = true; toast('Piel calmada y sana'); setTimeout(finishSession, 600); }
    }
  }

  // ===========================================================================
  // Lógica de limpieza
  // ===========================================================================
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
    const R = (tool === 'scraper' ? 30 : tool === 'calm' ? 50 : 44) * U;
    const rv = R / K, vx = toVX(P.x), vy = toVY(P.y), cv = 1000 / GC;
    const d = S.dirt;
    const zoneNow = S.phase === 'main' ? S.curZone : -1;
    const crustLeft = S.phase === 'main' && S.pattern && S.pattern.type === 'crustFirst' && sumLayer('crust') > S.initCrust * 0.02;
    let removed = 0, touchedDirt = 0, cells = 0, blockedZone = false, blockedRule = false;
    const dw = 1.2 / diff().work;
    const bm = (1 + 0.15 * up.brush) * dw, sm = (1 + 0.15 * up.scraper) * dw, cm = 1 + 0.15 * up.calm;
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
        if (zoneNow >= 0 && zoneNow < 3 && S.zone[i] !== zoneNow && tool !== 'calm') { blockedZone = true; continue; }
        const before = d.dust[i] + d.mud[i] + d.crust[i] + d.stain[i];
        if (before > 0.05) touchedDirt++;
        if (tool === 'brush') {
          if (S.phase === 'prep') {
            d.foam[i] = Math.min(1, d.foam[i] + dt * 2.6 * f * moveF * bm);
            d.dust[i] -= dt * 0.5 * f * moveF;
          } else if (crustLeft) {
            blockedRule = true;
          } else {
            const foamy = d.foam[i] > 0.3;
            d.dust[i] -= dt * 2.6 * f * moveF * bm;
            if (d.crust[i] < 0.15) {
              d.mud[i] -= dt * (foamy ? 1.6 : 0.8) * f * moveF * bm;
              d.stain[i] -= dt * (foamy ? 0.9 : 0.12) * f * moveF * bm;
            }
            d.foam[i] = Math.min(1, d.foam[i] + dt * 0.6 * f * moveF);
          }
        } else if (tool === 'scraper') {
          d.crust[i] -= dt * 3.4 * f * moveF * sm;
          d.mud[i] -= dt * 0.6 * f * moveF * sm;
          d.stain[i] -= dt * 0.2 * f * moveF;
          d.dust[i] -= dt * 0.5 * f * moveF;
        } else if (tool === 'calm') {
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
    S.dirtDirty = true;
    return { removed, touchedDirt, cells, blockedZone, blockedRule };
  }

  function updateClean(dt, active, speed, voices) {
    const moveF = Math.min(speed / 450, 1.4);
    const pal = DIRT[S.sceneId];
    if (S.phase === 'main') S.curZone = currentZone();

    if (active && !S.ending && S.tool !== 'tweezer') {
      const res = cleanApply(S.tool, dt, S.phase === 'prep' || S.tool === 'calm' ? 0.4 + moveF : moveF);
      if (S.tool === 'brush') {
        if (moveF > 0.05) {
          spawnBubbles(dt * 40);
          voices.brush = 0.1 + Math.min(speed / 1400, 0.25);
          voices.brushF = (save.equipped.brush === 'br-electric' ? 2600 : 1500) + Math.min(speed, 1000);
          if (Math.random() < dt * 8) AudioFX.fizz();
        }
        if (res.removed > 0.02 && Math.random() < 0.4) {
          S.particles.push({ kind: 'fleck', x: P.x + rand(-20, 20) * U, y: P.y + rand(-12, 12) * U, vx: rand(-60, 60) * U, vy: rand(-80, -20) * U, life: 0.6, max: 0.6, size: rand(1, 2.4) * U, color: pal.dust });
        }
      } else if (S.tool === 'scraper') {
        if (moveF > 0.05) {
          voices.scrape = 0.05 + Math.min(res.removed * 2, 0.3);
          voices.scrapeF = 2600 + Math.min(speed * 1.5, 2000);
        }
        if (res.removed > 0.01) {
          if (Math.random() < 0.6) AudioFX.crackle();
          const n = Math.min(4, 1 + Math.floor(res.removed * 4));
          for (let k = 0; k < n; k++) {
            S.particles.push({ kind: 'chip', x: P.x + rand(-10, 10) * U, y: P.y + rand(-6, 6) * U, vx: rand(-90, 90) * U, vy: rand(-150, -40) * U, ang: rand(0, TAU), va: rand(-8, 8), life: rand(0.6, 1), max: 1, size: rand(2, 4.5) * U, color: pickOne(pal.crust) });
          }
          if (Math.random() < 0.15) haptic(6);
        }
        if (moveF > 0.3 && res.cells > 0 && res.touchedDirt === 0 && !res.blockedZone) {
          careHit(dt * 0.07);
          if (SCENES[S.sceneId].skin) {
            const vx = toVX(P.x), vy = toVY(P.y);
            let m = S.marks.find((k) => dist(k.vx, k.vy, vx, vy) < 40);
            if (!m) { m = { vx, vy, red: 0 }; S.marks.push(m); }
            m.red = Math.min(0.8, m.red + dt * 0.6);
            toast('Cuidado: estás raspando piel limpia');
          } else {
            if (Math.random() < dt * 8) S.scratches.push({ vx: toVX(P.x), vy: toVY(P.y), a: rand(0, Math.PI), l: rand(20, 45) });
            toast('Cuidado: estás rayando la superficie limpia');
          }
        }
      } else if (S.tool === 'calm') {
        addGel();
        voices.wash = 0.1 + Math.min(speed / 1300, 0.28);
        if (Math.random() < dt * 5) {
          S.particles.push({ kind: 'spark', x: P.x + rand(-40, 40) * U, y: P.y + rand(-40, 40) * U, vx: 0, vy: -10 * U, life: 0.7, max: 0.7, size: rand(3, 6) * U, noGrav: true });
          if (Math.random() < 0.5) AudioFX.sparkle();
        }
        for (const m of S.marks) if (dist(toSX(m.vx), toSY(m.vy), P.x, P.y) < 50 * U) m.red = Math.max(0, m.red - dt * 0.9);
        for (const w of S.worms || []) if (dist(toSX(w.vx), toSY(w.vy), P.x, P.y) < 50 * U) w.red = Math.max(0, w.red - dt * 0.9);
      }
      const now = performance.now();
      if ((res.blockedZone || res.blockedRule) && now - ruleToastAt > 1300) {
        ruleToastAt = now;
        if (!S.ruleHitPress) { S.patternErrors++; S.ruleHitPress = true; }
        AudioFX.wrong();
        toast(res.blockedZone ? `Sigue el orden: limpia la zona ${S.curZone + 1}` : 'Regla: primero retira todas las costras');
      }
    }

    if (S.phase === 'prep' && !S.prepDone && foamCoverage() >= 0.97) {
      S.prepDone = true; AudioFX.chime(); toast('Todo enjabonado');
      setTimeout(() => { if (S && S.phase === 'prep') setPhase(1); }, 700);
    }
    if (S.phase === 'main' && !S.mainDone) {
      const comp = cleanCompletion();
      const step = Math.floor(comp * 20);
      if (step > S.lastStep) {
        for (let s = S.lastStep + 1; s <= step; s++) {
          S.combo++;
          S.bestCombo = Math.max(S.bestCombo, S.combo);
          S.coins += Math.round(3 * (1 + S.combo * 0.08));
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
        S.dirtDirty = true;
        AudioFX.chime(); toast('¡100 % limpio!');
        showCatMini('ohhh');
        track('clean100');
        save.stats.cleaned++;
        setTimeout(() => { if (S && S.phase === 'main') setPhase(2); }, 900);
      }
    }
    if (S.phase === 'finish' && !S.ending && shineCoverage() >= 0.97 && maxRed() < 0.15) {
      S.ending = true;
      track('shine');
      toast('Brillante como nuevo');
      for (let k = 0; k < 24; k++) {
        const vx = rand(150, 850), vy = rand(150, 850);
        if (!inMask(vx, vy)) continue;
        S.particles.push({ kind: 'spark', x: toSX(vx), y: toSY(vy), vx: 0, vy: -8 * U, life: 1, max: 1, size: rand(4, 8) * U, noGrav: true });
      }
      AudioFX.chime();
      setTimeout(finishSession, 800);
    }
    if (S.phase !== 'finish') for (const m of S.marks) m.red = Math.max(0, m.red - dt * 0.01);
  }

  // ===========================================================================
  // Actualización por fotograma
  // ===========================================================================
  function update(dt) {
    S.time += dt;
    const speed = P.down ? dist(P.x, P.y, P.lx, P.ly) / Math.max(dt, 1e-3) : 0;
    const movedX = P.x - P.lx, movedY = P.y - P.ly;
    P.lx = P.x; P.ly = P.y;
    const active = P.down && !S.lock;
    const voices = { press: 0, pressF: 400, wash: 0, brush: 0, brushF: 1800, scrape: 0, scrapeF: 3200, stretch: 0, stretchF: 200 };

    if (S.engine === 'skin') updateSkin(dt, active, speed, movedX, movedY, voices);
    else updateClean(dt, active, speed, voices);
    updateWorms(dt, active, voices);

    for (const p of S.particles) {
      p.life -= dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (!p.noGrav) p.vy += 380 * U * dt;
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
    }
    updatePhaseUI();
  }

  let lastProg = -1, lastNextDisabled = null;
  function updatePhaseUI() {
    let prog = 0, disabled = false;
    if (S.engine === 'skin') {
      if (S.phase === 'prep') { prog = warmCoverage(); disabled = prog < 0.6; }
      else if (S.phase === 'main') prog = S.extracted / Math.max(1, S.total);
      else prog = clamp(1 - totalRed() / S.calmStart, 0, 1);
    } else {
      if (S.phase === 'prep') { prog = foamCoverage(); disabled = prog < 0.6; }
      else if (S.phase === 'main') prog = S.worms && S.worms.length ? cleanCompletion() * 0.8 + (S.wormsOut / S.worms.length) * 0.2 : cleanCompletion();
      else prog = shineCoverage();
    }
    const pct = Math.round(prog * 100);
    if (pct !== lastProg) { el.progress.style.width = pct + '%'; lastProg = pct; }
    if (disabled !== lastNextDisabled) { el.next.disabled = disabled; lastNextDisabled = disabled; }
  }

  // ===========================================================================
  // Fin de partida: puntuación, medallas y récords
  // ===========================================================================
  function finishSession() {
    if (!S || S.phase === 'done') return;
    const prevPhase = S.phase;
    S.phase = 'done';
    AudioFX.silence();
    const irr = clamp(S.irritation, 0, 1);
    let completion, finishQ, par;
    if (S.engine === 'skin') {
      completion = S.extracted / Math.max(1, S.total);
      finishQ = prevPhase === 'finish' ? clamp(1 - maxRed() * 1.5, 0, 1) : 0;
      par = (S.total * 4.5 + 25) * diff().par;
    } else {
      completion = S.mainDone ? 1 : cleanCompletion() * (S.worms && S.worms.length ? 0.8 + 0.2 * (S.wormsOut / S.worms.length) : 1);
      finishQ = prevPhase === 'finish' ? shineCoverage() : 0;
      par = (70 + save.level * 4 + (S.worms ? S.worms.length * 8 : 0)) * diff().par;
    }
    const care = 1 - irr;
    const speedQ = clamp(par / Math.max(1, S.time), 0, 1);
    const patternOk = !!S.pattern && S.patternErrors <= 1 && (S.engine === 'skin' ? S.nextOrder > S.pattern.N : S.mainDone);
    let score = Math.round(completion * 50 + care * 30 + finishQ * 10 + speedQ * 10 + (patternOk ? 5 : 0));
    score = clamp(score, 0, 100);
    if (completion < 0.5) score = Math.min(score, 45);
    const medal = medalFor(score);
    const dd = diff();
    const coins = Math.round((S.coins + MEDAL_COINS[medal.id] + (patternOk ? 25 : 0)) * dd.mult * (S.magnet ? 1.5 : 1));
    const xpGain = Math.round((20 + score / 2) * dd.mult);

    save.coins += coins;
    save.sessions++;
    if (S.engine === 'skin') save.stats.extracted += S.extracted;
    if (medal.id !== 'none') save.stats.medals[medal.id] = (save.stats.medals[medal.id] || 0) + 1;
    save.stats.bestCombo = Math.max(save.stats.bestCombo, S.bestCombo);

    const rec = save.records[S.sceneId] || { best: 0, medal: 'none', time: 0, plays: 0 };
    const newRecord = score > rec.best;
    rec.plays = (rec.plays || 0) + 1;
    if (newRecord) { rec.best = score; rec.time = Math.round(S.time); rec.diff = dd.name; }
    if (medalRank(medal.id) > medalRank(rec.medal)) rec.medal = medal.id;
    save.records[S.sceneId] = rec;

    save.xp += xpGain;
    let leveled = 0;
    const before = save.level;
    while (save.xp >= xpNeeded(save.level)) { save.xp -= xpNeeded(save.level); save.level++; leveled++; }

    track('sessions');
    track('coins', coins);
    if (medal.id === 'oro' || medal.id === 's') track('medal');
    if (irr < 0.05) track('gentle');
    if (patternOk) track('pattern');
    persist();

    $('#sumCase').textContent = SCENES[S.sceneId].name;
    const md = $('#sumMedal');
    md.className = 'medal ' + medal.cls;
    md.textContent = medal.letter;
    $('#sumTitle').textContent = medal.id === 'none' ? 'Sesión terminada' : `Medalla ${medal.name}`;
    $('#sumScore').textContent = `${score} / 100 puntos`;
    const rows = [
      ['Completado', Math.round(completion * 100) + ' %'],
      ['Cuidado de la zona', Math.round(care * 100) + ' %'],
      [S.engine === 'skin' ? 'Calma final' : 'Brillo final', Math.round(finishQ * 100) + ' %'],
      ['Tiempo', fmtTime(S.time)],
      [S.engine === 'skin' ? 'Mejor combo' : 'Mejor racha', 'x' + Math.max(1, S.bestCombo)],
    ];
    if (S.worms && S.worms.length) rows.push(['Gusanos', `${S.wormsOut} / ${S.worms.length}${S.wormSnaps ? ` (${S.wormSnaps} rotos)` : ''}`]);
    if (S.pattern) rows.push(['Reto de patrón', patternOk ? 'Superado' : `No superado (${S.patternErrors} errores)`]);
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
    $('#sumExtra').textContent = extra;
    refreshHUD(true);
    AudioFX.chime();
    showScreen('summary');

    const main = medal.id === 's' ? 'crown' : medal.id === 'oro' ? (irr < 0.05 ? 'cool' : 'hearts') : medal.id === 'plata' ? 'clap' : medal.id === 'bronce' ? 'purr' : null;
    const queue = [];
    if (main) queue.push([main, `${medal.name}: ${score} puntos`]);
    if (patternOk) queue.push(['clap', 'Reto de patrón superado']);
    if (leveled) queue.push(['hearts', extra]);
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
    const bend = len * 0.16 * Math.sin(wob);
    const cx = (x + ex) / 2 + nx * bend, cy = (y + ey) / 2 + ny * bend;
    ctx.globalAlpha = alpha;
    const g = ctx.createLinearGradient(x, y, ex, ey);
    g.addColorStop(0, baseCol); g.addColorStop(0.7, baseCol); g.addColorStop(1, tipCol);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(x + 1, y + 2); ctx.quadraticCurveTo(cx + 1, cy + 2, ex + 1, ey + 2); ctx.stroke();
    ctx.strokeStyle = g;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(cx, cy, ex, ey); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = w * 0.22;
    const o = w * 0.22;
    ctx.beginPath(); ctx.moveTo(x - nx * o, y - ny * o); ctx.quadraticCurveTo(cx - nx * o, cy - ny * o, ex - nx * o, ey - ny * o); ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function blobPath(x, y, r, shape) {
    const n = shape.length;
    ctx.beginPath();
    for (let k = 0; k <= n; k++) {
      const a0 = (k / n) * TAU, a1 = ((k + 0.5) / n) * TAU;
      const r0 = r * shape[k % n], r1 = r * (shape[k % n] + shape[(k + 1) % n]) / 2;
      const px = x + Math.cos(a0) * r0, py = y + Math.sin(a0) * r0;
      if (!k) ctx.moveTo(px, py); else ctx.quadraticCurveTo(x + Math.cos(a0 - Math.PI / n) * r1 * 1.05, y + Math.sin(a0 - Math.PI / n) * r1 * 1.05, px, py);
      void a1;
    }
    ctx.closePath();
  }

  function drawImp(i, tone) {
    const [x, y] = impScreen(i), r = i.r * K, p = i.progress;
    if (i.red > 0.01) {
      const R = r * 4.2;
      const g = ctx.createRadialGradient(x, y, 0, x, y, R);
      g.addColorStop(0, `rgba(205,68,66,${0.5 * i.red})`); g.addColorStop(1, 'rgba(205,68,66,0)');
      ctx.fillStyle = g; circle(x, y, R);
    }
    if (i.state === 'extracted') {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * 0.75);
      g.addColorStop(0, `rgba(85,28,26,${0.75 * (1 - i.fade * 0.45)})`); g.addColorStop(1, 'rgba(130,55,50,0)');
      ctx.fillStyle = g; circle(x, y, r * 0.75);
      ctx.fillStyle = `rgba(255,255,255,${0.3 * (1 - i.fade * 0.5)})`; circle(x - r * 0.18, y - r * 0.22, r * 0.12);
      return;
    }
    const dome = i.state === 'exposed' ? 1 : Math.min(1, p / 0.5);
    if (dome > 0) {
      const R = r * (2 + 0.7 * dome);
      ctx.fillStyle = `rgba(80,30,22,${0.16 * dome})`;
      ctx.beginPath(); ctx.ellipse(x, y + R * 0.18, R * 0.95, R * 0.8, 0, 0, TAU); ctx.fill();
      const g = ctx.createRadialGradient(x - R * 0.3, y - R * 0.35, R * 0.05, x, y, R);
      g.addColorStop(0, `rgba(255,236,226,${0.5 * dome})`); g.addColorStop(0.55, `rgba(236,160,148,${0.28 * dome})`); g.addColorStop(1, 'rgba(210,130,118,0)');
      ctx.fillStyle = g; circle(x, y, R);
    }
    const s = 1 + 0.35 * dome;
    const jitter = S.target === i && P.down ? Math.sin(S.time * 40) * 0.4 * U : 0;
    const crater = (k) => {
      const g = ctx.createRadialGradient(x, y, r * 0.55, x, y, r * k);
      g.addColorStop(0, hexA(tone.pore, 0.75)); g.addColorStop(1, hexA(tone.pore, 0));
      ctx.fillStyle = g; circle(x, y, r * k);
    };
    if (i.type === 'small' || i.type === 'large') {
      crater(1.5);
      ctx.fillStyle = `rgba(222,196,132,${0.35 + 0.5 * p})`; circle(x + jitter, y, r * (0.92 + 0.28 * dome));
      if (i.type === 'large' && p > 0.45) drawWorm(x, y, i.angle, ((p - 0.45) / 0.55) * r * 3.4, r * 0.9, '#f1e3bb', '#251c15', i.wob + S.time * 0.6);
      const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.05, x, y, r * s);
      g.addColorStop(0, '#5b4738'); g.addColorStop(0.6, '#2a1f18'); g.addColorStop(1, '#140f0c');
      ctx.fillStyle = g; blobPath(x + jitter, y - r * 0.06 * dome, r * s * 0.78, i.shape || [1, 1, 1, 1, 1, 1, 1]); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath(); ctx.ellipse(x - r * 0.28, y - r * 0.34, r * 0.17, r * 0.1, -0.5, 0, TAU); ctx.fill();
    } else if (i.type === 'white') {
      const halo = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 2.1);
      halo.addColorStop(0, 'rgba(232,120,108,0.4)'); halo.addColorStop(1, 'rgba(232,120,108,0)');
      ctx.fillStyle = halo; circle(x, y, r * 2.1);
      const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.38, r * 0.05, x, y, r * 1.25 * s);
      g.addColorStop(0, '#fffdf5'); g.addColorStop(0.45, '#f6e8c4'); g.addColorStop(0.8, '#e9cc98'); g.addColorStop(1, 'rgba(225,175,140,0)');
      ctx.fillStyle = g; circle(x + jitter, y, r * 1.25 * s);
      ctx.fillStyle = `rgba(232,196,104,${0.55 + 0.4 * p})`; circle(x + jitter, y + r * 0.05, r * 0.36 * s);
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath(); ctx.ellipse(x - r * 0.38, y - r * 0.42, r * 0.22, r * 0.12, -0.6, 0, TAU); ctx.fill();
    } else {
      crater(1.4);
      const exposed = i.state === 'exposed';
      if (exposed && (S.grab === i || i.pull > 0)) {
        let ex, ey;
        if (S.grab === i) { ex = P.x; ey = P.y; } else { const k = i.pull / i.pullRel; ex = lerp(x, i.px, k); ey = lerp(y, i.py, k); }
        drawWorm(x, y, Math.atan2(ey - y, ex - x), dist(x, y, ex, ey), r * (0.95 - 0.3 * i.pull), '#f3e6be', '#c0a46a', i.wob + S.time * 2);
      }
      const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.38, r * 0.05, x, y, r * s);
      g.addColorStop(0, '#fcf3d8'); g.addColorStop(0.6, '#e2c98f'); g.addColorStop(1, '#bf9f62');
      ctx.fillStyle = g; blobPath(x + jitter, y, r * s * 0.9, i.shape || [1, 1, 1, 1, 1, 1, 1]); ctx.fill();
      ctx.fillStyle = 'rgba(70,52,30,0.8)'; circle(x + jitter, y, r * 0.3 * (exposed ? 0.6 : 1));
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.ellipse(x - r * 0.32, y - r * 0.38, r * 0.2, r * 0.11, -0.5, 0, TAU); ctx.fill();
      if (exposed) {
        ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.5 * U;
        ctx.setLineDash([3 * U, 3 * U]);
        ctx.beginPath(); ctx.arc(x, y, r * 1.9 + Math.sin(S.time * 4) * U, 0, TAU); ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    if (S.time < (S.lensUntil || 0)) {
      ctx.strokeStyle = `rgba(150,80,255,${0.55 + 0.35 * Math.sin(S.time * 6)})`; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(x, y, r * 2.4, 0, TAU); ctx.stroke();
    }
    if (i.order && (S.pattern.type === 'sequence' || S.time < S.memoUntil || S.time < S.flashUntil)) {
      const bx = x + r * 1.4, by = y - r * 1.4, br = 9 * U;
      const isNext = i.order === S.nextOrder;
      ctx.fillStyle = isNext ? '#7a4fd6' : 'rgba(255,255,255,0.95)';
      circle(bx, by, br);
      ctx.strokeStyle = '#7a4fd6'; ctx.lineWidth = 1.5 * U; ctx.beginPath(); ctx.arc(bx, by, br, 0, TAU); ctx.stroke();
      ctx.fillStyle = isNext ? '#fff' : '#4a2f8f';
      ctx.font = `800 ${Math.round(11 * U)}px -apple-system, BlinkMacSystemFont, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(i.order), bx, by + 0.5);
      ctx.textBaseline = 'alphabetic';
    }
  }

  function drawWormBody(x0, y0, x1, y1, wpx, col, amp, ph, alpha = 1) {
    const L = dist(x0, y0, x1, y1);
    if (L < 1) return;
    const dx = (x1 - x0) / L, dy = (y1 - y0) / L, nx = -dy, ny = dx;
    const n = Math.max(6, Math.min(44, Math.round(L / 4)));
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, o = Math.sin(t * 7 + ph) * amp * Math.min(1, t * 1.6);
      pts.push([x0 + dx * L * t + nx * o, y0 + dy * L * t + ny * o]);
    }
    const path = (ox = 0, oy = 0) => { ctx.beginPath(); ctx.moveTo(pts[0][0] + ox, pts[0][1] + oy); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0] + ox, pts[i][1] + oy); };
    ctx.globalAlpha = alpha; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = wpx + 2; path(1, 2); ctx.stroke();
    ctx.strokeStyle = col[1]; ctx.lineWidth = wpx + 1.5; path(); ctx.stroke();
    ctx.strokeStyle = col[0]; ctx.lineWidth = wpx * 0.8; path(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = Math.max(1, wpx * 0.2); path(-nx * wpx * 0.18, -ny * wpx * 0.18); ctx.stroke();
    ctx.strokeStyle = hexA(col[1], 0.6); ctx.lineWidth = Math.max(1, wpx * 0.12);
    for (let i = 2; i < pts.length - 1; i += 2) {
      const [px, py] = pts[i];
      ctx.beginPath(); ctx.moveTo(px + nx * wpx * 0.42, py + ny * wpx * 0.42); ctx.lineTo(px - nx * wpx * 0.42, py - ny * wpx * 0.42); ctx.stroke();
    }
    const [hx, hy] = pts[pts.length - 1];
    ctx.fillStyle = col[1]; circle(hx, hy, wpx * 0.56);
    ctx.fillStyle = col[0]; circle(hx - dx * wpx * 0.1, hy - dy * wpx * 0.1, wpx * 0.42);
    ctx.fillStyle = 'rgba(45,20,20,0.75)'; circle(hx + dx * wpx * 0.24, hy + dy * wpx * 0.24, wpx * 0.12);
    ctx.globalAlpha = 1;
  }

  function drawWormEntity(w) {
    const hx = toSX(w.vx), hy = toSY(w.vy), r = w.r * K;
    if (w.red > 0.01) {
      const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, r * 4);
      g.addColorStop(0, `rgba(205,68,66,${0.5 * w.red})`); g.addColorStop(1, 'rgba(205,68,66,0)');
      ctx.fillStyle = g; circle(hx, hy, r * 4);
    }
    const hg = ctx.createRadialGradient(hx, hy, 0, hx, hy, r * 1.4);
    hg.addColorStop(0, 'rgba(35,12,10,0.9)'); hg.addColorStop(0.65, 'rgba(95,35,30,0.6)'); hg.addColorStop(1, 'rgba(150,70,60,0)');
    ctx.fillStyle = hg; circle(hx, hy, r * 1.4);
    if (w.state === 'done') return;
    const grabbed = S.wgrab === w;
    const [tx, ty] = grabbed ? [P.x, P.y] : wormTip(w);
    if (S.time < (S.lensUntil || 0)) {
      ctx.strokeStyle = `rgba(150,80,255,${0.55 + 0.35 * Math.sin(S.time * 6)})`; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(hx, hy, r * 3, 0, TAU); ctx.stroke();
    }
    if (dist(hx, hy, tx, ty) < 1) return;
    const amp = grabbed ? r * 0.7 * (1 - Math.min(1, w.tension)) : r * 0.9;
    drawWormBody(hx, hy, tx, ty, r * 1.4, w.col, amp, S.time * 8 + w.wob);
    if (grabbed) {
      const t = Math.min(1, w.tension);
      ctx.strokeStyle = `rgb(${Math.round(80 + 175 * t)},${Math.round(200 - 150 * t)},90)`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(tx, ty, r * 2.2, 0, TAU); ctx.stroke();
    }
  }

  // Capa de preparación (piel): gris donde falta limpiar, espuma real donde ya se frotó
  const warmCanvas = document.createElement('canvas'); warmCanvas.width = GW; warmCanvas.height = GW;
  const warmCtx = warmCanvas.getContext('2d');
  const warmImg = warmCtx.createImageData(GW, GW);
  const foamCanvas = document.createElement('canvas'); foamCanvas.width = GW; foamCanvas.height = GW;
  const foamCtx = foamCanvas.getContext('2d');
  const foamImg = foamCtx.createImageData(GW, GW);
  function maskedTex(tex, alphaCanvas, alpha) {
    const sc = S.scratch, sg = sc.getContext('2d'), cd = S.cd;
    sg.globalCompositeOperation = 'source-over'; sg.globalAlpha = 1;
    sg.clearRect(0, 0, sc.width, sc.height);
    sg.drawImage(tex, 0, 0);
    sg.globalCompositeOperation = 'destination-in'; sg.imageSmoothingEnabled = true;
    sg.drawImage(alphaCanvas, cd * OX, cd * OY, cd * 1000 * K, cd * 1000 * K);
    sg.globalCompositeOperation = 'source-over';
    ctx.save();
    ctx.translate(OX, OY); ctx.scale(K, K); ctx.clip(S.scene.mask);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = alpha;
    ctx.drawImage(sc, 0, 0, canvas.width, canvas.height);
    ctx.restore();
  }
  function drawWarm() {
    if (!S.tex) return;
    const d = warmImg.data, f = foamImg.data, prep = S.phase === 'prep';
    const wet = prep ? 1 : Math.max(0, 1 - (S.time - (S.mainStart || 0)) / 5);
    for (let i = 0; i < GW * GW; i++) {
      const w = S.warm[i], o = i * 4;
      d[o] = 196; d[o + 1] = 204; d[o + 2] = 214; d[o + 3] = prep ? 255 * (1 - w) * 0.42 : 0;
      f[o] = 255; f[o + 1] = 255; f[o + 2] = 255; f[o + 3] = 255 * w * (prep ? 0.95 : 0.9 * wet);
    }
    warmCtx.putImageData(warmImg, 0, 0);
    foamCtx.putImageData(foamImg, 0, 0);
    if (prep) {
      ctx.save(); ctx.translate(OX, OY); ctx.scale(K, K); ctx.clip(S.scene.mask);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(warmCanvas, 0, 0, 1000, 1000);
      ctx.restore();
    }
    if (prep || wet > 0) maskedTex(S.tex.foam, foamCanvas, 1);
    if (!prep) maskedTex(S.tex.shine, foamCanvas, 0.18 + 0.2 * wet);
  }

  function ensureGrids() {
    if (S.grids) return;
    S.grids = {};
    for (const k of ['stain', 'mud', 'dust', 'crust', 'foam', 'shine', 'remain']) {
      const c = document.createElement('canvas'); c.width = GC; c.height = GC;
      const g = c.getContext('2d');
      S.grids[k] = { c, g, img: g.createImageData(GC, GC) };
    }
  }
  function updateDirtImages() {
    ensureGrids();
    const d = S.dirt, G = S.grids;
    const A = {}; for (const k in G) A[k] = G[k].img.data;
    for (let i = 0; i < GC * GC; i++) {
      const o = i * 4, m = S.cmask[i] ? 255 : 0, gr = S.grain[i];
      for (const k in A) { A[k][o] = 255; A[k][o + 1] = 255; A[k][o + 2] = 255; }
      A.stain[o + 3] = m * clamp(d.stain[i] * 0.85 * gr, 0, 1);
      A.mud[o + 3] = m * clamp(d.mud[i] * 1.1 * gr, 0, 1);
      A.dust[o + 3] = m * clamp(d.dust[i] * 0.9 * gr, 0, 1);
      A.crust[o + 3] = m * clamp(d.crust[i] * 1.3, 0, 1);
      A.foam[o + 3] = m * clamp(d.foam[i] * 0.95, 0, 1);
      A.shine[o + 3] = m * clamp(d.shine[i], 0, 1);
      const rem = d.stain[i] + d.mud[i] + d.dust[i] + d.crust[i];
      A.remain[o] = 170; A.remain[o + 1] = 90; A.remain[o + 2] = 255; A.remain[o + 3] = m && rem > 0.06 ? 210 : 0;
    }
    for (const k in G) G[k].g.putImageData(G[k].img, 0, 0);
    S.dirtDirty = false; S.compDirty = true;
  }

  function buildComposite() {
    const T = S.tex, comp = S.comp, g = comp.getContext('2d'), sc = S.scratch, sg = sc.getContext('2d'), cd = S.cd;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, comp.width, comp.height);
    g.save();
    g.setTransform(cd * K, 0, 0, cd * K, cd * OX, cd * OY); g.clip(S.scene.mask);
    g.setTransform(1, 0, 0, 1, 0, 0);
    for (const k of ['stain', 'mud', 'dust', 'crust', 'foam', 'shine']) {
      sg.globalCompositeOperation = 'source-over'; sg.clearRect(0, 0, sc.width, sc.height);
      sg.drawImage(T[k], 0, 0);
      sg.globalCompositeOperation = 'destination-in'; sg.imageSmoothingEnabled = true;
      sg.drawImage(S.grids[k].c, cd * OX, cd * OY, cd * 1000 * K, cd * 1000 * K);
      g.globalAlpha = k === 'shine' ? 0.45 : 1;
      g.drawImage(sc, 0, 0);
    }
    g.globalAlpha = 1; g.restore();
    sg.globalCompositeOperation = 'source-over';
    S.compDirty = false; S.lastComp = performance.now();
  }

  function drawDirt() {
    if (!S.tex || !S.comp) return;
    if (S.dirtDirty) updateDirtImages();
    if (S.compDirty && (!S.lastComp || performance.now() - S.lastComp > 50)) buildComposite();
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(S.comp, 0, 0, canvas.width, canvas.height); ctx.restore();
    if (S.scratches.length) {
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
      for (const sx of S.scratches) {
        const x = toSX(sx.vx), y = toSY(sx.vy), l = sx.l * K;
        ctx.beginPath(); ctx.moveTo(x - Math.cos(sx.a) * l, y - Math.sin(sx.a) * l); ctx.lineTo(x + Math.cos(sx.a) * l, y + Math.sin(sx.a) * l); ctx.stroke();
      }
    }
    if (S.time < (S.lensUntil || 0) && S.grids) {
      ctx.save(); ctx.translate(OX, OY); ctx.scale(K, K); ctx.clip(S.scene.mask);
      ctx.globalAlpha = 0.25 + 0.2 * Math.sin(S.time * 6);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(S.grids.remain.c, 0, 0, 1000, 1000);
      ctx.restore();
    }
    if (S.pattern && S.pattern.type === 'zones' && S.phase === 'main' && S.curZone >= 0 && S.curZone < 3) {
      ctx.save(); ctx.translate(OX, OY); ctx.scale(K, K); ctx.clip(S.scene.mask);
      for (let z = 0; z < 3; z++) {
        if (z === S.curZone) continue;
        ctx.fillStyle = z < S.curZone ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.3)';
        ctx.fillRect(S.zoneMid[z] - S.zoneHalf, 0, S.zoneHalf * 2, 1000);
      }
      ctx.restore();
      for (let z = 0; z < 3; z++) {
        const x = toSX(S.zoneMid[z]), y = Math.max(toSY(70), 26);
        ctx.fillStyle = z === S.curZone ? '#7a4fd6' : z < S.curZone ? 'rgba(122,79,214,0.35)' : 'rgba(255,255,255,0.92)';
        circle(x, y, 12 * U);
        ctx.fillStyle = z === S.curZone ? '#fff' : '#4a2f8f';
        ctx.font = `800 ${Math.round(13 * U)}px -apple-system, BlinkMacSystemFont, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(z + 1), x, y + 0.5);
        ctx.textBaseline = 'alphabetic';
      }
    }
  }

  function drawTool() {
    ctx.save(); ctx.translate(P.x, P.y); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const t = S.tool;
    if (t === 'loop') {
      const L = byId(TOOL_SKINS.loop, save.equipped.loop);
      const tg = S.target;
      const rr = (tg ? tg.r * K * 2.1 : 13 * U) * (P.down ? 0.92 : 1);
      const hx = rr * 0.72, hy = rr * 0.72;
      ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 5 * U;
      ctx.beginPath(); ctx.moveTo(hx + 1, hy + 3); ctx.lineTo(hx + 58 * U + 1, hy + 62 * U + 3); ctx.stroke();
      ctx.strokeStyle = L.color; ctx.lineWidth = 4.5 * U;
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + 58 * U, hy + 62 * U); ctx.stroke();
      ctx.strokeStyle = L.shine; ctx.lineWidth = 1.2 * U;
      ctx.beginPath(); ctx.moveTo(hx + 4 * U, hy + 2 * U); ctx.lineTo(hx + 50 * U, hy + 51 * U); ctx.stroke();
      ctx.lineWidth = 2.6 * U; ctx.strokeStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath(); ctx.arc(1, 2, rr, 0, TAU); ctx.stroke();
      ctx.strokeStyle = L.color; ctx.beginPath(); ctx.arc(0, 0, rr, 0, TAU); ctx.stroke();
      ctx.strokeStyle = L.shine; ctx.lineWidth = 1 * U; ctx.beginPath(); ctx.arc(0, 0, rr, Math.PI * 1.05, Math.PI * 1.6); ctx.stroke();
    } else if (t === 'tweezer') {
      const T = byId(TOOL_SKINS.tweezer, save.equipped.tweezer);
      const gap = S.grab ? 1.2 * U : 6 * U;
      ctx.rotate(-0.6);
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * gap * 0.5, 0); ctx.lineTo(side * (gap * 0.5 + 2.2 * U), 2 * U);
        ctx.lineTo(side * 10 * U, 76 * U); ctx.lineTo(side * 3 * U, 76 * U); ctx.closePath();
        ctx.fillStyle = T.color; ctx.fill(); ctx.strokeStyle = T.edge; ctx.lineWidth = 1 * U; ctx.stroke();
      }
      ctx.fillStyle = T.edge; ctx.fillRect(-10 * U, 74 * U, 20 * U, 8 * U);
    } else if (t === 'brush') {
      const B = byId(TOOL_SKINS.brush, save.equipped.brush);
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5 * U; ctx.setLineDash([4 * U, 5 * U]);
      ctx.beginPath(); ctx.arc(0, 0, 44 * U, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      const wig = P.down ? Math.sin(performance.now() / (B.id === 'br-electric' ? 18 : 60)) * 2 * U : 0;
      ctx.rotate(-0.35); ctx.translate(wig, 0);
      ctx.fillStyle = B.bristle;
      for (let k = -5; k <= 5; k++) ctx.fillRect(k * 4.2 * U - 1.2 * U, -4 * U, 2.4 * U, 16 * U);
      ctx.fillStyle = B.color;
      ctx.beginPath(); ctx.moveTo(-26 * U, -4 * U); ctx.lineTo(26 * U, -4 * U); ctx.lineTo(22 * U, -18 * U); ctx.lineTo(-22 * U, -18 * U); ctx.closePath(); ctx.fill();
      ctx.fillRect(-5 * U, -60 * U, 10 * U, 44 * U);
      ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(-3 * U, -58 * U, 3 * U, 40 * U);
    } else if (t === 'scraper') {
      const C = byId(TOOL_SKINS.scraper, save.equipped.scraper);
      ctx.rotate(-0.7);
      ctx.fillStyle = C.color;
      ctx.beginPath(); ctx.moveTo(-16 * U, 0); ctx.lineTo(16 * U, 0); ctx.lineTo(10 * U, -22 * U); ctx.lineTo(-10 * U, -22 * U); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1 * U; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(-14 * U, -3 * U, 28 * U, 2 * U);
      ctx.fillStyle = C.handle; ctx.fillRect(-4.5 * U, -72 * U, 9 * U, 52 * U);
    } else if (t === 'calm') {
      const A = byId(TOOL_SKINS.calm, save.equipped.calm);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.5 * U; ctx.setLineDash([4 * U, 5 * U]);
      ctx.beginPath(); ctx.arc(0, 0, 50 * U, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      ctx.rotate(0.7);
      ctx.fillStyle = '#f4f7f9'; ctx.fillRect(-3.5 * U, 8 * U, 7 * U, 60 * U);
      ctx.fillStyle = hexA(A.gel, 0.9); ctx.beginPath(); ctx.ellipse(0, 0, 9 * U, 14 * U, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(-3 * U, -4 * U, 2.5 * U, 5 * U, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawSpark(x, y, s, a) {
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha = a;
    ctx.fillStyle = '#fffbe6';
    ctx.beginPath();
    for (let k = 0; k < 8; k++) { const r = k % 2 ? s * 0.25 : s; const ang = (k / 8) * TAU; ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r); }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function render() {
    if (!S || !baseLayer) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); return; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(baseLayer, 0, 0);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const tone = sceneTone();

    if (S.engine === 'skin') drawWarm(); else drawDirt();

    for (const m of S.marks) {
      if (m.red < 0.01) continue;
      const x = toSX(m.vx), y = toSY(m.vy), R = 16 * U;
      const g = ctx.createRadialGradient(x, y, 0, x, y, R);
      g.addColorStop(0, `rgba(214,74,74,${0.45 * m.red})`); g.addColorStop(1, 'rgba(214,74,74,0)');
      ctx.fillStyle = g; circle(x, y, R);
    }
    if (S.engine === 'skin') for (const i of S.imps) drawImp(i, tone);
    for (const w of S.worms || []) drawWormEntity(w);

    const gelCol = byId(TOOL_SKINS.calm, save.equipped.calm).gel;
    for (const g of S.gel) { ctx.fillStyle = hexA(gelCol, 0.28 * g.life); circle(g.x, g.y, 18 * U * (0.6 + 0.4 * g.life)); }

    for (const p of S.particles) {
      const a = clamp(p.life / p.max, 0, 1);
      if (p.kind === 'strand') drawWorm(p.x, p.y, p.ang, p.len, p.w, p.base, p.tip, p.ang * 2, a);
      else if (p.kind === 'wormfly') drawWormBody(p.x, p.y, p.x + Math.cos(p.ang) * p.len, p.y + Math.sin(p.ang) * p.len, p.w, p.col, p.w * 0.8, S.time * 14, a);
      else if (p.kind === 'bubble') {
        ctx.strokeStyle = `rgba(255,255,255,${0.8 * a})`; ctx.lineWidth = 1;
        ctx.fillStyle = `rgba(255,255,255,${0.25 * a})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill(); ctx.stroke();
      } else if (p.kind === 'spark') drawSpark(p.x, p.y, p.size, a);
      else if (p.kind === 'chip') {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.ang); ctx.globalAlpha = a;
        ctx.fillStyle = p.color; ctx.fillRect(-p.size, -p.size * 0.6, p.size * 2, p.size * 1.2);
        ctx.restore();
      } else { ctx.globalAlpha = a; ctx.fillStyle = p.color; circle(p.x, p.y, p.size); ctx.globalAlpha = 1; }
    }

    ctx.textAlign = 'center';
    ctx.font = `800 ${Math.round(15 * U)}px -apple-system, BlinkMacSystemFont, sans-serif`;
    for (const f of S.floats) {
      ctx.globalAlpha = clamp(f.life, 0, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillText(f.text, f.x + 1, f.y + 2);
      ctx.fillStyle = '#fff6d6'; ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;

    if (S.time < S.memoUntil) {
      const left = Math.ceil(S.memoUntil - S.time);
      const w = 150, h = 30, x = W / 2 - w / 2, y = H - h - 58;
      ctx.fillStyle = 'rgba(122,79,214,0.88)';
      ctx.beginPath(); ctx.rect(x, y, w, h); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '700 14px -apple-system, sans-serif';
      ctx.textBaseline = 'middle'; ctx.fillText(`Memoriza... ${left}`, W / 2, y + h / 2); ctx.textBaseline = 'alphabetic';
    }
    if ((P.hover || P.down) && S.phase !== 'done') {
      drawTool();
      if (S.time < (S.glovesUntil || 0)) {
        ctx.strokeStyle = 'rgba(122,79,214,0.6)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(P.x, P.y, 20 * U, 0, TAU); ctx.stroke();
      }
    }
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
  }

  function refreshHUD(bump) {
    el.coin.textContent = save.coins;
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
  }

  // --- Potenciadores en partida ---
  function renderBoostBar() {
    const bar = $('#boostBar');
    if (!bar) return;
    bar.innerHTML = '';
    if (!S || S.phase === 'done') return;
    BOOSTS.forEach((b) => {
      const n = save.boosts[b.id] || 0;
      if (!n) return;
      if (b.id === 'steam' && S.phase !== 'prep') return;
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
    if (!S || S.phase === 'done' || !(save.boosts[id] > 0)) return;
    const b = byId(BOOSTS, id);
    if (id === 'steam' && S.phase !== 'prep') return;
    save.boosts[id]--; persistSoon();
    if (id === 'lens') S.lensUntil = S.time + 12;
    if (id === 'gloves') S.glovesUntil = S.time + 15;
    if (id === 'magnet') S.magnet = true;
    if (id === 'steam') { if (S.engine === 'skin') S.warm.fill(1); else { S.dirt.foam.fill(1); S.dirtDirty = true; } }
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

  const SCREENS = { feedback: '#screenFeedback', home: '#screenHome', modes: '#screenModes', game: '#screenGame', missions: '#screenMissions', album: '#screenAlbum', records: '#screenRecords', shop: '#screenShop', style: '#screenStyle', summary: '#screenSummary' };
  function showScreen(name) {
    screen = name;
    document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
    $(SCREENS[name]).classList.add('active');
    el.home.classList.toggle('hidden', name === 'home');
    if (name !== 'game') { AudioFX.silence(); P.down = false; P.id = null; P.hover = false; el.catMini.classList.remove('show'); }
    if (name === 'home') { ensureDaily(); refreshHUD(); renderDiffRow(); }
    if (name === 'modes') renderModes();
    if (name === 'missions') { ensureDaily(); renderMissions(); }
    if (name === 'album') renderAlbum();
    if (name === 'records') renderRecords();
    if (name === 'shop') renderShop();
    if (name === 'style') renderStyle();
    if (name === 'feedback') { renderFeedback(); flushFeedback(); }
  }

  // --- Casos ---
  function renderModes() {
    const list = $('#modeList');
    list.innerHTML = '';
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
      drawThumb(b.querySelector('canvas'), id);
      b.addEventListener('click', () => {
        AudioFX.unlock();
        if (locked) { confirmBuy('scene-' + id, m.price, () => save.unlockedScenes.push(id), renderModes); return; }
        AudioFX.click(); newSession(id);
      });
    });
  }

  function drawThumb(cv, id) {
    const g = cv.getContext('2d');
    const tone = sceneTone();
    const theme = byId(THEMES, save.equipped.bg);
    const prevS = S;
    S = { sceneId: id, scene: buildScene(id), seed: 42 };
    const kind = SCENES[id].bg;
    g.fillStyle = kind === 'skin' ? tone.deep : kind === 'towel' ? theme.towel : '#d2ac80';
    g.fillRect(0, 0, cv.width, cv.height);
    const k = Math.min(cv.width, cv.height) / 1000;
    g.save(); g.translate((cv.width - 1000 * k) / 2, (cv.height - 1000 * k) / 2); g.scale(k, k);
    if (kind === 'skin') { g.fillStyle = tone.base; g.fill(S.scene.mask); }
    try { drawScene(g); } catch (_) { /* miniatura opcional */ }
    g.restore();
    S = prevS;
  }

  // --- Misiones ---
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
      if (btn) btn.addEventListener('click', () => {
        if (m.claimed || m.progress < m.target) return;
        m.claimed = true;
        save.coins += m.reward;
        persist();
        AudioFX.unlock(); AudioFX.coin();
        refreshHUD(true);
        renderMissions();
        showCat('tears', `Misión cumplida: +${m.reward} monedas`);
      });
      list.appendChild(card);
    });
    const note = document.createElement('p');
    note.className = 'reset-note';
    const now = new Date(), mid = new Date(now); mid.setHours(24, 0, 0, 0);
    const mins = Math.max(0, Math.round((mid - now) / 60000));
    note.textContent = `Nuevas misiones en ${Math.floor(mins / 60)} h ${mins % 60} min`;
    list.appendChild(note);
  }

  // --- Álbum ---
  function renderAlbum() {
    const list = $('#albumList');
    list.innerHTML = '';
    const got = REACTIONS.filter((r) => save.album[r.id]).length;
    $('#albumCount').textContent = `${got} de ${REACTIONS.length} reacciones desbloqueadas`;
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
      list.appendChild(card);
    });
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
  $('#btnPlay').addEventListener('click', go(() => newSession()));
  $('#btnModes').addEventListener('click', go(() => showScreen('modes')));
  $('#btnMissions').addEventListener('click', go(() => showScreen('missions')));
  $('#btnAlbum').addEventListener('click', go(() => showScreen('album')));
  $('#btnRecords').addEventListener('click', go(() => showScreen('records')));
  $('#btnShop').addEventListener('click', go(() => showScreen('shop')));
  $('#btnStyle').addEventListener('click', go(() => showScreen('style')));
  $('#btnFeedback').addEventListener('click', go(() => showScreen('feedback')));
  $('#btnAgain').addEventListener('click', go(() => newSession(S && Math.random() < 0.5 ? S.sceneId : undefined)));
  $('#btnSumHome').addEventListener('click', go(() => { S = null; showScreen('home'); }));
  el.home.addEventListener('click', go(() => { S = null; showScreen('home'); }));

  el.next.addEventListener('click', () => {
    if (!S || S.ending || S.phase === 'done') return;
    AudioFX.unlock(); AudioFX.click();
    if (S.phaseIdx < 2) setPhase(S.phaseIdx + 1);
    else { S.ending = true; finishSession(); }
  });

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
    if (S && S.scene && screen === 'game' && S.phase !== 'done') {
      const tools = phaseTools();
      const n = Number(e.key);
      if (n >= 1 && n <= tools.length) selectTool(tools[n - 1]);
      if (e.key === 'Enter' && !el.next.disabled) el.next.click();
    }
  });

  ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach((ev) => document.addEventListener(ev, () => AudioFX.unlock(), { capture: true, passive: true }));
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      AudioFX.silence();
      P.down = false; P.id = null;
      if (S) { S.target = S.grab = S.pinch = null; }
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
    if (screen === 'game' && S && S.scene && S.engine) {
      if (S.phase !== 'done') update(dt);
      render();
    }
    requestAnimationFrame(frame);
  }

  ensureDaily();
  applyTheme();
  refreshHUD();
  renderDiffRow();
  refreshAudioUI();
  loadCatAssets();
  setTimeout(flushFeedback, 2500);
  window.addEventListener('online', flushFeedback);
  requestAnimationFrame(frame);

  // Acceso de depuración desde la consola
  window.__aleja = { get state() { return S; }, get save() { return save; }, newSession, showCat, toScreen: (vx, vy) => [toSX(vx), toSY(vy)], audioState: () => (AudioFX.ctx ? AudioFX.ctx.state : "none") };
})();
