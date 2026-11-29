/**
 * Свои экраны лорбука: список записей и одна запись (поля как в «Свитке» Колизея).
 * Объект книги правится на месте, незнакомые поля сохраняются. Запись через saveWorldInfo через секунду после правки.
 */
import * as st from './st.js';
import { confirmed, esc, options, toggle } from './ui.js';
import { createFolder, folderOf, folders, setFolder } from './folders.js';
import * as links from './links.js';
import { coverSection, removeCover, setCover } from './covers.js';

const POSITIONS = [[0, 'Перед описанием персонажа'], [1, 'После описания персонажа'], [2, 'Заметка автора: сверху'], [3, 'Заметка автора: снизу'],
  [4, 'На глубине в чате'], [5, 'Примеры диалога: сверху'], [6, 'Примеры диалога: снизу'], [7, 'В outlet']];
const LOGIC = [[0, 'любой из них'], [3, 'все они'], [1, 'не все'], [2, 'ни один']];
const ROLES = [[0, 'Система'], [1, 'Пользователь'], [2, 'Ассистент']];
const MODES = { keys: 'По ключам', always: 'Всегда', vector: 'По смыслу' };
const modeOf = e => (e.constant ? 'always' : e.vectorized ? 'vector' : 'keys');
const titleOf = e => e.comment || e.key?.join(', ') || `Запись ${e.uid}`;

export function lorePage(book, { redraw, close, scrollTop }) {
  let data = null;
  let wi = null;
  let uid = null;          // открытая запись; null — список
  let query = '';
  let isGlobal = false;
  let used = { primary: [], extra: [], personas: [], chat: false };
  let timer = 0;
  let listAt = 0;

  const entry = () => data?.entries?.[uid] ?? null;
  const entries = () => Object.values(data?.entries ?? {}).sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.uid - b.uid);

  // ── сохранение: копим только свои изменения и накладываем их на свежую книгу ──
  const blank = () => ({ fields: new Map(), added: new Set(), removed: new Set() });
  let pending = blank();
  let since = 0;
  let saving = Promise.resolve();
  const hasPending = () => pending.fields.size > 0 || pending.added.size > 0 || pending.removed.size > 0;

  const schedule = delay => { clearTimeout(timer); timer = setTimeout(flush, delay); };
  const queueSave = () => {
    since ||= Date.now();
    schedule(Date.now() - since > 5000 ? 0 : 1000);   // при непрерывном наборе всё равно сохраняем раз в несколько секунд
  };
  const touch = (target, ...names) => {
    if (!pending.fields.has(target.uid)) pending.fields.set(target.uid, new Set());
    for (const name of names) pending.fields.get(target.uid).add(name);
    queueSave();
  };

  const fresh = async () => {
    if (!st.ctx().getWorldInfoNames().includes(book)) throw new Error(`лорбука «${book}» больше нет`);
    const copy = await st.ctx().loadWorldInfo(book);
    if (!copy?.entries) throw new Error(`лорбук ${book} не прочитался`);
    return structuredClone(copy);
  };

  /** Накладывает изменения из source на target; возвращает записи, которые пришлось добавить под другим номером. */
  const overlay = async (target, source, changes) => {
    for (const id of changes.removed) if (target.entries[id]) await wi.deleteWorldInfoEntry(target, id, { silent: true });
    const moved = new Map();
    for (const id of changes.added) {
      const made = source.entries[id];
      if (!made) continue;
      let at = id;
      while (target.entries[at]) at++;   // номер мог занять кто-то другой
      target.entries[at] = { ...structuredClone(made), uid: at };
      if (at !== id) moved.set(id, at);
    }
    for (const [id, names] of changes.fields) {
      if (changes.added.has(id) || !target.entries[id] || !source.entries[id]) continue;
      for (const name of names) target.entries[id][name] = structuredClone(source.entries[id][name]);
    }
    return moved;
  };

  const write = async () => {
    clearTimeout(timer);
    if (!hasPending()) return;
    const changes = pending;
    const source = structuredClone(data);
    pending = blank();
    since = 0;
    try {
      const target = await fresh();
      const moved = await overlay(target, source, changes);
      await st.ctx().saveWorldInfo(book, target, true);
      // Таверна не проверяет ответ сервера при записи: читаем файл и убеждаемся, что книга дошла
      const res = await fetch('/api/worldinfo/get', { method: 'POST', headers: st.ctx().getRequestHeaders(), body: JSON.stringify({ name: book }) });
      const saved = res.ok ? await res.json() : null;
      if (JSON.stringify(saved?.entries) !== JSON.stringify(target.entries)) throw new Error('сервер не принял изменения');
      wi.reloadEditor(book);   // иначе родной редактор держит старую копию и затрёт наше
      // пока шла запись, могли напечатать ещё: переносим это на новую копию
      const typed = data;
      const next = structuredClone(target);
      await overlay(next, typed, pending);
      data = next;
      if (moved.has(uid)) uid = moved.get(uid);
    } catch (error) {
      // возвращаем несохранённое в очередь и пробуем снова
      for (const [id, names] of changes.fields) pending.fields.set(id, new Set([...names, ...(pending.fields.get(id) ?? [])]));
      for (const id of changes.added) pending.added.add(id);
      for (const id of changes.removed) pending.removed.add(id);
      schedule(8000);
      throw error;
    }
  };
  function flush() {
    saving = saving.then(() => st.attempt('сохранить лорбук', write));
    return saving;
  }
  const hidden = () => { if (document.visibilityState === 'hidden') flush(); };

  const load = async () => {
    wi ??= await import('/scripts/world-info.js');
    data = await fresh();
    isGlobal = wi.selected_world_info.includes(book);
    await readLinks();
    document.addEventListener('visibilitychange', hidden);
    window.addEventListener('pagehide', flush);
  };

  // ── где подключена книга ──
  const readLinks = async () => { used = await links.whereUsed(book); };
  const tag = (label, kind, key) => `<button type="button" data-sub="unlink" data-kind="${kind}" data-key="${esc(key)}" aria-label="Отвязать: ${esc(label)}">${esc(label)} ×</button>`;
  const adder = (kind, label, list) => `<label class="cm-block"><span>${label}</span><select class="text_pole" data-field="${kind}">${options([['', 'Выбрать'], ...list], '')}</select></label>`;
  const linksHtml = () => {
    const chars = st.ctx().characters.map(ch => [ch.avatar, ch.name]);
    const tags = [
      ...used.primary.map(ch => tag(`${ch.name} · основной`, 'link-primary', ch.avatar)),
      ...used.extra.map(ch => tag(`${ch.name} · доп.`, 'link-extra', ch.avatar)),
      ...used.personas.map(p => tag(`персона ${p.name}`, 'link-persona', p.id)),
    ].join('');
    return `<section class="cm-card2"><h4>Где подключён</h4>
      ${toggle('data-sub="global"', isGlobal, 'Для всех чатов')}
      ${st.ctx().getCurrentChatId() ? toggle('data-sub="chat-link"', used.chat, 'Для открытого чата') : ''}
      <div class="cm-tags">${tags || '<span class="cm-note">К персонажам и персонам не привязан.</span>'}</div>
      ${adder('link-primary', 'Сделать основным у персонажа', chars)}
      ${adder('link-extra', 'Добавить персонажу дополнительным', chars)}
      ${adder('link-persona', 'Привязать к персоне', st.personas().map(p => [p.id, p.name]))}
    </section>`;
  };
  const replacing = async (who, current) => !current || current === book || confirmed(`${who} уже подключён «${current}». Заменить на «${book}»?`);
  const link = async (kind, key, on) => {
    if (on && kind === 'link-primary' && !await replacing('У персонажа', links.primaryBook(key))) { redraw(); return; }
    if (on && kind === 'link-persona' && !await replacing('У персоны', links.personaBook(key))) { redraw(); return; }
    if (kind === 'link-primary') await links.setPrimaryBook(key, on ? book : '');
    else if (kind === 'link-extra') await links.setExtraBook(key, book, on);
    else await links.setPersonaBook(key, on ? book : '');
    await readLinks();
    redraw();
  };

  const rows = () => {
    const q = query.toLowerCase();
    return entries().filter(e => `${titleOf(e)} ${e.key?.join(' ')} ${e.content}`.toLowerCase().includes(q))
      .map(e => `<div class="cm-entry${e.disable ? ' cm-off' : ''}">
        <button type="button" class="cm-entry-open" data-sub="open" data-uid="${esc(e.uid)}"><b>${esc(titleOf(e))}</b>
          <small><i class="cm-badge cm-${modeOf(e)}">${MODES[modeOf(e)]}</i>${esc((e.key ?? []).slice(0, 3).join(', '))}</small></button>
        <button type="button" class="cm-entry-sw" role="switch" aria-checked="${!e.disable}" aria-label="Запись включена" data-sub="flip" data-uid="${esc(e.uid)}"><em class="cm-toggle" aria-hidden="true"></em></button>
      </div>`).join('') || '<p class="cm-empty">Записей нет.</p>';
  };

  let tab = 'entries';
  const tabsHtml = () => `<div class="cm-tabs cm-book-tabs" role="tablist">${[['entries', 'Записи'], ['settings', 'Настройки'], ['native', 'Родной редактор']]
    .map(([key, title]) => `<button type="button" role="tab" data-sub="${key === 'native' ? 'native' : `tab-${key}`}" aria-selected="${tab === key}">${title}</button>`).join('')}</div>`;
  const settingsHtml = () => `${coverSection(book)}${linksHtml()}<section class="cm-card2">
      <label class="cm-block"><span>Папка</span><select class="text_pole" data-field="folder">${options([['', 'Без папки'], ...folders().map(f => [f, f])], folderOf(book))}</select></label>
      <div class="cm-pair"><button type="button" class="cm-plain" data-sub="new-folder">В новую папку</button><button type="button" class="cm-plain" data-sub="export">Экспорт</button></div>
    </section>
    <button type="button" class="cm-plain cm-danger" data-sub="drop-book">Удалить лорбук</button>`;
  const entriesHtml = () => `<input type="search" class="cm-search text_pole" data-field="query" aria-label="Поиск записи" placeholder="Поиск записи" value="${esc(query)}">
    <div class="cm-entries">${rows()}</div>
    <button type="button" class="cm-cta" data-sub="new">Новая запись</button>`;
  const listHtml = () => tabsHtml() + (tab === 'entries' ? entriesHtml() : settingsHtml());

  const number = (e, field, label, fallback) =>
    `<label class="cm-block"><span>${label}</span><input type="number" class="text_pole" data-field="${field}" value="${esc(e[field] ?? fallback)}"></label>`;

  const entryHtml = e => {
    const mode = modeOf(e);
    const position = Number(e.position ?? 0);
    return `<section class="cm-card2">
        ${toggle('data-sub="enabled"', !e.disable, 'Запись включена')}
        <label class="cm-block"><span>Название</span><input type="text" class="text_pole" data-field="comment" value="${esc(e.comment)}"></label>
      </section>
      <section class="cm-card2">
        <h4>Когда срабатывает</h4>
        <div class="cm-modes" role="group">${Object.entries(MODES).map(([k, label]) => `<button type="button" data-sub="mode" data-mode="${k}" aria-pressed="${mode === k}">${label}</button>`).join('')}</div>
        ${mode === 'keys' ? `<label class="cm-block"><span>Ключи, через запятую</span><textarea class="text_pole" rows="2" data-field="key">${esc((e.key ?? []).join(', '))}</textarea></label>
          <label class="cm-block"><span>Вторичные ключи</span><textarea class="text_pole" rows="2" data-field="keysecondary">${esc((e.keysecondary ?? []).join(', '))}</textarea></label>
          <label class="cm-block"><span>Из вторичных должны совпасть</span><select class="text_pole" data-field="selectiveLogic">${options(LOGIC, e.selectiveLogic ?? 0)}</select></label>` : ''}
        ${mode === 'vector' ? '<p class="cm-note">Нужен включённый Vector Storage.</p>' : ''}
      </section>
      <section class="cm-card2">
        <label class="cm-block"><span>Текст записи</span><textarea class="text_pole" rows="12" data-field="content">${esc(e.content)}</textarea></label>
        <small class="cm-note" data-tokens></small>
      </section>
      <section class="cm-card2">
        <h4>Куда вставляется</h4>
        <label class="cm-block"><span>Позиция</span><select class="text_pole" data-field="position">${options(POSITIONS, position)}</select></label>
        ${position === 7 ? `<label class="cm-block"><span>Название outlet</span><input type="text" class="text_pole" data-field="outletName" value="${esc(e.outletName)}"></label>` : ''}
        <div class="cm-pair">${number(e, 'order', 'Порядок', 100)}${number(e, 'probability', 'Вероятность, %', 100)}</div>
        ${position === 4 ? `<div class="cm-pair">${number(e, 'depth', 'Глубина', 4)}<label class="cm-block"><span>Роль</span><select class="text_pole" data-field="role">${options(ROLES, e.role ?? 0)}</select></label></div>` : ''}
        <button type="button" class="cm-plain" data-sub="native">Тонкие настройки в редакторе Таверны</button>
      </section>
      <button type="button" class="cm-plain cm-danger" data-sub="drop">Удалить запись</button>`;
  };

  const countTokens = () => st.attempt('посчитать токены', async () => {
    const e = entry();
    const out = document.querySelector('#cm-page [data-tokens]');
    if (e && out) out.textContent = `≈ ${await st.ctx().getTokenCountAsync(String(e.content ?? ''))} токенов`;
  });

  const show = next => {
    if (uid === null) listAt = scrollTop();
    uid = next;
    redraw(next === null ? listAt : 0);
    countTokens();
  };

  return {
    book,
    title: () => (entry() ? titleOf(entry()) : book),
    load,
    html() {
      if (!data) return '<p class="cm-empty">Загружаю лорбук</p>';
      return entry() ? entryHtml(entry()) : listHtml();
    },
    /** true — назад обработано внутри страницы (из записи в список). */
    back() { if (!entry()) return false; flush(); show(null); return true; },
    async click(el) {
      const { sub } = el.dataset;
      if (sub === 'tab-entries' || sub === 'tab-settings') { tab = sub.slice(4); redraw(0); }
      else if (sub === 'open') show(Number(el.dataset.uid));
      else if (sub === 'flip') { const e = data.entries[el.dataset.uid]; e.disable = !e.disable; touch(e, 'disable'); redraw(); }
      else if (sub === 'enabled') { const e = entry(); e.disable = !e.disable; touch(e, 'disable'); redraw(); }
      else if (sub === 'global') { await links.setGlobal(book, !isGlobal); isGlobal = !isGlobal; redraw(); }
      else if (sub === 'chat-link') {
        if (!used.chat && !await replacing('К этому чату', links.chatBook())) return;
        await links.setChatBook(used.chat ? '' : book);
        await readLinks();
        redraw();
      }
      else if (sub === 'unlink') await link(el.dataset.kind, el.dataset.key, false);
      else if (sub === 'mode') {
        const e = entry();
        e.constant = el.dataset.mode === 'always';
        e.vectorized = el.dataset.mode === 'vector';
        if (el.dataset.mode === 'keys') e.selective = true;
        touch(e, 'constant', 'vectorized', 'selective'); redraw(); countTokens();
      }
      else if (sub === 'new-folder') {
        const name = createFolder(await st.ctx().Popup.show.input('Новая папка', 'Название'));
        if (name) { setFolder(book, name); redraw(); }
      }
      else if (sub === 'export') {
        await flush();
        const { download } = await import('/scripts/utils.js');
        download(JSON.stringify(await fresh()), `${book}.json`, 'application/json');
      }
      else if (sub === 'new') {
        const created = wi.createWorldInfoEntry(book, data);
        if (!created) throw new Error('не удалось создать запись');
        pending.added.add(created.uid); queueSave(); show(created.uid);
      }
      else if (sub === 'drop') {
        if (!await confirmed(`Удалить запись «${titleOf(entry())}»?`)) return;
        const gone = uid;
        pending.fields.delete(gone);
        if (!pending.added.delete(gone)) pending.removed.add(gone);
        delete data.entries[gone];
        await flush(); show(null);
      }
      else if (sub === 'drop-cover') {
        if (!await confirmed(`Убрать обложку у «${book}»?`)) return;
        await removeCover(book);
        redraw();
      }
      else if (sub === 'drop-book') {
        if (!await confirmed(`Удалить лорбук «${book}» со всеми записями?`)) return;
        clearTimeout(timer);
        await saving;
        if (!await wi.deleteWorldInfo(book)) { queueSave(); throw new Error('Таверна не удалила лорбук'); }
        pending = blank();
        setFolder(book, '');
        await removeCover(book);
        // родная кнопка удаления ещё и снимает привязки книги у персонажей: повторяем
        const links = wi.world_info.charLore;
        if (links) {
          for (const link of links) link.extraBooks = (link.extraBooks ?? []).filter(name => name !== book);
          wi.world_info.charLore = links.filter(link => link.extraBooks.length);
          st.ctx().saveSettingsDebounced();
        }
        close();
      }
      else if (sub === 'native') {
        await flush();
        st.selectLorebook(book);
        close({ drawer: 'WorldInfo' });
      }
    },
    input(target) {
      const field = target.dataset.field;
      if (field === 'query') { query = target.value; document.querySelector('#cm-page .cm-entries').innerHTML = rows(); return; }
      const e = entry();
      if (!e || target.tagName === 'SELECT') return;
      if (field === 'key' || field === 'keysecondary') e[field] = wi.splitKeywordsAndRegexes(target.value);   // регулярки с запятой не рвутся
      else if (target.type === 'number') {
        if (target.value === '' || !Number.isFinite(Number(target.value))) return;
        const n = Number(target.value);
        e[field] = field === 'probability' ? Math.min(100, Math.max(0, n)) : field === 'depth' ? Math.max(0, n) : n;
      }
      else e[field] = target.value;
      touch(e, field);
      if (field === 'content') countTokens();
    },
    change(target) {
      if (target.dataset.field === 'cover-file') {
        const file = target.files?.[0];
        target.value = '';
        return file ? setCover(book, file).then(() => redraw()) : undefined;
      }
      if (target.dataset.field === 'folder') { setFolder(book, target.value); return; }
      if (target.dataset.field?.startsWith('link-')) return target.value ? link(target.dataset.field, target.value, true) : undefined;
      const e = entry();
      if (!e || target.tagName !== 'SELECT') return;
      e[target.dataset.field] = Number(target.value);
      touch(e, target.dataset.field);
      if (target.dataset.field === 'position') redraw();
    },
    flush,
    leave() {
      document.removeEventListener('visibilitychange', hidden);
      window.removeEventListener('pagehide', flush);
      return flush();
    },
    /** Книгу изменили снаружи (родной редактор, команды): перечитываем, если своих несохранённых правок нет. */
    async refresh() {
      await saving;
      if (hasPending()) return;
      if (!st.ctx().getWorldInfoNames().includes(book)) { close(); return; }
      data = await fresh();
      isGlobal = wi.selected_world_info.includes(book);
      if (uid !== null && !data.entries[uid]) uid = null;
      redraw();
    },
  };
}

/** Создаёт лорбук по имени из окна Таверны; возвращает имя или null. */
export async function createLorebook() {
  const typed = (await st.ctx().Popup.show.input('Новый лорбук', 'Название'))?.trim();
  if (!typed) return null;
  // сервер чистит имя файла: дальше работаем только с тем именем, которое получится
  const { getSanitizedFilename } = await import('/scripts/utils.js');
  const name = await getSanitizedFilename(typed);
  if (!name) throw new Error('такое название не годится для файла');
  if (st.ctx().getWorldInfoNames().includes(name)) throw new Error(`лорбук «${name}» уже есть`);
  const { createNewWorldInfo } = await import('/scripts/world-info.js');
  if (!await createNewWorldInfo(name)) throw new Error('Таверна не создала лорбук');
  return name;
}
