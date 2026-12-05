/**
 * Новогодний снежный шар (настройка nyGlobe). На ПК стоит внизу колонны вместо ёлки и сжимается, когда растёт «Под рукой»;
 * в телефоне стоит в карточке персоны вместо оленя, Стрении и прочих рисунков. С места не уезжает: тянешь, он качается и возвращается.
 * Здесь же подгоняется обычная ёлка на колонне, когда шара нет: она тоже уступает место длинному списку.
 * Картинки: assets/newyear/snowglobe.webp (стекло и подставка) и snowglobe-back.webp (пейзаж под стеклом).
 */
import { report } from '../core/guard.js';
import { createSnow } from './nyglobe-snow.js';
import { THRESHOLD, createMotion } from './nyglobe-motion.js';
import { GLOBE, ME_TREE, treeUrl } from './newyear.js';

/** Размеры картинки стекла и круг внутри неё, в её пикселях. */
const ART = { w: 540, h: 693, cx: 270, cy: 270, r: 264 };
const RATIO = ART.h / ART.w;
const SIDE = { max: 162, min: 84, gap: 8 };   // ширина на колонне; уже min шар прячется и отдаёт место списку
const TREE = { max: 220, min: 80, gap: 8 };   // высота ёлки на колонне; ниже min прячется
const PHONE_MAX = 128;
const REACH = { x: 22, y: 14 };               // насколько шар отклоняется от места, px
const TAP_SLOP = 5;
const SHAKE = { snow: 0.9, sway: 12, stir: 90, max: 9 };   // отклик на тряску телефона
/** Высота фигуры в долях радиуса стекла. */
const FIGURE = { tree: 1.3, deer: 1.12, strenia: 1.34 };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const asset = name => new URL(`../../assets/newyear/${name}.webp`, import.meta.url).href;

export function startNyGlobe(doc, { settings }) {
  const view = doc.defaultView;
  const body = doc.body;
  const images = new Map();
  const snow = createSnow();
  const still = view.matchMedia?.('(prefers-reduced-motion: reduce)');

  const node = Object.assign(doc.createElement('div'), { className: 'col-globe', tabIndex: 0 });
  node.setAttribute('role', 'button');
  node.setAttribute('aria-label', 'Снежный шар. Встряхни мышью, пальцем или клавишей Enter.');
  const canvas = doc.createElement('canvas');
  node.append(canvas);

  let layers = null, layersKey = '', pending = '', width = 0;
  let frame = 0, syncFrame = 0, drag = null, dead = false;
  const sway = { x: 0, y: 0, vx: 0, vy: 0 };       // смещение от места и его скорость
  const last = { x: 0, y: 0, vx: 0, vy: 0, time: 0 };

  const load = src => {
    if (!images.has(src)) {
      const img = new view.Image();
      img.src = src;
      images.set(src, img.decode().then(() => img).catch(error => { images.delete(src); throw error; }));
    }
    return images.get(src);
  };

  /** Что стоит внутри: на ПК ёлка; в телефоне олень или Стрения, а при «Поставить ёлку» тоже ёлка. */
  const figure = phone => {
    if (!phone || settings[ME_TREE]) return ['tree', treeUrl(settings)];
    return body.dataset.colAppearance === 'camelot' ? ['deer', asset('deer-standing')] : ['strenia', asset('strenia')];
  };

  /** Неподвижные слои под нынешний размер: пейзаж с фигурой и стекло с подставкой. */
  async function build(kind, src, pixels) {
    const [glass, back, fig] = await Promise.all([load(asset('snowglobe')), load(asset('snowglobe-back')), load(src)]);
    const scale = pixels / ART.w;
    const layer = paint => {
      const c = doc.createElement('canvas');
      c.width = pixels;
      c.height = Math.round(pixels * RATIO);
      const g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.setTransform(scale, 0, 0, scale, 0, 0);
      paint(g);
      return c;
    };
    const { cx, cy, r } = ART;
    return {
      scale,
      glass: layer(g => g.drawImage(glass, 0, 0, ART.w, ART.h)),
      back: layer(g => {
        g.beginPath();
        g.arc(cx, cy, r, 0, Math.PI * 2);
        g.clip();
        g.drawImage(back, cx - r, cy - r, r * 2, r * 2);
        const foot = cy + r * 0.62, h = FIGURE[kind] * r, w = h * fig.naturalWidth / fig.naturalHeight;
        g.save();
        g.translate(cx, foot - 2);
        g.scale(1, 0.12);
        const shade = g.createRadialGradient(0, 0, 0, 0, 0, w * 0.46);
        shade.addColorStop(0, 'rgba(70, 95, 130, .32)');
        shade.addColorStop(1, 'rgba(70, 95, 130, 0)');
        g.fillStyle = shade;
        g.beginPath();
        g.arc(0, 0, w * 0.46, 0, Math.PI * 2);
        g.fill();
        g.restore();
        g.drawImage(fig, cx - w / 2, foot - h, w, h);
      }),
    };
  }

  function paint() {
    if (!layers) return;
    const g = canvas.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.drawImage(layers.back, 0, 0);
    g.setTransform(layers.scale, 0, 0, layers.scale, 0, 0);
    g.fillStyle = '#fff';
    for (const f of snow.flakes) {
      g.globalAlpha = f.resting ? 0.75 : 0.55 + f.depth * 0.45;
      g.beginPath();
      g.arc(ART.cx + f.x * ART.r, ART.cy + f.y * ART.r, f.size * ART.r, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(layers.glass, 0, 0);
  }

  /* ───────── движение ───────── */
  const soft = (v, reach) => reach * Math.tanh(v / reach);
  function pose() {
    const x = soft(sway.x, REACH.x), y = soft(sway.y, REACH.y);
    node.style.transform = still?.matches || Math.hypot(x, y) < 0.1 ? '' : `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(x * 0.35).toFixed(2)}deg)`;
  }

  function tick(now) {
    frame = 0;
    try {
      const dt = last.time ? clamp((now - last.time) / 1000, 0.001, 0.05) : 1 / 60;
      if (!drag) {   // пружина тянет на место
        sway.vx += (-sway.x * 190 - sway.vx * 11) * dt;
        sway.vy += (-sway.y * 190 - sway.vy * 11) * dt;
        sway.x += sway.vx * dt;
        sway.y += sway.vy * dt;
      }
      const radius = Math.max(20, width * ART.r / ART.w);
      const vx = last.vx + ((sway.x - last.x) / dt - last.vx) * 0.5;   // сглаживание: мышь присылает позиции рывками
      const vy = last.vy + ((sway.y - last.y) / dt - last.vy) * 0.5;
      const push = drag ? 1 : 0.25;
      snow.jolt(clamp((vx - last.vx) / radius, -9, 9) * push, clamp((vy - last.vy) / radius, -9, 9) * push);
      Object.assign(last, { x: sway.x, y: sway.y, vx, vy, time: now });
      const alive = snow.step(dt);
      pose();
      paint();
      if (alive || drag || Math.hypot(sway.x, sway.y, sway.vx / 20, sway.vy / 20) > 0.15) wake();
      else { Object.assign(sway, { x: 0, y: 0, vx: 0, vy: 0 }); Object.assign(last, { x: 0, y: 0, vx: 0, vy: 0, time: 0 }); pose(); }
    } catch (error) { report('снежный шар: кадр', error); }
  }

  const wake = () => { if (!frame && !dead && node.isConnected) frame = view.requestAnimationFrame(tick); };

  function nudge(strength) {
    snow.stir(strength);
    sway.vx += (Math.random() < 0.5 ? -1 : 1) * 260 * strength;
    wake();
  }

  node.addEventListener('pointerdown', event => {
    if (event.button !== 0 || drag) return;
    event.preventDefault();
    drag = { id: event.pointerId, x: event.clientX - sway.x, y: event.clientY - sway.y, sx: event.clientX, sy: event.clientY, moved: false };
    try { node.setPointerCapture(event.pointerId); } catch (error) { report('снежный шар: захват указателя', error); }
    node.classList.add('held');
    wake();
  });
  node.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.sx, event.clientY - drag.sy) < TAP_SLOP) return;
    drag.moved = true;
    sway.x = clamp(event.clientX - drag.x, -160, 160);
    sway.y = clamp(event.clientY - drag.y, -160, 160);
    wake();
  });
  const release = event => {
    if (!drag || event.pointerId !== drag.id) return;
    const { moved } = drag;
    drag = null;
    node.classList.remove('held');
    // пружина начинает с видимого положения, а не с того, куда ушла мышь
    Object.assign(sway, { x: soft(sway.x, REACH.x), y: soft(sway.y, REACH.y), vx: 0, vy: 0 });
    Object.assign(last, { x: sway.x, y: sway.y, vx: 0, vy: 0 });
    if (!moved && event.type === 'pointerup') nudge(0.6); else wake();
  };
  node.addEventListener('pointerup', release);
  node.addEventListener('pointercancel', release);
  // жесты на шаре не должны листать страницу и закрывать панели
  for (const type of ['click', 'mousedown', 'touchstart', 'touchmove', 'touchend']) node.addEventListener(type, event => event.stopPropagation(), { passive: true });
  node.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    nudge(1);
  });

  /* ───────── тряска телефона ───────── */
  // ВЕТКА test: строка с показаниями датчика, чтобы подобрать порог на живом телефоне
  const meter = doc.createElement('div');
  meter.className = 'col-globe-meter';
  meter.style.cssText = 'position:fixed;left:8px;right:8px;bottom:64px;z-index:99985;padding:6px 10px;border-radius:4px;background:rgb(0 0 0 / .82);color:#fff;font:12px/1.4 monospace;text-align:center;pointer-events:none';
  const showMeter = info => { meter.textContent = `датчик: ${info.state} | сейчас ${info.now.toFixed(1)} | пик ${info.peak.toFixed(1)} | порог ${THRESHOLD} | толчков ${info.shakes}`; };
  const motion = createMotion(view, {
    onState: showMeter,
    onShake: (a, extra) => {
      // толчок растёт от превышения порога: лёгкое движение поднимает часть снега, резкое весь
      const over = extra / (extra + THRESHOLD);
      const x = a.x * over, y = a.y * over;
      const limit = v => clamp(v, -SHAKE.max, SHAKE.max);
      snow.jolt(limit(x * SHAKE.snow), limit(-y * SHAKE.snow));   // у датчика ось y смотрит вверх, у экрана вниз
      snow.stir(Math.min(0.08, extra / SHAKE.stir));                          // тряска «к себе и от себя» тоже поднимает снег
      if (!drag) { sway.vx -= x * SHAKE.sway; sway.vy += y * SHAKE.sway; }
      wake();
    },
  });
  node.addEventListener('click', () => motion.ask());
  const feel = () => {
    const want = body.classList.contains('col-mob') && node.isConnected && !node.hidden && !still?.matches;
    motion.set(want);
    if (want && !meter.isConnected) { showMeter(motion.info); doc.documentElement.append(meter); }
    else if (!want) meter.remove();
  };

  /* ───────── место и размер ───────── */
  /** Сколько px колонны свободно под списком, если считать свободным и то, что украшение занимает сейчас (taken). */
  function sideRoom(nav, taken) {
    let content = 0;
    for (const child of nav.children) {
      if (!child.offsetHeight) continue;
      content = Math.max(content, child.offsetTop - (child.offsetParent === nav ? 0 : nav.offsetTop) + child.offsetHeight + (parseFloat(view.getComputedStyle(child).marginBottom) || 0));
    }
    return nav.clientHeight + taken - content;
  }

  /** Ширина шара на колонне. 0: места нет. */
  function sideWidth(side) {
    const nav = side.querySelector('.col-nav');
    if (!nav?.clientHeight) return 0;
    const taken = node.parentElement?.classList.contains('col-foot') && !node.hidden ? node.offsetHeight + 4 : 0;
    const fit = Math.floor((sideRoom(nav, taken) - SIDE.gap - 4) / RATIO);
    return fit < SIDE.min ? 0 : Math.min(SIDE.max, fit);
  }

  const watchList = nav => { for (const el of [nav, ...nav.children]) sizes.observe(el); };

  /** Высота обычной ёлки (псевдоэлемент из themes/newyear.css) через переменную --col-ny-tree-h. */
  function fitTree() {
    const foot = doc.querySelector('#col-side .col-foot');
    const nav = doc.querySelector('#col-side .col-nav');
    if (!foot) return;
    const tree = view.getComputedStyle(foot, '::before');
    if (body.classList.contains('col-mob') || !nav?.clientHeight || tree.content === 'none') return;
    watchList(nav);
    const taken = (parseFloat(tree.height) || 0) + (parseFloat(tree.marginBottom) || 0);
    const room = Math.floor(sideRoom(nav, taken) - TREE.gap - 6);
    const next = `${room < TREE.min ? 0 : Math.min(TREE.max, room)}px`;
    // пишем только изменившееся: за style колонны следят и другие наблюдатели
    if (foot.style.getPropertyValue('--col-ny-tree-h') !== next) foot.style.setProperty('--col-ny-tree-h', next);
  }

  const remove = () => {
    view.cancelAnimationFrame(frame);
    frame = 0;
    drag = null;
    node.remove();
    body.classList.remove('col-ny-globe');
    feel();
  };

  async function sync() {
    syncFrame = 0;
    try {
      const phone = body.classList.contains('col-mob');
      const host = phone ? doc.querySelector('#cm-page .cm-me-box') : doc.querySelector('#col-side .col-foot');
      if (!settings.newYear || !settings[GLOBE] || body.classList.contains('col-lv') || !host) { if (node.isConnected || body.classList.contains('col-ny-globe')) remove(); fitTree(); return; }
      const [kind, src] = figure(phone);
      const dpr = Math.min(view.devicePixelRatio || 1, 2);
      const pixels = Math.round((phone ? PHONE_MAX : SIDE.max) * dpr);
      const key = `${kind}|${src}|${pixels}`;
      if (key !== layersKey) {
        if (key === pending) return;
        pending = key;
        const built = await build(kind, src, pixels);
        if (dead || pending !== key) return;
        layers = built;
        layersKey = key;
        pending = '';
        canvas.width = built.back.width;
        canvas.height = built.back.height;
        later();
        paint();
        return;
      }
      if (!body.classList.contains('col-ny-globe')) body.classList.add('col-ny-globe');   // повторный add тоже будит наблюдателя
      if (node.parentElement !== host) { host.prepend(node); node.hidden = false; paint(); }
      const next = phone ? Math.round(clamp(view.innerWidth - 262, 96, PHONE_MAX)) : sideWidth(doc.getElementById('col-side'));
      if (node.hidden !== !next) node.hidden = !next;
      if (next && (next !== width || !node.style.width)) {
        width = next;
        node.style.width = `${next}px`;
        node.style.height = `${Math.round(next * RATIO)}px`;
      }
      const column = doc.querySelector('#col-side .col-nav');
      if (!phone && column) watchList(column);
      feel();
      paint();
    } catch (error) { pending = ''; report('снежный шар', error); }
  }

  const later = () => { if (!syncFrame && !dead) syncFrame = view.requestAnimationFrame(sync); };
  const sizes = new view.ResizeObserver(later);
  const watch = new view.MutationObserver(records => { if (records.some(r => !r.target.closest?.('#chat, .col-globe, .col-ny-garland, .col-ny-arch'))) later(); });
  watch.observe(body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'data-col-appearance', 'hidden'] });
  view.addEventListener('resize', later);
  later();

  return () => {
    dead = true;
    watch.disconnect();
    sizes.disconnect();
    view.removeEventListener('resize', later);
    view.cancelAnimationFrame(syncFrame);
    remove();
    doc.querySelector('#col-side .col-foot')?.style.removeProperty('--col-ny-tree-h');
  };
}
