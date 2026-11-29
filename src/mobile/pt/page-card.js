/**
 * Свой редактор карточки персонажа. Записываются только изменённые поля (merge-attributes), чат не переключается.
 * Имя, аватар, теги и редкие настройки остаются за родным редактором.
 */
import { renew } from './sharp.js';
import * as st from './st.js';
import * as identity from './identity.js';
import { ava, esc, options } from './ui.js';
import * as thumbs from './thumbs.js';

const ROLES = [['system', 'Система'], ['user', 'Пользователь'], ['assistant', 'Ассистент']];
// поле: подпись, строк в поле, откуда читать, как записать в карточку
const both = key => ({ get: ch => ch[key] ?? ch.data?.[key] ?? '', put: v => ({ [key]: v, data: { [key]: v } }) });
const inData = key => ({ get: ch => ch.data?.[key] ?? '', put: v => ({ data: { [key]: v } }) });
const depth = (key, fallback) => ({ get: ch => ch.data?.extensions?.depth_prompt?.[key] ?? fallback, put: v => ({ data: { extensions: { depth_prompt: { [key]: v } } } }) });
const FIELDS = {
  description: { label: 'Описание', rows: 12, ...both('description') },
  first_mes: { label: 'Первое сообщение', rows: 10, ...both('first_mes') },
  personality: { label: 'Характер', rows: 4, ...both('personality') },
  scenario: { label: 'Сценарий', rows: 4, ...both('scenario') },
  mes_example: { label: 'Примеры диалога', rows: 6, ...both('mes_example') },
  system_prompt: { label: 'Системный промпт', rows: 4, ...inData('system_prompt') },
  post_history_instructions: { label: 'Инструкции после истории', rows: 4, ...inData('post_history_instructions') },
  depth_prompt: { label: 'Заметка на глубине', rows: 4, ...depth('prompt', '') },
  depth: { label: 'Глубина', ...depth('depth', 4) },
  role: { label: 'Роль', ...depth('role', 'system') },
  creator_notes: { label: 'Заметки автора (модели не уходят)', rows: 4, get: ch => ch.data?.creator_notes ?? ch.creatorcomment ?? '', put: v => ({ creatorcomment: v, data: { creator_notes: v } }) },
};
const MAIN = ['description', 'first_mes'];
const MORE = ['personality', 'scenario', 'mes_example', 'system_prompt', 'post_history_instructions', 'depth_prompt'];

const merge = (target, source) => {
  for (const [key, value] of Object.entries(source)) {
    if (value && typeof value === 'object' && !Array.isArray(value)) merge(target[key] ??= {}, value);
    else target[key] = value;
  }
  return target;
};

/** Несохранённые правки живут здесь, а не в странице: уход с неё и повторное открытие их не теряют и не раздваивают. */
const drafts = new Map();

function draftFor(avatar) {
  if (drafts.has(avatar)) return drafts.get(avatar);
  const draft = { values: null, greetings: [], changed: new Set(), timer: 0, saving: Promise.resolve(), status: '', listening: false };
  const index = () => st.ctx().characters.findIndex(ch => ch.avatar === avatar);
  const hidden = () => { if (document.visibilityState === 'hidden') draft.flush(); };
  const listen = on => {
    if (draft.listening === on) return;
    draft.listening = on;
    const method = on ? 'addEventListener' : 'removeEventListener';
    document[method]('visibilitychange', hidden);
    window[method]('pagehide', draft.flush);
  };
  draft.setStatus = text => {
    draft.status = text;
    const el = document.querySelector(`#cm-page [data-status="${CSS.escape(avatar)}"]`);
    if (el) el.textContent = text;
  };
  const schedule = delay => { clearTimeout(draft.timer); draft.timer = setTimeout(draft.flush, delay); };
  draft.touch = key => { draft.changed.add(key); draft.setStatus('есть изменения'); listen(true); schedule(2000); };

  const write = async () => {
    clearTimeout(draft.timer);
    if (!draft.changed.size) return;
    if (index() < 0) { draft.changed.clear(); listen(false); throw new Error('персонажа больше нет, правки карточки не сохранены.'); }
    if (String(st.ctx().characterId) === String(index()) && st.generating()) { draft.setStatus('сохраню после ответа'); schedule(3000); return; }
    const keys = [...draft.changed];
    draft.changed.clear();
    const body = { avatar };
    for (const key of keys) merge(body, key === 'greetings' ? { data: { alternate_greetings: [...draft.greetings] } } : FIELDS[key].put(draft.values[key]));
    try {
      draft.setStatus('сохраняю');
      const res = await fetch('/api/characters/merge-attributes', { method: 'POST', headers: st.ctx().getRequestHeaders(), body: JSON.stringify(body) });
      if (!res.ok) throw new Error(`сервер не принял карточку (HTTP ${res.status})`);
      const { getOneCharacter } = await import('/script.js');
      const before = st.ctx().characters[index()];
      await getOneCharacter(avatar);
      if (st.ctx().characters[index()] === before) throw new Error('карточка не перечиталась после записи');
      await st.refreshNativeForm(index());
      if (!draft.changed.size) listen(false);
      draft.setStatus(draft.changed.size ? 'есть изменения' : 'сохранено');
    } catch (error) {
      for (const key of keys) draft.changed.add(key);
      draft.setStatus('не сохранено, повторю');
      schedule(8000);
      throw error;
    }
  };
  draft.flush = () => {
    draft.saving = draft.saving.then(() => st.attempt('сохранить карточку', write));
    return draft.saving;
  };
  drafts.set(avatar, draft);
  return draft;
}

export function cardPage(avatar, { redraw, open, native, close }) {
  let tags = { own: [], other: [] };
  const draft = draftFor(avatar);
  const opened = new Set();   // раскрытые разделы
  let framing = false;   // раскрыта ли настройка миниатюры
  const index = () => st.ctx().characters.findIndex(ch => ch.avatar === avatar);
  const character = () => st.ctx().characters[index()];

  const read = async () => {
    const { unshallowCharacter } = await import('/script.js');
    if (index() < 0) throw new Error('персонаж не найден');
    await unshallowCharacter(index());   // иначе тяжёлые поля пустые, и их можно затереть
    await draft.saving;   // запись подменяет объект персонажа: берём его только после неё
    const ch = character();
    if (ch.shallow) throw new Error('карточка не догрузилась');
    const values = Object.fromEntries(Object.entries(FIELDS).map(([key, field]) => [key, field.get(ch)]));
    let greetings = [...(ch.data?.alternate_greetings ?? [])];
    // ещё не записанное важнее того, что в карточке
    for (const key of draft.changed) {
      if (key === 'greetings') greetings = draft.greetings;
      else values[key] = draft.values[key];
    }
    Object.assign(draft, { values, greetings });
    if (!draft.changed.size) draft.status = '';
  };

  const area = key => `<label class="cm-block"><span>${FIELDS[key].label}</span><textarea class="text_pole" rows="${FIELDS[key].rows}" data-field="${key}">${esc(draft.values[key])}</textarea></label>`;
  const section = (id, title, body) => `<section class="cm-card2"><button type="button" class="cm-fold" data-sub="fold" data-id="${id}" aria-expanded="${opened.has(id)}"><span>${title}</span><i class="fa-solid fa-chevron-${opened.has(id) ? 'up' : 'down'}" aria-hidden="true"></i></button>${opened.has(id) ? body() : ''}</section>`;

  return {
    kind: 'card',
    title: () => character()?.name ?? 'Карточка',
    async load() {
      await read();
      tags = await identity.tagsOf(avatar);
    },
    html() {
      const ch = character();
      if (!ch) return '<p class="cm-empty">Этого персонажа больше нет.</p>';
      const { greetings, values, status } = draft;
      return `<section class="cm-card2 cm-hero">
          <div class="cm-portrait">${ava('avatar', ch.avatar, ch.name)}</div>
          <h3>${esc(ch.name)}</h3>
          <div class="cm-pair">
            <button type="button" class="cm-plain" data-sub="rename">Переименовать</button>
            <label class="cm-plain cm-upload">Сменить аватар<input type="file" accept="image/*" data-field="avatar-file"></label>
            <button type="button" class="cm-plain" data-sub="links">Лорбуки</button>
            <button type="button" class="cm-plain" data-sub="native">Родной редактор</button>
            <button type="button" class="cm-plain" data-sub="export" data-id="png">Экспорт в PNG</button>
            <button type="button" class="cm-plain" data-sub="export" data-id="json">Экспорт в JSON</button>
          </div>
          ${thumbs.thumbPanel('avatar', ch.avatar, ch.name, framing)}
        </section>
        <section class="cm-card2">
          <h4>Теги</h4>
          <div class="cm-tags">${tags.own.map(tag => `<button type="button" data-sub="untag" data-id="${esc(tag.id)}" aria-label="Убрать тег ${esc(tag.name)}">${esc(tag.name)} ×</button>`).join('') || '<span class="cm-note">Тегов нет.</span>'}</div>
          <div class="cm-addtag"><input type="text" class="text_pole" list="cm-taglist" data-field="new-tag" placeholder="новый тег" aria-label="Новый тег"><button type="button" class="cm-plain" data-sub="tag">Добавить</button></div>
          <datalist id="cm-taglist">${tags.other.map(name => `<option value="${esc(name)}"></option>`).join('')}</datalist>
        </section>
        ${MAIN.map(key => `<section class="cm-card2">${area(key)}</section>`).join('')}
        ${section('greetings', `Другие приветствия · ${greetings.length}`, () => greetings.map((text, i) =>
          `<label class="cm-block"><span>Приветствие ${i + 2}</span><textarea class="text_pole" rows="6" data-greeting="${i}">${esc(text)}</textarea></label>
           <button type="button" class="cm-plain cm-danger" data-sub="drop-greeting" data-index="${i}">Удалить приветствие ${i + 2}</button>`).join('')
          + '<button type="button" class="cm-plain" data-sub="add-greeting">Добавить приветствие</button>')}
        ${section('more', 'Дополнительные поля', () => MORE.map(area).join('')
          + `<div class="cm-pair"><label class="cm-block"><span>Глубина</span><input type="number" min="0" class="text_pole" data-field="depth" value="${esc(values.depth)}"></label>
             <label class="cm-block"><span>Роль</span><select class="text_pole" data-field="role">${options(ROLES, values.role)}</select></label></div>`)}
        ${section('notes', 'Заметки автора', () => area('creator_notes'))}
        <button type="button" class="cm-plain cm-danger cm-gap" data-sub="delete">Удалить персонажа</button>
        <div class="cm-save"><span data-status="${esc(avatar)}">${esc(status)}</span><button type="button" class="cm-cta" data-sub="save">Сохранить</button></div>`;
    },
    async click(el) {
      const { sub, id } = el.dataset;
      if (sub === 'fold') { if (!opened.delete(id)) opened.add(id); redraw(); }
      else if (sub === 'thumb') { framing = !framing; redraw(); }
      else if (sub === 'thumb-reset') { thumbs.reset('avatar', avatar); redraw(); }
      else if (sub === 'save') { await draft.flush(); if (!draft.changed.size) draft.setStatus('сохранено'); }
      else if (sub === 'links') { await draft.flush(); open('links', avatar); }
      else if (sub === 'export') {
        await draft.flush();
        if (draft.changed.size) throw new Error('сначала нужно сохранить карточку.');
        await st.exportCharacter(avatar, id);
      }
      else if (sub === 'native') {
        await draft.flush();
        // иначе отложенный повтор потом перезаписал бы набранное в родной форме
        if (draft.changed.size) throw new Error('сначала нужно сохранить карточку.');
        await native(avatar);
      }
      else if (sub === 'rename') {
        await draft.flush();
        if (draft.changed.size) throw new Error('сначала нужно сохранить карточку.');
        const renamed = await identity.rename(avatar);
        if (renamed && renamed !== avatar) { thumbs.move('avatar', avatar, renamed); drafts.delete(avatar); open('card', renamed); }
      }
      else if (sub === 'tag') { await identity.addTag(avatar, document.querySelector('#cm-page [data-field="new-tag"]').value); tags = await identity.tagsOf(avatar); redraw(); }
      else if (sub === 'untag') { await identity.removeTag(avatar, id); tags = await identity.tagsOf(avatar); redraw(); }
      else if (sub === 'delete') {
        const keep = [...draft.changed];
        let gone;
        try { gone = await identity.remove(avatar, () => { clearTimeout(draft.timer); draft.changed.clear(); }); }
        catch (error) {
          // удалить не вышло: несохранённое возвращаем в очередь
          for (const key of keep) draft.changed.add(key);
          if (keep.length) draft.flush();
          throw error;
        }
        if (gone) { thumbs.reset('avatar', avatar); drafts.delete(avatar); close(); }
      }
      else if (sub === 'add-greeting') { draft.greetings.push(''); draft.touch('greetings'); redraw(); }
      else if (sub === 'drop-greeting') {
        const i = Number(el.dataset.index);
        if (draft.greetings[i] && !await st.ctx().Popup.show.confirm('Подтверди', `Удалить приветствие ${i + 2}?`)) return;
        draft.greetings.splice(i, 1);
        draft.touch('greetings');
        redraw();
      }
    },
    input(target) {
      if (thumbs.thumbInput('avatar', avatar, target)) return;
      if (target.dataset.greeting !== undefined) { draft.greetings[Number(target.dataset.greeting)] = target.value; draft.touch('greetings'); return; }
      const key = target.dataset.field;
      if (!key || target.tagName === 'SELECT' || !FIELDS[key]) return;
      if (key === 'depth') {
        if (target.value === '') return;
        draft.values.depth = Math.max(0, Number(target.value) || 0);
      } else draft.values[key] = target.value;
      draft.touch(key);
    },
    async change(target) {
      if (target.dataset.field === 'avatar-file') {
        const file = target.files?.[0];
        target.value = '';
        if (!file) return;
        await draft.flush();
        if (!await identity.setAvatar(avatar, file)) return;
        thumbs.reset('avatar', avatar);
        redraw();
        renew('avatar', avatar);
        return;
      }
      if (target.dataset.field !== 'role') return;
      draft.values.role = target.value;
      draft.touch('role');
    },
    flush: draft.flush,
    leave: draft.flush,
  };
}
