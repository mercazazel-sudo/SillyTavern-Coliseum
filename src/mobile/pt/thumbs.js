/**
 * «Настройка миниатюры» (по образцу Колизея): у персонажа и персоны свой масштаб и сдвиг картинки в маленьких кружках
 * и квадратах. Файлы не меняются, кадр задаётся стилями. Большой портрет на странице остаётся как был.
 * Лежит в настройках расширений Таверны, поэтому общее для всех устройств.
 */
import { ctx, report } from './st.js';
import { ava } from './ui.js';

const LIMITS = { zoom: [100, 320], x: [0, 100], y: [0, 100] };
const DEFAULT = { zoom: 100, x: 50, y: 8 };   // опора ближе к верху: там обычно лицо
const LABELS = { zoom: 'Масштаб', x: 'Влево — вправо', y: 'Вверх — вниз' };
const FOLDERS = { avatar: 'characters', persona: 'User Avatars' };
const PLACES = ':is(.cm-ava, #chat .mesAvatarWrapper .avatar)';   // и кружки, и все арки: кадр у персонажа один

function store() {
  const settings = ctx().extensionSettings;
  settings.mobileThemes ??= {};
  return (settings.mobileThemes.thumbs ??= {});
}
const keyOf = (type, id) => `${type}/${id}`;
const clamp = (value, [min, max], fallback) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(Math.max(Math.round(n), min), max) : fallback;
};
const normalize = raw => Object.fromEntries(Object.keys(DEFAULT).map(k => [k, clamp(raw?.[k], LIMITS[k], DEFAULT[k])]));

export const has = (type, id) => Object.hasOwn(store(), keyOf(type, id));
export const any = () => Object.keys(store()).length > 0;
const get = (type, id) => normalize(store()[keyOf(type, id)]);

let style = null;
let sources = () => {};   // появилась или пропала настройка: картинки надо перевести на оригинал или вернуть

function rule(key, raw) {
  const cut = key.indexOf('/');
  const type = key.slice(0, cut);
  if (!FOLDERS[type]) return '';
  const file = `file=${encodeURIComponent(key.slice(cut + 1))}`;
  // копия Таверны (/thumbnail?type=…) и оригинал (/characters/…): имя файла в обоих стоит в параметре file
  const images = [`[src*="type=${type}"]`, `[src^="/${encodeURIComponent(FOLDERS[type])}/"]`]
    .flatMap(from => [`img${from}[src$="${file}"]`, `img${from}[src*="${file}&"]`]);
  const t = normalize(raw);
  const at = `${t.x}% ${t.y}%`;
  return `body.col-mob ${PLACES} :is(${images.join(', ')}) { object-fit: cover !important; object-position: ${at} !important; transform: scale(${t.zoom / 100}) !important; transform-origin: ${at} !important; }`;
}
function paint() {
  if (!style) return;
  try { style.textContent = Object.entries(store()).map(([key, raw]) => rule(key, raw)).join('\n'); }
  catch (error) { report('миниатюры', error); }
}

function change(type, id, value) {
  const before = has(type, id);
  const t = value && normalize(value);
  if (t && Object.keys(DEFAULT).some(k => t[k] !== DEFAULT[k])) store()[keyOf(type, id)] = t;
  else delete store()[keyOf(type, id)];
  ctx().saveSettingsDebounced();
  paint();
  if (before !== has(type, id)) sources();
}
export const reset = (type, id) => { if (has(type, id)) change(type, id, null); };
/** Переименование меняет имя файла карточки: настройка переезжает вместе с ним. */
export function move(type, from, to) {
  if (!has(type, from)) return;
  const value = get(type, from);
  change(type, from, null);
  change(type, to, value);
}

export function startThumbs(doc, onSources) {
  style = doc.createElement('style');
  style.id = 'cm-thumbs';
  doc.head.append(style);
  sources = onSources;
  paint();
  return { stop() { style?.remove(); style = null; sources = () => {}; } };
}

const shown = (key, value) => (key === 'zoom' ? `${value}%` : String(value));

/** Кнопка и раскрывающаяся панель: квадратный предпросмотр и три ползунка. */
export function thumbPanel(type, id, name, open) {
  const button = `<button type="button" class="cm-plain cm-thumb-open" data-sub="thumb" aria-expanded="${open}">Настройка миниатюры</button>`;
  if (!open) return button;
  const t = get(type, id);
  const rows = Object.entries(LIMITS).map(([key, [min, max]]) => `<label class="cm-thumb-row"><span>${LABELS[key]}</span><output data-thumb-out="${key}">${shown(key, t[key])}</output>
    <input type="range" min="${min}" max="${max}" value="${t[key]}" data-thumb="${key}"></label>`).join('');
  return `${button}<div class="cm-thumb"><div class="cm-thumb-prev">${ava(type, id, name)}</div>${rows}
    <button type="button" class="cm-plain" data-sub="thumb-reset">Сбросить</button></div>`;
}

/** true, если это был ползунок миниатюры. */
export function thumbInput(type, id, target) {
  const key = target.dataset.thumb;
  if (!key) return false;
  change(type, id, { ...get(type, id), [key]: target.value });
  const out = target.closest('.cm-thumb')?.querySelector(`[data-thumb-out="${key}"]`);
  if (out) out.textContent = shown(key, Number(target.value));
  return true;
}
