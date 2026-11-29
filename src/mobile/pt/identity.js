/** Имя, аватар, теги и удаление персонажа. Всё делается функциями и маршрутами самой Таверны. */
import * as st from './st.js';
import { confirmed } from './ui.js';

const AVATAR_SIDE = 1536;

/** Переводит картинку в PNG и уменьшает: сервер Таверны сам этого не делает, а при отказе чтения молча отвечает «успех». */
export async function prepare(file) {
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error('браузер не прочитал эту картинку.'); });
  const ratio = Math.min(1, AVATAR_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * ratio);
  canvas.height = Math.round(bitmap.height * ratio);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise(done => canvas.toBlob(done, 'image/png'));
  if (!blob) throw new Error('не удалось подготовить картинку.');
  return new File([blob], 'avatar.png', { type: 'image/png' });
}

const indexOf = avatar => {
  const id = st.ctx().characters.findIndex(ch => ch.avatar === avatar);
  if (id < 0) throw new Error('персонаж не найден');
  return id;
};

/** Возвращает новое имя файла карточки или '' если имя не меняли. */
export async function rename(avatar) {
  const old = st.ctx().characters[indexOf(avatar)].name;
  const name = (await st.ctx().Popup.show.input('Переименовать персонажа', 'Новое имя', old))?.trim();
  if (!name || name === old) return '';
  // из «???» сервер сделает пустое имя файла, и персонаж пропадёт из списка
  const { getSanitizedFilename } = await import('/scripts/utils.js');
  if (!await getSanitizedFilename(name)) throw new Error('такое имя не годится для файла.');
  // родное переименование работает только с открытым персонажем: оно переносит чаты, теги и привязки
  await st.openCharacter(avatar);
  const { renameCharacter } = await import('/script.js');
  await renameCharacter(name, { silent: false });
  return st.ctx().characters[st.ctx().characterId]?.avatar ?? '';
}

export async function setAvatar(avatar, file) {
  const id = indexOf(avatar);
  if (st.generating()) throw new Error('Идёт генерация: поменяй после ответа.');
  const picture = await prepare(file);
  if (!await confirmed(`Заменить картинку персонажа «${st.ctx().characters[id].name}»? Старую вернуть будет нельзя.`)) return false;
  const form = new FormData();
  form.append('avatar', picture);
  form.append('avatar_url', avatar);
  const res = await fetch('/api/characters/edit-avatar', { method: 'POST', headers: st.ctx().getRequestHeaders({ omitContentType: true }), body: form });
  if (!res.ok) throw new Error(`сервер не принял картинку (HTTP ${res.status}).`);
  // браузер держит старую картинку: перечитываем
  await Promise.all([st.thumb('avatar', avatar), `/characters/${encodeURIComponent(avatar)}`].map(url => fetch(url, { cache: 'reload' })));
  const { getOneCharacter } = await import('/script.js');
  await getOneCharacter(avatar);
  await st.refreshNativeForm(id);
  return true;
}

export async function tagsOf(avatar) {
  const { tags, tag_map: map } = await import('/scripts/tags.js');
  const own = new Set(map[avatar] ?? []);
  return { own: tags.filter(tag => own.has(tag.id)), other: tags.filter(tag => !own.has(tag.id)).map(tag => tag.name).sort((a, b) => a.localeCompare(b, 'ru')) };
}

export async function addTag(avatar, typed) {
  const name = typed.trim();
  if (!name) return;
  const module = await import('/scripts/tags.js');
  let tag = module.tags.find(item => item.name.toLowerCase() === name.toLowerCase());
  if (!tag) {
    // создание тега Таверна наружу не отдаёт: повторяем поля её newTag()
    const { uuidv4 } = await import('/scripts/utils.js');
    tag = { id: uuidv4(), name, folder_type: 'NONE', filter_state: 'UNDEFINED', sort_order: Math.max(0, ...module.tags.map(item => item.sort_order ?? 0)) + 1,
      is_hidden_on_character_card: false, color: '', color2: '', create_date: Date.now() };
    module.tags.push(tag);
  }
  module.addTagsToEntity(tag, avatar);
}

export async function removeTag(avatar, tagId) {
  const { tags, removeTagFromEntity } = await import('/scripts/tags.js');
  const tag = tags.find(item => item.id === tagId);
  if (tag) removeTagFromEntity(tag, avatar);
}

/** Спрашивает подтверждение (чаты по умолчанию остаются). false — передумали. */
export async function remove(avatar, beforeDelete) {
  const name = st.ctx().characters[indexOf(avatar)].name;
  const { Popup, POPUP_TYPE, POPUP_RESULT } = st.ctx();
  const text = document.createElement('div');
  text.textContent = `Удалить персонажа «${name}»? Вернуть будет нельзя.`;
  const popup = new Popup(text, POPUP_TYPE.CONFIRM, '', { okButton: 'Удалить', cancelButton: 'Отмена',
    customInputs: [{ id: 'cm_delete_chats', label: 'Удалить и все чаты с ним', type: 'checkbox', defaultState: false }] });
  if (await popup.show() !== POPUP_RESULT.AFFIRMATIVE) return false;
  if (st.generating()) throw new Error('Идёт генерация: удаляй после ответа.');
  beforeDelete();
  const { deleteCharacter } = await import('/script.js');
  if (!await deleteCharacter(avatar, { deleteChats: !!popup.inputResults?.get('cm_delete_chats') })) throw new Error('Таверна не удалила персонажа.');
  return true;
}
