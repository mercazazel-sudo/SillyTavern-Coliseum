/**
 * Страница одной персоны (по образцу «Масок» Колизея): фото, имя, описание, когда надевается, лорбук.
 * Переименование, фото, копия, удаление и замки нажимают родные кнопки; они действуют на надетую персону,
 * поэтому перед нажатием выбранная персона надевается.
 */
import * as st from './st.js';
import { ava, esc, options, toggle } from './ui.js';
import { reset, thumbInput, thumbPanel } from './thumbs.js';

export function personaPage(id, { redraw, close }) {
  const power = () => st.ctx().powerUserSettings;
  const data = () => power().persona_descriptions?.[id] ?? {};
  let personas = null;
  let framing = false;   // раскрыта ли настройка миниатюры
  const isWorn = () => personas?.user_avatar === id;   // живое значение, а не запомненное
  let lastName = power().personas?.[id];

  const ensure = () => (power().persona_descriptions[id] ??= { description: '', position: 0, depth: 2, role: 0, lorebook: '', connections: [], title: '' });
  const save = () => st.ctx().saveSettingsDebounced();
  const connName = c => (c.type === 'group'
    ? st.ctx().groups.find(g => g.id === c.id)?.name
    : st.ctx().characters.find(ch => ch.avatar === c.id)?.name) ?? c.id;

  const wear = async options => { if (!isWorn()) await st.wearPersona(id, options); };
  // родные кнопки действуют на надетую персону: надеваем выбранную, не трогая закрепление за чатом
  const press = async selector => {
    const switched = !isWorn();
    await wear({ keepChatLock: true });
    if (!isWorn()) throw new Error('персона не выбралась');
    if (switched) globalThis.toastr?.info?.(`Сейчас выбрана персона «${power().personas[id]}».`);
    globalThis.jQuery(selector).trigger('click');
    setTimeout(redraw, 700);
  };

  return {
    title: () => power().personas?.[id] ?? 'Персона',
    async load() { personas = await import('/scripts/personas.js'); },
    html() {
      const name = power().personas?.[id];
      if (name === undefined) return '<p class="cm-empty">Этой персоны больше нет.</p>';
      lastName = name;
      const d = data();
      const worn = isWorn();
      const isChat = st.ctx().chatMetadata?.persona === id;
      const books = [['', 'Без лорбука'], ...st.ctx().getWorldInfoNames().map(n => [n, n])];
      const connections = d.connections ?? [];
      const free = st.ctx().characters.filter(ch => !connections.some(c => c.type === 'character' && c.id === ch.avatar));
      return `<section class="cm-card2 cm-hero">
          <div class="cm-portrait">${ava('persona', id, name)}</div>
          <h3>${esc(name)}</h3>
          <button type="button" class="cm-cta" data-sub="wear"${worn ? ' disabled' : ''}>${worn ? 'Выбрана сейчас' : 'Выбрать'}</button>
          <div class="cm-actions">
            <button type="button" data-native="#persona_rename_button">Имя</button>
            <button type="button" data-native="#persona_set_image_button">Фото</button>
            <button type="button" data-native="#persona_duplicate_button">Копия</button>
            <button type="button" class="cm-danger" data-native="#persona_delete_button">Удалить</button>
          </div>
          ${thumbPanel('persona', id, name, framing)}
        </section>
        <section class="cm-card2">
          <label class="cm-block"><span>Подпись (только для тебя)</span><input type="text" class="text_pole" data-field="title" value="${esc(d.title)}" placeholder="без подписи"></label>
          <label class="cm-block"><span>Описание</span><textarea class="text_pole" rows="10" data-field="description" placeholder="Кто это">${esc(d.description)}</textarea></label>
        </section>
        <section class="cm-card2">
          <h4>Когда надевается</h4>
          ${toggle('data-native="#lock_persona_default"', power().default_persona === id, 'По умолчанию для новых чатов')}
          ${st.chatIsOpen() ? toggle('data-native="#lock_user_name"', isChat, 'Закреплена за открытым чатом') : ''}
          <div class="cm-tags">${connections.map((c, i) => `<button type="button" data-sub="unlink" data-index="${i}" aria-label="Отвязать ${esc(connName(c))}">${esc(connName(c))} ×</button>`).join('') || '<span class="cm-note">Ни к кому из персонажей не привязана.</span>'}</div>
          <label class="cm-block"><span>Привязать к персонажу</span><select class="text_pole" data-field="link">${options([['', 'Выбрать персонажа'], ...free.map(ch => [ch.avatar, ch.name])], '')}</select></label>
        </section>
        <section class="cm-card2">
          <label class="cm-block"><span>Лорбук персоны</span><select class="text_pole" data-field="lorebook">${options(books, d.lorebook ?? '')}</select></label>
          <button type="button" class="cm-plain" data-sub="open-native">Позиция в промпте и остальное</button>
        </section>`;
    },
    async click(el) {
      const { sub, native, index } = el.dataset;
      if (native) await press(native);
      else if (sub === 'thumb') { framing = !framing; redraw(); }
      else if (sub === 'thumb-reset') { reset('persona', id); redraw(); }
      else if (sub === 'wear') { await wear(); redraw(); }
      else if (sub === 'open-native') { await wear(); close({ drawer: 'PersonaManagement' }); }
      else if (sub === 'unlink') { ensure().connections.splice(Number(index), 1); save(); redraw(); }
    },
    input(target) {
      if (thumbInput('persona', id, target)) return;
      const field = target.dataset.field;
      if (field === 'title') { ensure().title = target.value; save(); }
      else if (field === 'description') {
        // у надетой персоны описание живое: пишем через родное поле, чтобы Таверна учла его сразу
        if (isWorn()) globalThis.jQuery('#persona_description').val(target.value).trigger('input');
        else { ensure().description = target.value; save(); }
      }
    },
    change(target) {
      const field = target.dataset.field;
      if (field === 'lorebook') {
        ensure().lorebook = target.value;
        if (isWorn()) power().persona_description_lorebook = target.value;
        save();
      } else if (field === 'link' && target.value) {
        const link = { type: 'character', id: target.value };
        // без «нескольких персон на персонажа» прежнюю привязку снимаем, как делает сама Таверна
        if (!power().persona_allow_multi_connections) {
          for (const other of Object.values(power().persona_descriptions)) {
            other.connections = (other.connections ?? []).filter(c => !(c.type === link.type && c.id === link.id));
          }
        }
        (ensure().connections ??= []).push(link);
        save();
        redraw();
      }
    },
    /** Родные действия меняют список персон: перерисовать или уйти, если персону удалили. */
    async refresh() {
      if (power().personas?.[id] !== undefined) redraw();
      else if (lastName !== undefined) close();
    },
  };
}
