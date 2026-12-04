/**
 * Окно «Все чаты»: полный список чатов одного персонажа, свежие сверху.
 * Открывается из Пантеона и из меню карточки в Галерее: shared.chats.show(аватар).
 * Действия с файлами чатов общие с телефоном (mobile/pt/st.js).
 */
import { report } from '../core/guard.js';
import * as st from '../mobile/pt/st.js';
import { ago, preview } from './chatutil.js';
import { ask, debounce, esc, initials } from './kit.js';

const bare = file => String(file).replace(/\.jsonl$/, '');
const time = value => new Date(value).getTime() || 0;
const when = value => (time(value) ? new Date(value).toLocaleString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');

export function startChats(doc, { shared }) {
  const win = shared.windows?.get('chats');
  if (!win) { report('все чаты', new Error('нет окна')); return () => {}; }
  const undo = [];
  const state = { avatar: '', chats: [], query: '', loading: false, error: '', busy: false, ticket: 0 };

  const root = doc.createElement('div');
  root.className = 'col-chl';
  root.innerHTML = `<header class="col-chl-head" data-r="head"></header>
    <div class="col-lib-bar"><label class="col-search"><input class="col-input" type="search" placeholder="название или последнее сообщение…" aria-label="Поиск по чатам"></label></div>
    <div class="col-chl-list" data-r="list"></div>
    <footer class="col-chl-foot"><button type="button" class="col-btn col-primary" data-act="new">Новый чат</button>
      <button type="button" class="col-btn" data-act="import">Импорт чата</button>
      <input type="file" accept=".json,.jsonl" multiple hidden></footer>`;
  win.body.append(root);
  undo.push(() => root.remove());
  const $ = name => root.querySelector(`[data-r="${name}"]`);
  const search = root.querySelector('input[type="search"]');
  const picker = root.querySelector('input[type="file"]');

  const character = () => st.ctx().characters?.find(c => c.avatar === state.avatar);
  const openFile = () => (st.ctx().characters?.[st.ctx().characterId]?.avatar === state.avatar ? st.ctx().getCurrentChatId?.() : '');
  const archived = chat => !!shared.archive?.has(state.avatar, chat.file_name);
  /** Имя маски, закреплённой за чатом родным замком Таверны (chat_metadata.persona); пусто, если замка нет. */
  const lockedMask = chat => {
    const id = chat.chat_metadata?.persona;
    return id ? st.ctx().powerUserSettings?.personas?.[id] || 'удалённая маска' : '';
  };

  const renderHead = () => {
    const ch = character();
    let src = '';
    try { src = ch ? st.ctx().getThumbnailUrl('avatar', ch.avatar) : ''; } catch (error) { report('миниатюра', error); }
    $('head').innerHTML = ch ? `<div class="col-chl-ava">${src ? `<img src="${esc(src)}" alt="">` : `<span>${esc(initials(ch.name))}</span>`}</div>
      <div><h3 class="col-lib-title">${esc(ch.name)}</h3><p class="col-note">${state.loading ? 'читаю…' : `чатов: ${state.chats.length}`}</p></div>` : '';
  };
  const renderList = () => {
    const current = openFile();
    const q = state.query;
    const shown = state.chats.map((chat, i) => ({ chat, i })).filter(({ chat }) => !q || `${bare(chat.file_name)} ${chat.mes ?? ''}`.toLowerCase().includes(q));
    const empty = !character() ? 'Персонаж не выбран. Открой список кнопкой «Все чаты» в разделе персонажей.'
      : state.loading ? 'Читаю чаты…' : state.error || (state.chats.length ? 'Ничего не найдено.' : 'Чатов с этим персонажем пока нет.');
    const maskNote = chat => { const name = lockedMask(chat); return name ? `<em class="col-chl-lock" title="Эта маска надевается сама при открытии чата"><i class="fa-solid fa-lock" aria-hidden="true"></i>закреплена маска: ${esc(name)}</em>` : ''; };
    $('list').innerHTML = !state.loading && shown.length ? shown.map(({ chat, i }) => {
      const file = bare(chat.file_name);
      return `<article class="col-chl-row${file === current ? ' on' : ''}" data-i="${i}">
        <button type="button" class="col-chl-main" data-act="open" title="Открыть этот чат">
          <b>${esc(when(chat.last_mes) || file)}${archived(chat) ? ' <em class="col-chl-mark">в архиве</em>' : ''}</b>
          ${maskNote(chat)}
          <span>${esc(Number(chat.chat_items) ? preview(chat.mes, 200) : 'Сообщений пока нет.')}</span>
          <small>${esc([`сообщений: ${chat.chat_items}`, file === current ? 'сейчас открыт' : ago(chat.last_mes), file].filter(Boolean).join(' · '))}</small></button>
        <div class="col-chl-acts">
          <button type="button" class="col-btn" data-act="rename">Переименовать</button>
          <button type="button" class="col-btn" data-act="export">Экспорт</button>
          <button type="button" class="col-btn" data-act="archive">${archived(chat) ? 'Вернуть' : 'В архив'}</button>
          <button type="button" class="col-btn col-danger" data-act="drop">Удалить</button></div></article>`;
    }).join('') : `<p class="col-empty">${esc(empty)}</p>`;
  };
  const render = () => { renderHead(); renderList(); };

  const load = async () => {
    const ticket = ++state.ticket;   // пока читали, могли открыть другого персонажа: старый ответ выбрасываем
    state.error = '';
    if (!character()) { state.chats = []; state.loading = false; render(); return; }
    state.loading = true; render();
    try {
      // родная getPastCharacterChats метаданные не просит, а замок маски лежит именно в них
      const res = await fetch('/api/characters/chats', { method: 'POST', headers: st.ctx().getRequestHeaders(), body: JSON.stringify({ avatar_url: state.avatar, metadata: true }) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      // error: true сервер отдаёт и тогда, когда у персонажа ещё нет папки чатов
      const chats = data?.error ? [] : Object.values(data).filter(c => c?.file_name);
      if (ticket !== state.ticket) return;
      state.chats = [...chats].sort((a, b) => time(b.last_mes) - time(a.last_mes));
    } catch (error) {
      if (ticket !== state.ticket) return;
      state.chats = []; state.error = 'Не удалось прочитать чаты. Подробности в консоли.';
      report('чтение чатов персонажа', error);
    }
    state.loading = false; render();
  };

  const rename = async chat => {
    const old = bare(chat.file_name);
    const name = await ask(root, { title: 'Переименовать чат', input: 'новое название', value: old, ok: 'Переименовать' });
    if (!name || name === old) return;
    if (st.generating()) throw new Error('Идёт генерация: дождись ответа или останови её.');
    const index = st.ctx().characters.findIndex(c => c.avatar === state.avatar);
    const wasArchived = archived(chat);
    // Таверна поправляет ссылку на последний чат только у выбранного персонажа: иначе карточка указывала бы на старое имя
    if (character()?.chat === old && st.ctx().characters[st.ctx().characterId]?.avatar !== state.avatar) await st.openCharacter(state.avatar);
    const { renameGroupOrCharacterChat } = await import('/script.js');
    await renameGroupOrCharacterChat({ characterId: index, oldFileName: old, newFileName: name, loader: true });
    await load();
    // отметка архива привязана к имени файла: переносим на новое, только если старый файл действительно исчез
    const names = new Set(state.chats.map(c => bare(c.file_name)));
    if (wasArchived && !names.has(old) && names.has(name)) {
      shared.archive.remove(state.avatar, old);
      shared.archive.add({ avatar: state.avatar, name: character()?.name, file: name, items: chat.chat_items, last: chat.last_mes, mes: chat.mes });
    }
  };
  const exportOne = async chat => {
    const format = await ask(root, { title: 'Экспорт чата', text: 'JSONL можно загрузить обратно, текст годится только для чтения.', options: [{ value: 'jsonl', label: 'JSONL' }, { value: 'txt', label: 'Текст' }] });
    if (format) await st.exportChat(state.avatar, chat.file_name, format);
  };
  const toggleArchive = chat => {
    if (!shared.archive) throw new Error('Архив не запущен.');
    if (archived(chat)) shared.archive.remove(state.avatar, chat.file_name);
    else shared.archive.add({ avatar: state.avatar, name: character()?.name, file: chat.file_name, items: chat.chat_items, last: chat.last_mes, mes: chat.mes });
  };
  const drop = async chat => {
    const file = bare(chat.file_name);
    const yes = await ask(root, { title: 'Удалить чат целиком?', text: `«${file}», сообщений: ${chat.chat_items}. Вернуть будет нельзя.`, ok: 'Удалить чат', danger: true });
    if (!yes) return;
    await st.deleteChat(state.avatar, file);
    shared.archive?.remove(state.avatar, file);
    await load();
  };
  const importFiles = async files => {
    const { added, refused } = await st.importChats(state.avatar, files);
    if (added) globalThis.toastr?.success?.(`Импортировано чатов: ${added}`, 'Все чаты');
    if (refused.length) globalThis.toastr?.error?.(`Не приняты: ${refused.join(', ')}. Нужен файл чата JSON или JSONL.`, 'Все чаты');
    await load();
  };

  /** Одно действие за раз: пока файл удаляется или переименовывается, повторные нажатия не проходят. */
  const run = async (what, fn) => {
    if (state.busy) return;
    state.busy = true; root.classList.add('col-chl-busy');
    try { await fn(); }
    catch (error) {
      report(`все чаты: ${what}`, error);
      globalThis.toastr?.error?.(`Не получилось: ${what}. ${error?.message ?? ''} Подробности в консоли.`, 'Все чаты');
    } finally { state.busy = false; root.classList.remove('col-chl-busy'); }
  };

  root.addEventListener('click', event => {
    if (event.target.closest('.col-ask')) return;   // у диалога свои кнопки
    const act = event.target.closest('[data-act]')?.dataset.act;
    if (!act || !character()) return;
    const chat = state.chats[Number(event.target.closest('[data-i]')?.dataset.i)];
    if (act === 'new') run('новый чат', async () => { await st.openCharacter(state.avatar, { fresh: true }); win.close(); });
    else if (act === 'import') picker.click();
    else if (!chat) return;
    else if (act === 'open') run('открыть чат', async () => { await st.openChat(state.avatar, chat.file_name); win.close(); });
    else if (act === 'rename') run('переименовать чат', () => rename(chat));
    else if (act === 'export') run('экспорт чата', () => exportOne(chat));
    else if (act === 'archive') run('архив', () => toggleArchive(chat));
    else if (act === 'drop') run('удалить чат', () => drop(chat));
  });
  picker.addEventListener('change', () => {
    const files = [...picker.files];
    picker.value = '';
    if (files.length) run('импорт чата', () => importFiles(files));
  });
  search.addEventListener('input', () => { state.query = search.value.trim().toLowerCase(); renderList(); });

  shared.chats = {
    show(avatar) {
      if (avatar !== state.avatar) { state.avatar = avatar; state.chats = []; state.query = ''; search.value = ''; }
      win.open();
      load();
    },
  };
  undo.push(() => { delete shared.chats; });

  const onArchive = () => { if (win.isOpen) renderList(); };
  shared.bus?.addEventListener('archive', onArchive);
  undo.push(() => shared.bus?.removeEventListener('archive', onArchive));
  const refresh = debounce(() => { if (win.isOpen && !state.busy && state.avatar) load(); }, 400);
  const type = st.ctx().eventTypes?.CHAT_CHANGED;
  if (type) { st.ctx().eventSource.on(type, refresh); undo.push(() => st.ctx().eventSource.removeListener?.(type, refresh)); }

  render();
  return () => { for (const fn of undo.reverse()) { try { fn(); } catch (error) { report('откат «всех чатов»', error); } } };
}
