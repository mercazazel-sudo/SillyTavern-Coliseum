/** Общие куски разметки для оболочки и внутренних страниц. */
import * as st from './st.js';

const ICONS = {
  // замок Камелота: три башни с острыми крышами и арка ворот
  castle: 'M3 21V10l2.5-4L8 10v3h1.5V8L12 3.5 14.5 8v5H16v-3l2.5-4L21 10v11zM10 21v-3.5a2 2 0 0 1 4 0V21M3 10h5M16 10h5M9.5 8h5',
  home: 'M3 9 12 4l9 5H3zM5 11v8M10 11v8M14 11v8M19 11v8M3 20h18', chat: 'M4 5h16v11H9l-5 4z',
  people: 'M5 5.5A2.5 2.5 0 0 1 7.5 3H19v14H7.5a2 2 0 0 0 0 4H19v-4M5 5.5V19M11.5 3v9l2.25-2 2.25 2V3',
  menu: 'M4 6h16M4 12h16M4 18h16', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', plus: 'M12 5v14M5 12h14',
};
export const svg = name => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
export const esc = text => String(text ?? '').replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`);
export const ava = (type, id, name) => {
  const src = st.thumb(type, id);
  return `<span class="cm-ava" aria-hidden="true">${esc(String(name).slice(0, 1))}${src ? `<img src="${esc(src)}" alt="" loading="lazy">` : ''}</span>`;
};
export const options = (list, value) => list
  .map(([v, label]) => `<option value="${esc(v)}"${String(v) === String(value) ? ' selected' : ''}>${esc(label)}</option>`).join('');
export const toggle = (attrs, on, label) =>
  `<button type="button" class="cm-row" role="switch" aria-checked="${!!on}" ${attrs}><span>${esc(label)}</span><em class="cm-toggle" aria-hidden="true"></em></button>`;
export const confirmed = async text => (await st.ctx().Popup.show.confirm('Подтверди', esc(text))) === st.ctx().POPUP_RESULT.AFFIRMATIVE;
