/**
 * Палитры Колизея. Каждая задаёт токены (CSS-переменные --col-*) и цвета мозаики.
 * «Своя» палитра выводится из восьми цветов конструктора.
 */

/** Восемь цветов конструктора. */
export const CUSTOM_KEYS = Object.freeze(['page', 'card', 'ink', 'gold', 'accent', 'narr', 'speech', 'think']);

/**
 * «Ясная»: палитра для людей с нарушением цветового восприятия (красно-зелёный тип, самый частый).
 * Нигде нет пары красный/зелёный: акценты строятся на синем, оранжевом и жёлтом (цвета, различимые при дальтонизме).
 * Повествование, речь и мысли отличаются ещё и яркостью, а «хорошо» и «внимание» это синий и оранжевый.
 * Контраст текста к фону карточки не ниже 6:1 (повествование 13, речь 10, мысли 8.7, подписи 6.4).
 * Общая для обоих оформлений: для Камелота та же палитра добавлена в CAMELOT_PALETTES.
 */
export const CLEAR_PALETTE = Object.freeze({
  id: 'clear', title: 'Ясная · красно-зелёный', dark: true,
  tokens: {
    page: '#0f1419', card: '#18202a', side: '#0b1015', side2: '#131a22',
    ink: '#f4f1e8', ink2: '#d3d8de', faint: '#98a3ad', line: '#3a4757',
    gold: '#e6b84a', gold2: '#f5d076', accent: '#1f6fb8', 'accent-ink': '#ffffff',
    tint: '#1f2b38', ok: '#56b4e9', warn: '#e69f00', shadow: 'rgba(0,0,0,.55)',
    narr: '#f0e6cc', speech: '#ffc34d', think: '#7fc4f2',
    'fl-d': 'rgba(0,0,0,.42)', 'fl-l': 'rgba(255,255,255,.05)', cyl: 'rgba(0,0,0,.48)',
    'vein-op': '0', cap: '#18202a',
    'st-hi': '#2a3644', 'st-mid': '#1c2530', 'st-lo': '#10161d', 'st-ln': 'rgba(0,0,0,.6)', 'st-hl': 'rgba(190,220,255,.12)',
  },
  mosaic: {
    roman: { G: '#1b2531', L: '#0b1118', Y: '#151e28', O: '#8a6a22', R: '#2f6fa6', grout: '#0a0f14', veil: 0.22 },
    geo: { G: '#1b2531', L: '#0b1118', Y: '#151e28', O: '#8a6a22', R: '#2f6fa6', grout: '#0a0f14', veil: 0.22 },
  },
});

/**
 * «Ясная 2»: палитра для людей, которые путают синий с зелёным и жёлтый с розовым (тританопия, редкий тип).
 * Смысл несут красный и зелёный (эта ось при таком виде различается) и яркость; синего и жёлтого для различения нет,
 * фон нейтрально-графитовый, без синевы. Контраст текста к карточке: повествование 13.5, мысли 10, речь 8.3, подписи 6.5.
 */
export const CLEAR2_PALETTE = Object.freeze({
  id: 'clear2', title: 'Ясная · сине-жёлтый', dark: true,
  tokens: {
    page: '#141414', card: '#1f1f1f', side: '#0e0e0e', side2: '#181818',
    ink: '#f2efe9', ink2: '#d0cdc6', faint: '#a6a29c', line: '#444240',
    gold: '#d89a6a', gold2: '#ecb88c', accent: '#a82a34', 'accent-ink': '#ffffff',
    tint: '#2a2523', ok: '#6fcf7f', warn: '#ff7a66', shadow: 'rgba(0,0,0,.55)',
    narr: '#efe8dc', speech: '#ffa07a', think: '#8fdc9a',
    'fl-d': 'rgba(0,0,0,.42)', 'fl-l': 'rgba(255,255,255,.05)', cyl: 'rgba(0,0,0,.48)',
    'vein-op': '0', cap: '#1f1f1f',
    'st-hi': '#30302f', 'st-mid': '#222221', 'st-lo': '#121212', 'st-ln': 'rgba(0,0,0,.6)', 'st-hl': 'rgba(255,235,220,.10)',
  },
  mosaic: {
    roman: { G: '#232120', L: '#0e0d0d', Y: '#1a1918', O: '#8a5a3a', R: '#8a2a32', grout: '#0b0a0a', veil: 0.22 },
    geo: { G: '#232120', L: '#0e0d0d', Y: '#1a1918', O: '#8a5a3a', R: '#8a2a32', grout: '#0b0a0a', veil: 0.22 },
  },
});

/**
 * Палитры режима «Для слабовидящих» (тёмная и светлая). Не входят в списки палитр: подставляются, пока режим включён,
 * а выбранная пользователем палитра не затирается. Контраст основного текста к карточке не ниже 12:1, подписей не ниже 10:1,
 * рамки заметные (не ниже 6:1). Золото и акцент строятся на одном ярком (тёмная) или тёмном (светлая) оттенке без красного и зелёного.
 */
const lvTokens = (t, extra) => ({
  ...t, 'accent-ink': extra.accentInk, tint: extra.tint, shadow: extra.shadow,
  'fl-d': extra.fld, 'fl-l': extra.fll, cyl: extra.cyl, 'vein-op': '0', cap: t.card,
  'st-hi': extra.hi, 'st-mid': extra.mid, 'st-lo': extra.lo, 'st-ln': extra.ln, 'st-hl': extra.hl,
});
export const LV_DARK = Object.freeze({
  id: 'lv-dark', title: 'Для слабовидящих · тёмная', dark: true,
  tokens: lvTokens({
    page: '#0a0a0a', card: '#161616', side: '#000000', side2: '#101010',
    ink: '#ffffff', ink2: '#ececec', faint: '#cfcfcf', line: '#9a9a9a',
    gold: '#ffd54a', gold2: '#ffe58a', accent: '#ffd54a', ok: '#7fd4ff', warn: '#ffb03a',
    narr: '#ffffff', speech: '#ffe066', think: '#a0dcff',
  }, { accentInk: '#000000', tint: '#262626', shadow: 'rgba(0,0,0,.7)', fld: 'rgba(0,0,0,.5)', fll: 'rgba(255,255,255,.06)', cyl: 'rgba(0,0,0,.55)', hi: '#2e2e2e', mid: '#1c1c1c', lo: '#0c0c0c', ln: 'rgba(0,0,0,.7)', hl: 'rgba(255,255,255,.14)' }),
  mosaic: { roman: { G: '#101010', L: '#000000', Y: '#0a0a0a', O: '#3a3010', R: '#1c1c1c', grout: '#000000', veil: 0.5 }, geo: { G: '#101010', L: '#000000', Y: '#0a0a0a', O: '#3a3010', R: '#1c1c1c', grout: '#000000', veil: 0.5 } },
});
export const LV_LIGHT = Object.freeze({
  id: 'lv-light', title: 'Для слабовидящих · светлая', dark: false,
  tokens: lvTokens({
    page: '#ffffff', card: '#f6f3ec', side: '#ece8de', side2: '#e0dbcd',
    ink: '#000000', ink2: '#1c1c1c', faint: '#3b3b3b', line: '#4a4a4a',
    gold: '#5a3600', gold2: '#3d2400', accent: '#0b3d91', ok: '#003a66', warn: '#662900',
    narr: '#111111', speech: '#4a2400', think: '#082a5e',
  }, { accentInk: '#ffffff', tint: '#e6e1d3', shadow: 'rgba(0,0,0,.25)', fld: 'rgba(0,0,0,.12)', fll: 'rgba(255,255,255,.6)', cyl: 'rgba(0,0,0,.14)', hi: '#f6f3ec', mid: '#e3ded0', lo: '#cfc9b8', ln: 'rgba(0,0,0,.5)', hl: 'rgba(255,255,255,.8)' }),
  mosaic: { roman: { G: '#f1eee6', L: '#d6d0bf', Y: '#e8e4d8', O: '#d9c79a', R: '#d6d0bf', grout: '#ffffff', veil: 0.5 }, geo: { G: '#f1eee6', L: '#d6d0bf', Y: '#e8e4d8', O: '#d9c79a', R: '#d6d0bf', grout: '#ffffff', veil: 0.5 } },
});

export const PALETTES = Object.freeze([
  {
    id: 'marble', title: 'Паросский мрамор', dark: false,
    tokens: {
      page: '#f6f2ea', card: '#fffdf8', side: '#ece6d9', side2: '#e3dccb',
      ink: '#2b2a35', ink2: '#5c5a68', faint: '#8d8a96', line: '#cfc6b0',
      gold: '#a8812c', gold2: '#c9a24a', accent: '#2c3e6b', 'accent-ink': '#ffffff',
      tint: '#efe8d6', ok: '#4f7d5d', warn: '#9a4a2f', shadow: 'rgba(60,50,30,.18)',
      narr: '#7a3b5e', speech: '#3f6b3a', think: '#2c3e6b',
      'fl-d': 'rgba(90,70,30,.10)', 'fl-l': 'rgba(255,255,255,.45)', cyl: 'rgba(80,60,30,.10)',
      'vein-op': '.30', cap: '#efe9dc',
      'st-hi': '#f4efe3', 'st-mid': '#e7e0cf', 'st-lo': '#d3cab4', 'st-ln': 'rgba(95,78,40,.38)', 'st-hl': 'rgba(255,255,255,.7)',
    },
    mosaic: {
      roman: { G: '#f1ead9', L: '#7a7468', Y: '#b3b09b', O: '#dcc08c', R: '#cf8b72', grout: '#cfc5ad', veil: 0.30 },
      geo: { G: '#eee6d2', L: '#5c4739', Y: '#eee6d2', O: '#cfae6a', R: '#b7765b', grout: '#c8bca3', veil: 0.22 },
    },
  },
  {
    id: 'porphyry', title: 'Порфир', dark: true,
    tokens: {
      page: '#1d1220', card: '#2a1a2e', side: '#170d1a', side2: '#22142a',
      ink: '#efe4d2', ink2: '#c9b8a6', faint: '#8f7f8c', line: '#4a2f4d',
      gold: '#d4af5a', gold2: '#e8c978', accent: '#8a2f5c', 'accent-ink': '#fbeedd',
      tint: '#35203a', ok: '#8cc29a', warn: '#e08a63', shadow: 'rgba(0,0,0,.5)',
      narr: '#e1a0c4', speech: '#b6d68c', think: '#b7a4ec',
      'fl-d': 'rgba(0,0,0,.35)', 'fl-l': 'rgba(255,255,255,.05)', cyl: 'rgba(0,0,0,.45)',
      'vein-op': '.20', cap: '#2a1a2e',
      'st-hi': '#35253d', 'st-mid': '#281b2f', 'st-lo': '#1a1020', 'st-ln': 'rgba(0,0,0,.55)', 'st-hl': 'rgba(255,255,255,.10)',
    },
    mosaic: {
      roman: { G: '#241628', L: '#5c4a3c', Y: '#33233a', O: '#6f5530', R: '#7b3547', grout: '#180e1c', veil: 0.22 },
      geo: { G: '#4b3d52', L: '#1d1222', Y: '#4b3d52', O: '#7b6538', R: '#6e3445', grout: '#150b18', veil: 0.18 },
    },
  },
  {
    id: 'blackfig', title: 'Чернофигурная', dark: true,
    tokens: {
      page: '#121110', card: '#1c1a18', side: '#0c0b0a', side2: '#171513',
      ink: '#f0e3cf', ink2: '#c4b49c', faint: '#857a6a', line: '#3b3128',
      gold: '#d9772b', gold2: '#ef9a52', accent: '#c8601c', 'accent-ink': '#140d07',
      tint: '#27211b', ok: '#9bc08a', warn: '#e98a5a', shadow: 'rgba(0,0,0,.55)',
      narr: '#e7a27a', speech: '#a8c982', think: '#c3a9e6',
      'fl-d': 'rgba(0,0,0,.45)', 'fl-l': 'rgba(255,255,255,.045)', cyl: 'rgba(0,0,0,.5)',
      'vein-op': '.16', cap: '#1c1a18',
      'st-hi': '#2c2824', 'st-mid': '#1e1b18', 'st-lo': '#12100e', 'st-ln': 'rgba(0,0,0,.6)', 'st-hl': 'rgba(255,255,255,.08)',
    },
    mosaic: {
      roman: { G: '#1f1b17', L: '#4e3520', Y: '#2a2520', O: '#6c4b2a', R: '#7e3c27', grout: '#0f0d0b', veil: 0.22 },
      geo: { G: '#41382e', L: '#14100d', Y: '#41382e', O: '#7d6032', R: '#6e3b25', grout: '#0e0c0a', veil: 0.18 },
    },
  },
  {
    id: 'basalt', title: 'Базальт', dark: true,
    tokens: {
      page: '#17181a', card: '#212326', side: '#131416', side2: '#1d1e21',
      ink: '#e4e1d8', ink2: '#b5b2a8', faint: '#7e7c75', line: '#3a3c40',
      gold: '#a99a6c', gold2: '#c4b688', accent: '#6d8294', 'accent-ink': '#f4f1ea',
      tint: '#2b2c2f', ok: '#8aa890', warn: '#c59a78', shadow: 'rgba(0,0,0,.5)',
      narr: '#cba9a4', speech: '#a8bb92', think: '#a9acc9',
      'fl-d': 'rgba(0,0,0,.4)', 'fl-l': 'rgba(255,255,255,.045)', cyl: 'rgba(0,0,0,.45)',
      'vein-op': '.16', cap: '#212326',
      'st-hi': '#2d2f33', 'st-mid': '#222428', 'st-lo': '#16171a', 'st-ln': 'rgba(0,0,0,.55)', 'st-hl': 'rgba(255,255,255,.08)',
    },
    mosaic: {
      roman: { G: '#202225', L: '#5e5848', Y: '#2c2e32', O: '#5c553e', R: '#4b5560', grout: '#131416', veil: 0.22 },
      geo: { G: '#3a3c40', L: '#16171a', Y: '#3a3c40', O: '#6f6648', R: '#4f5b66', grout: '#101113', veil: 0.18 },
    },
  },
  {
    id: 'fresco', title: 'Помпейская фреска', dark: true,
    tokens: { page: '#3a1512', card: '#4a1d18', side: '#2b0f0d', side2: '#391512', ink: '#f7e8d2', ink2: '#e0c4aa', faint: '#b8978a', line: '#733229', gold: '#e0ac4c', gold2: '#f2c870', accent: '#d9a441', 'accent-ink': '#2a1008', tint: '#5c2a20', ok: '#a9cf95', warn: '#ffb08a', shadow: 'rgba(0,0,0,.55)', narr: '#f4b6a8', speech: '#cfdc92', think: '#a9cfe6', 'fl-d': 'rgba(0,0,0,.42)', 'fl-l': 'rgba(255,255,255,.05)', cyl: 'rgba(0,0,0,.48)', 'vein-op': '.18', cap: '#4a1d18', 'st-hi': '#5b2a22', 'st-mid': '#481e19', 'st-lo': '#30110f', 'st-ln': 'rgba(0,0,0,.58)', 'st-hl': 'rgba(255,255,255,.09)' },
    mosaic: {
      roman: { G: '#431a15', L: '#8a6232', Y: '#54251d', O: '#8f6a2c', R: '#1f4a4a', grout: '#240c0a', veil: 0.22 },
      geo: { G: '#6a2c22', L: '#2a0e0b', Y: '#6a2c22', O: '#9a722e', R: '#24504e', grout: '#220b09', veil: 0.18 },
    },
  },
  {
    id: 'olive', title: 'Оливковая роща', dark: false,
    tokens: { page: '#eeeddc', card: '#fbfaef', side: '#e0e0c8', side2: '#d3d4b6', ink: '#2a2e1c', ink2: '#505538', faint: '#777b5c', line: '#c2c4a0', gold: '#7d6a1e', gold2: '#a68e34', accent: '#56662a', 'accent-ink': '#ffffff', tint: '#e5e5cc', ok: '#47703a', warn: '#9c4f24', shadow: 'rgba(50,45,35,.18)', narr: '#83424e', speech: '#3d6628', think: '#35557a', 'fl-d': 'rgba(70,60,40,.10)', 'fl-l': 'rgba(255,255,255,.45)', cyl: 'rgba(70,60,40,.12)', 'vein-op': '.24', cap: '#f1f1e0', 'st-hi': '#f1f1e0', 'st-mid': '#ddddc2', 'st-lo': '#c4c6a2', 'st-ln': 'rgba(70,62,45,.40)', 'st-hl': 'rgba(255,255,255,.65)' },
    mosaic: {
      roman: { G: '#e9e8d3', L: '#6b7248', Y: '#aeb286', O: '#cdb968', R: '#b58a5c', grout: '#c6c6a4', veil: 0.28 },
      geo: { G: '#e6e5cd', L: '#4c5430', Y: '#e6e5cd', O: '#c2ab52', R: '#8e9a54', grout: '#bfc09c', veil: 0.22 },
    },
  },
  {
    id: 'malachite', title: 'Малахит', dark: true,
    tokens: { page: '#08201e', card: '#0f2d2a', side: '#061716', side2: '#0a211f', ink: '#e4f0e6', ink2: '#b4cdc2', faint: '#7f9d93', line: '#22504a', gold: '#c79a5b', gold2: '#e2bb7e', accent: '#1f8672', 'accent-ink': '#ffffff', tint: '#163b36', ok: '#8fd8a4', warn: '#f0a070', shadow: 'rgba(0,0,0,.55)', narr: '#e8b0b8', speech: '#c6dc8c', think: '#9fcbf0', 'fl-d': 'rgba(0,0,0,.42)', 'fl-l': 'rgba(255,255,255,.05)', cyl: 'rgba(0,0,0,.48)', 'vein-op': '.20', cap: '#0f2d2a', 'st-hi': '#1c453f', 'st-mid': '#11332f', 'st-lo': '#082220', 'st-ln': 'rgba(0,0,0,.58)', 'st-hl': 'rgba(255,255,255,.09)' },
    mosaic: {
      roman: { G: '#0e2a27', L: '#4f432a', Y: '#143531', O: '#6d5330', R: '#1c6a5a', grout: '#051312', veil: 0.22 },
      geo: { G: '#1d4b43', L: '#07201d', Y: '#1d4b43', O: '#7c5e36', R: '#1f7260', grout: '#04110f', veil: 0.18 },
    },
  },
  {
    id: 'frostmorn', title: 'Морозное утро', dark: false,
    tokens: { page: '#e9f3fd', card: '#ffffff', side: '#cfe4f8', side2: '#b9d7f3', ink: '#0f2552', ink2: '#33497a', faint: '#5f76a2', line: '#a9c8ea', gold: '#2456a6', gold2: '#4f86cf', accent: '#17469e', 'accent-ink': '#ffffff', tint: '#dcecfb', ok: '#1f6e68', warn: '#9a4636', shadow: 'rgba(30,60,110,.18)', narr: '#4a3f92', speech: '#0f5f86', think: '#2456a6', 'fl-d': 'rgba(30,70,130,.10)', 'fl-l': 'rgba(255,255,255,.55)', cyl: 'rgba(30,70,130,.12)', 'vein-op': '.22', cap: '#f4f9ff', 'st-hi': '#f6faff', 'st-mid': '#d6e8fa', 'st-lo': '#b4d0ee', 'st-ln': 'rgba(40,70,120,.34)', 'st-hl': 'rgba(255,255,255,.75)' },
    mosaic: {
      roman: { G: '#edf5fd', L: '#2f6cb8', Y: '#c6def5', O: '#7aaede', R: '#1d4d9c', grout: '#bcd5ee', veil: 0.22 },
      geo: { G: '#edf5fd', L: '#2f6cb8', Y: '#c6def5', O: '#7aaede', R: '#1d4d9c', grout: '#bcd5ee', veil: 0.22 },
    },
  },
  {
    id: 'bordofir', title: 'Ель и бордо', dark: true,
    tokens: { page: '#0a2218', card: '#541925', side: '#061a11', side2: '#061a11', ink: '#fbefdc', ink2: '#ecd4cc', faint: '#ddd6cc', line: '#7c4450', gold: '#e9c46e', gold2: '#fbdd98', accent: '#7a2436', 'accent-ink': '#ffffff', tint: '#061a11', ok: '#bfe8b0', warn: '#ffd0a0', shadow: 'rgba(0,0,0,.5)', narr: '#ffd2c8', speech: '#ecf0ae', think: '#cfe0ff', 'fl-d': 'rgba(0,0,0,.34)', 'fl-l': 'rgba(255,255,255,.07)', cyl: 'rgba(0,0,0,.4)', 'vein-op': '0', cap: '#541925', 'st-hi': '#1a4533', 'st-mid': '#0f2f22', 'st-lo': '#071b13', 'st-ln': 'rgba(0,0,0,.55)', 'st-hl': 'rgba(255,255,255,.09)' },
    mosaic: {
      roman: { G: '#0f3524', L: '#1d5a3a', Y: '#092217', O: '#a8863e', R: '#8a2438', grout: '#04120c', veil: 0.18 },
      geo: { G: '#0f3524', L: '#1d5a3a', Y: '#092217', O: '#a8863e', R: '#8a2438', grout: '#04120c', veil: 0.18 },
    },
  },
  {
    id: 'winternight', title: 'Зимняя ночь', dark: true,
    tokens: { page: '#0a1736', card: '#17326b', side: '#081230', side2: '#081230', ink: '#ffffff', ink2: '#dcecff', faint: '#a9c4e8', line: '#3f66ae', gold: '#a8d8ff', gold2: '#d8eeff', accent: '#2a62c4', 'accent-ink': '#ffffff', tint: '#081230', ok: '#a8e6d0', warn: '#ffd0b0', shadow: 'rgba(0,0,0,.5)', narr: '#d8c8ff', speech: '#bfeaff', think: '#a8d8ff', 'fl-d': 'rgba(0,0,0,.34)', 'fl-l': 'rgba(255,255,255,.07)', cyl: 'rgba(0,0,0,.4)', 'vein-op': '0', cap: '#17326b', 'st-hi': '#17326b', 'st-mid': '#17326b', 'st-lo': '#081230', 'st-ln': 'rgba(0,0,0,.45)', 'st-hl': 'rgba(255,255,255,.12)' },
    mosaic: {
      roman: { G: '#102552', L: '#1d4a94', Y: '#0a1838', O: '#8cc4f2', R: '#3a78c8', W: '#1c428a', Z: '#eef5ff', grout: '#050c20', veil: 0.18 },
      geo: { G: '#102552', L: '#1d4a94', Y: '#0a1838', O: '#8cc4f2', R: '#3a78c8', W: '#1c428a', Z: '#eef5ff', grout: '#050c20', veil: 0.18 },
    },
  },
  CLEAR_PALETTE,
  CLEAR2_PALETTE,
]);

/* ── цвет ── */
const HEX = /^#[0-9a-f]{6}$/i;
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const toHex = parts => '#' + parts.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const x = rgb(a); const y = rgb(b); return toHex(x.map((v, i) => v * (1 - t) + y[i] * t)); };
const luminance = hex => { const [r, g, b] = rgb(hex); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; };

/** Берёт только корректные #rrggbb, остальное заменяет серым, чтобы расчёт не падал. */
export function cleanColors(colors) {
  const result = {};
  for (const key of CUSTOM_KEYS) result[key] = HEX.test(colors?.[key] ?? '') ? colors[key] : '#888888';
  // необязательный цвет колонны: если не задан, колонна подбирается сама из цвета страницы
  if (HEX.test(colors?.side ?? '')) result.side = colors.side.toLowerCase();
  return result;
}

/** Из восьми цветов конструктора выводит все токены и цвета мозаики. */
export function deriveCustom(input) {
  const c = cleanColors(input);
  const dark = luminance(c.page) < 0.45;
  // цвет колонны: заданный в конструкторе или подобранный; второй оттенок градиента выводится из него
  const side = c.side ?? mix(c.page, c.ink, dark ? 0.12 : 0.06);
  const side2 = c.side ? mix(c.side, dark ? '#ffffff' : '#000000', 0.10) : mix(c.page, c.ink, dark ? 0.22 : 0.12);
  const line = mix(c.page, c.ink, dark ? 0.26 : 0.20);
  const tokens = {
    page: c.page, card: c.card, side, side2, ink: c.ink,
    ink2: mix(c.ink, c.page, 0.30), faint: mix(c.ink, c.page, 0.52), line,
    gold: c.gold, gold2: mix(c.gold, '#ffffff', 0.25), accent: c.accent,
    'accent-ink': luminance(c.accent) > 0.55 ? '#1b1712' : '#ffffff',
    tint: mix(c.card, c.gold, dark ? 0.16 : 0.12),
    ok: dark ? '#8cc29a' : '#4f7d5d', warn: dark ? '#e08a63' : '#9a4a2f',
    shadow: dark ? 'rgba(0,0,0,.5)' : 'rgba(60,50,30,.18)',
    narr: c.narr, speech: c.speech, think: c.think,
    'fl-d': dark ? 'rgba(0,0,0,.4)' : 'rgba(90,70,30,.10)', 'fl-l': dark ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.45)',
    cyl: dark ? 'rgba(0,0,0,.45)' : 'rgba(80,60,30,.10)', 'vein-op': dark ? '.18' : '.30', cap: c.card,
    'st-hi': dark ? mix(side, '#ffffff', 0.08) : mix(c.page, '#ffffff', 0.5), 'st-mid': side, 'st-lo': side2,
    'st-ln': dark ? 'rgba(0,0,0,.55)' : mix(line, c.ink, 0.35), 'st-hl': dark ? 'rgba(255,255,255,.10)' : 'rgba(255,255,255,.7)',
  };
  const G = mix(c.page, c.ink, dark ? 0.03 : 0.05);
  const GG = dark ? mix(c.page, c.ink, 0.20) : mix(c.page, c.gold, 0.10);
  const mosaic = {
    roman: dark
      ? { G, L: mix(G, c.gold, 0.30), Y: mix(G, c.ink, 0.10), O: mix(G, c.gold, 0.35), R: mix(G, c.accent, 0.50), grout: mix(G, '#000000', 0.35), veil: 0.22 }
      : { G, L: mix(G, c.ink, 0.50), Y: mix(G, c.ink, 0.28), O: mix(G, c.gold, 0.50), R: mix(G, c.accent, 0.50), grout: mix(G, c.ink, 0.15), veil: 0.30 },
    geo: dark
      ? { G: GG, L: mix(c.page, '#000000', 0.30), Y: GG, O: mix(GG, c.gold, 0.45), R: mix(GG, c.accent, 0.40), grout: mix(c.page, '#000000', 0.40), veil: 0.18 }
      : { G: GG, L: mix(GG, c.ink, 0.62), Y: GG, O: mix(GG, c.gold, 0.55), R: mix(GG, c.accent, 0.55), grout: mix(GG, c.ink, 0.12), veil: 0.22 },
  };
  return { id: 'custom', title: 'Моя палитра', dark, tokens, mosaic };
}

/** Убранные палитры: у кого сохранена такая, получает замену, а не палитру по умолчанию. */
const MOVED = { aegean: 'marble', yule: 'bordofir', bordo: 'bordofir', cranberry: 'frostmorn', chimes: 'yulefir', feast: 'yulefir', yulebordo: 'yulefir' };

/** Палитра по настройкам: своя, если выбрана и задана, иначе встроенная (по умолчанию первая). */
export function resolvePalette(settings, palettes = PALETTES) {
  if (typeof settings.theme === 'string' && settings.theme.startsWith('u:')) {
    const own = (settings.themes ?? []).find(t => t.id === settings.theme);
    if (own) return { ...deriveCustom(own.colors), id: own.id, title: own.name };
  }
  if (settings.theme === 'custom' && settings.custom) return deriveCustom(settings.custom);
  const id = MOVED[settings.theme] ?? settings.theme;
  return palettes.find(p => p.id === id) ?? palettes[0];
}
