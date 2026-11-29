/** Страницы, которых нет в Pocket Tavern: «Внешний вид» и «Архив». Интерфейс страницы тот же, что у его страниц. */
import { esc } from '../ui/kit.js';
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

/** env: { settings, shared, sharpApi, paintClasses, chatMenuSetup } */
export function lookPage(env, { redraw }) {
  const { settings, shared } = env;
  let vision = false;
  const page = {
    title: () => 'Внешний вид',
    async load() {},
    html() {
      const nav = localStorage.getItem(NAV_KEY) === 'top' ? 'top' : 'bottom';
      const ava_ = localStorage.getItem(BIG_AVA_KEY) ?? '0';
      const lv = !!settings.lowVision;
      return box('Тема', modes('appearance', Object.values(shared.appearance.profiles).map(p => [p.id, p.title]), shared.appearance.current().id))
        + box('Палитра', modes('palette', shared.theme.list.map(p => [p.id, p.title]), settings.theme))
        + box('Аватарки в чате', modes('avasize', AVATARS, ava_))
        + box('', toggle('data-sub="sharp"', env.sharpApi.isOn(), 'Убрать блюр с изображений')
          + '<button type="button" class="cm-plain" data-sub="chatmenu">Кнопки меню чата</button>')
        + box('Положение меню', modes('navpos', [['top', 'Вверху'], ['bottom', 'Внизу']], nav) + help('Боком меню всегда слева.'))
        + `<section class="cm-card2"><button type="button" class="cm-fold" data-sub="vision" aria-expanded="${vision}">Особенности зрения <span>${vision ? '▴' : '▾'}</span></button>${vision ? `
          <h4>Палитры</h4>${help('Для тех, кто путает цвета: речь, мысли и повествование различаются ещё и по яркости.')}
          ${modes('palette', shared.theme.list.filter(p => p.id.startsWith('clear')).map(p => [p.id, p.title]), settings.theme)}
          <h4>Фильтр аватарок</h4>${help('Сдвигает неразличимые цвета на картинках в различимые. Файлы не меняются.')}
          ${modes('cvd', [['off', 'Выкл.'], ['rg', 'Красно-зелёный'], ['by', 'Сине-жёлтый']], env.cvdType())}
          ${env.cvdType() === 'off' ? '' : range('cvd', 'Сила', env.cvdStrength(), 0, 100)}
          <h4>Режим для слабовидящих</h4>${help('Крупнее текст, контрастные цвета, однотонный фон, толстые рамки. Ваша палитра сохраняется.')}
          ${toggle('data-sub="lv"', lv, 'Включить')}
          ${lv ? modes('tone', [['dark', 'Тёмная'], ['light', 'Светлая']], settings.lowVisionTone ?? 'dark') + range('scale', 'Размер', settings.lowVisionScale ?? 100, 100, 160) : ''}` : ''}</section>`;
    },
    async click(el) {
      const { sub, key } = el.dataset;
      if (sub === 'appearance') { shared.appearance.set(key); env.repaint(); }
      else if (sub === 'palette') shared.theme.set(key);
      else if (sub === 'avasize') { localStorage.setItem(BIG_AVA_KEY, key); env.paintClasses(); env.sharpApi.refresh(); }
      else if (sub === 'navpos') { localStorage.setItem(NAV_KEY, key); env.paintClasses(); }
      else if (sub === 'sharp') env.sharpApi.toggle();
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
  return page;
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
