/** Все чаты одного персонажа: свежие сверху, по нажатию открывается выбранный. */
import * as st from './st.js';
import { ava, confirmed, esc } from './ui.js';

const when = value => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};
const plain = text => String(text ?? '').replace(/<[^>]*>/g, ' ').replace(/[*_`~#>]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 200);
const bare = file => String(file).replace(/\.jsonl$/, '');

export function chatsPage(avatar, { close, redraw, shared }) {
  let chats = [];
  const character = () => st.ctx().characters.find(ch => ch.avatar === avatar);
  const read = async () => {
    const index = st.ctx().characters.findIndex(ch => ch.avatar === avatar);
    if (index < 0) throw new Error('персонаж не найден');
    const { getPastCharacterChats } = await import('/script.js');
    chats = (await getPastCharacterChats(index))
      .sort((a, b) => (new Date(b.last_mes).getTime() || 0) - (new Date(a.last_mes).getTime() || 0));
  };
  const drop = async i => {
    const chat = chats[i];
    if (!chat || page.busy) return;
    const title = when(chat.last_mes) || bare(chat.file_name);
    if (!await confirmed(`Удалить чат «${title}», сообщений: ${chat.chat_items}? Вернуть будет нельзя.`)) return;
    page.busy = true;
    document.body.classList.add('cm-deleting');   // экран закрыт: ничего не нажать, пока файл не удалён
    try {
      await st.deleteChat(avatar, chat.file_name);
    } finally {
      page.busy = false;
      document.body.classList.remove('cm-deleting');
      await read();
      redraw();
    }
  };

  const save = async i => {
    const chat = chats[i];
    if (!chat) return;
    const { Popup, POPUP_TYPE, POPUP_RESULT } = st.ctx();
    const choice = await new Popup('Экспорт чата', POPUP_TYPE.TEXT, '', {
      okButton: false,
      cancelButton: 'Отмена',
      customButtons: [{ text: 'JSONL', result: POPUP_RESULT.CUSTOM1 }, { text: 'Текст', result: POPUP_RESULT.CUSTOM2 }],
    }).show();
    const format = choice === POPUP_RESULT.CUSTOM1 ? 'jsonl' : choice === POPUP_RESULT.CUSTOM2 ? 'txt' : '';
    if (format) await st.exportChat(avatar, chat.file_name, format);
  };
  /** Убирает этот чат из Галереи в архив или возвращает обратно. Сам файл чата не трогается. */
  const archive = i => {
    const chat = chats[i];
    if (!chat) return;
    const file = bare(chat.file_name);
    if (shared.archive.has(avatar, file)) shared.archive.remove(avatar, file);
    else shared.archive.add({ avatar, file, name: character()?.name, last: chat.last_mes, items: chat.chat_items, mes: chat.mes });
    redraw();
  };
  const load = async input => {
    const files = [...input.files];
    input.value = '';
    if (!files.length || page.busy) return;
    page.busy = true;
    try {
      const { added, refused } = await st.importChats(avatar, files);
      if (added) globalThis.toastr?.success?.(`Импортировано чатов: ${added}`);
      if (refused.length) globalThis.toastr?.error?.(`Не приняты: ${refused.join(', ')}. Нужен файл чата JSON или JSONL.`);
    } finally {
      page.busy = false;
      await read();
      redraw();
    }
  };

  const page = {
    busy: false,   // пока идёт удаление, оболочка не уводит в чат из-за переключения
    title: () => `Чаты: ${character()?.name ?? ''}`,
    load: () => read(),
    html() {
      const ch = character();
      if (!ch) return '<p class="cm-empty">Этого персонажа больше нет.</p>';
      const current = st.ctx().characters[st.ctx().characterId]?.avatar === avatar ? st.ctx().getCurrentChatId() : '';
      const archived = chat => shared.archive.has(avatar, bare(chat.file_name));
      const cards = chats.map((chat, i) => `<div class="cm-chat-row"><button type="button" class="cm-card cm-chat" data-sub="open" data-index="${i}"${bare(chat.file_name) === current ? ' aria-current="true"' : ''}>
        <div><b>${esc(when(chat.last_mes) || bare(chat.file_name))}${archived(chat) ? ' <em class="cm-mark">в архиве</em>' : ''}</b><p>${esc(plain(chat.mes))}</p>
        <small>сообщений: ${esc(chat.chat_items)} · ${esc(bare(chat.file_name))}</small></div></button>
        <div class="cm-chat-acts">
          <button type="button" data-sub="save" data-index="${i}">Экспорт</button>
          <button type="button" data-sub="archive" data-index="${i}">${archived(chat) ? 'Вернуть' : 'В архив'}</button>
          <button type="button" class="cm-danger" data-sub="drop" data-index="${i}">Удалить</button></div></div>`).join('');
      return `<div class="cm-chat-head">${ava('avatar', ch.avatar, ch.name)}<b>${esc(ch.name)}</b></div>
        ${cards || '<p class="cm-empty">Чатов с этим персонажем пока нет.</p>'}
        <button type="button" class="cm-cta" data-sub="new">Новый чат</button>
        <label class="cm-plain cm-upload">Импорт чата<input type="file" multiple data-chatfile></label>`;
    },
    async click(el) {
      if (el.dataset.sub === 'open') await st.openChat(avatar, chats[Number(el.dataset.index)].file_name);
      else if (el.dataset.sub === 'new') await st.openCharacter(avatar, { fresh: true });
      else if (el.dataset.sub === 'drop') { await drop(Number(el.dataset.index)); return; }
      else if (el.dataset.sub === 'save') { await save(Number(el.dataset.index)); return; }
      else if (el.dataset.sub === 'archive') { archive(Number(el.dataset.index)); return; }
      else return;
      close({ view: 'chat' });
    },
    input() {},
    async change(el) { if (el.matches('[data-chatfile]')) await load(el); },
  };
  return page;
}
