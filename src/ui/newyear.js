/**
 * «Новогоднее настроение»: гирлянды с лампочками по крыше приветствия и вверху главной телефона, колпак драконам и статуе,
 * хвоя на колонне, еловые арки вокруг портретов (узлы .col-ny-arch ставятся рядом с аркой по её настоящему размеру). Модуль вешает на body класс col-ny и рисует лампочки в узлах .col-ny-garland по их настоящему размеру:
 * в Колизее по скатам портика, в Камелоте по зубцам. Остальное в themes/newyear.css.
 * Картинки не перехватывают нажатия. В режиме для слабовидящих (body.col-lv) их нет.
 */
import { report } from '../core/guard.js';

const ROOF = 28;       // высота крыши приветствия (зубцы и скаты), px; та же, что у .col-greet::before
const LIFT = 40;       // на сколько узел гирлянды поднят над верхом приветствия (themes/newyear.css)
const MERLON = 34;     // ширина зубца Камелота (themes/camelot.css)
const COLORS = [['#ffe9a8', '#ffb300'], ['#ffb0a4', '#e0261a'], ['#bfe6ff', '#1f86e0'], ['#c4f2c0', '#2fa84a']];

/** Части праздника, каждую можно выключить отдельно (раздел «Праздник»). desktop: только на ПК. */
export const PARTS = [
  { key: 'nyLights', title: 'Огни', hint: 'Гирлянды с лампочками по крыше приветствия и вверху главной телефона.' },
  { key: 'nyArches', title: 'Еловые арки', hint: 'Вокруг портретов персонажей и персон.' },
  { key: 'nyFlakes', title: 'Снежинки на разделителях', hint: 'Вместо лилии и ромба: под названием в колонне и под приветствием.', desktop: true },
  { key: 'nyDeer', title: 'Белый олень', hint: 'В Камелоте вместо дракона над приветствием и спящего дракона в телефоне.' },
  { key: 'nyGoddess', title: 'Стрения', hint: 'В Колизее богиня новогодних подарков: в карточке персоны и вместо статуи в телефоне.' },
  { key: 'nyHats', title: 'Колпаки', hint: 'На драконах Камелота и статуе в телефоне Колизея, когда вместо них не стоят олень и Стрения.' },
  { key: 'nyFir', title: 'Хвоя и ёлка на колонне', hint: 'Ветка наверху колонны и ёлка внизу.', desktop: true },
];
/** Праздничные палитры обоих оформлений: из них показываются те, что есть у текущего. */
export const NY_PALETTES = ['frostmorn', 'hoarfrost', 'winternight', 'wintereve', 'bordofir', 'yulefir'];

/** Арки портретов, вокруг которых ставится еловая: главная, Пантеон, «Маски», телефон. */
const FRAMES = '#col-atrium .col-frame, #col-atrium .col-pframe, .col-win .col-me-pic, .col-win .col-card-pic, #cm-page :is(.cm-arch, .cm-tile, .cm-portrait) > .cm-ava';
/** Где на картинке арки проходит середина гирлянды: левый край, правый, верх и где кончается густая хвоя внизу (доли картинки). */
const FIT = { coliseum: [.072, .928, .047, .972], camelot: [.076, .918, .082, .972] };

/** Точки крепления и глубина провиса для узла шириной w. */
function layout(node, w) {
  const greet = node.closest('.col-greet');
  if (!greet) {   // телефон: прямая нить, три полукруга
    return { pins: [0, 1, 2, 3].map(i => [4 + (w - 8) * i / 3, 8]), sag: 24 };
  }
  const k = Math.min(1, w / 900);
  const top = LIFT - ROOF;
  if (node.ownerDocument.body.dataset.colAppearance === 'camelot') {
    const view = node.ownerDocument.defaultView;
    const n = Number(view.getComputedStyle(greet).getPropertyValue('--cn')) || 17;
    const period = (w - MERLON) / (n - 1);
    const count = Math.max(3, Math.round(6 * k));
    const pins = Array.from({ length: count + 1 }, (_, i) => {
      const merlon = Math.round(i * (n - 1) / count);
      return [i === 0 ? 2 : i === count ? w - 2 : merlon * period + MERLON / 2, top + 1];
    });
    return { pins, sag: Math.max(20, 30 * k) };
  }
  // портик: по два полукруга на скат
  return { pins: [[0, LIFT], [w / 4, LIFT - ROOF / 2], [w / 2, top], [w * 3 / 4, LIFT - ROOF / 2], [w, LIFT]], sag: Math.max(20, 32 * k) };
}

let serial = 0;
function drawing(pins, sag, w, h) {
  const id = `nyg${++serial}`;
  let wires = '', index = 0;
  const lamps = ['', ''];
  const lamp = (x, y) => {
    const c = index % COLORS.length, [light, color] = COLORS[c];
    lamps[index++ % 2] += `<circle cx="${x}" cy="${y + 8}" r="14" fill="url(#${id}-${c})"/><rect x="${x - 2.4}" y="${y - 1}" width="4.8" height="4" rx="1" fill="#8a7640"/><ellipse cx="${x}" cy="${y + 8}" rx="4" ry="5.8" fill="${color}"/><ellipse cx="${x - 1.3}" cy="${y + 6}" rx="1.4" ry="2.4" fill="${light}"/>`;
  };
  for (let s = 1; s < pins.length; s++) {
    const p = pins[s - 1], q = pins[s];
    const c1 = [p[0] + (q[0] - p[0]) * .08, p[1] + sag * 1.33], c2 = [q[0] - (q[0] - p[0]) * .08, q[1] + sag * 1.33];
    const d = `M${p} C${c1} ${c2} ${q}`;
    wires += `<path d="${d}" fill="none" stroke="#0b100c" stroke-width="2.6"/><path d="${d}" fill="none" stroke="#c8a95c" stroke-width="1"/>`;
    const at = t => [0, 1].map(i => (1 - t) ** 3 * p[i] + 3 * (1 - t) ** 2 * t * c1[i] + 3 * (1 - t) * t * t * c2[i] + t ** 3 * q[i]);
    const points = Array.from({ length: 101 }, (_, i) => at(i / 100));
    const length = [0];
    for (let i = 1; i < points.length; i++) length.push(length[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    // у узлов отступаем, чтобы лампочки соседних полукругов не слипались
    const total = length[length.length - 1], edge = 17, count = Math.max(2, Math.floor((total - edge * 2) / 21) + 1);
    for (let j = 0; j < count; j++) {
      const i = length.findIndex(v => v >= edge + (total - edge * 2) * j / (count - 1));
      lamp(...points[i < 0 ? points.length - 1 : i]);
    }
  }
  const knots = pins.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.2" fill="#e6c36e" stroke="#5a4a1e" stroke-width="1"/>`).join('');
  const defs = COLORS.map(([, color], c) => `<radialGradient id="${id}-${c}"><stop offset="0" stop-color="${color}" stop-opacity=".75"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`).join('');
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" overflow="visible"><defs>${defs}</defs>${wires}<g class="col-ny-a">${lamps[0]}</g><g class="col-ny-b">${lamps[1]}</g>${knots}</svg>`;
}

export function startNewYear(doc, { settings, save, shared }) {
  const view = doc.defaultView;
  const body = doc.body;
  let watch = null, sizes = null, frame = 0;

  /** Арка ли это: стрельчатая вырезана clip-path, круглая скруглена только сверху. Круги и квадраты не трогаем. */
  const arched = el => {
    const style = view.getComputedStyle(el), w = el.offsetWidth;
    if (style.clipPath.startsWith('polygon')) return true;
    return el.offsetHeight > w * 1.15 && parseFloat(style.borderTopLeftRadius) >= w * .35 && parseFloat(style.borderBottomLeftRadius) < w * .15;
  };
  const hosted = el => { if (view.getComputedStyle(el).position === 'static') el.classList.add('col-ny-host'); };
  const owners = new WeakMap();   // арка портрета → её еловая

  const dress = () => {
    for (const tag of doc.querySelectorAll('.col-ny-arch')) if (!tag.frame?.isConnected || tag.frame.parentElement !== tag.parentElement) tag.remove();
    const appearance = body.dataset.colAppearance === 'camelot' ? 'camelot' : 'coliseum';
    for (const el of doc.querySelectorAll(FRAMES)) {
      try {
        const host = el.parentElement;
        let tag = owners.get(el);
        sizes?.observe(el);
        if (!el.offsetWidth || !el.offsetHeight) continue;   // окно закрыто: наденем, когда откроют
        if (tag?.isConnected && tag.dataset.key === [appearance, el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight].join()) continue;
        if (!arched(el)) { tag?.remove(); continue; }
        hosted(host); hosted(el);
        if (!tag?.isConnected || tag.parentElement !== host) {
          tag?.remove();
          tag = Object.assign(doc.createElement('i'), { className: 'col-ny-arch', frame: el });
          tag.setAttribute('aria-hidden', 'true');
          host.append(tag);
          owners.set(el, tag);
          sizes?.observe(host);
        }
        const [left, right, top, bottom] = FIT[appearance];
        const w = el.offsetWidth / (right - left), h = el.offsetHeight / (bottom - top);   // редкие концы веток уходят ниже рамки
        tag.dataset.key = [appearance, el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight].join();
        Object.assign(tag.style, { left: `${el.offsetLeft - w * left}px`, top: `${el.offsetTop - h * top}px`, width: `${w}px`, height: `${h}px` });
      } catch (error) { report('еловая арка', error); }
    }
  };

  const paint = () => {
    frame = 0;
    dress();
    for (const node of doc.querySelectorAll('.col-ny-garland')) {
      try {
        sizes?.observe(node);
        const w = Math.round(node.offsetWidth), h = Math.round(node.offsetHeight);
        if (!w || !h) continue;   // главная сейчас скрыта: нарисуем, когда появится
        const { pins, sag } = layout(node, w);
        const key = JSON.stringify([w, h, sag, pins]);
        if (node.dataset.key === key && node.firstChild) continue;
        node.dataset.key = key;
        node.innerHTML = drawing(pins, sag, w, h);
      } catch (error) { report('гирлянда', error); }
    }
  };
  const later = () => { if (!frame) frame = view.requestAnimationFrame(paint); };

  const stop = () => {
    watch?.disconnect(); sizes?.disconnect(); watch = sizes = null;
    if (frame) view.cancelAnimationFrame(frame);
    frame = 0;
    for (const node of doc.querySelectorAll('.col-ny-garland')) { node.replaceChildren(); delete node.dataset.key; }
    for (const node of doc.querySelectorAll('.col-ny-arch')) node.remove();
    for (const node of doc.querySelectorAll('.col-ny-host')) node.classList.remove('col-ny-host');
  };

  const apply = () => {
    body.classList.toggle('col-ny', !!settings.newYear);
    for (const part of PARTS) body.classList.toggle(`col-ny-no-${part.key.slice(2).toLowerCase()}`, settings[part.key] === false);
    if (!settings.newYear) { stop(); return; }
    if (!watch) {
      // главную перерисовывают целиком, тема меняет крышу, зубцы пересчитываются: следим и перерисовываем только изменившееся
      watch = new view.MutationObserver(records => { if (records.some(r => !r.target.closest?.('#chat, .col-ny-garland, .col-ny-arch'))) later(); });
      watch.observe(body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'data-col-appearance', 'style', 'hidden'] });
      sizes = new view.ResizeObserver(later);
    }
    later();
  };

  shared.newYear = {
    isOn: () => !!settings.newYear,
    set(on) {
      try { settings.newYear = !!on; apply(); save(); } catch (error) { report('новогоднее настроение', error); }
    },
    setPart(key, on) {
      if (!PARTS.some(part => part.key === key)) return;
      try { settings[key] = !!on; apply(); save(); } catch (error) { report('часть праздника', error); }
    },
  };
  apply();
  return () => { stop(); body.classList.remove('col-ny', ...PARTS.map(part => `col-ny-no-${part.key.slice(2).toLowerCase()}`)); delete shared.newYear; };
}
