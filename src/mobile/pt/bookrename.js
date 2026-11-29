/**
 * Обложка и папка лорбука привязаны к имени книги, а события о переименовании у Таверны нет. Следим за её кнопкой
 * переименования: какое имя пропало и какое появилось, и переписываем свои записи. Работает и на ПК, вид не меняет.
 */
import { ctx, report } from './st.js';
import { renameBook as moveFolder } from './folders.js';
import { renameCover } from './covers.js';

const BUTTON = '#world_popup_name_button';
const STEP = 300;
const QUIET = 8000;   // окно с вопросом закрыто, а имя не пропало: переименование отменили

export function watchBookRename(doc) {
  let timer = 0;

  const watch = () => {
    clearInterval(timer);
    const before = ctx().getWorldInfoNames().slice();
    const old = doc.querySelector('#world_editor_select option:checked')?.textContent;
    if (!old || !before.includes(old)) return;
    let quiet = 0;
    timer = setInterval(() => {
      try {
        const now = ctx().getWorldInfoNames();
        if (!now.includes(old)) {
          clearInterval(timer);
          // новое имя ровно одно; иначе это не переименование, и угадывать не берёмся
          const added = now.filter(name => !before.includes(name));
          if (added.length !== 1) return;
          moveFolder(old, added[0]);
          renameCover(old, added[0]);
          return;
        }
        quiet = doc.querySelector('dialog[open]') ? 0 : quiet + STEP;
        if (quiet >= QUIET) clearInterval(timer);
      } catch (error) {
        clearInterval(timer);
        report('переименование лорбука', error);
      }
    }, STEP);
  };

  // перехватываем раньше Таверны: список имён нужен ещё старый
  doc.addEventListener('click', event => { if (event.target.closest?.(BUTTON)) watch(); }, true);
}
