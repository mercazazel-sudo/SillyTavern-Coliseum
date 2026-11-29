/**
 * Папки лорбуков. Это только раскладка в нашей «Библиотеке»: сами файлы книг не трогаются.
 * Лежат в настройках расширений Таверны, поэтому общие для всех устройств.
 */
import { ctx } from './st.js';

function store() {
  const settings = ctx().extensionSettings;
  settings.mobileThemes ??= {};
  settings.mobileThemes.folders ??= [];
  settings.mobileThemes.bookFolder ??= {};
  return settings.mobileThemes;
}
const save = () => ctx().saveSettingsDebounced();
const clean = name => String(name ?? '').trim().slice(0, 60);

export const folders = () => [...store().folders].sort((a, b) => a.localeCompare(b, 'ru'));
export function folderOf(book) {
  const { folders: list, bookFolder } = store();
  return list.includes(bookFolder[book]) ? bookFolder[book] : '';
}
/** Пустое имя папки убирает книгу из папок. */
export function setFolder(book, folder) {
  const { bookFolder } = store();
  if (folder) bookFolder[book] = folder;
  else delete bookFolder[book];
  save();
}
/** Книгу переименовали: она остаётся в своей папке. */
export function renameBook(from, to) {
  const { bookFolder } = store();
  if (!Object.hasOwn(bookFolder, from)) return;
  bookFolder[to] = bookFolder[from];
  delete bookFolder[from];
  save();
}
export function createFolder(name) {
  const folder = clean(name);
  if (!folder) return '';
  if (!store().folders.includes(folder)) { store().folders.push(folder); save(); }
  return folder;
}
export function renameFolder(from, to) {
  const folder = clean(to);
  const data = store();
  if (!folder || folder === from) return from;
  if (data.folders.includes(folder)) throw new Error('папка с таким названием уже есть.');
  data.folders = [...new Set(data.folders.map(f => (f === from ? folder : f)))];
  for (const [book, f] of Object.entries(data.bookFolder)) if (f === from) data.bookFolder[book] = folder;
  save();
  return folder;
}
/** Удаляет только папку: книги из неё остаются без папки. */
export function removeFolder(name) {
  const data = store();
  data.folders = data.folders.filter(f => f !== name);
  for (const [book, f] of Object.entries(data.bookFolder)) if (f === name) delete data.bookFolder[book];
  save();
}
