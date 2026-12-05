/** Страницы, которых нет в Pocket Tavern: «Внешний вид» и «Архив». Интерфейс страницы тот же, что у его страниц. */
import { esc } from '../ui/kit.js';
import { allWhite, GLOBE, GLOBE_HINT, ME_TREE, NY_PALETTES, PARTS, WHITE } from '../ui/newyear.js';
import { ago } from '../ui/chatutil.js';
import * as sharp from './pt/sharp.js';
import { BIG_AVA_KEY } from './pt/sharp.js';
import { ava, toggle } from './pt/ui.js';
import * as st from './data.js';

const AVATARS = [['0', 'Маленькие'], ['1', 'Крупные'], ['2', 'Огромные']];
const NAV_KEY = 'cm_nav';

const box = (title, body) => `<section class="cm-card2">${title ? `<h4>${title}</h4>` : ''}${body}</section>`;
const modes = (attr, list, current) => `<div class="cm-modes cm-wrap">${list.map(([key, title]) =>
  `<button type="button" data-sub="${attr}" data-key="${esc(key)}" aria-pressed="${String(key) === String(current)}">${esc(title)}</button>`).join('')}</div>`;
const range = (name, label, value, min, max) =>
  `<label class="cm-field"><span>${label}: <b data-out="${name}">${value}%</b></span><input type="range" data-field="${name}" min="${min}" max="${max}" value="${value}"></label>`;
const help = text => `<p class="cm-note">${text}</p>`;

const FIR = '<svg class="cm-fir" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2L7 9h2.6l-4.2 5.6h3L4 20h6.6v2.4h2.8V20H20l-4.4-5.4h3L14.4 9H17z"/></svg>';

/** env: { settings, shared, sharpApi, paintClasses, repaint, chatMenuSetup, cvdType, cvdStrength, setCvd } */
export function lookPage(env, { redraw }) {
  const { settings, shared } = env;
  let vision = false;
  let list = '';   // '' | 'palette' | 'ava': выбор из списка открывается внутри страницы
  let listAt = 0;

  const row = (sub, title, value = '') => `<button type="button" class="cm-line" data-sub="${sub}"><span>${title}</span><small>${esc(value)}</small><i>›</i></button>`;
  const dots = p => `<span class="cm-dots">${['page', 'gold', 'accent'].map(k => `<i style="background:${esc(p.tokens[k])}"></i>`).join('')}</span>`;
  const palettes = () => {
    const own = (settings.themes ?? []).map(t => ({ id: t.id, title: t.name, tokens: shared.theme.derive(t.colors).tokens }));
    return [...shared.theme.list, ...own];
  };
  const paletteName = () => palettes().find(p => p.id === settings.theme)?.title ?? shared.theme.list[0]?.title ?? '';
  const avaName = () => AVATARS.find(([k]) => k === (localStorage.getItem(BIG_AVA_KEY) ?? '0'))?.[1] ?? AVATARS[0][1];
  const about = { coliseum: 'мрамор, мозаика, арки', camelot: 'камень, зубцы, стрельчатые арки' };

  const visionHtml = () => {
    const clear = shared.theme.list.filter(p => p.id.startsWith('clear'));
    return `<h4>Палитры</h4>${help('Для тех, кто путает цвета. Речь, мысли и повествование различаются ещё и по яркости.')}
      <div class="cm-two">${clear.map(p => `<button type="button" class="cm-swatchcard" data-sub="palette" data-key="${esc(p.id)}" aria-pressed="${p.id === settings.theme}">${dots(p)}<b>${esc(p.title)}</b></button>`).join('')}</div>
      <h4>Фильтр аватарок</h4>${help('Сдвигает неразличимые цвета на картинках в различимые. Сами файлы не меняются.')}
      ${modes('cvd', [['off', 'Выкл.'], ['rg', 'Красно-зелёный'], ['by', 'Сине-жёлтый']], env.cvdType())}
      ${range('cvd', 'Сила', env.cvdStrength(), 0, 100)}
      <h4>Режим для слабовидящих</h4>${help('Крупнее текст, контрастные цвета, однотонный фон, толстые рамки. Ваша палитра сохраняется.')}
      ${toggle('data-sub="lv"', !!settings.lowVision, 'Включить')}
      ${modes('tone', [['dark', 'Тёмная'], ['light', 'Светлая']], settings.lowVisionTone ?? 'dark')}
      ${range('scale', 'Размер', settings.lowVisionScale ?? 100, 100, 160)}${help('От 100 до 160%.')}`;
  };

  const main = () => {
    const nav = localStorage.getItem(NAV_KEY) === 'top' ? 'top' : 'bottom';
    const current = shared.appearance.current().id;
    return box('Тема', `<div class="cm-two">${Object.values(shared.appearance.profiles).map(p =>
        `<button type="button" class="cm-themecard" data-sub="appearance" data-key="${esc(p.id)}" aria-pressed="${p.id === current}"><b>${esc(p.title)}</b><small>${about[p.id] ?? ''}</small></button>`).join('')}</div>`)
      + box('', row('list-palette', 'Палитра', paletteName()) + row('list-ava', 'Вид аватарок в чате', avaName().toLowerCase())
        + row('chatmenu', 'Кнопки меню чата') + toggle('data-sub="sharp"', env.sharpApi.isOn(), 'Убрать блюр с изображений'))
      + holiday()
      + box('Вид Галереи', modes('gallery', [['cards', 'Карточки'], ['list', 'Список']], localStorage.getItem('cm_gallery') === 'list' ? 'list' : 'cards'))
      + box('Положение меню', modes('navpos', [['top', 'Вверху'], ['bottom', 'Внизу']], nav) + help('Боком меню всегда слева.'))
      + `<section class="cm-card2"><button type="button" class="cm-fold" data-sub="vision" aria-expanded="${vision}">Особенности зрения <span>${vision ? '▴' : '▾'}</span></button>${vision ? visionHtml() : ''}</section>`;
  };

  /** Всё новогоднее одним блоком: украшения, их части, снег и праздничные палитры. */
  const holiday = () => {
    const festive = shared.theme.list.filter(p => NY_PALETTES.includes(p.id));
    return box(`${FIR}Праздник`, toggle('data-sub="newyear"', !!settings.newYear, 'Новогоднее настроение')
      + (settings.newYear ? PARTS.filter(p => !p.desktop).map(p => toggle(`data-sub="nypart" data-key="${p.key}"`, settings[p.key] !== false, p.title)).join('') : '')
      + (settings.newYear ? toggle(`data-sub="nypart" data-key="${ME_TREE}"`, !!settings[ME_TREE], 'Поставить ёлку') + help('Ёлка в карточке персоны вместо оленя, Стрении и колпаков.') : '')
      + (settings.newYear ? toggle(`data-sub="nypart" data-key="${GLOBE}"`, !!settings[GLOBE], 'Снежный шар') + help(GLOBE_HINT) : '')
      + toggle('data-sub="snow"', !!settings.snow, 'Снег')
      + (settings.snow ? toggle('data-sub="snowTop"', !!settings.snowTop, 'Снег поверх интерфейса') : '')
      + help('Праздничные палитры') + modes('palette', festive.map(p => [p.id, p.title]), settings.theme))
      + (settings.newYear ? fir() : '');
  };
  /** Цвет хвои своей рамкой под «Праздником». */
  const fir = () => box(`${FIR}Хвоя`, help('По умолчанию зелёная.') + toggle('data-sub="nywhite"', allWhite(settings), 'Вся хвоя белая')
    + WHITE.filter(p => !p.desktop).map(p => toggle(`data-sub="nypart" data-key="${p.key}"`, !!settings[p.key], p.title)).join(''));

  const leaveList = () => { list = ''; redraw(listAt); };
  return {
    title: () => ({ palette: 'Палитра', ava: 'Аватарки в чате' })[list] ?? 'Внешний вид',
    async load() {},
    html() {
      if (list === 'palette') return box('', palettes().map(p => `<button type="button" class="cm-line" data-sub="palette" data-key="${esc(p.id)}" aria-pressed="${p.id === settings.theme}">${dots(p)}<span>${esc(p.title)}</span></button>`).join(''));
      if (list === 'ava') return box('', AVATARS.map(([key, title]) => `<button type="button" class="cm-line" data-sub="avasize" data-key="${key}" aria-pressed="${key === (localStorage.getItem(BIG_AVA_KEY) ?? '0')}"><span>${title}</span></button>`).join(''));
      return main();
    },
    /** true: «назад» вернул из списка на саму страницу. */
    back() { if (!list) return false; leaveList(); return true; },
    async click(el) {
      const { sub, key } = el.dataset;
      if (sub === 'list-palette' || sub === 'list-ava') { listAt = document.getElementById('cm-page').scrollTop; list = sub.slice(5); redraw(0); return; }
      if (sub === 'appearance') { shared.appearance.set(key); env.repaint(); }
      else if (sub === 'palette') shared.theme.set(key);
      else if (sub === 'avasize') { localStorage.setItem(BIG_AVA_KEY, key); env.paintClasses(); env.sharpApi.refresh(); }
      else if (sub === 'navpos') { localStorage.setItem(NAV_KEY, key); env.paintClasses(); }
      else if (sub === 'gallery') localStorage.setItem('cm_gallery', key);
      else if (sub === 'sharp') env.sharpApi.toggle();
      else if (sub === 'newyear') shared.newYear?.set(!settings.newYear);
      else if (sub === 'snow' || sub === 'snowTop') shared.snow?.set(sub, !settings[sub]);
      else if (sub === 'nypart') shared.newYear?.setPart(key, settings[key] === false);
      else if (sub === 'nywhite') shared.newYear?.setWhite(!allWhite(settings));
      else if (sub === 'chatmenu') { env.chatMenuSetup(); return; }
      else if (sub === 'vision') vision = !vision;
      else if (sub === 'cvd') env.setCvd(key);
      else if (sub === 'lv') shared.lowVision?.set(!settings.lowVision);
      else if (sub === 'tone') shared.lowVision?.setTone(key);
      redraw();
    },
    input(target) {
      const value = Number(target.value);
      if (target.dataset.field === 'cvd') env.setCvd(undefined, value);
      else if (target.dataset.field === 'scale') shared.lowVision?.setScale(value);
      else return;
      const out = document.querySelector(`#cm-page [data-out="${target.dataset.field}"]`);
      if (out) out.textContent = `${value}%`;
    },
    change() {},
  };
}

/** По карточке на каждый архивный чат: кнопки явно относятся к тому, что видишь. */
export function archivePage(env, { redraw, close }) {
  const { shared } = env;
  let list = [];
  const read = () => { list = shared.archive.groups().flatMap(group => group.chats); };
  return {
    title: () => 'Архив',
    async load() { read(); },
    html() {
      if (!list.length) return '<p class="cm-empty">В архиве пусто.</p>';
      return `<p class="cm-note cm-plate">Здесь завершённые чаты. «Вернуть» отправляет чат обратно в Галерею.</p><div class="cm-grid">${list.map((c, i) => `
        <article class="cm-arc">${ava('avatar', c.avatar, c.name)}<b>${esc(c.name)}</b><small>${esc(ago(c.last))} · ${esc(c.items)} сообщ.</small><p>${esc(c.mes)}</p>
          <button type="button" class="cm-cta" data-sub="open" data-key="${i}">Открыть чат</button>
          <div class="cm-pair"><button type="button" class="cm-plain" data-sub="restore" data-key="${i}">Вернуть</button><button type="button" class="cm-plain cm-danger" data-sub="drop" data-key="${i}">Удалить</button></div></article>`).join('')}</div>`;
    },
    async click(el) {
      const chat = list[Number(el.dataset.key)];
      if (!chat) return;
      if (el.dataset.sub === 'open') { await st.openChat(chat.avatar, chat.file); close({ view: 'chat' }); return; }
      if (el.dataset.sub === 'restore') shared.archive.remove(chat.avatar, chat.file);
      else if (el.dataset.sub === 'drop') await shared.archive.deleteChat({ avatar: chat.avatar, name: chat.name, file: chat.file }, shared);
      read();
      redraw();
    },
    input() {},
    change() {},
  };
}
