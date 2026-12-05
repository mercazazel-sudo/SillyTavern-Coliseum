/**
 * Фон: по палитре, свой цвет или своя картинка с устройства.
 * Всё хранится в localStorage этого устройства, настройки Таверны не трогаются.
 */
import { report, tavernBackgrounds, thumb } from './st.js';
import { buildTile, colorsFor, KINDS } from '../../core/mosaic.js';
import { buildCamelotTile, isCamelotBackground } from '../../core/camelot-backgrounds.js';
import { selectBackground } from '../../core/settings.js';

const KEY = 'cm_bg';
const IMAGE_KEY = 'cm_bg_image';
const MAX_SIDE = 1600;   // картинку уменьшаем: localStorage мал
// file: имя картинки из галереи Таверны; пусто — картинка с устройства
const DEFAULTS = { mode: 'theme', color: '#241b30', file: '', scale: 100, x: 50, y: 50, dim: 40 };
const esc = text => String(text).replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`);
const MODES = { theme: 'Встроенные фоны', color: 'Свой цвет', image: 'Своя картинка' };
const SLIDERS = [['scale', 'Масштаб', 100, 300], ['x', 'Влево и вправо', 0, 100], ['y', 'Вверх и вниз', 0, 100], ['dim', 'Затемнение', 0, 90]];

function read() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; }
  catch (error) { report('настройки фона', error); return { ...DEFAULTS }; }
}

/** Уменьшает выбранный файл до JPEG-строки, пригодной для localStorage. */
async function shrink(file) {
  const bitmap = await createImageBitmap(file);
  const ratio = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * ratio);
  canvas.height = Math.round(bitmap.height * ratio);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.82);
}

export function startBackground(doc, env) {
  const wall = doc.createElement('div');
  wall.id = 'cm-wall';
  wall.innerHTML = '<i></i><b></b>';
  doc.body.prepend(wall);
  const [picture, veil] = wall.children;
  const settings = read();
  const stored = () => localStorage.getItem(IMAGE_KEY) ?? '';
  const image = () => (settings.file ? `/backgrounds/${encodeURIComponent(settings.file)}` : stored());
  let gallery = null;   // имена картинок Таверны; null — ещё не читали
  let galleryError = '';

  const resetFrame = () => Object.assign(settings, { scale: 100, x: 50, y: 50 });

  const galleryHtml = () => {
    if (galleryError) return `<p class="cm-note">${galleryError}</p>`;
    if (gallery === null) return '<p class="cm-note">Загружаю фоны Таверны</p>';
    if (!gallery.length) return '<p class="cm-note">В галерее Таверны пока нет картинок.</p>';
    return `<div class="cm-gallery" role="group" aria-label="Фоны Таверны">${gallery.map(file =>
      `<button type="button" data-bgfile="${esc(file)}" aria-pressed="${settings.file === file}" aria-label="${esc(file)}"><img src="${esc(thumb('bg', file))}" alt="" loading="lazy"></button>`).join('')}</div>`;
  };

  // фоны темы рисует модуль «фон» Колизея; свой цвет и картинка ложатся слоем поверх него
  const builtIn = () => env.shared.appearance.current().backgrounds.filter(([id]) => id !== 'img' && id !== 'imgmosaic');
  // миниатюры встроенных фонов рисуют те же генераторы, что и сам фон, в цветах текущей палитры
  const previews = new Map();
  const previewKey = id => `${env.shared.appearance.current().id}|${id}|${env.shared.theme.current().id}`;
  const buildPreviews = () => Promise.all(builtIn().map(async ([id]) => {
    const key = previewKey(id);
    if (previews.has(key)) return;
    try {
      const palette = env.shared.theme.current();
      if (isCamelotBackground(id)) {
        const tile = await buildCamelotTile(id, palette);
        if (tile) previews.set(key, tile.url);
      } else if (KINDS[id]) {
        const url = await buildTile(id, colorsFor(id, palette.mosaic));
        if (url) previews.set(key, url);
      }
    } catch (error) { report('миниатюра фона', error); }
  }));
  const swatches = () => (env.shared.appearance.current().id === 'camelot'
    ? ['#ece8df', '#d7d2c3', '#cfd8e6', '#e9d7d2', '#d6dfce', '#0e1424']
    : ['#141414', '#2a2523', '#1b2540', '#2b1a1d', '#1c2a22', '#e9e2d3']);

  const apply = () => {
    wall.dataset.mode = settings.mode;
    const src = settings.mode === 'image' ? image() : '';
    // свой цвет или картинка: слои мозаики темы лежат поверх нашего, их прячем
    doc.body.classList.toggle('cm-own-wall', settings.mode === 'color' || !!src);
    wall.style.backgroundColor = settings.mode === 'color' ? settings.color : '';
    picture.style.backgroundImage = src ? `url("${src}")` : '';
    picture.style.backgroundPosition = `${settings.x}% ${settings.y}%`;
    picture.style.transformOrigin = `${settings.x}% ${settings.y}%`;
    picture.style.transform = `scale(${settings.scale / 100})`;
    veil.style.opacity = src ? String(settings.dim / 100) : '0';
  };

  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(settings)); }
    catch (error) { report('сохранить фон', error); }
  };

  apply();

  return {
    /** Разметка листа «Фон»; обработчики вешает оболочка. */
    html() {
      const modes = Object.entries(MODES).map(([key, label]) =>
        `<button type="button" data-bgmode="${key}" aria-pressed="${settings.mode === key}">${label}</button>`).join('');
      let extra = '';
      if (settings.mode === 'theme') {
        extra = `<div class="cm-thumbs">${builtIn().map(([id, title]) => `<button type="button" data-bgbuilt="${id}" aria-pressed="${env.settings.bg === id}">
          <i${previews.has(previewKey(id)) ? ` style="background-image:url('${previews.get(previewKey(id))}')"` : ''}></i><span>${esc(title.replace(/^(Мозаика|Кладка|Кольчуга|Плиты) (?=«)/, ''))}</span></button>`).join('')}</div>
          <label class="cm-field"><span>Затемнение</span><input type="range" data-bg="veil" min="0" max="90" value="${env.settings.bgVeil ?? 0}"></label>`;
      } else if (settings.mode === 'color') {
        extra = `<div class="cm-swatch-row">${swatches().map(color => `<button type="button" data-bgswatch="${color}" aria-pressed="${settings.color.toLowerCase() === color}" aria-label="Цвет ${color}" style="background:${color}"></button>`).join('')}</div>
          <label class="cm-other">Другой цвет<input type="color" data-bg="color" value="${settings.color}"></label>`;
      } else if (settings.mode === 'image') {
        const sliders = image() ? SLIDERS.map(([key, label, min, max]) =>
          `<label class="cm-field"><span>${label}</span><input type="range" data-bg="${key}" min="${min}" max="${max}" value="${settings[key]}"></label>`).join('') : '';
        extra = `${galleryHtml()}<label class="cm-file">Картинка с устройства<input type="file" data-bg="file" accept="image/*"></label>${sliders}
          ${image() ? '<button type="button" class="cm-plain" data-act="bg-remove">Убрать картинку</button>' : ''}`;
      }
      return `<div class="cm-modes" role="group" aria-label="Вид фона">${modes}</div>${extra}`;
    },
    setMode(mode) { if (MODES[mode]) { settings.mode = mode; save(); apply(); } },
    built(id) {
      selectBackground(env.settings, id);
      env.save();
      env.shared.bus.dispatchEvent(new Event('bg'));
      env.shared.wall?.relayout?.();
    },
    set(key, value) {
      if (key === 'veil') { env.settings.bgVeil = Number(value); env.save(); env.shared.wall?.veilNow?.(); return; }
      settings[key] = key === 'color' ? value : Number(value);
      save();
      apply();
    },
    /** Бросает ошибку, если файл не картинка или не помещается в память браузера. */
    async setImage(file) {
      localStorage.setItem(IMAGE_KEY, await shrink(file));
      settings.file = '';
      resetFrame();
      save();
      apply();
    },
    /** Читает галерею Таверны; возвращает после обновления списка. */
    async loadGallery() {
      await buildPreviews();
      try { gallery = await tavernBackgrounds(); galleryError = ''; }
      catch (error) { galleryError = 'Не удалось загрузить фоны Таверны.'; report('фоны Таверны', error); }
    },
    /** Картинка из галереи: выбор хранится на устройстве, фон на ПК не меняется. */
    pick(file) {
      settings.file = file;
      resetFrame();
      save();
      apply();
    },
    removeImage() {
      if (settings.file) settings.file = '';
      localStorage.removeItem(IMAGE_KEY);
      save();
      apply();
    },
    stop() { wall.remove(); doc.body.classList.remove('cm-own-wall'); },
  };
}
