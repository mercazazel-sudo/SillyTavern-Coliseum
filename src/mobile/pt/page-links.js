/** «Лорбуки чата»: что сейчас подключено у персонажа, чата и персоны; всё меняется здесь же. */
import * as links from './links.js';
import * as st from './st.js';
import { ava, esc, options } from './ui.js';

export function linksPage(avatar, { redraw, open }) {
  let state = null;
  const character = () => st.ctx().characters.find(ch => ch.avatar === avatar);
  const chatHere = () => st.ctx().characters[st.ctx().characterId]?.avatar === avatar && !!st.ctx().getCurrentChatId();

  const read = async () => {
    const personaId = await st.activePersonaId();
    state = {
      primary: character() ? links.primaryBook(avatar) : '',
      extra: character() ? await links.extraBooks(avatar) : [],
      chat: chatHere() ? links.chatBook() : '',
      persona: links.personaBook(personaId),
      personaId,
      global: await links.globalBooks(),
    };
  };
  const refresh = async () => { await read(); redraw(); };

  const books = () => st.ctx().getWorldInfoNames();
  const chip = (book, kind) => `<div class="cm-link"><button type="button" class="cm-link-open" data-sub="open-book" data-book-name="${esc(book)}">${esc(book)}</button>
    <button type="button" class="cm-link-x" data-sub="remove" data-kind="${kind}" data-book-name="${esc(book)}" aria-label="Отключить ${esc(book)}">×</button></div>`;
  // один лорбук на место: выбрать, открыть
  const single = (title, kind, value) => `<section class="cm-card2"><h4>${title}</h4>
    <label class="cm-block"><select class="text_pole" data-field="${kind}" aria-label="${title}">${options([['', 'Не подключён'], ...books().map(b => [b, b])], value)}</select></label>
    ${value ? `<button type="button" class="cm-plain" data-sub="open-book" data-book-name="${esc(value)}">Открыть записи</button>` : ''}</section>`;
  const many = (title, kind, list) => `<section class="cm-card2"><h4>${title}</h4>
    ${list.map(book => chip(book, kind)).join('') || '<p class="cm-note">Нет.</p>'}
    <label class="cm-block"><select class="text_pole" data-field="${kind}" aria-label="Добавить: ${title}">${options([['', 'Добавить лорбук'], ...books().filter(b => !list.includes(b)).map(b => [b, b])], '')}</select></label></section>`;

  return {
    kind: 'links',
    title: () => 'Лорбуки чата',
    load: read,
    html() {
      const ch = character();
      if (!ch) return '<p class="cm-empty">Открой чат с персонажем.</p>';
      const persona = st.personas().find(p => p.id === state.personaId);
      return `<div class="cm-chat-head">${ava('avatar', ch.avatar, ch.name)}<b>${esc(ch.name)}</b></div>
        ${chatHere() ? single('Этот чат', 'chat', state.chat) : ''}
        ${single('Персонаж: основной', 'primary', state.primary)}
        ${many('Персонаж: дополнительные', 'extra', state.extra)}
        ${persona ? single(`Персона «${esc(persona.name)}»`, 'persona', state.persona) : ''}
        ${many('Для всех чатов', 'global', state.global)}`;
    },
    async click(el) {
      const { sub, kind, bookName } = el.dataset;
      if (sub === 'open-book') open('lore', bookName);
      else if (sub === 'remove') {
        if (kind === 'extra') await links.setExtraBook(avatar, bookName, false);
        else await links.setGlobal(bookName, false);
        await refresh();
      }
    },
    input() {},
    async change(target) {
      const { field } = target.dataset;
      const value = target.value;
      // при ошибке список тоже должен показать то, что есть на самом деле
      try {
        if (field === 'chat') await links.setChatBook(value);
        else if (field === 'primary') await links.setPrimaryBook(avatar, value);
        else if (field === 'persona') await links.setPersonaBook(state.personaId, value);
        else if (field === 'extra' && value) await links.setExtraBook(avatar, value, true);
        else if (field === 'global' && value) await links.setGlobal(value, true);
      } finally { await refresh(); }
    },
    refresh,
  };
}
