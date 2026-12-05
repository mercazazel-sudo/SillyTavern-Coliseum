/**
 * Новогоднее приглашение (с 1 декабря по 14 января): в углу подпрыгивает ёлка. Нажатие открывает окно «С наступающим»,
 * «Не сейчас» убирает ёлку обратно в угол. Нажатие на большую ёлку зажигает праздник: украшения, «Jingle Bells», снег
 * (пока играет мелодия — за окнами и поверх них, потом только за окнами), палитра «Ель и бордо» и зимний фон текущей темы. Крестик у маленькой ёлки убирает её до следующего года.
 * Мелодия и ёлка: assets/newyear (jingle.mp3, tree-white.webp и зелёная tree.webp). Отладка: ?col_tree=1 показывает ёлку в любое время.
 */
import { report } from '../core/guard.js';
import { selectBackground } from '../core/settings.js';
import { treeUrl } from './newyear.js';

const PALETTE = { coliseum: 'bordofir', camelot: 'yulefir' };
const BACKGROUND = { coliseum: 'snow', camelot: 'heraldry' };
const SOUND = new URL('../../assets/newyear/jingle.mp3', import.meta.url).href;
const SILENT_PARTY = 9000;   // мс: сколько снег идёт поверх окон, если мелодия не заиграла

/** Год сезона: декабрь и первые две недели января считаются одним Новым годом. 0 вне сезона. */
export function season(date) {
  if (date.getMonth() === 11) return date.getFullYear() + 1;
  if (date.getMonth() === 0 && date.getDate() <= 14) return date.getFullYear();
  return 0;
}

/** Мелодия приглашения. Вызывать из нажатия, иначе браузер не даст звук. */
function jingle(view) {
  try {
    const audio = new view.Audio(SOUND);
    audio.volume = 0.6;
    audio.started = audio.play();
    audio.started?.catch(error => report('ёлка: мелодия', error));
    return audio;
  } catch (error) { report('ёлка: мелодия', error); return null; }
}

const treeImg = settings => `<img data-nytree src="${treeUrl(settings)}" alt="" draggable="false">`;

export function startNyTree(doc, { settings, save, shared }) {
  const view = doc.defaultView;
  const forced = new URLSearchParams(view.location.search).has('col_tree');
  const year = season(new Date()) || (forced ? new Date().getFullYear() + 1 : 0);
  let layer = null, corner = null, audio = null;
  const timers = [];

  // нажатия не должны доходить до Таверны: она по щелчку мимо закрывает свои панели
  const shield = node => { for (const type of ['click', 'mousedown', 'touchstart', 'pointerdown']) node.addEventListener(type, event => event.stopPropagation()); };
  const done = () => { settings.nyDone = year; save(); };
  const closeLayer = () => { layer?.remove(); layer = null; doc.removeEventListener('keydown', onKey, true); };
  const closeCorner = () => { corner?.remove(); corner = null; };
  const later = () => { closeLayer(); showCorner(); };
  const onKey = event => { if (event.key === 'Escape') { event.stopPropagation(); later(); } };

  /** Снег поверх окон держится, пока звучит мелодия; если звук не пошёл — столько же по таймеру. */
  const snowWithMusic = sound => {
    const over = () => shared.snow?.party(false);
    const byTimer = () => timers.push(view.setTimeout(over, SILENT_PARTY));
    shared.snow?.party(true);
    if (!sound) { byTimer(); return; }
    for (const type of ['ended', 'pause']) sound.addEventListener(type, over, { once: true });
    sound.addEventListener('error', byTimer, { once: true });
    sound.started?.catch(byTimer);
  };

  const light = () => {
    if (!layer || layer.classList.contains('lit')) return;
    layer.classList.add('lit');
    doc.removeEventListener('keydown', onKey, true);
    audio = jingle(view);   // первым делом: звук разрешён только прямо из нажатия
    try {
      done();
      shared.newYear?.set(true);
      shared.snow?.set('snowTop', false);   // после мелодии снег остаётся только за окнами
      shared.snow?.set('snow', true);
      snowWithMusic(audio);
      const look = shared.appearance?.current?.().id === 'camelot' ? 'camelot' : 'coliseum';
      shared.theme?.set(PALETTE[look]);
      selectBackground(settings, BACKGROUND[look]); save();
      shared.bus?.dispatchEvent(new Event('bg'));
    } catch (error) {
      report('ёлка: праздник', error);
      globalThis.toastr?.error?.('Не всё получилось включить. Подробности в консоли.', 'Колизей');
    }
    timers.push(view.setTimeout(() => layer?.classList.add('gone'), 1700), view.setTimeout(closeLayer, 2500));
  };

  const open = () => {
    try {
      if (layer) return;
      closeCorner();
      layer = doc.createElement('div');
      layer.id = 'col-nytree';
      layer.setAttribute('role', 'dialog');
      layer.setAttribute('aria-label', 'Новогоднее настроение');
      layer.innerHTML = `<div class="col-nyt"><button type="button" class="col-nyt-tree" aria-label="Зажечь ёлку">${treeImg(settings)}</button>
        <h3>С наступающим!</h3><p>Нажми на ёлку: пойдёт снег, зазвенят колокольчики, сменятся палитра и фон.</p>
        <button type="button" class="col-nyt-no">Не сейчас</button></div>`;
      layer.querySelector('.col-nyt-tree').addEventListener('click', light);
      layer.querySelector('.col-nyt-no').addEventListener('click', later);
      shield(layer);
      doc.body.append(layer);
      doc.addEventListener('keydown', onKey, true);
    } catch (error) { report('ёлка', error); closeLayer(); }
  };

  function showCorner() {
    try {
      if (corner || layer || settings.nyDone === year && !forced) return;
      corner = doc.createElement('div');
      corner.id = 'col-nycorner';
      corner.innerHTML = `<button type="button" class="col-nyc-tree" title="С наступающим!" aria-label="Открыть новогоднее приглашение">${treeImg(settings)}</button>
        <button type="button" class="col-nyc-x" title="Убрать ёлку до следующего года" aria-label="Убрать ёлку до следующего года">×</button>`;
      corner.querySelector('.col-nyc-tree').addEventListener('click', open);
      corner.querySelector('.col-nyc-x').addEventListener('click', () => { done(); closeCorner(); });
      shield(corner);
      doc.body.append(corner);
    } catch (error) { report('ёлка в углу', error); closeCorner(); }
  }

  if (year && (forced || settings.nyDone !== year)) timers.push(view.setTimeout(showCorner, 1200));
  return () => { timers.forEach(t => view.clearTimeout(t)); audio?.pause(); closeLayer(); closeCorner(); };
}
