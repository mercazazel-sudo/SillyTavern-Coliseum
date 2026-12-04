/**
 * Снег: холст на всю страницу. По умолчанию идёт за окнами (слой фона), по настройке snowTop — поверх интерфейса.
 * Пока играет мелодия ёлки (shared.snow.party), идут оба слоя сразу.
 * Нажатия проходят насквозь. Выключен в режиме для слабовидящих. Около 30 кадров в секунду; в скрытой вкладке стоит.
 */
import { report } from '../core/guard.js';

const AREA_PER_FLAKE = 15000;   // пикселей экрана на одну снежинку
const MAX_FLAKES = 120;
const SPRITE = 64;              // сторона заготовки снежинки
// веточки на луче: [где растут (доля луча), длина (доля луча)]
const SHAPES = [[[0.55, 0.34]], [[0.4, 0.3], [0.7, 0.22]], [[0.68, 0.32]]];
const STEP = 33;                // не чаще кадра в 33 мс: телефону незачем греться

/** Заготовка: шесть лучей с веточками. Рисуется один раз, в кадре только копируется. */
function sprite(doc, shape, color) {
  const tile = doc.createElement('canvas');
  tile.width = tile.height = SPRITE;
  const pen = tile.getContext('2d');
  const ray = SPRITE / 2 - 4;
  pen.translate(SPRITE / 2, SPRITE / 2);
  pen.strokeStyle = color; pen.lineWidth = 5; pen.lineCap = 'round';
  pen.beginPath();
  for (let i = 0; i < 6; i++) {
    pen.moveTo(0, 0); pen.lineTo(0, -ray);
    for (const [at, length] of shape) {
      const y = -ray * at, step = ray * length * 0.71;
      pen.moveTo(-step, y - step); pen.lineTo(0, y); pen.lineTo(step, y - step);
    }
    pen.rotate(Math.PI / 3);
  }
  pen.stroke();
  return tile;
}

export function startSnow(doc, { settings, save, shared }) {
  const view = doc.defaultView;
  const body = doc.body;
  const layers = new Map();   // 'back' за окнами, 'top' поверх интерфейса
  let frame = 0, last = 0, width = 0, height = 0, ratio = 1, party = false;
  let tiles = [], tint = '';

  const flake = anywhere => {
    const depth = Math.random();   // 0 далеко: мелкая, бледная, медленная; 1 близко
    return {
      x: Math.random() * width, y: anywhere ? Math.random() * height : -18,
      size: 7 + depth * 10, speed: 18 + depth * 34, alpha: 0.4 + depth * 0.5,
      shape: Math.floor(Math.random() * SHAPES.length), turn: Math.random() * Math.PI, spin: (Math.random() - 0.5) * 0.9,
      phase: Math.random() * Math.PI * 2, sway: 6 + Math.random() * 18,
    };
  };

  const fit = layer => {
    ratio = Math.min(view.devicePixelRatio || 1, 2);
    width = view.innerWidth; height = view.innerHeight;
    layer.canvas.width = Math.round(width * ratio); layer.canvas.height = Math.round(height * ratio);
    const count = Math.min(MAX_FLAKES, Math.round(width * height / AREA_PER_FLAKE));
    layer.flakes = Array.from({ length: count }, () => flake(true));
  };
  const resize = () => layers.forEach(fit);

  const fall = ({ pen, flakes }, dt) => {
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, width * ratio, height * ratio);
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.y += f.speed * dt; f.phase += dt; f.turn += f.spin * dt;
      if (f.y > height + f.size) { flakes[i] = flake(false); continue; }
      pen.setTransform(ratio, 0, 0, ratio, (f.x + Math.sin(f.phase) * f.sway) * ratio, f.y * ratio);
      pen.rotate(f.turn);
      pen.globalAlpha = f.alpha;
      pen.drawImage(tiles[f.shape], -f.size / 2, -f.size / 2, f.size, f.size);
    }
    pen.globalAlpha = 1;
  };

  const draw = now => {
    frame = view.requestAnimationFrame(draw);
    if (now - last < STEP) return;
    const dt = Math.min(now - last, 100) / 1000;   // после паузы снег не прыгает
    last = now;
    try {
      // на светлой палитре белое не видно: там снег сизый
      const color = body.classList.contains('col-dark') ? '#fff' : '#7f95b3';
      if (color !== tint) { tint = color; tiles = SHAPES.map(shape => sprite(doc, shape, color)); }
      layers.forEach(layer => fall(layer, dt));
    } catch (error) { report('снег: кадр', error); stop(); }
  };

  const add = name => {
    const canvas = doc.createElement('canvas');
    canvas.id = name === 'top' ? 'col-snow-top' : 'col-snow';
    canvas.className = name === 'top' ? 'col-snow top' : 'col-snow';
    canvas.setAttribute('aria-hidden', 'true');
    const pen = canvas.getContext('2d');
    if (!pen) { report('снег', new Error('нет 2d-холста')); return; }
    body.append(canvas);   // после слоёв фона: при равном z-index снег оказывается над ними
    const layer = { canvas, pen, flakes: [] };
    layers.set(name, layer);
    fit(layer);
  };
  const drop = name => { layers.get(name)?.canvas.remove(); layers.delete(name); };

  const stop = () => {
    if (frame) view.cancelAnimationFrame(frame);
    frame = 0;
    view.removeEventListener('resize', resize);
    for (const name of [...layers.keys()]) drop(name);
    tiles = []; tint = '';
  };

  const apply = () => {
    try {
      if (!settings.snow || body.classList.contains('col-lv')) { stop(); return; }
      const wanted = party ? ['back', 'top'] : [settings.snowTop ? 'top' : 'back'];
      for (const name of [...layers.keys()]) if (!wanted.includes(name)) drop(name);
      for (const name of wanted) if (!layers.has(name)) add(name);
      if (!frame && layers.size) {
        view.addEventListener('resize', resize);
        last = view.performance.now();
        frame = view.requestAnimationFrame(draw);
      }
    } catch (error) { report('снег', error); stop(); }
  };

  // режим для слабовидящих включают на ходу: следим за классом body
  let lowVision = body.classList.contains('col-lv');
  const watch = new view.MutationObserver(() => {
    const now = body.classList.contains('col-lv');
    if (now !== lowVision) { lowVision = now; apply(); }
  });
  watch.observe(body, { attributes: true, attributeFilter: ['class'] });

  shared.snow = {
    set(key, on) {
      settings[key] = !!on;
      if (key === 'snow' && !on) party = false;
      apply(); save();
    },
    /** Снег сразу за окнами и поверх них, пока играет мелодия. Настройки не меняет. */
    party(on) { party = !!on; apply(); },
  };
  apply();
  return () => { watch.disconnect(); stop(); delete shared.snow; };
}
