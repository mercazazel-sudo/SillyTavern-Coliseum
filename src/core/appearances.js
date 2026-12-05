import { PALETTES, CLEAR_PALETTE, CLEAR2_PALETTE } from './palettes.js';

const camelotPalette = (id, title, dark, tokens, mosaic) => ({ id, title, dark, tokens, mosaic });

export const CAMELOT_PALETTES = Object.freeze([
  camelotPalette('limestone', 'Известняк', false, {
    page: '#ece8df', card: '#faf7f0', side: '#ddd8cb', side2: '#cec8b8', ink: '#25262b', ink2: '#55565e', faint: '#85868d',
    line: '#bdb7a4', gold: '#8a6a1f', gold2: '#b08d3a', accent: '#8c2d2d', 'accent-ink': '#ffffff', tint: '#e6dfcb', ok: '#4f7d5d', warn: '#9a4a2f', shadow: 'rgba(40,40,30,.2)',
    narr: '#7a3b4e', speech: '#3d6a3a', think: '#2f4a82', 'fl-d': 'rgba(60,55,40,.10)', 'fl-l': 'rgba(255,255,255,.40)', cyl: 'rgba(60,55,40,.14)',
    'vein-op': '0', cap: '#e9e5da', 'st-hi': '#e9e5da', 'st-mid': '#d7d2c3', 'st-lo': '#bdb7a5', 'st-ln': 'rgba(70,64,48,.45)', 'st-hl': 'rgba(255,255,255,.55)',
  }, { roman: { G: '#e4dfd2', L: '#a79f89', Y: '#d8d2c2', O: '#c4a15a', R: '#b46a5c', grout: '#bdb5a0', veil: .14 }, geo: { G: '#e4dfd2', L: '#a79f89', Y: '#d8d2c2', O: '#c4a15a', R: '#b46a5c', grout: '#bdb5a0', veil: .14 } }),
  camelotPalette('azure', 'Лазурный стяг', true, {
    page: '#0e1424', card: '#172138', side: '#0a0f1c', side2: '#111a2e', ink: '#e8e4d6', ink2: '#b9bdcc', faint: '#7b8296',
    line: '#2c3a5c', gold: '#d4af5a', gold2: '#ebca7c', accent: '#3f6fc0', 'accent-ink': '#ffffff', tint: '#1f2d4c', ok: '#8cc29a', warn: '#e08a63', shadow: 'rgba(0,0,0,.55)',
    narr: '#e0a9bd', speech: '#b3d68e', think: '#9db6f0', 'fl-d': 'rgba(0,0,0,.40)', 'fl-l': 'rgba(255,255,255,.05)', cyl: 'rgba(0,0,0,.45)',
    'vein-op': '0', cap: '#172138', 'st-hi': '#26324f', 'st-mid': '#1a2440', 'st-lo': '#0f1629', 'st-ln': 'rgba(0,0,0,.6)', 'st-hl': 'rgba(160,190,255,.12)',
  }, { roman: { G: '#1b2540', L: '#0c1224', Y: '#16203a', O: '#6e6034', R: '#2f4f8a', grout: '#0a1020', veil: .22 }, geo: { G: '#1b2540', L: '#0c1224', Y: '#16203a', O: '#6e6034', R: '#2f4f8a', grout: '#0a1020', veil: .22 } }),
  camelotPalette('crimson', 'Багряный дом', true, {
    page: '#1b0f10', card: '#2b1719', side: '#140a0b', side2: '#1f1112', ink: '#f0e4d2', ink2: '#cdb8a6', faint: '#8f7a77',
    line: '#4a2a2c', gold: '#d4a94f', gold2: '#e9c777', accent: '#a8322f', 'accent-ink': '#fbeedd', tint: '#3a2022', ok: '#8cc29a', warn: '#e8946a', shadow: 'rgba(0,0,0,.55)',
    narr: '#e6a3a3', speech: '#b8d48c', think: '#b7a6ea', 'fl-d': 'rgba(0,0,0,.45)', 'fl-l': 'rgba(255,255,255,.045)', cyl: 'rgba(0,0,0,.5)',
    'vein-op': '0', cap: '#2b1719', 'st-hi': '#3a2427', 'st-mid': '#2a1a1c', 'st-lo': '#1a0e10', 'st-ln': 'rgba(0,0,0,.6)', 'st-hl': 'rgba(255,200,190,.10)',
  }, { roman: { G: '#2b191b', L: '#120809', Y: '#241416', O: '#7a5a2c', R: '#7e2b2b', grout: '#0f0707', veil: .22 }, geo: { G: '#2b191b', L: '#120809', Y: '#241416', O: '#7a5a2c', R: '#7e2b2b', grout: '#0f0707', veil: .22 } }),
  camelotPalette('forest', 'Лесной удел', true, {
    page: '#0f1812', card: '#18261d', side: '#0a110c', side2: '#112017', ink: '#e6e6d2', ink2: '#b6c0aa', faint: '#7b8a78',
    line: '#2b4533', gold: '#c7a54a', gold2: '#e0c070', accent: '#3e7a4e', 'accent-ink': '#ffffff', tint: '#1f3326', ok: '#94cf9f', warn: '#e0925f', shadow: 'rgba(0,0,0,.55)',
    narr: '#dfa7b8', speech: '#bdda8a', think: '#a6b9ee', 'fl-d': 'rgba(0,0,0,.42)', 'fl-l': 'rgba(255,255,255,.05)', cyl: 'rgba(0,0,0,.48)',
    'vein-op': '0', cap: '#18261d', 'st-hi': '#243a2b', 'st-mid': '#19281e', 'st-lo': '#0f1a13', 'st-ln': 'rgba(0,0,0,.6)', 'st-hl': 'rgba(190,255,200,.10)',
  }, { roman: { G: '#1a2a20', L: '#0a120d', Y: '#15231a', O: '#6f5f2e', R: '#34693f', grout: '#09100b', veil: .22 }, geo: { G: '#1a2a20', L: '#0a120d', Y: '#15231a', O: '#6f5f2e', R: '#34693f', grout: '#09100b', veil: .22 } }),
  camelotPalette('iron', 'Чёрное железо', true, {
    page: '#131517', card: '#1e2225', side: '#0d0f11', side2: '#181b1e', ink: '#e3e5e6', ink2: '#b2b8bc', faint: '#7a8286',
    line: '#353b40', gold: '#aeb8c2', gold2: '#cfd8e0', accent: '#6a8fa6', 'accent-ink': '#0f1417', tint: '#272d31', ok: '#8aa890', warn: '#c59a78', shadow: 'rgba(0,0,0,.55)',
    narr: '#d4aeb0', speech: '#a9c394', think: '#a9b4d8', 'fl-d': 'rgba(0,0,0,.42)', 'fl-l': 'rgba(255,255,255,.05)', cyl: 'rgba(0,0,0,.48)',
    'vein-op': '0', cap: '#1e2225', 'st-hi': '#2e3438', 'st-mid': '#212629', 'st-lo': '#15181a', 'st-ln': 'rgba(0,0,0,.6)', 'st-hl': 'rgba(255,255,255,.09)',
  }, { roman: { G: '#25292d', L: '#0f1113', Y: '#1d2124', O: '#6a7680', R: '#4e6577', grout: '#0c0e0f', veil: .22 }, geo: { G: '#25292d', L: '#0f1113', Y: '#1d2124', O: '#6a7680', R: '#4e6577', grout: '#0c0e0f', veil: .22 } }),
  camelotPalette('vellum', 'Пергамент хрониста', false, { page: '#e8dabb', card: '#f6ecd4', side: '#d9c79f', side2: '#cbb78b', ink: '#33210f', ink2: '#5a4228', faint: '#7f6746', line: '#bfa877', gold: '#8a5a12', gold2: '#a9761f', accent: '#7a2318', 'accent-ink': '#fff4e0', tint: '#ead9b2', ok: '#47682f', warn: '#98431a', shadow: 'rgba(50,45,35,.18)', narr: '#7d2f3c', speech: '#3c5c22', think: '#2c4a72', 'fl-d': 'rgba(70,60,40,.10)', 'fl-l': 'rgba(255,255,255,.45)', cyl: 'rgba(70,60,40,.12)', 'vein-op': '0', cap: '#ecdfc0', 'st-hi': '#ecdfc0', 'st-mid': '#d8c598', 'st-lo': '#bea872', 'st-ln': 'rgba(70,62,45,.40)', 'st-hl': 'rgba(255,255,255,.65)' },
    { roman: { G: '#e2d2ac', L: '#8f7548', Y: '#d5c295', O: '#b98e3c', R: '#9a4a32', grout: '#b8a272', veil: 0.14 }, geo: { G: '#e2d2ac', L: '#8f7548', Y: '#d5c295', O: '#b98e3c', R: '#9a4a32', grout: '#b8a272', veil: 0.14 } }),
  camelotPalette('mantle', 'Пурпурная мантия', true, { page: '#170f26', card: '#231838', side: '#100a1c', side2: '#1a1230', ink: '#ece6f6', ink2: '#c3b8d8', faint: '#8d82a6', line: '#41305f', gold: '#c9b6e4', gold2: '#e2d4f6', accent: '#7446b8', 'accent-ink': '#ffffff', tint: '#31224e', ok: '#93d0a8', warn: '#eb9a72', shadow: 'rgba(0,0,0,.55)', narr: '#eaa8cc', speech: '#bcd894', think: '#a3bcf6', 'fl-d': 'rgba(0,0,0,.42)', 'fl-l': 'rgba(255,255,255,.05)', cyl: 'rgba(0,0,0,.48)', 'vein-op': '0', cap: '#231838', 'st-hi': '#352753', 'st-mid': '#241940', 'st-lo': '#150e28', 'st-ln': 'rgba(0,0,0,.58)', 'st-hl': 'rgba(255,255,255,.09)' },
    { roman: { G: '#241a3b', L: '#0e0919', Y: '#1d1431', O: '#6a5890', R: '#57358a', grout: '#0b0714', veil: 0.22 }, geo: { G: '#241a3b', L: '#0e0919', Y: '#1d1431', O: '#6a5890', R: '#57358a', grout: '#0b0714', veil: 0.22 } }),
  camelotPalette('winter', 'Зимний замок', false, { page: '#e6ecf2', card: '#f9fbfd', side: '#d4dee8', side2: '#c4d1df', ink: '#1b2736', ink2: '#435266', faint: '#6a798d', line: '#b3c2d3', gold: '#56687e', gold2: '#7a8ea6', accent: '#2b4f7e', 'accent-ink': '#ffffff', tint: '#dee7f0', ok: '#2f6e5c', warn: '#9a4636', shadow: 'rgba(50,45,35,.18)', narr: '#74406c', speech: '#2f6650', think: '#29528f', 'fl-d': 'rgba(70,60,40,.10)', 'fl-l': 'rgba(255,255,255,.45)', cyl: 'rgba(70,60,40,.12)', 'vein-op': '0', cap: '#eaf0f6', 'st-hi': '#eaf0f6', 'st-mid': '#d0dbe6', 'st-lo': '#b2c2d4', 'st-ln': 'rgba(70,62,45,.40)', 'st-hl': 'rgba(255,255,255,.65)' },
    { roman: { G: '#dfe7ef', L: '#8a9db4', Y: '#d0dbe7', O: '#9fb2c8', R: '#5f7ea6', grout: '#b4c3d4', veil: 0.14 }, geo: { G: '#dfe7ef', L: '#8a9db4', Y: '#d0dbe7', O: '#9fb2c8', R: '#5f7ea6', grout: '#b4c3d4', veil: 0.14 } }),
  camelotPalette('mead', 'Медовый зал', true, { page: '#1c130a', card: '#2a1d10', side: '#140d07', side2: '#20160b', ink: '#f4e6ca', ink2: '#d3bd98', faint: '#9c876a', line: '#4c3820', gold: '#e0a22e', gold2: '#f6be55', accent: '#c8821a', 'accent-ink': '#1c1003', tint: '#3a2916', ok: '#a8cc84', warn: '#ee9060', shadow: 'rgba(0,0,0,.55)', narr: '#eaa890', speech: '#c8d67c', think: '#a8c4e4', 'fl-d': 'rgba(0,0,0,.42)', 'fl-l': 'rgba(255,255,255,.05)', cyl: 'rgba(0,0,0,.48)', 'vein-op': '0', cap: '#2a1d10', 'st-hi': '#3c2b18', 'st-mid': '#2b1e10', 'st-lo': '#190f08', 'st-ln': 'rgba(0,0,0,.58)', 'st-hl': 'rgba(255,255,255,.09)' },
    { roman: { G: '#2c1f11', L: '#110b05', Y: '#241a0e', O: '#86601f', R: '#7a4416', grout: '#0e0904', veil: 0.22 }, geo: { G: '#2c1f11', L: '#110b05', Y: '#241a0e', O: '#86601f', R: '#7a4416', grout: '#0e0904', veil: 0.22 } }),
  camelotPalette('hoarfrost', 'Морозное утро', false, { page: '#e9f3fd', card: '#ffffff', side: '#cfe4f8', side2: '#b9d7f3', ink: '#0f2552', ink2: '#33497a', faint: '#5f76a2', line: '#a9c8ea', gold: '#2456a6', gold2: '#4f86cf', accent: '#17469e', 'accent-ink': '#ffffff', tint: '#dcecfb', ok: '#1f6e68', warn: '#9a4636', shadow: 'rgba(30,60,110,.18)', narr: '#4a3f92', speech: '#0f5f86', think: '#2456a6', 'fl-d': 'rgba(30,70,130,.10)', 'fl-l': 'rgba(255,255,255,.55)', cyl: 'rgba(30,70,130,.12)', 'vein-op': '.22', cap: '#f4f9ff', 'st-hi': '#f6faff', 'st-mid': '#d6e8fa', 'st-lo': '#b4d0ee', 'st-ln': 'rgba(40,70,120,.34)', 'st-hl': 'rgba(255,255,255,.75)' }, { roman: { G: '#edf5fd', L: '#2f6cb8', Y: '#c6def5', O: '#7aaede', R: '#1d4d9c', grout: '#bcd5ee', veil: 0.22 }, geo: { G: '#edf5fd', L: '#2f6cb8', Y: '#c6def5', O: '#7aaede', R: '#1d4d9c', grout: '#bcd5ee', veil: 0.22 } }),
  camelotPalette('yulefir', 'Ель и бордо', true, { page: '#0a2218', card: '#541925', side: '#061a11', side2: '#061a11', ink: '#fbefdc', ink2: '#ecd4cc', faint: '#ddd6cc', line: '#7c4450', gold: '#e9c46e', gold2: '#fbdd98', accent: '#7a2436', 'accent-ink': '#ffffff', tint: '#061a11', ok: '#bfe8b0', warn: '#ffd0a0', shadow: 'rgba(0,0,0,.5)', narr: '#ffd2c8', speech: '#ecf0ae', think: '#cfe0ff', 'fl-d': 'rgba(0,0,0,.34)', 'fl-l': 'rgba(255,255,255,.07)', cyl: 'rgba(0,0,0,.4)', 'vein-op': '0', cap: '#541925', 'st-hi': '#1a4533', 'st-mid': '#0f2f22', 'st-lo': '#071b13', 'st-ln': 'rgba(0,0,0,.55)', 'st-hl': 'rgba(255,255,255,.09)' }, { roman: { G: '#0f3524', L: '#1d5a3a', Y: '#03160e', O: '#a8863e', R: '#8a2438', W: '#4e1722', grout: '#04120c', veil: 0.18 }, geo: { G: '#0f3524', L: '#1d5a3a', Y: '#03160e', O: '#a8863e', R: '#8a2438', W: '#4e1722', grout: '#04120c', veil: 0.18 } }),
  camelotPalette('wintereve', 'Зимняя ночь', true, { page: '#0a1736', card: '#17326b', side: '#081230', side2: '#081230', ink: '#ffffff', ink2: '#dcecff', faint: '#a9c4e8', line: '#3f66ae', gold: '#a8d8ff', gold2: '#d8eeff', accent: '#2a62c4', 'accent-ink': '#ffffff', tint: '#081230', ok: '#a8e6d0', warn: '#ffd0b0', shadow: 'rgba(0,0,0,.5)', narr: '#d8c8ff', speech: '#bfeaff', think: '#a8d8ff', 'fl-d': 'rgba(0,0,0,.34)', 'fl-l': 'rgba(255,255,255,.07)', cyl: 'rgba(0,0,0,.4)', 'vein-op': '0', cap: '#17326b', 'st-hi': '#17326b', 'st-mid': '#17326b', 'st-lo': '#081230', 'st-ln': 'rgba(0,0,0,.45)', 'st-hl': 'rgba(255,255,255,.12)' }, { roman: { G: '#102552', L: '#1d4a94', Y: '#0a1838', O: '#8cc4f2', R: '#3a78c8', W: '#1c428a', Z: '#eef5ff', grout: '#050c20', veil: 0.18 }, geo: { G: '#102552', L: '#1d4a94', Y: '#0a1838', O: '#8cc4f2', R: '#3a78c8', W: '#1c428a', Z: '#eef5ff', grout: '#050c20', veil: 0.18 } }),
  CLEAR_PALETTE,
  CLEAR2_PALETTE,
]);

const commonLabels = { masks: 'Маски', hand: 'Под рукой', chatlore: 'Лорбуки чата', trace: 'Что сработало из лорбуков', wiset: 'Настройки активации лорбуков' };

export const APPEARANCE_PROFILES = Object.freeze({
  coliseum: Object.freeze({
    id: 'coliseum', title: 'Колизей', description: 'Мрамор, мозаика, колонны и античные свитки',
    defaultPalette: 'marble', defaultBackground: 'geo', palettes: PALETTES,
    backgrounds: Object.freeze([['geo', 'Мозаика «Лепестки»'], ['round', 'Мозаика «Розетки»'], ['curl', 'Мозаика «Завитки»'], ['snow', 'Мозаика «Снегопад»'], ['imgmosaic', 'Мозаика: своё изображение'], ['img', 'Свой фон']]),
    labels: Object.freeze({ ...commonLabels, brand: 'Колизей', settings: 'Акрополь', home: 'Атриум', chars: 'Пантеон', lore: 'Библиотека', loreedit: 'Свиток лорбука', ext: 'Мастерская' }),
    helperSet: 'antiquity',
  }),
  camelot: Object.freeze({
    id: 'camelot', title: 'Камелот', description: 'Камень, зубцы, стрельчатые арки и драконы',
    defaultPalette: 'limestone', defaultBackground: 'tiles', palettes: CAMELOT_PALETTES,
    backgrounds: Object.freeze([['ashlar', 'Кладка «Крепостная стена»'], ['chain', 'Кольчуга «Стража»'], ['cathedral', 'Мозаика «Собор»'], ['flags', 'Плиты «Большой зал»'], ['tiles', 'Плиты «Эмаль»'], ['heraldry', 'Плиты «Зимние гербы»'], ['imgmosaic', 'Мозаика: своё изображение'], ['img', 'Свой фон']]),
    labels: Object.freeze({ ...commonLabels, brand: 'Камелот', settings: 'Цитадель', home: 'Большой зал', chars: 'Двор', lore: 'Скрипторий', loreedit: 'Свиток Скриптория', ext: 'Кузница' }),
    helperSet: 'fantasy',
  }),
});

export const appearanceProfile = id => APPEARANCE_PROFILES[id] ?? APPEARANCE_PROFILES.coliseum;
export const appearanceIds = () => Object.keys(APPEARANCE_PROFILES);
