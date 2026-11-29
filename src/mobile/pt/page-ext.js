/**
 * Расширения: список по группам и вкладка обновлений; по нажатию — страница расширения с включением и родными настройками.
 * Включение, удаление и обновление делает сама Таверна. Родные блоки настроек переносятся к нам и обязательно возвращаются
 * на место перед любой перерисовкой (unmount). Сопоставление блоков с расширениями взято из «Мастерской» Колизея.
 */
import * as st from './st.js';
import { confirmed, esc, svg } from './ui.js';

const ROOTS = '#extensions_settings, #extensions_settings2';
const GENERIC = new Set(['image', 'images', 'extension', 'extensions', 'chat', 'data', 'token', 'message', 'messages', 'model', 'models', 'settings', 'manager', 'tool', 'tools', 'template', 'templates', 'prompt', 'prompts']);

const norm = text => String(text ?? '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
const words = text => norm(text).split(' ').filter(w => w.length >= 4 && !GENERIC.has(w));
const sameRoot = (a, b) => {
  const min = Math.min(a.length, b.length);
  if (min < 5) return false;
  let k = 0;
  while (k < min && a[k] === b[k]) k++;
  return k >= Math.max(4, min - 1) || k >= 6;
};
/** Насколько заголовок блока настроек похож на название расширения (0 — ничего общего). */
function similarity(title, head) {
  const keyed = /^ext_([a-z0-9]+)_title$/.exec(String(head));
  if (keyed) {
    const root = keyed[1];
    return norm(title).split(' ').some(w => {
      const min = Math.min(w.length, root.length);
      let k = 0;
      while (k < min && w[k] === root[k]) k++;
      return min >= 3 && k >= Math.min(root.length, 5);
    }) ? 70 : 0;
  }
  const a = norm(title), b = norm(head);
  if (!a || !b) return 0;
  if (a === b) return 100;
  if (a.includes(b) || b.includes(a)) return 80;
  let best = 0;
  for (const part of String(title).split(/[/|·—–]/)) {
    const p = norm(part);
    if (p && (p.includes(b) || b.includes(p))) best = Math.max(best, 70);
  }
  const mine = words(title);
  const hits = words(head).filter(x => mine.some(y => sameRoot(x, y))).length;
  return hits ? Math.max(best, 40 + hits * 10) : best;
}

export function extPage(_key, { redraw: draw, close }) {
  let alive = true;   // проверка версий может закончиться, когда мы уже на другой странице
  const redraw = at => { if (alive) draw(at); };
  let freeHead = '';
  let admin = true;
  let api = null;
  let tab = 'list';
  let open = null;          // имя открытого расширения или 'free:<номер>' для блока без хозяина
  let adopted = [];
  let changed = false;
  let checking = false;
  let checked = false;
  const updates = new Map();   // имя → { upToDate, busy, done, error }
  let listAt = 0;

  const serverName = name => name.replace('third-party', '');   // полное имя сервер не понимает
  const isGlobal = name => api.extensionTypes[name] === 'global';
  const items = () => {
    const off = new Set(api.extension_settings.disabledExtensions);
    return api.extensionNames.map(name => {
      const m = api.getExtensionManifest(name) ?? {};
      return { name, enabled: !off.has(name), system: api.extensionTypes[name] === 'system', title: m.display_name || name.replace(/^third-party\//, ''),
        version: m.version ?? '', author: m.author ?? '', desc: m.description ?? '' };
    }).sort((a, b) => a.title.localeCompare(b.title, 'ru'));
  };

  /** Родные блоки настроек, сгруппированные по контейнеру расширения. */
  const blocks = () => {
    const groups = new Map();
    for (const root of ROOTS.split(', ')) {
      for (const drawer of document.querySelectorAll(`${root} .inline-drawer`)) {
        if (drawer.parentElement.closest('.inline-drawer')) continue;
        const header = drawer.querySelector(':scope > .inline-drawer-header');
        const head = header?.textContent.trim().replace(/\s+/g, ' ');
        if (!head) continue;
        // заголовок переводится, исходный ключ остаётся в data-i18n
        const keys = [header, ...header.querySelectorAll('[data-i18n]')].map(e => e.getAttribute('data-i18n')).filter(k => k && !k.startsWith('['));
        const group = drawer.closest('.extension_container') ?? drawer;
        if (!groups.has(group)) groups.set(group, { drawers: [], heads: [], keys: [] });
        const block = groups.get(group);
        block.drawers.push(drawer);
        block.heads.push(head);
        block.keys.push(head, ...keys);
      }
    }
    return [...groups.values()].map(b => ({ ...b, head: b.heads.join(' · ') }));
  };
  const assignment = () => {
    const all = blocks(), owner = new Map(), taken = new Set(), pairs = [];
    for (const item of items()) {
      for (const block of all) {
        const score = Math.max(...block.keys.map(k => similarity(item.title, k)));
        if (score >= 50) pairs.push({ name: item.name, block, score });
      }
    }
    pairs.sort((a, b) => b.score - a.score);
    for (const { name, block } of pairs) if (!owner.has(name) && !taken.has(block)) { owner.set(name, block); taken.add(block); }
    return { owner, free: all.filter(b => !taken.has(b)) };
  };

  const row = item => {
    const u = updates.get(item.name);
    return `<button type="button" class="cm-ext" data-sub="open" data-name="${esc(item.name)}">
      <i class="cm-dot${item.enabled ? ' cm-live-dot' : ''}" aria-hidden="true"></i>
      <span><b>${esc(item.title)}</b><small>${esc([item.version && `версия ${item.version}`, item.author].filter(Boolean).join(' · '))}</small></span>
      ${u?.upToDate === false ? '<em class="cm-badge cm-always">обновление</em>' : ''}${svg('next')}</button>`;
  };

  const listHtml = () => {
    const all = items();
    const groups = [['Установленные', all.filter(i => i.enabled && !i.system)], ['Системные', all.filter(i => i.enabled && i.system)], ['Выключенные', all.filter(i => !i.enabled)]];
    const { free } = assignment();
    return groups.filter(([, list]) => list.length).map(([title, list]) => `<div class="cm-label">${title} · ${list.length}</div>${list.map(row).join('')}`).join('')
      + (free.length ? `<div class="cm-label">Прочие настройки</div>${free.map((b, i) => `<button type="button" class="cm-ext" data-sub="open" data-name="free:${i}"><span><b>${esc(b.head)}</b></span>${svg('next')}</button>`).join('')}` : '')
      + '<button type="button" class="cm-plain" data-sub="install">Установить расширение</button>';
  };

  const updatesHtml = () => {
    const found = items().filter(i => { const u = updates.get(i.name); return u && (u.upToDate === false || u.busy || u.done); });
    const cards = found.map(i => {
      const u = updates.get(i.name);
      const state = u.busy ? '<span class="cm-note">Обновляю</span>' : u.done ? '<span class="cm-note">Обновлено, нужна перезагрузка</span>'
        : `<button type="button" class="cm-cta" data-sub="update" data-name="${esc(i.name)}">Обновить</button>`;
      return `<section class="cm-card2"><h4>${esc(i.title)}</h4>${state}</section>`;
    }).join('');
    const empty = checking ? 'Проверяю версии' : checked ? 'Обновлений нет.' : 'Версии ещё не проверялись.';
    return `<button type="button" class="cm-cta" data-sub="check"${checking ? ' disabled' : ''}>${checking ? 'Проверяю' : 'Проверить обновления'}</button>${cards || `<p class="cm-empty">${empty}</p>`}`;
  };

  const reloadBar = () => (changed ? '<button type="button" class="cm-cta" data-sub="reload">Перезагрузить, чтобы применить</button>' : '');

  const itemHtml = () => {
    if (open.startsWith('free:')) return '<div class="cm-native"></div>';
    const item = items().find(i => i.name === open);
    if (!item) return '<p class="cm-empty">Этого расширения больше нет.</p>';
    return `<section class="cm-card2">
        <p class="cm-note">${esc([item.version && `версия ${item.version}`, item.author, item.system && 'системное'].filter(Boolean).join(' · '))}</p>
        ${item.desc ? `<p class="cm-note">${esc(item.desc)}</p>` : ''}
        <div class="cm-modes cm-two" role="group" aria-label="Состояние">
          <button type="button" data-sub="enable" aria-pressed="${item.enabled}">Включено</button>
          <button type="button" data-sub="disable" aria-pressed="${!item.enabled}">Выключено</button>
        </div>
        ${item.system || (isGlobal(item.name) && !admin) ? '' : '<button type="button" class="cm-plain cm-danger" data-sub="delete">Удалить расширение</button>'}
      </section>
      ${reloadBar()}
      <div class="cm-native"></div>`;
  };

  const unmount = () => {
    for (const { node, parent, next, wasHidden } of adopted.reverse()) {
      const content = wasHidden === null ? null : node.querySelector(':scope > .inline-drawer-content');
      if (content) content.style.display = wasHidden;
      parent.insertBefore(node, next?.parentNode === parent ? next : null);
    }
    adopted = [];
  };

  const mount = () => {
    const slot = document.querySelector('#cm-page .cm-native');
    if (!slot || !open) return;
    let block;
    if (open.startsWith('free:')) block = assignment().free[Number(open.slice(5))];
    else {
      if (!items().find(i => i.name === open)?.enabled) { slot.innerHTML = '<p class="cm-note">Расширение выключено: включи и перезагрузи, чтобы увидеть настройки.</p>'; return; }
      block = assignment().owner.get(open);
    }
    if (!block) { slot.innerHTML = '<p class="cm-note">Своих настроек у расширения не нашлось. Загляни в «Прочие настройки» внизу списка.</p>'; return; }
    for (const node of block.drawers) {
      const content = block.drawers.length === 1 ? node.querySelector(':scope > .inline-drawer-content') : null;
      adopted.push({ node, parent: node.parentElement, next: node.nextSibling, wasHidden: content ? content.style.display : null });
      if (content) content.style.display = 'block';   // один блок раскрываем сразу
      slot.append(node);
    }
  };

  const checkOne = async name => {
    try {
      const res = await fetch('/api/extensions/version', { method: 'POST', headers: st.ctx().getRequestHeaders(), body: JSON.stringify({ extensionName: serverName(name), global: isGlobal(name) }) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      updates.set(name, { upToDate: data.isUpToDate !== false });
    } catch (error) { updates.set(name, { upToDate: true, error: true }); st.report(`проверить версию ${name}`, error); }
  };
  // родное обновление ещё вызывает хук update расширения (перенос его данных): повторяем
  const updateHook = async name => {
    const manifest = api.getExtensionManifest(name);
    const hook = manifest?.hooks?.update;
    if (!hook || !manifest.js) return;
    try {
      const module = await import(`/scripts/extensions/${name}/${manifest.js}`);
      await Promise.race([Promise.resolve(module[hook]?.()), new Promise(done => setTimeout(done, 5000))]);
    } catch (error) { st.report(`хук обновления ${name}`, error); }
  };
  const update = async name => {
    updates.set(name, { upToDate: false, busy: true });
    redraw();
    try {
      const res = await fetch('/api/extensions/update', { method: 'POST', headers: st.ctx().getRequestHeaders(), body: JSON.stringify({ extensionName: serverName(name), global: isGlobal(name) }) });
      if (!res.ok) throw new Error((await res.text()) || `HTTP ${res.status}`);
      if ((await res.json()).isUpToDate === false) await updateHook(name);
      updates.set(name, { upToDate: true, done: true });
      changed = true;
    } catch (error) { updates.set(name, { upToDate: false }); throw error; }
    finally { redraw(); }
  };

  return {
    title: () => {
      if (!open) return 'Расширения';
      if (open.startsWith('free:')) return freeHead || 'Настройки';
      return items().find(i => i.name === open)?.title ?? 'Расширение';
    },
    async load() {
      api = await import('/scripts/extensions.js');
      admin = (await import('/scripts/user.js')).isAdmin();
    },
    html() {
      if (open) return itemHtml();
      const tabs = `<div class="cm-tabs cm-tabs2" role="tablist">${[['list', 'Список'], ['updates', 'Обновления']]
        .map(([key, label]) => `<button type="button" role="tab" data-sub="tab" data-tab-key="${key}" aria-selected="${tab === key}">${label}</button>`).join('')}</div>`;
      return tabs + reloadBar() + (tab === 'list' ? listHtml() : updatesHtml());
    },
    mount,
    unmount,
    back() {
      if (!open) return false;
      unmount();
      open = null;
      redraw(listAt);
      return true;
    },
    async click(el) {
      const { sub, name } = el.dataset;
      if (sub === 'tab') { tab = el.dataset.tabKey; redraw(0); }
      else if (sub === 'open') {
        listAt = document.querySelector('#cm-page').scrollTop;
        freeHead = name.startsWith('free:') ? assignment().free[Number(name.slice(5))]?.head ?? '' : '';
        open = name;
        redraw(0);
      }
      else if (sub === 'reload') location.reload();
      else if (sub === 'install') await api.openThirdPartyExtensionMenu();
      else if (sub === 'enable' || sub === 'disable') {
        const enabled = items().find(i => i.name === open).enabled;
        if (enabled === (sub === 'enable')) return;
        await (sub === 'enable' ? api.enableExtension : api.disableExtension)(open, false);
        changed = true;
        redraw();
      }
      else if (sub === 'delete') {
        if (!await confirmed(`Стереть «${items().find(i => i.name === open).title}» с диска? Вернуть будет нельзя.`)) return;
        const target = open;
        unmount();
        open = null;
        await api.deleteExtension(serverName(target), false);
        changed = true;
        redraw(0);
      }
      else if (sub === 'check') {
        if (checking) return;
        checking = true;
        redraw();
        const queue = api.extensionNames.filter(n => n.startsWith('third-party'));
        const worker = async () => { for (let n = queue.shift(); n; n = queue.shift()) await checkOne(n); };
        await Promise.all([worker(), worker(), worker()]);
        checking = false;
        checked = true;
        redraw();
      }
      else if (sub === 'update') await update(name);
    },
    input() {},
    change() {},
    leave() { alive = false; unmount(); },
    close,
  };
}
