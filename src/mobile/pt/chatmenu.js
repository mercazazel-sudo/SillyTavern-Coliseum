/**
 * Одно меню чата на кнопке слева от поля ввода (перенесено из Колизея):
 *  - родное меню расширений переезжает внутрь родного меню чата, пункты остаются настоящими;
 *  - добавлены «Перегенерировать с правкой» и «Закрепить персону за чатом»;
 *  - ненужные пункты можно скрыть. Список скрытого лежит в localStorage этого устройства.
 */
import { attempt, ctx, report } from './st.js';

const KEY = 'cm_chatmenu_hidden';
const REGEN_ID = 'cm_option_regen_note';
const LOCK_ID = 'cm_option_lock_persona';
const PROMPT_KEY = 'cm_regen_note';
const FA_SKIP = new Set(['fa-solid', 'fa-regular', 'fa-brands', 'fa-fw', 'fa-lg', 'fa-sm', 'fa-xs', 'fa-2x', 'fa']);
const EXT_ITEMS = '.extension_container > div, :scope > div:not(.extension_container)';
const esc = text => String(text).replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`);

function readHidden() {
  try { return new Set(JSON.parse(localStorage.getItem(KEY) ?? '[]')); }
  catch (error) { report('скрытые пункты меню', error); return new Set(); }
}

export function startChatMenu(doc, { lore: openLore }) {
  const options = doc.getElementById('options');
  const button = doc.getElementById('options_button');
  const regenerate = doc.getElementById('option_regenerate');
  if (!options || !button || !regenerate) {
    report('меню чата', new Error('нет родного меню чата'));
    return { html: () => '<p class="cm-note">Меню чата не найдено.</p>', toggle() {}, preset() {}, stop() {}, isOpen: () => false, close() {} };
  }
  const content = options.querySelector('.options-content') ?? options;
  const off = [];
  const hidden = readHidden();

  // ── переезд меню расширений внутрь меню чата ──
  let moved = null;
  const adopt = () => {
    const menu = doc.getElementById('extensionsMenu');
    if (!menu) return false;
    if (menu.parentElement !== content) {
      moved = { menu, parent: menu.parentElement, next: menu.nextSibling };
      content.append(menu);
    }
    return true;
  };

  // ── список пунктов и скрытие ──
  const labelOf = el => (el.querySelector('span')?.textContent ?? el.textContent).trim().replace(/\s+/g, ' ') || el.id;
  // пункты без id (так делают некоторые расширения) узнаём по подписи
  const keyOf = el => {
    if (el.id) return el.id;
    if (!el.dataset.mtKey && labelOf(el)) el.dataset.mtKey = `txt:${labelOf(el)}`;
    return el.dataset.mtKey ?? '';
  };
  const items = () => {
    const found = new Map();
    const push = (el, group) => {
      const key = keyOf(el);
      if (!key || found.has(key)) return;
      const icon = [...(el.querySelector('[class*="fa-"]')?.classList ?? [])].filter(c => c.startsWith('fa-') && !FA_SKIP.has(c));
      found.set(key, { key, el, group, title: labelOf(el), icon: icon.join(' ') || 'fa-circle' });
    };
    for (const el of content.querySelectorAll(':scope > a[id]')) push(el, 'Чат');
    for (const el of doc.getElementById('extensionsMenu')?.querySelectorAll(EXT_ITEMS) ?? []) push(el, 'Расширения');
    return [...found.values()];
  };
  const apply = () => {
    for (const item of items()) item.el.classList.toggle('cm-hidden-item', hidden.has(item.key));
  };
  const store = () => {
    try { localStorage.setItem(KEY, JSON.stringify([...hidden])); }
    catch (error) { report('сохранить меню чата', error); }
    apply();
  };

  // ── свои пункты ──
  const add = (id, icon, title, after) => {
    const item = doc.createElement('a');
    item.id = id;
    item.className = 'interactable';
    item.innerHTML = `<i class="fa-lg fa-solid ${icon}"></i><span>${title}</span>`;
    after.after(item);
    off.push(() => item.remove());
    return item;
  };
  const regen = add(REGEN_ID, 'fa-pen-to-square', 'Перегенерировать с правкой', regenerate);
  const lock = add(LOCK_ID, 'fa-lock-open', 'Закрепить персону за чатом', regen);
  const books = add('cm_option_lore', 'fa-book-atlas', 'Лорбуки чата', lock);
  // меню закрывает сама Таверна по своей кнопке: так её внутренний флаг не расходится с экраном
  const closeMenu = () => {
    if (getComputedStyle(options).display === 'none') return;
    const hold = e => e.stopPropagation();
    button.addEventListener('click', hold);
    button.click();
    button.removeEventListener('click', hold);
  };

  // подсказка перегенерации живёт один запрос: в историю чата и карточки не попадает
  let noteOn = false;
  let noteTimer = 0;
  const clearNote = () => {
    if (!noteOn) return;
    noteOn = false;
    clearTimeout(noteTimer);
    try { ctx().setExtensionPrompt(PROMPT_KEY, '', 1, 0); } catch (error) { report('снять подсказку', error); }
  };
  const busy = () => { const stop = doc.getElementById('mes_stop'); return !!stop && getComputedStyle(stop).display !== 'none'; };
  let lastNote = '';
  const askAndRegenerate = () => attempt('перегенерировать с правкой', async () => {
    if (busy()) { globalThis.toastr?.warning?.('Идёт генерация. Дождись ответа или останови её.'); return; }
    const text = (await ctx().Popup.show.input('Перегенерировать с правкой',
      'Что не так с последним ответом? Это увидит только модель, в чат не попадёт.', lastNote, { rows: 5 }))?.trim();
    if (!text) return;
    lastNote = text.slice(0, 1500);
    ctx().setExtensionPrompt(PROMPT_KEY, `[The previous version of your reply was rejected. What is wrong with it, in the user's words: "${lastNote}". Write a new reply that fixes this. Keep the scene, characters and tone consistent. Never mention or quote this note.]`, 1, 0, false, 0);
    noteOn = true;
    noteTimer = setTimeout(clearNote, 10 * 60 * 1000);
    regenerate.click();
    // Таверна могла отказаться генерировать: подсказку не оставляем висеть
    setTimeout(() => { if (!busy()) clearNote(); }, 4000);
  });

  const paintLock = () => attempt('прочитать закрепление персоны', async () => {
    const personas = await import('/scripts/personas.js');
    const on = !!personas.isPersonaLocked('chat');
    lock.querySelector('span').textContent = on ? 'Открепить персону от чата' : 'Закрепить персону за чатом';
    lock.querySelector('i').className = `fa-lg fa-solid ${on ? 'fa-lock' : 'fa-lock-open'}`;
  });
  const toggleLock = () => attempt('закрепить персону', async () => {
    if (!ctx().getCurrentChatId()) { globalThis.toastr?.warning?.('Сначала открой чат.'); return; }
    const personas = await import('/scripts/personas.js');
    await personas.togglePersonaLock('chat');
    await paintLock();
  });

  const on = (target, type, fn) => { target.addEventListener(type, fn); off.push(() => target.removeEventListener(type, fn)); };
  on(regen, 'click', e => { e.preventDefault(); closeMenu(); askAndRegenerate(); });
  on(lock, 'click', e => { e.preventDefault(); closeMenu(); toggleLock(); });
  on(books, 'click', e => {
    e.preventDefault();
    closeMenu();
    if (!ctx().characters[ctx().characterId]) globalThis.toastr?.warning?.('Открой чат с персонажем.');
    else openLore();
  });
  on(button, 'click', () => { adopt(); apply(); paintLock(); });

  const { eventSource, eventTypes } = ctx();
  const hear = (name, fn) => {
    if (!eventTypes[name]) return;
    eventSource.on(eventTypes[name], fn);
    off.push(() => eventSource.removeListener(eventTypes[name], fn));
  };
  for (const name of ['GENERATION_ENDED', 'GENERATION_STOPPED', 'MESSAGE_RECEIVED', 'CHAT_CHANGED']) hear(name, clearNote);
  for (const name of ['CHAT_CHANGED', 'PERSONA_CHANGED']) hear(name, paintLock);

  // расширения достраивают свои пункты позже старта
  let timer = 0;
  const watcher = new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(() => { adopt(); apply(); }, 150); });
  watcher.observe(doc.getElementById('extensionsMenu') ?? doc.body, { childList: true, subtree: !!doc.getElementById('extensionsMenu') });
  off.push(() => { watcher.disconnect(); clearTimeout(timer); });

  // меню встаёт НАД полем ввода: кнопка остаётся на виду, и повторное нажатие закрывает, а не попадает в пункт
  const form = doc.getElementById('form_sheld');
  if (form) {
    const measure = new ResizeObserver(() => doc.body.style.setProperty('--cm-form-h', `${form.offsetHeight}px`));
    measure.observe(form);
    off.push(() => { measure.disconnect(); doc.body.style.removeProperty('--cm-form-h'); });
  }

  adopt();
  apply();
  paintLock();

  return {
    /** Разметка листа настройки; нажатия обрабатывает оболочка. */
    html() {
      adopt();
      const all = items();
      const groups = ['Чат', 'Расширения'].map(group => {
        const rows = all.filter(i => i.group === group).map(i =>
          `<button type="button" class="cm-row" role="switch" aria-checked="${!hidden.has(i.key)}" data-menuitem="${esc(i.key)}"><i class="fa-solid ${esc(i.icon)}"></i><span>${esc(i.title)}</span><em class="cm-toggle" aria-hidden="true"></em></button>`);
        return rows.length ? `<div class="cm-label">${group}</div>${rows.join('')}` : '';
      });
      return `<div class="cm-modes cm-two"><button type="button" data-menupreset="all">Показать всё</button><button type="button" data-menupreset="regen">Только перегенерация</button></div>${groups.join('')}`;
    },
    toggle(key) { if (!hidden.delete(key)) hidden.add(key); store(); },
    isOpen: () => getComputedStyle(options).display !== 'none',
    close: closeMenu,
    preset(name) {
      hidden.clear();
      if (name === 'regen') {
        for (const item of items()) if (!['option_regenerate', REGEN_ID, LOCK_ID].includes(item.key)) hidden.add(item.key);
      }
      store();
    },
    stop() {
      clearNote();
      for (const item of items()) item.el.classList.remove('cm-hidden-item');
      for (const fn of off.reverse()) { try { fn(); } catch (error) { report('откат меню чата', error); } }
      if (moved) moved.parent?.insertBefore(moved.menu, moved.next?.parentNode === moved.parent ? moved.next : null);
    },
  };
}
