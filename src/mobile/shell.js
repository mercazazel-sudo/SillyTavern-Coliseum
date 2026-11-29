/**
 * Телефонный интерфейс Колизея и Камелота (каркас по образцу Pocket Tavern, макет mockup/mobile.html).
 * Живёт под body.col-mob. Чат, меню чата и ящики настроек остаются родными элементами Таверны.
 * Библиотека, архив, «Все чаты», расширения и фон пока открывают родные окна.
 */
import { report } from '../core/guard.js';
import { createApi } from '../ui/archive.js';
import { ago } from '../ui/chatutil.js';
import { esc } from '../ui/kit.js';
import { startBackButton } from './backbutton.js';
import * as st from './data.js';
import { SCROLL_SVG, icon } from './icons.js';

const DRAWERS = {
  rm_api_block: 'Подключение', 'left-nav-panel': 'Настройки ответа', AdvancedFormatting: 'Формат ответа',
  'user-settings-block': 'Настройки пользователя', WorldInfo: 'Лорбуки', PersonaManagement: 'Персоны',
  'right-nav-panel': 'Персонажи', rm_extensions_block: 'Расширения', Backgrounds: 'Фон',
};
const MAIN_SETTINGS = ['rm_api_block', 'left-nav-panel', 'AdvancedFormatting', 'user-settings-block'];
const LIBRARY = ['right-nav-panel', 'WorldInfo', 'PersonaManagement'];
const AVATARS = [['small', 'Маленькие'], ['large', 'Крупные'], ['huge', 'Огромные']];

export function startMobile(doc, { settings, save, shared }) {
  const win = doc.defaultView;
  const body = doc.body;
  const $ = win.jQuery;
  const undo = [];
  const listen = (target, type, fn, opts) => { target.addEventListener(type, fn, opts); undo.push(() => target.removeEventListener(type, fn, opts)); };
  const make = (tag, id) => { const el = doc.createElement(tag); el.id = id; body.append(el); undo.push(() => el.remove()); return el; };

  settings.mobile ??= {};
  const M = settings.mobile;
  M.nav ??= 'bottom';
  M.ava ??= 'small';

  const top = make('header', 'cm-top');
  const page = make('main', 'cm-page');
  const nav = make('nav', 'cm-nav');
  const sheet = make('div', 'cm-sheet');

  const state = { view: st.chatIsOpen() ? 'chat' : 'home', sheet: '', cards: null, error: '', activeId: '', temp: false };

  // архив нужен Галерее (скрыть убранные чаты) и пунктам меню чата
  shared.archive = createApi(settings, save, shared.bus);
  undo.push(() => { delete shared.archive; delete shared.atrium; });

  const labels = () => shared.appearance.current().labels;
  const act = async (what, fn) => {
    try { await fn(); }
    catch (error) {
      report(what, error);
      win.toastr?.error?.(`Не получилось: ${what}. ${error?.message ?? ''}`, 'Колизей');
    }
  };

  const paintClasses = () => {
    body.dataset.colView = state.view;
    body.classList.toggle('cm-nav-top', M.nav === 'top');
    for (const [size] of AVATARS) body.classList.toggle(`cm-ava-${size}`, M.ava === size);
  };

  // ───────── шапка и нижняя панель ─────────
  const openDrawerId = () => Object.keys(DRAWERS).find(id => doc.getElementById(id)?.classList.contains('openDrawer'));
  const toggleDrawer = id => $(doc.getElementById(id)).closest('.drawer').children('.drawer-toggle').trigger('click');
  const closeDrawers = () => { const id = openDrawerId(); if (id) toggleDrawer(id); };

  const face = (type, id, name) => {
    const src = st.thumb(type, id);
    return `<span class="cm-round">${src ? `<img src="${esc(src)}" alt="">` : `<b>${esc((name ?? '?').slice(0, 1))}</b>`}</span>`;
  };
  const button = (name, glyph, label) => `<button type="button" class="cm-ico" data-act="${name}" aria-label="${label}">${icon(glyph)}</button>`;

  const renderTop = () => {
    const drawer = openDrawerId();
    if (drawer) { top.innerHTML = `${button('close-drawer', 'back', 'Назад')}<h2>${DRAWERS[drawer]}</h2>`; return; }
    if (state.view !== 'chat') { top.innerHTML = `<h2 class="cm-title">${esc(labels().home)}</h2>`; return; }
    const c = st.ctx();
    const ch = c.characters?.[c.characterId];
    const name = c.groupId ? c.groups?.find(g => g.id === c.groupId)?.name : ch?.name ?? (state.temp ? 'Временный чат' : c.name2);
    const me = st.personas().find(p => p.id === state.activeId);
    top.innerHTML = `${button('leave-chat', 'back', 'Назад')}${ch ? face('avatar', ch.avatar, ch.name) : ''}<h2>${esc(name || 'Чат')}</h2>
      ${me ? `<button type="button" class="cm-ico" data-act="personas" aria-label="Твоя персона: ${esc(me.name)}">${face('persona', me.id, me.name)}</button>` : ''}
      ${button('menu', 'bars', 'Меню')}`;
  };

  const renderNav = () => {
    const l = labels();
    const current = state.sheet === 'library' ? 'library' : state.sheet || openDrawerId() ? 'menu' : state.view;
    nav.innerHTML = [['home', l.home, 'temple'], ['chat', 'Чат', 'chat'], ['library', l.lore, 'book'], ['menu', l.settings, 'bars']]
      .map(([id, title, glyph]) => `<button type="button" data-nav="${id}"${id === current ? ' aria-current="page"' : ''}>${icon(glyph)}<span>${esc(title)}</span></button>`)
      .join('');
  };

  // ───────── Атриум ─────────
  const portrait = (type, id, name) => {
    const src = st.thumb(type, id);
    return `<span class="cm-arch"><span>${src ? `<img src="${esc(src)}" alt="">` : `<b>${esc((name ?? '?').slice(0, 1))}</b>`}</span></span>`;
  };

  const homeHtml = () => {
    const list = st.personas();
    const me = list.find(p => p.id === state.activeId) ?? list.find(p => p.active);
    const chips = list.map(p => `<button type="button" data-persona="${esc(p.id)}" aria-pressed="${p.id === me?.id}">${esc(p.name)}</button>`).join('');
    const cards = state.cards === null ? '<p class="cm-empty">Загружаю чаты…</p>'
      : state.cards.map((c, i) => `<article class="cm-panel cm-card">
          <button type="button" class="cm-open" data-open="${i}" aria-label="Открыть чат: ${esc(c.name)}">${portrait('avatar', c.avatar, c.name)}<b>${esc(c.name)}</b>
          <small>${esc(ago(c.last))} · ${esc(c.items)} сообщ.</small></button>
          <button type="button" class="cm-go" data-open="${i}">Открыть чат</button>
          <button type="button" class="cm-more" data-more="${i}" aria-label="Действия: ${esc(c.name)}">⋯</button></article>`).join('')
        || `<p class="cm-empty">${esc(state.error || 'Чатов пока нет.')}</p>`;
    return `${me ? `<section class="cm-panel cm-me">${portrait('persona', me.id, me.name)}<div><small>Сейчас на тебе</small><h3>${esc(me.name)}</h3><div class="cm-chips">${chips}</div></div></section>` : ''}
      <div class="cm-rule">Галерея</div>
      <div class="cm-links"><button type="button" data-act="temp">Временный чат</button><button type="button" data-drawer="right-nav-panel">Все персонажи →</button></div>
      <div class="cm-grid">${cards}</div>`;
  };

  const loadCards = () => act('прочитать недавние чаты', async () => {
    try {
      state.activeId = await st.activePersonaId();
      state.cards = await st.recentChats((avatar, file) => shared.archive.has(avatar, file));
      state.error = '';
    } catch (error) {
      state.cards = [];
      state.error = 'Не удалось загрузить чаты.';
      throw error;
    } finally {
      if (state.view === 'home') page.innerHTML = homeHtml();
    }
  });

  // ───────── листы снизу ─────────
  const row = (attrs, title, note = '') => `<button type="button" class="cm-row" ${attrs}><span>${esc(title)}</span><small>${esc(note)}</small>${icon('next')}</button>`;
  const subHead = (title, back) => `<div class="cm-sub">${back ? button(back, 'back', 'Назад') : ''}<h3>${esc(title)}</h3></div>`;
  const pick = (attr, list, current) => `<div class="cm-pick">${list.map(([key, title]) => `<button type="button" ${attr}="${esc(key)}" aria-pressed="${key === current}">${esc(title)}</button>`).join('')}</div>`;

  const sheets = {
    menu: () => `<div class="cm-tiles">${[['sheet-main', 'Основные настройки', 'sliders'], ['drawer-ext', 'Расширения', 'grid'], ['drawer-bg', 'Фон', 'image'], ['sheet-look', 'Внешний вид', 'palette']]
      .map(([name, title, glyph]) => `<button type="button" class="cm-panel" data-act="${name}">${icon(glyph)}<span>${title}</span></button>`).join('')}</div>`,
    main: () => subHead('Основные настройки', 'sheet-menu') + MAIN_SETTINGS.map(id => row(`data-drawer="${id}"`, DRAWERS[id])).join(''),
    library: () => subHead(labels().lore) + LIBRARY.map(id => row(`data-drawer="${id}"`, DRAWERS[id])).join(''),
    personas: () => subHead('Персона') + st.personas().map(p => row(`data-persona="${esc(p.id)}"`, p.name, p.id === state.activeId ? 'выбрана' : '')).join(''),
    card: () => {
      const c = state.cards?.[state.card];
      return c ? subHead(c.name) + row('data-act="card-new"', 'Новый чат') + row('data-act="card-archive"', 'Убрать в архив') + row('data-act="card-delete"', 'Удалить чат') : '';
    },
    look: () => subHead('Внешний вид', 'sheet-menu')
      + '<small class="cm-label">Тема</small>' + pick('data-appearance', Object.values(shared.appearance.profiles).map(p => [p.id, p.title]), shared.appearance.current().id)
      + '<small class="cm-label">Палитра</small>' + pick('data-palette', shared.theme.list.map(p => [p.id, p.title]), settings.theme)
      + '<small class="cm-label">Аватарки в чате</small>' + pick('data-avasize', AVATARS, M.ava)
      + '<small class="cm-label">Положение меню</small>' + pick('data-navpos', [['top', 'Вверху'], ['bottom', 'Внизу']], M.nav)
      + '<p class="cm-help">Боком меню всегда слева.</p>',
  };

  const renderSheet = () => {
    const html = state.sheet ? sheets[state.sheet]?.() ?? '' : '';
    const at = sheet.querySelector('.cm-box')?.scrollTop ?? 0;
    const same = sheet.dataset.kind === state.sheet;
    sheet.hidden = !html;
    sheet.dataset.kind = state.sheet;
    sheet.innerHTML = html ? `<div class="cm-box"><i class="cm-grip"></i>${html}</div>` : '';
    if (html && same) sheet.querySelector('.cm-box').scrollTop = at;
  };

  const render = () => {
    paintClasses();
    renderTop();
    renderNav();
    renderSheet();
    page.hidden = state.view === 'chat';
    page.innerHTML = state.view === 'home' ? homeHtml() : '';
  };

  const go = view => {
    closeDrawers();
    state.sheet = '';
    state.view = view;
    if (view !== 'chat') $('#options').hide();
    render();
    if (view === 'home') loadCards();
  };
  shared.atrium = { show: async () => go('home') };   // этим пользуются пункты меню «в архив» и «удалить чат»

  const show = name => { state.sheet = name; renderSheet(); renderNav(); };
  const openDrawer = id => { closeDrawers(); state.sheet = ''; renderSheet(); toggleDrawer(id); };

  // ───────── действия ─────────
  const cardAction = name => {
    const c = state.cards?.[state.card];
    if (!c) return;
    show('');
    if (name === 'card-new') act('начать чат', async () => { await st.newChat(c.avatar); go('chat'); });
    else if (name === 'card-archive') {
      shared.archive.add({ avatar: c.avatar, file: c.file, name: c.name, last: c.last, items: c.items });
      win.toastr?.success?.(`Чат «${c.name}» убран в архив.`, 'Архив');
      loadCards();
    } else act('удалить чат', async () => {
      if (await shared.archive.deleteChat({ avatar: c.avatar, file: c.file, name: c.name }, shared)) await loadCards();
    });
  };

  const actions = {
    'close-drawer': closeDrawers,
    'leave-chat': () => go('home'),
    menu: () => show(state.sheet ? '' : 'menu'),
    personas: () => show(state.sheet === 'personas' ? '' : 'personas'),
    'sheet-menu': () => show('menu'),
    'sheet-main': () => show('main'),
    'sheet-look': () => show('look'),
    'drawer-ext': () => openDrawer('rm_extensions_block'),
    'drawer-bg': () => openDrawer('Backgrounds'),
    temp: () => act('начать временный чат', async () => { state.temp = true; await st.temporaryChat(); go('chat'); }),
    'card-new': () => cardAction('card-new'),
    'card-archive': () => cardAction('card-archive'),
    'card-delete': () => cardAction('card-delete'),
  };

  const onClick = event => {
    const el = event.target.closest('button');
    if (!el) {
      if (event.target === sheet) show('');
      return;
    }
    const d = el.dataset;
    if (d.nav === 'home') go('home');
    else if (d.nav === 'chat') {
      if (st.chatIsOpen() || state.temp) go('chat');
      else if (state.cards?.[0]) act('открыть чат', async () => { await st.openChat(state.cards[0].avatar, state.cards[0].file); go('chat'); });
      else win.toastr?.info?.('Открытого чата нет: выбери карточку в Галерее.', 'Колизей');
    } else if (d.nav) { closeDrawers(); show(state.sheet === d.nav ? '' : d.nav); }
    else if (d.act) actions[d.act]?.();
    else if (d.drawer) openDrawer(d.drawer);
    else if (d.open) { const c = state.cards[Number(d.open)]; act('открыть чат', async () => { await st.openChat(c.avatar, c.file); go('chat'); }); }
    else if (d.more) { state.card = Number(d.more); show('card'); }
    else if (d.persona) act('сменить персону', async () => {
      await st.wearPersona(d.persona);
      state.activeId = await st.activePersonaId();
      state.sheet = '';
      render();
    });
    else if (d.appearance) { shared.appearance.set(d.appearance); render(); }
    else if (d.palette) { shared.theme.set(d.palette); renderSheet(); }
    else if (d.avasize) { M.ava = d.avasize; save(); paintClasses(); renderSheet(); }
    else if (d.navpos) { M.nav = d.navpos; save(); paintClasses(); renderSheet(); }
  };
  for (const root of [top, page, nav, sheet]) listen(root, 'click', event => {
    event.stopPropagation();   // иначе Таверна принимает касание за «мимо ящика» и тут же закрывает его
    act('обработать касание', async () => onClick(event));
  });
  listen(page, 'error', e => { if (e.target.tagName === 'IMG') e.target.remove(); }, true);

  // ───────── свиток: родное меню чата и вкладка «Под рукой» ─────────
  const options = doc.getElementById('options');
  const optionsButton = doc.getElementById('options_button');
  if (options && optionsButton) {
    const scroll = doc.createElement('span');
    scroll.className = 'cm-scrollbox';
    scroll.innerHTML = SCROLL_SVG;
    optionsButton.append(scroll);
    const tabs = doc.createElement('div');
    tabs.className = 'cm-tabs';
    const hand = doc.createElement('div');
    hand.className = 'cm-hand';
    options.prepend(tabs, hand);
    undo.push(() => { scroll.remove(); tabs.remove(); hand.remove(); options.classList.remove('cm-hand-on'); });
    let editing = false;

    settings.hand ??= { presets: {}, hideTop: [], wand: [], labels: {} };
    settings.hand.presets ??= {};
    const pinned = () => (settings.hand.presets[st.presetName()] ??= []);

    const paintScroll = tab => {
      const onHand = tab === 'hand';
      options.classList.toggle('cm-hand-on', onHand);
      tabs.innerHTML = [['chat', 'Чат'], ['hand', 'Под рукой']]
        .map(([id, title]) => `<button type="button" data-tab="${id}" aria-pressed="${id === tab}">${title}</button>`).join('');
      if (!onHand) { hand.innerHTML = ''; return; }
      const all = st.prompts();
      const chosen = pinned();
      const list = editing ? all : all.filter(p => chosen.some(c => c.id === p.id));
      const rows = list.map(p => {
        const chip = chosen.find(c => c.id === p.id);
        const on = editing ? !!chip : p.enabled;
        return `<button type="button" class="cm-row" role="switch" aria-checked="${on}" data-prompt="${esc(p.id)}"><span>${esc(chip?.label || st.plainName(p.name))}</span><em class="cm-toggle"></em></button>`;
      }).join('');
      hand.innerHTML = `<small class="cm-label">${editing ? 'Что вынести в «Под рукой»' : 'Пресет'}</small>`
        + (rows || `<p class="cm-help">${all.length ? 'Пока ничего не вынесено.' : 'Тогглы есть только у пресетов Chat Completion.'}</p>`)
        + (all.length ? `<button type="button" class="cm-wide" data-edit>${editing ? 'Готово' : 'Изменить список'}</button>` : '');
      const extra = st.topButtons().filter(b => !settings.hand.hideTop?.includes(b.id));
      if (extra.length && !editing) hand.innerHTML += '<small class="cm-label">Расширения</small>'
        + extra.map(b => `<button type="button" class="cm-row" data-top="${esc(b.id)}"><span>${esc(b.title)}</span></button>`).join('');
    };
    paintScroll('chat');
    listen(optionsButton, 'click', () => { editing = false; paintScroll('chat'); });
    const onScroll = event => {
      event.stopPropagation();   // иначе Таверна закроет меню по касанию вкладки
      event.preventDefault();
      const el = event.target.closest('button');
      if (!el) return;
      act('под рукой', async () => {
        if (el.dataset.tab) { editing = false; paintScroll(el.dataset.tab); return; }
        if (el.hasAttribute('data-edit')) { editing = !editing; paintScroll('hand'); return; }
        if (el.dataset.top) {
          const found = st.topButtons().find(b => b.id === el.dataset.top);
          $('#options').hide();
          if (found?.toggle) $(found.toggle).trigger('click');
          return;
        }
        const id = el.dataset.prompt;
        if (editing) {
          const chosen = pinned();
          const at = chosen.findIndex(c => c.id === id);
          if (at >= 0) chosen.splice(at, 1);
          else chosen.push({ id, label: '' });
          save();
          paintScroll('hand');
        } else {
          const prompt = st.prompts().find(p => p.id === id);
          if (prompt) $(prompt.toggle).trigger('click');
          win.setTimeout(() => paintScroll('hand'), 250);
        }
      });
    };
    listen(tabs, 'click', onScroll);
    listen(hand, 'click', onScroll);
  }

  // ───────── события Таверны ─────────
  // ящики открываются и закрываются самой Таверной: следим за классами
  const watcher = new MutationObserver(() => {
    body.classList.toggle('cm-drawer', !!openDrawerId());
    renderTop();
    renderNav();
  });
  for (const id of Object.keys(DRAWERS)) {
    const el = doc.getElementById(id);
    if (el) watcher.observe(el, { attributes: true, attributeFilter: ['class'] });
  }
  undo.push(() => watcher.disconnect());

  const { eventSource, eventTypes } = st.ctx();
  const on = (name, fn) => {
    if (!eventTypes?.[name]) return;
    eventSource.on(eventTypes[name], fn);
    undo.push(() => eventSource.removeListener(eventTypes[name], fn));
  };
  const chatKey = () => `${st.ctx().characterId}|${st.ctx().groupId}|${st.ctx().getCurrentChatId?.()}`;
  let lastChat = chatKey();
  const syncPersona = () => act('прочитать персону', async () => {
    state.activeId = await st.activePersonaId();
    renderTop();
    if (state.view === 'home') page.innerHTML = homeHtml();
  });
  const onChat = () => {
    const changed = chatKey() !== lastChat;
    lastChat = chatKey();
    if (st.chatIsOpen()) state.temp = false;
    // переходим в чат только когда чат действительно сменился
    if (changed && st.chatIsOpen() && state.view !== 'chat') go('chat');
    else if (changed && !st.chatIsOpen() && !state.temp && state.view === 'chat') go('home');
    else renderTop();
    syncPersona();
  };
  on('CHAT_CHANGED', onChat);
  on('APP_READY', () => { onChat(); if (state.view === 'home') loadCards(); });
  on('PERSONA_CHANGED', syncPersona);
  shared.bus.addEventListener('appearance', render);
  undo.push(() => shared.bus.removeEventListener('appearance', render));

  // ───────── кнопка «назад» телефона: по одному слою за нажатие ─────────
  const popup = () => [...doc.querySelectorAll('dialog.popup[open]')].pop();
  const askExit = async () => {
    const c = st.ctx();
    const answer = await c.callGenericPopup('Вы хотите закрыть Таверну?', c.POPUP_TYPE.CONFIRM);
    if (answer !== c.POPUP_RESULT.AFFIRMATIVE) return;
    back.leave(() => win.toastr?.info?.('Нажми «назад» ещё раз, чтобы выйти.'));
  };
  const stepBack = () => {
    const dialog = popup();
    const zoomed = [...doc.querySelectorAll('.zoomed_avatar')].find(el => !el.closest('#zoomed_avatar_template'));
    const editingMessage = state.view === 'chat' ? doc.querySelector('#chat .edit_textarea')?.closest('.mes') : null;
    if (dialog) dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    else if (zoomed) $(zoomed).find('.dragClose').trigger('click');
    else if ($('#options').is(':visible')) $('#options').hide();
    else if (state.sheet) show(state.sheet === 'main' || state.sheet === 'look' ? 'menu' : '');
    else if (openDrawerId()) closeDrawers();
    else if (editingMessage) $(editingMessage).find(st.ctx().powerUserSettings.auto_save_msg_edits ? '.mes_edit_done' : '.mes_edit_cancel').trigger('click');
    else if (state.view !== 'home') go('home');
    else act('закрыть Таверну', askExit);
  };
  const back = startBackButton(win, { step: stepBack });
  undo.push(() => back.stop());

  body.classList.add('col-mob');
  undo.push(() => {
    body.classList.remove('col-mob', 'cm-nav-top', 'cm-drawer', ...AVATARS.map(([size]) => `cm-ava-${size}`));
    delete body.dataset.colView;
  });
  render();
  if (state.view === 'home') loadCards();
  syncPersona();

  return () => { for (const fn of undo.reverse()) { try { fn(); } catch (error) { report('откат телефона', error); } } };
}
