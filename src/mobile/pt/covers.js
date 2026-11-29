/**
 * Обложки лорбуков. Сама книга не меняется: уменьшенная картинка лежит в файлах пользователя Таверны (/user/files),
 * а связь «книга → файл» в настройках расширений, поэтому обложки общие для всех устройств.
 */
import { ctx, report } from './st.js';
import { esc } from './ui.js';

const PREFIX = '/user/files/mt-cover-';   // удаляем только то, что сами положили
const SIDE = 600;

function store() {
  const settings = ctx().extensionSettings;
  settings.mobileThemes ??= {};
  return (settings.mobileThemes.covers ??= {});
}
export const cover = book => (Object.hasOwn(store(), book) ? store()[book] : '');

async function shrink(file) {
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error('браузер не прочитал эту картинку.'); });
  const ratio = Math.min(1, SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
  canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.85).split(',')[1];
}

const post = (url, body) => fetch(url, { method: 'POST', headers: ctx().getRequestHeaders(), body: JSON.stringify(body) });

/** Файл уже не нужен; если убрать его не вышло, это только лишняя картинка на диске. */
async function erase(path) {
  if (!path?.startsWith(PREFIX)) return;
  try {
    const res = await post('/api/files/delete', { path });
    if (!res.ok && res.status !== 404) report('удалить файл обложки', new Error(`HTTP ${res.status}`));
  } catch (error) { report('удалить файл обложки', error); }
}

export async function setCover(book, file) {
  const data = await shrink(file);
  const res = await post('/api/files/upload', { name: `mt-cover-${Date.now()}.jpg`, data });
  if (!res.ok) throw new Error(`сервер не принял картинку (HTTP ${res.status}).`);
  const { path } = await res.json();
  const old = cover(book);
  store()[book] = path;
  ctx().saveSettingsDebounced();
  await erase(old);
}

/** Книгу переименовали: файл картинки тот же, меняется только имя в записи. */
export function renameCover(from, to) {
  const path = cover(from);
  if (!path) return;
  delete store()[from];
  store()[to] = path;
  ctx().saveSettingsDebounced();
}

export async function removeCover(book) {
  const old = cover(book);
  if (!old) return;
  delete store()[book];
  ctx().saveSettingsDebounced();
  await erase(old);
}

/** Картинка в плитке; если файл не загрузился, оболочка уберёт <img>, и останется буква. */
export const coverAva = (book, path) =>
  `<span class="cm-ava cm-cover" aria-hidden="true">${esc(String(book).slice(0, 1))}${path ? `<img src="${esc(path)}" alt="" loading="lazy">` : ''}</span>`;

/** Раздел на странице лорбука. */
export function coverSection(book) {
  const path = cover(book);
  return `<section class="cm-card2 mt-cover-box"><h4>Обложка</h4>
    ${path ? coverAva(book, path) : ''}
    <div class="${path ? 'cm-pair' : ''}"><label class="cm-plain cm-upload">${path ? 'Сменить' : 'Добавить обложку'}<input type="file" accept="image/*" data-field="cover-file"></label>
    ${path ? '<button type="button" class="cm-plain cm-danger" data-sub="drop-cover">Убрать</button>' : ''}</div>
  </section>`;
}
