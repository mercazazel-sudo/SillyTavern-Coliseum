/**
 * Создание персонажа и персоны в оформлении темы. Всё записывается маршрутами и функциями самой Таверны.
 * Набранное хранится до создания: уход со страницы (в том числе кнопкой «назад») его не теряет.
 */
import * as st from './st.js';
import { prepare } from './identity.js';
import * as links from './links.js';
import { esc, options } from './ui.js';

const blankChar = () => ({ name: '', description: '', first_mes: '', personality: '', scenario: '', mes_example: '', system_prompt: '', post_history_instructions: '', creator_notes: '', tags: '', world: '', extra: [], file: null, preview: '', more: false });
const blankPersona = () => ({ name: '', title: '', description: '', lorebook: '', file: null, preview: '' });
let charDraft = blankChar();
let personaDraft = blankPersona();
const creating = new Set();   // общий для всех открытий страницы: второе «Создать» не сделает двойника

const MAIN = [['description', 'Описание', 10], ['first_mes', 'Первое сообщение', 8]];
const MORE = [['personality', 'Характер', 4], ['scenario', 'Сценарий', 4], ['mes_example', 'Примеры диалога', 6], ['system_prompt', 'Системный промпт', 4],
  ['post_history_instructions', 'Инструкции после истории', 4], ['creator_notes', 'Заметки автора (модели не уходят)', 4]];

const area = (draft, [key, label, rows]) => `<label class="cm-block"><span>${label}</span><textarea class="text_pole" rows="${rows}" data-field="${key}">${esc(draft[key])}</textarea></label>`;
const line = (draft, key, label, placeholder = '') => `<label class="cm-block"><span>${label}</span><input type="text" class="text_pole" data-field="${key}" value="${esc(draft[key])}" placeholder="${placeholder}"></label>`;
const portrait = draft => `<div class="cm-portrait"><span class="cm-ava" aria-hidden="true">${esc(draft.name.slice(0, 1))}${draft.preview ? `<img src="${esc(draft.preview)}" alt="">` : ''}</span></div>
  <label class="cm-plain cm-upload">${draft.preview ? 'Сменить картинку' : 'Выбрать картинку'}<input type="file" accept="image/*" data-field="file"></label>`;

function choose(draft, target) {
  const file = target.files?.[0];
  target.value = '';
  if (!file) return false;
  if (draft.preview) URL.revokeObjectURL(draft.preview);
  Object.assign(draft, { file, preview: URL.createObjectURL(file) });
  return true;
}
const drop = draft => { if (draft.preview) URL.revokeObjectURL(draft.preview); };

const books = () => st.ctx().getWorldInfoNames();
// книгу могли удалить или переименовать, пока черновик ждал
const known = name => (books().includes(name) ? name : '');
const extras = draft => draft.extra.filter(name => known(name) && name !== draft.world);
const picker = (key, label, value, first, list) => `<label class="cm-block"><span>${label}</span><select class="text_pole" data-field="${key}">${options([['', first], ...list.map(b => [b, b])], value)}</select></label>`;
const charBooks = d => `<section class="cm-card2"><h4>Лорбуки</h4>
  ${picker('world', 'Основной', known(d.world), 'Не подключён', books())}
  ${picker('extra', 'Дополнительные', '', 'Добавить лорбук', books().filter(b => b !== d.world && !d.extra.includes(b)))}
  ${extras(d).map(book => `<div class="cm-link"><span class="cm-link-name">${esc(book)}</span>
    <button type="button" class="cm-link-x" data-sub="unlink" data-book-name="${esc(book)}" aria-label="Отключить ${esc(book)}">×</button></div>`).join('')}</section>`;

/** Общая часть обеих страниц. */
function page({ kind, title, draft, body, create, done, native, redraw }) {
  let alive = true;
  return {
    title: () => title,
    load: async () => {},
    html: () => `${body(draft())}<button type="button" class="cm-cta" data-sub="create">Создать</button>
      <button type="button" class="cm-plain" data-sub="native">Родной редактор Таверны</button>`,
    async click(el) {
      const { sub } = el.dataset;
      if (sub === 'more') { draft().more = !draft().more; redraw(); }
      else if (sub === 'unlink') { draft().extra = draft().extra.filter(b => b !== el.dataset.bookName); redraw(); }
      else if (sub === 'native') native();
      else if (sub === 'create') {
        if (creating.has(kind)) { globalThis.toastr?.info?.('Уже создаю.'); return; }
        if (!draft().name.trim()) { globalThis.toastr?.warning?.('Сначала нужно имя.'); return; }
        creating.add(kind);
        try {
          const made = await create();
          if (alive) done(made);   // если уже ушли со страницы, не выдёргиваем с другого экрана
          else globalThis.toastr?.success?.('Создано.');
        } finally { creating.delete(kind); }
      }
    },
    input(target) {
      const field = target.dataset.field;
      if (field && field !== 'file' && field !== 'extra') draft()[field] = target.value;
    },
    change(target) {
      const { field } = target.dataset;
      if (field === 'file') { if (choose(draft(), target)) redraw(); }
      else if (field === 'world') { draft().world = target.value; redraw(); }
      else if (field === 'extra' && target.value) { draft().extra = [...new Set([...draft().extra, target.value])]; redraw(); }
    },
    leave() { alive = false; },
  };
}

async function makeCharacter() {
  const d = charDraft;
  const name = d.name.trim();
  // из «???» сервер сделает пустое имя файла, и персонаж пропадёт из списка
  const { getSanitizedFilename } = await import('/scripts/utils.js');
  if (!await getSanitizedFilename(name)) throw new Error('такое имя не годится для файла.');
  const form = new FormData();
  form.append('ch_name', name);
  for (const [key] of [...MAIN, ...MORE]) form.append(key, d[key]);
  form.append('fav', 'false');
  form.append('tags', d.tags);
  form.append('world', known(d.world));
  const extraBooks = extras(d);
  if (d.file) form.append('avatar', await prepare(d.file));
  const res = await fetch('/api/characters/create', { method: 'POST', headers: st.ctx().getRequestHeaders({ omitContentType: true }), body: form });
  if (!res.ok) throw new Error(`сервер не создал персонажа (HTTP ${res.status}).`);
  const avatar = await res.text();
  drop(d);
  charDraft = blankChar();
  // дополнительные книги Таверна хранит по имени файла, поэтому только после создания
  for (const book of extraBooks) await st.attempt('подключить лорбук', () => links.setExtraBook(avatar, book, true));
  const { getCharacters } = await import('/script.js');
  await getCharacters();
  if (!st.ctx().characters.some(ch => ch.avatar === avatar)) throw new Error('персонаж создан, но не появился в списке: обнови страницу.');
  const tags = d.tags.split(',').map(t => t.trim()).filter(Boolean);
  // сами теги Таверны живут отдельно от карточки
  const { addTag } = await import('./identity.js');
  for (const tag of tags) await st.attempt('добавить тег', () => addTag(avatar, tag));
  return avatar;
}

export function newCharPage(_, { redraw, open, close }) {
  return page({
    kind: 'char',
    title: 'Новый персонаж',
    draft: () => charDraft,
    redraw,
    native: () => close({ drawer: 'right-nav-panel', create: '#rm_button_create' }),
    create: makeCharacter,
    done: avatar => open('card', avatar),
    body: d => `<section class="cm-card2 cm-hero">${portrait(d)}</section>
      <section class="cm-card2">${line(d, 'name', 'Имя')}${line(d, 'tags', 'Теги через запятую')}</section>
      ${MAIN.map(field => `<section class="cm-card2">${area(d, field)}</section>`).join('')}
      ${charBooks(d)}
      <section class="cm-card2"><button type="button" class="cm-fold" data-sub="more" aria-expanded="${d.more}"><span>Дополнительные поля</span><i class="fa-solid fa-chevron-${d.more ? 'up' : 'down'}" aria-hidden="true"></i></button>
        ${d.more ? MORE.map(field => area(d, field)).join('') : ''}</section>`,
  });
}

async function makePersona() {
  const d = personaDraft;
  const name = d.name.trim();
  // имя файла как у самой Таверны: время плюс латиница из имени
  const id = `${Date.now()}-${name.replace(/[^a-zA-Z0-9]/g, '')}.png`;
  const { default_user_avatar: fallback } = await import('/script.js');
  const picture = d.file ? await prepare(d.file) : new File([await (await fetch(fallback)).blob()], 'avatar.png', { type: 'image/png' });
  const form = new FormData();
  form.append('avatar', picture);
  form.append('overwrite_name', id);
  const res = await fetch('/api/avatars/upload', { method: 'POST', headers: st.ctx().getRequestHeaders({ omitContentType: true }), body: form });
  if (!res.ok) throw new Error(`сервер не принял картинку (HTTP ${res.status}).`);
  const personas = await import('/scripts/personas.js');
  await personas.initPersona(id, name, d.description, d.title.trim());
  const book = known(d.lorebook);
  drop(d);
  personaDraft = blankPersona();
  if (book) await st.attempt('подключить лорбук', () => links.setPersonaBook(id, book));
  await personas.getUserAvatars(true, id);
  return id;
}

export function newPersonaPage(_, { redraw, open, close }) {
  return page({
    kind: 'persona',
    title: 'Новая персона',
    draft: () => personaDraft,
    redraw,
    native: () => close({ drawer: 'PersonaManagement', create: '#create_dummy_persona' }),
    create: makePersona,
    done: id => open('persona', id),
    body: d => `<section class="cm-card2 cm-hero">${portrait(d)}</section>
      <section class="cm-card2">${line(d, 'name', 'Имя')}${line(d, 'title', 'Подпись (только для тебя)', 'без подписи')}</section>
      <section class="cm-card2">${area(d, ['description', 'Описание', 10])}</section>
      <section class="cm-card2">${picker('lorebook', 'Лорбук персоны', known(d.lorebook), 'Без лорбука', books())}</section>`,
  });
}
