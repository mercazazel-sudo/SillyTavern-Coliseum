/** Куда подключён лорбук: все чаты, этот чат, персонаж (основной и дополнительные), персона. */
import * as st from './st.js';

const wi = () => import('/scripts/world-info.js');
const baseName = avatar => String(avatar).replace(/\.[^/.]+$/, '');   // так Таверна называет персонажа в charLore
const indexOf = avatar => {
  const id = st.ctx().characters.findIndex(ch => ch.avatar === avatar);
  if (id < 0) throw new Error('персонаж не найден');
  return id;
};

export async function globalBooks() { return [...(await wi()).selected_world_info]; }
export async function setGlobal(book, on) {
  const index = st.ctx().getWorldInfoNames().indexOf(book);
  if (index < 0) throw new Error(`лорбук ${book} не найден`);
  const $ = globalThis.jQuery;
  $(`#world_info option[value="${index}"]`).prop('selected', on);
  $('#world_info').trigger('change');
}

export const chatBook = () => st.ctx().chatMetadata?.world_info ?? '';
export async function setChatBook(book) {
  if (!st.ctx().getCurrentChatId()) throw new Error('сначала открой чат');
  const metadata = st.ctx().chatMetadata;
  if (book) metadata.world_info = book;
  else delete metadata.world_info;
  await st.ctx().saveMetadata();
}

export const primaryBook = avatar => st.ctx().characters[indexOf(avatar)]?.data?.extensions?.world ?? '';
export async function setPrimaryBook(avatar, book) {
  const id = indexOf(avatar);
  if (String(st.ctx().characterId) === String(id) && st.generating()) throw new Error('Идёт генерация: поменяй после ответа.');
  const { writeExtensionField } = await import('/scripts/extensions.js');
  await writeExtensionField(id, 'world', book);
  // при отказе сервера Таверна только пишет в консоль: убеждаемся, что дошло
  const res = await fetch('/api/characters/get', { method: 'POST', headers: st.ctx().getRequestHeaders(), body: JSON.stringify({ avatar_url: avatar }) });
  if (!res.ok || ((await res.json()).data?.extensions?.world ?? '') !== book) throw new Error('сервер не сохранил привязку.');
  await st.refreshNativeForm(id);
}

export async function extraBooks(avatar) {
  const { world_info: info } = await wi();
  return [...(info.charLore?.find(item => item.name === baseName(avatar))?.extraBooks ?? [])];
}
export async function setExtraBook(avatar, book, on) {
  const { world_info: info } = await wi();
  const name = baseName(avatar);
  info.charLore ??= [];
  let item = info.charLore.find(entry => entry.name === name);
  if (!item) { item = { name, extraBooks: [] }; info.charLore.push(item); }
  item.extraBooks = on ? [...new Set([...(item.extraBooks ?? []), book])] : (item.extraBooks ?? []).filter(b => b !== book);
  if (!item.extraBooks.length) info.charLore.splice(info.charLore.indexOf(item), 1);
  st.ctx().saveSettingsDebounced();
}

export const personaBook = id => st.ctx().powerUserSettings.persona_descriptions?.[id]?.lorebook ?? '';
export async function setPersonaBook(id, book) {
  const power = st.ctx().powerUserSettings;
  const active = id === await st.activePersonaId();
  // у надетой персоны дескриптор создаёт сама Таверна: она переносит в него текущее описание
  const data = active
    ? (await import('/scripts/personas.js')).getOrCreatePersonaDescriptor()
    : (power.persona_descriptions[id] ??= { description: '', position: 0, depth: 2, role: 0, lorebook: '', connections: [], title: '' });
  data.lorebook = book;
  if (active) power.persona_description_lorebook = book;
  st.ctx().saveSettingsDebounced();
}

/** Всё, куда подключена одна книга. */
export async function whereUsed(book) {
  const c = st.ctx();
  const extras = await Promise.all(c.characters.map(async ch => ((await extraBooks(ch.avatar)).includes(book) ? ch : null)));
  return {
    primary: c.characters.filter(ch => ch.data?.extensions?.world === book),
    extra: extras.filter(Boolean),
    personas: st.personas().filter(p => personaBook(p.id) === book),
    chat: chatBook() === book,
  };
}
