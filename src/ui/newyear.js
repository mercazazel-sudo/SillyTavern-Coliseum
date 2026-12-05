/**
 * «Новогоднее настроение»: гирлянда с носочками, шарами и сердечками по крыше приветствия и вверху главной телефона, колпак драконам и статуе,
 * хвоя на колонне, еловые арки вокруг портретов (узлы .col-ny-arch ставятся рядом с аркой по её настоящему размеру). Модуль вешает на body класс col-ny и наполняет узлы .col-ny-garland (на ПК по их настоящему размеру):
 * в Колизее по скатам портика, в Камелоте по зубцам. Остальное в themes/newyear.css.
 * Картинки не перехватывают нажатия. В режиме для слабовидящих (body.col-lv) их нет.
 */
import { report } from '../core/guard.js';

const ROOF = 28;       // высота крыши приветствия (зубцы и скаты), px; та же, что у .col-greet::before
const LIFT = 40;       // на сколько узел гирлянды поднят над верхом приветствия (themes/newyear.css)
const MERLON = 34;     // ширина зубца Камелота (themes/camelot.css)

/** Части праздника, каждую можно выключить отдельно (раздел «Праздник»). desktop: только на ПК. */
export const PARTS = [
  { key: 'nyLights', title: 'Гирлянда', hint: 'С носочками, шарами и сердечками: по крыше приветствия и вверху главной телефона. Мигают только лампочки.' },
  { key: 'nyArches', title: 'Еловые арки', hint: 'Вокруг портретов персонажей и персон.' },
  { key: 'nyFlakes', title: 'Снежинки на разделителях', hint: 'Вместо лилии и ромба: под названием в колонне и под приветствием.', desktop: true },
  { key: 'nyDeer', title: 'Белый олень', hint: 'В Камелоте вместо дракона над приветствием и спящего дракона в телефоне.' },
  { key: 'nyGoddess', title: 'Стрения', hint: 'В Колизее богиня новогодних подарков: в карточке персоны и вместо статуи в телефоне.' },
  { key: 'nyHats', title: 'Колпаки', hint: 'На драконах Камелота и статуе в телефоне Колизея, когда вместо них не стоят олень и Стрения.' },
  { key: 'nyFir', title: 'Хвоя и ёлка на колонне', hint: 'Ветка наверху колонны и ёлка внизу.', desktop: true },
];
/** Хвоя по умолчанию зелёная; тумблеры раздела «Белая хвоя» делают части белыми. */
export const WHITE = [
  { key: 'nyWhiteArches', title: 'Белые арки', hint: 'Вокруг портретов персонажей и персон.' },
  { key: 'nyWhiteTree', title: 'Белая ёлка', hint: 'На колонне и в приглашении.' },
  { key: 'nyWhiteSwag', title: 'Белая гирлянда на колонне', hint: 'Ветка с колокольчиками наверху колонны.', desktop: true },
];
/** Телефон, по желанию: ёлка в карточке персоны вместо всего, что там стоит. */
export const ME_TREE = 'nyMeTree';
/** По желанию: снежный шар (src/ui/nyglobe.js). На ПК вместо ёлки на колонне, в телефоне вместо рисунка в карточке персоны. */
export const GLOBE = 'nyGlobe';
export const GLOBE_HINT = 'Встряхни мышью или пальцем, телефон можно просто качнуть. На колонне в нём ёлка, в телефоне олень или Стрения.';
export const allWhite = settings => WHITE.every(part => settings[part.key]);
/** Картинка ёлки: зелёная или белая. */
export const treeUrl = settings => new URL(`../../assets/newyear/${settings.nyWhiteTree ? 'tree-white' : 'tree'}.webp`, import.meta.url).href;
/** Праздничные палитры обоих оформлений: из них показываются те, что есть у текущего. */
export const NY_PALETTES = ['frostmorn', 'hoarfrost', 'winternight', 'wintereve', 'bordofir', 'yulefir'];

/** Арки портретов, вокруг которых ставится еловая: главная, Пантеон, «Маски», телефон. */
const FRAMES = '#col-atrium .col-frame, #col-atrium .col-pframe, .col-win .col-me-pic, .col-win .col-card-pic, #cm-page :is(.cm-arch, .cm-tile, .cm-portrait) > .cm-ava';
/** Где на картинке арки проходит середина гирлянды: левый край, правый, верх и где кончается густая хвоя внизу (доли картинки). */
const FIT = {
  white: { coliseum: [.066, .929, .045, .970], camelot: [.077, .921, .047, .966] },
  green: { coliseum: [.078, .921, .044, .962], camelot: [.076, .922, .045, .966] },
};

/** Точки крепления и глубина провиса шнура на крыше приветствия шириной w. */
function layout(node, greet, w) {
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

const asset = name => new URL(`../../assets/newyear/${name}.webp`, import.meta.url).href;
/** Игрушки для крыши: [ширина, высота, точка на шнуре по x и y] в пикселях рисунка; на экране в TOY раз меньше. */
const TOYS = {
  sock: [250, 440, 136, 30], ball: [221, 333, 110, 1], ball2: [220, 332, 109, 1], candy: [221, 333, 110, 1], deer: [221, 333, 110, 1], heart: [261, 296, 131, 1], bulb: [194, 366, 96, 6],
};
const ORDER = ['sock', 'ball', 'heart', 'bulb', 'candy', 'sock', 'deer', 'heart', 'bulb', 'ball2'];
const TOY = .108;
const GLASS = [96, 260];   // середина стекла лампочки

let serial = 0;
/** Шнур по точкам крепления и развешанные на нём игрушки; светятся только лампочки, через одну в противофазе. */
function drawing(pins, sag, w, h) {
  const id = `nyg${++serial}`;
  let cord = '', toys = '', glows = '', count = 0, lit = 0;
  for (let s = 1; s < pins.length; s++) {
    const p = pins[s - 1], q = pins[s];
    const c1 = [p[0] + (q[0] - p[0]) * .08, p[1] + sag * 1.33], c2 = [q[0] - (q[0] - p[0]) * .08, q[1] + sag * 1.33];
    const d = `M${p} C${c1} ${c2} ${q}`;
    cord += `<path d="${d}" fill="none" stroke="#8d7f66" stroke-width="3"/><path d="${d}" fill="none" stroke="#f1e8d6" stroke-width="1.9"/><path d="${d}" fill="none" stroke="#b9a985" stroke-width="1.9" stroke-dasharray="1.5 4"/>`;
    const at = t => [0, 1].map(i => (1 - t) ** 3 * p[i] + 3 * (1 - t) ** 2 * t * c1[i] + 3 * (1 - t) * t * t * c2[i] + t ** 3 * q[i]);
    const points = Array.from({ length: 101 }, (_, i) => at(i / 100));
    const length = [0];
    for (let i = 1; i < points.length; i++) length.push(length[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    const total = length[length.length - 1], edge = 8, n = Math.max(1, Math.round((total - edge * 2) / 40));
    for (let j = 0; j < n; j++) {
      const i = length.findIndex(v => v >= edge + (total - edge * 2) * (j + .5) / n);
      const [px, py] = points[i < 0 ? points.length - 1 : i];
      const name = ORDER[count++ % ORDER.length], [tw, th, ax, ay] = TOYS[name];
      const x = px - ax * TOY, y = py - ay * TOY;
      toys += `<image href="${asset(`orn-${name}`)}" x="${x}" y="${y}" width="${tw * TOY}" height="${th * TOY}"/>`;
      if (name === 'bulb') glows += `<circle class="col-ny-glow${lit++ % 2 ? ' col-ny-glow-b' : ''}" cx="${x + GLASS[0] * TOY}" cy="${y + GLASS[1] * TOY}" r="22" fill="url(#${id})"/>`;
    }
  }
  const knots = pins.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.2" fill="#e6c36e" stroke="#5a4a1e" stroke-width="1"/>`).join('');
  const defs = `<radialGradient id="${id}"><stop offset=".16" stop-color="#ffeca0" stop-opacity=".95"/><stop offset=".3" stop-color="#ffbb37" stop-opacity=".85"/><stop offset=".58" stop-color="#ffa023" stop-opacity=".35"/><stop offset="1" stop-color="#ff961e" stop-opacity="0"/></radialGradient>`;
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" overflow="visible"><defs>${defs}</defs>${cord}${toys}${glows}${knots}</svg>`;
}

/** Телефон: готовая картинка той же гирлянды, поверх неё свечение на трёх лампочках (места в долях картинки). */
const STRIP_LAMPS = [[375, false], [770, true], [1169, false]];
const strip = () => `<img src="${asset('garland-socks')}" alt="" draggable="false">${STRIP_LAMPS.map(([x, other]) => `<b class="col-ny-bulb${other ? ' col-ny-bulb-b' : ''}" style="left:${(x / 1235 * 100).toFixed(2)}%;top:${(139 / 223 * 100).toFixed(2)}%"></b>`).join('')}`;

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
    const colour = settings.nyWhiteArches ? 'white' : 'green';
    for (const el of doc.querySelectorAll(FRAMES)) {
      try {
        const host = el.parentElement;
        let tag = owners.get(el);
        sizes?.observe(el);
        if (!el.offsetWidth || !el.offsetHeight) continue;   // окно закрыто: наденем, когда откроют
        if (tag?.isConnected && tag.dataset.key === [colour, appearance, el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight].join()) continue;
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
        const [left, right, top, bottom] = FIT[colour][appearance];
        const w = el.offsetWidth / (right - left), h = el.offsetHeight / (bottom - top);   // редкие концы веток уходят ниже рамки
        tag.dataset.key = [colour, appearance, el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight].join();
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
        const greet = node.closest('.col-greet');
        const w = Math.round(node.offsetWidth), h = Math.round(node.offsetHeight);
        if (!w || !h) continue;   // главная сейчас скрыта: нарисуем, когда появится
        const hung = greet ? layout(node, greet, w) : null;
        const key = hung ? JSON.stringify([w, h, hung.sag, hung.pins]) : 'strip';
        if (node.dataset.key === key && node.firstChild) continue;
        node.dataset.key = key;
        node.innerHTML = hung ? drawing(hung.pins, hung.sag, w, h) : strip();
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
    for (const part of WHITE) body.classList.toggle(`col-ny-white-${part.key.slice(7).toLowerCase()}`, !!settings[part.key]);
    body.classList.toggle('col-ny-metree', !!settings[ME_TREE]);
    body.classList.toggle('col-ny-wantglobe', !!settings[GLOBE]);
    for (const img of doc.querySelectorAll('img[data-nytree]')) img.src = treeUrl(settings);   // приглашение уже на экране
    if (!settings.newYear) { stop(); return; }
    if (!watch) {
      // главную перерисовывают целиком, тема меняет крышу, зубцы пересчитываются: следим и перерисовываем только изменившееся
      watch = new view.MutationObserver(records => { if (records.some(r => !r.target.closest?.('#chat, .col-ny-garland, .col-ny-arch, .col-globe'))) later(); });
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
      if (key !== ME_TREE && key !== GLOBE && ![...PARTS, ...WHITE].some(part => part.key === key)) return;
      try { settings[key] = !!on; apply(); save(); } catch (error) { report('часть праздника', error); }
    },
    /** Вся хвоя разом. */
    setWhite(on) {
      try { for (const part of WHITE) settings[part.key] = !!on; apply(); save(); } catch (error) { report('белая хвоя', error); }
    },
  };
  apply();
  return () => { stop(); body.classList.remove('col-ny', 'col-ny-metree', 'col-ny-wantglobe', ...PARTS.map(part => `col-ny-no-${part.key.slice(2).toLowerCase()}`), ...WHITE.map(part => `col-ny-white-${part.key.slice(7).toLowerCase()}`)); delete shared.newYear; };
}
