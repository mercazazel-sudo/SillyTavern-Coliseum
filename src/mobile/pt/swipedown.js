/**
 * Шторка уезжает вниз за пальцем. Тянуть можно за полоску и шапку всегда,
 * за остальное только когда содержимое прокручено в самый верх: иначе палец листает список.
 */
const HANDLE = '.cm-grip, .cm-sheet-head, .cm-sub-head, .cm-hand-tabs';
const OWN_GESTURE = 'input, textarea, select';   // ползунки и поля двигаются сами
const FAR = 90;     // px: дальше этого шторка закрывается
const FLICK = 0.5;  // px/мс: быстрый смах закрывает и с меньшего расстояния
const TIME = 180;
const SLOP = 8;     // px: пока палец дрожит на месте, направление не решаем

const scrolled = (from, panel) => {
  for (let el = from; el && el !== panel.parentElement; el = el.parentElement) if (el.scrollTop > 0) return true;
  return false;
};

export function startSwipeDown(sheet, { listen, close, allowed, panels = '.cm-panel' }) {
  let drag = null;

  const settle = (panel, y, then) => {
    panel.style.transition = `transform ${TIME}ms ease-out`;
    panel.style.setProperty('transform', y, 'important');
    if (then) setTimeout(then, TIME);
  };
  const release = cancelled => {
    if (!drag) return;
    const { panel, moving, dy, speed } = drag;
    drag = null;
    if (!moving) return;
    if (!cancelled && (dy > FAR || (dy > 30 && speed > FLICK))) {
      // пока ехала, лист могли открыть заново: тогда это уже другая панель, её не трогаем
      settle(panel, 'translateY(100%)', () => { if (panel.isConnected) close(); panel.style.removeProperty('transform'); });
    } else settle(panel, '');
  };

  listen(sheet, 'touchstart', e => {
    release(true);
    const panel = e.target.closest?.(panels);
    if (!panel || e.touches.length !== 1 || !allowed() || e.target.closest(OWN_GESTURE)) return;
    if (!e.target.closest(HANDLE) && scrolled(e.target, panel)) return;
    const { clientX: x, clientY: y } = e.touches[0];
    drag = { panel, x, y, dy: 0, speed: 0, at: e.timeStamp, moving: false };
  }, { passive: true });

  listen(sheet, 'touchmove', e => {
    if (!drag) return;
    if (e.touches.length !== 1) { release(true); return; }
    const dx = e.touches[0].clientX - drag.x;
    const dy = e.touches[0].clientY - drag.y;
    if (!drag.moving) {
      if (!e.cancelable) { drag = null; return; }   // браузер уже листает
      if (Math.hypot(dx, dy) < SLOP) { if (dy > 0) e.preventDefault(); return; }
      if (dy <= 0 || Math.abs(dx) > dy) { drag = null; return; }   // вверх или вбок: это не наш жест
      drag.moving = true;
      drag.panel.style.transition = 'none';
    }
    if (e.cancelable) e.preventDefault();   // иначе браузер прокрутит или обновит страницу
    const shift = Math.max(0, dy);
    drag.speed = (shift - drag.dy) / Math.max(1, e.timeStamp - drag.at);
    Object.assign(drag, { dy: shift, at: e.timeStamp });
    drag.panel.style.setProperty('transform', `translateY(${shift}px)`, 'important');
  }, { passive: false });

  listen(sheet, 'touchend', () => release(false), { passive: true });
  listen(sheet, 'touchcancel', () => release(true), { passive: true });
}
