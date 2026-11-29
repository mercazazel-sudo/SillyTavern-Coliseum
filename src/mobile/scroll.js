/** Свиток: значок на родной кнопке меню чата и вкладки «Чат» / «Под рукой» внутри меню. */
import { report } from '../core/guard.js';
import { esc } from '../ui/kit.js';
import * as st from './data.js';
import { SCROLL_SVG } from './icons.js';
import { startSwipeDown } from './pt/swipedown.js';

export function startScroll(doc, { settings, save }) {
  const win = doc.defaultView;
  const $ = win.jQuery;
  const options = doc.getElementById('options');
  const button = doc.getElementById('options_button');
  if (!options || !button) { report('свиток', new Error('нет меню чата')); return () => {}; }

  const scroll = doc.createElement('span');
  scroll.className = 'cm-scrollbox';
  scroll.innerHTML = SCROLL_SVG;
  button.append(scroll);
  const tabs = doc.createElement('div');
  tabs.className = 'cm-hand-tabs';
  const hand = doc.createElement('div');
  hand.className = 'cm-hand';
  const grip = doc.createElement('i');
  grip.className = 'cm-grip';
  options.prepend(grip, tabs, hand);

  // свиток смахивается вниз, как остальные шторки; закрывает его родная кнопка, чтобы Таверна не сбилась
  const off = [];
  const listen = (target, type, fn, opts) => { target.addEventListener(type, fn, opts); off.push(() => target.removeEventListener(type, fn, opts)); };
  startSwipeDown(options, { listen, close: () => $(button).trigger('click'), allowed: () => true, panels: '#options' });

  let editing = false;
  settings.hand ??= { presets: {}, hideTop: [], wand: [], labels: {} };
  settings.hand.presets ??= {};
  const pinned = () => (settings.hand.presets[st.presetName()] ??= []);

  const paint = tab => {
    const onHand = tab === 'hand';
    options.classList.toggle('cm-hand-on', onHand);
    tabs.innerHTML = [['chat', 'Чат'], ['hand', 'Под рукой']]
      .map(([id, title]) => `<button type="button" data-tab="${id}" aria-pressed="${id === tab}">${title}</button>`).join('');
    if (!onHand) { hand.innerHTML = ''; return; }
    const all = st.prompts();
    const chosen = pinned();
    const rows = (editing ? all : all.filter(p => chosen.some(c => c.id === p.id))).map(p => {
      const chip = chosen.find(c => c.id === p.id);
      return `<button type="button" class="cm-hrow" role="switch" aria-checked="${editing ? !!chip : p.enabled}" data-prompt="${esc(p.id)}"><span>${esc(chip?.label || st.plainName(p.name))}</span><em class="cm-toggle"></em></button>`;
    }).join('');
    const extra = editing ? [] : st.topButtons().filter(b => !settings.hand.hideTop?.includes(b.id));
    hand.innerHTML = `<small class="cm-hlabel">${editing ? 'Что вынести в «Под рукой»' : 'Пресет'}</small>`
      + (rows || `<p class="cm-hhelp">${all.length ? 'Пока ничего не вынесено.' : 'Тогглы есть только у пресетов Chat Completion.'}</p>`)
      + (all.length ? `<button type="button" class="cm-wide-btn" data-edit>${editing ? 'Готово' : 'Изменить список'}</button>` : '')
      + (extra.length ? `<small class="cm-hlabel">Расширения</small>${extra.map(b => `<button type="button" class="cm-hrow" data-top="${esc(b.id)}"><span>${esc(b.title)}</span></button>`).join('')}` : '');
  };

  const reset = () => { editing = false; paint('chat'); };
  const onClick = event => {
    event.stopPropagation();   // иначе Таверна закроет меню по касанию вкладки
    event.preventDefault();
    const el = event.target.closest('button');
    if (!el) return;
    try {
      if (el.dataset.tab) { editing = false; paint(el.dataset.tab); return; }
      if (el.hasAttribute('data-edit')) { editing = !editing; paint('hand'); return; }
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
        if (at >= 0) chosen.splice(at, 1); else chosen.push({ id, label: '' });
        save();
        paint('hand');
      } else {
        const prompt = st.prompts().find(p => p.id === id);
        if (prompt) $(prompt.toggle).trigger('click');
        win.setTimeout(() => paint('hand'), 250);
      }
    } catch (error) { report('под рукой', error); }
  };
  paint('chat');
  button.addEventListener('click', reset);
  tabs.addEventListener('click', onClick);
  hand.addEventListener('click', onClick);
  return () => {
    button.removeEventListener('click', reset);
    for (const fn of off) fn();
    scroll.remove(); grip.remove(); tabs.remove(); hand.remove();
    options.classList.remove('cm-hand-on');
  };
}
