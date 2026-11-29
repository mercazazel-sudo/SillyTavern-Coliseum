/**
 * «Убрать блюр с аватарок» (по образцу Колизея): Таверна показывает маленькие копии `/thumbnail`, на крупных портретах
 * они размыты. Пока галочка стоит, адреса в <img> заменяются на оригиналы; при выключении всё возвращается.
 * Выбор хранится на устройстве, файлы и настройки Таверны не меняются.
 * Картинки с настроенной миниатюрой берутся оригиналом всегда: копия Таверны уже обрезана, двигать в ней нечего.
 */
import { report } from './st.js';
import * as thumbs from './thumbs.js';

const KEY = 'cm_sharp';
export const BIG_AVA_KEY = 'cm_big_ava';   // крупные и огромные аватарки в чате: им копии Таверны малы
const ATTR = 'data-cm-sharp';
const FOLDERS = { avatar: 'characters', persona: 'User Avatars' };

// фото, сменённые за этот сеанс: браузер держит старую картинку по тому же адресу, метка делает адрес новым
const stamps = new Map();
let renewer = () => {};
/** Зовут после смены картинки персонажа ('avatar') или персоны ('persona'). */
export const renew = (type, file) => renewer(type, file);

const isCopy = src => !!src && (src.includes('/thumbnail') || src.startsWith('thumbnail'));
const framed = src => {
  const params = new URL(src, location.origin).searchParams;
  return thumbs.has(params.get('type'), params.get('file'));
};

function original(src) {
  if (!isCopy(src)) return '';
  const url = new URL(src, location.origin);
  const folder = FOLDERS[url.searchParams.get('type')];
  const file = url.searchParams.get('file');
  if (!folder || !file) return '';
  const fresh = url.searchParams.get('t') ?? stamps.get(`${url.searchParams.get('type')}/${file}`);   // метка после смены картинки
  // параметр file обязательно последний: по нему Таверна узнаёт персонажа при увеличении аватара и в тегах
  const stamp = fresh ? `t=${encodeURIComponent(fresh)}&` : '';
  return `/${encodeURIComponent(folder)}/${encodeURIComponent(file)}?${stamp}file=${encodeURIComponent(file)}`;
}

export function startSharp(doc) {
  let observer = null;
  const isOn = () => localStorage.getItem(KEY) === '1';
  const big = () => ['1', '2'].includes(localStorage.getItem(BIG_AVA_KEY));

  const ARCHES = '.cm-arch, .cm-tile:not([data-book]), .cm-portrait, .cm-arc, .cm-thumb-prev';
  const sharpen = img => {
    try {
      const src = img.getAttribute('src');
      const next = original(src);
      if (!next || (!isOn() && !framed(src) && !img.closest(ARCHES) && !(big() && img.closest('#chat')))) return;
      img.setAttribute(ATTR, src);
      img.setAttribute('src', next);
    } catch (error) { report('чёткие аватарки', error); }
  };
  const walk = node => {
    if (node.nodeType !== 1) return;
    if (node.tagName === 'IMG') sharpen(node);
    node.querySelectorAll('img').forEach(sharpen);
  };

  const enable = () => {
    if (observer) return;
    // только там, где аватарки на виду: скрытые родные списки не тянем в оригиналах
    const places = ['chat', 'cm-top', 'cm-page', 'cm-sheet'].map(id => doc.getElementById(id)).filter(Boolean);
    places.forEach(walk);
    observer = new MutationObserver(records => {
      for (const record of records) {
        if (record.type === 'childList') record.addedNodes.forEach(walk);
        else if (record.target.tagName === 'IMG') sharpen(record.target);
      }
    });
    for (const place of places) observer.observe(place, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
  };
  const disable = () => {
    observer?.disconnect();
    observer = null;
    for (const img of doc.querySelectorAll(`[${ATTR}]`)) {
      // возвращаем копию, только если Таверна с тех пор не поставила другую картинку
      if (img.getAttribute('src') === original(img.getAttribute(ATTR))) img.setAttribute('src', img.getAttribute(ATTR));
      img.removeAttribute(ATTR);
    }
  };

  // заново: вернуть копии и перевести на оригиналы только то, что сейчас нужно
  const refresh = () => { disable(); enable(); };
  refresh();

  renewer = (type, file) => {
    try {
      disable();
      const stamp = String(Date.now());
      stamps.set(`${type}/${file}`, stamp);
      for (const img of doc.querySelectorAll('img')) {
        const src = img.getAttribute('src');
        if (!isCopy(src)) continue;
        const url = new URL(src, location.origin);
        if (url.searchParams.get('type') !== type || url.searchParams.get('file') !== file) continue;
        img.setAttribute('src', `/thumbnail?type=${type}&t=${stamp}&file=${encodeURIComponent(file)}`);
      }
      refresh();
    } catch (error) { report('обновить картинку', error); }
  };

  // фото персоны меняет сама Таверна; конец загрузки виден по тому, что она перечитывает копию мимо кэша
  let waiting = null;
  const onUpload = event => {
    if (event.target.id !== 'avatar_upload_file') return;
    const file = doc.getElementById('avatar_upload_overwrite')?.value;
    if (!file) return;   // новая персона: старой картинки в кэше нет
    try {
      waiting?.disconnect();
      waiting = new PerformanceObserver(list => {
        const done = list.getEntries().some(entry => {
          const url = new URL(entry.name);
          return entry.initiatorType === 'fetch' && url.pathname === '/thumbnail'
            && url.searchParams.get('type') === 'persona' && url.searchParams.get('file') === file;
        });
        if (!done) return;
        waiting.disconnect();
        renew('persona', file);
      });
      waiting.observe({ type: 'resource' });
    } catch (error) { report('следить за фото персоны', error); }
  };
  doc.addEventListener('change', onUpload, true);

  return {
    isOn,
    refresh,
    toggle() {
      const next = !isOn();
      try { localStorage.setItem(KEY, next ? '1' : '0'); }
      catch (error) { report('сохранить галочку', error); }
      refresh();
    },
    stop() {
      waiting?.disconnect();
      doc.removeEventListener('change', onUpload, true);
      renewer = () => {};
      disable();
    },
  };
}
